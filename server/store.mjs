import {empty,project,makeEvent} from "../app/model.mjs";
import {verify} from "../app/exchange.mjs";
export class Fault extends Error{constructor(status,m){super(m);this.status=status;}}
const q=(db,sql,...args)=>db.prepare(sql).bind(...args);
const stale=()=>new Fault(409,"Another change has been saved. Reopen this editor and review the current records.");
const check=(ok,status,m)=>{if(!ok)throw new Fault(status,m);};
export function authorised(request,email){
 const id=request.headers.get("oai-authenticated-user-id"),who=request.headers.get("oai-authenticated-user-email");
 check(id&&who,401,"Sign in with the owner’s ChatGPT account.");check(who.toLowerCase()===email,403,"This account does not own CLOCKWORK.");
 if(request.method==="POST"){check(request.headers.get("x-clockwork-operation")==="write",403,"Open CLOCKWORK to make changes.");
 const origin=request.headers.get("origin"),site=request.headers.get("sec-fetch-site");check((!site||site==="same-origin")&&(!origin||origin===new URL(request.url).origin||site==="same-origin"),403,"This request did not originate from CLOCKWORK.");}
 return id+(new URL(request.url).searchParams.get("test")==="1"?"|test":"|live");
}
const getHead=(db,owner)=>q(db,"SELECT stream,rev FROM heads WHERE owner=?",owner).first();
export async function head(db,owner){
 const h=await getHead(db,owner);if(h)return h;
 const stream=crypto.randomUUID(), cmd={id:"initial",kind:"setup",reason:"Initial employment terms",data:{realm:owner.endsWith("|test")?"test":"live",profile:{name:owner.endsWith("|test")?"Test Contractor":"Matthew Cottam",employer:"Kentlincs",reg:"",confirmed:false,selected:null,appearance:"light"},rules:{salary:32000,weekly:40,mult:1.5,travel:60,night:20,zone:"Europe/London"}}};
 const e=makeEvent(empty(),cmd,[]);
 await db.batch([q(db,"INSERT OR IGNORE INTO heads(owner,stream,rev) VALUES(?,?,1)",owner,stream),q(db,"INSERT INTO ledger(owner,stream,seq,id,body) SELECT owner,stream,1,?,? FROM heads WHERE owner=? AND stream=?",e.id,JSON.stringify(e),owner,stream)]);
 return getHead(db,owner);
}
export async function read(db,owner,stream="",since=0){
 const h=await head(db,owner),after=h.stream===stream&&Number.isInteger(since)&&since>=0&&since<=h.rev?since:0,e=[];
 let last=after;while(last<h.rev){const r=await q(db,"SELECT body FROM ledger WHERE owner=? AND stream=? AND seq>? AND seq<=? ORDER BY seq LIMIT 16",owner,h.stream,last,h.rev).all();
 check(r.results.length,503,"Stored history could not be read.");for(const row of r.results){const v=JSON.parse(row.body);check(v.seq===++last,503,"Stored history is incomplete.");e.push(v);}}
 return {owner,stream:h.stream,rev:h.rev,after,events:e};
}
export async function write(db,owner,r){
 const h=await head(db,owner);if(r.stream!==h.stream)throw stale();
 const cmd=r.command;check(cmd&&cmd.kind!=="setup"&&cmd.kind!=="restore",422,"Invalid action.");
 const old=await q(db,"SELECT body FROM ledger WHERE owner=? AND stream=? AND id=?",owner,h.stream,cmd.id).first();
 if(old){check(JSON.stringify(JSON.parse(old.body).command)===JSON.stringify(cmd),409,"Action identifier already used.");return {id:cmd.id,replayed:true};}
 if(r.expected!==h.rev)throw stale();
 const j=await read(db,owner);if(j.stream!==h.stream||j.rev!==h.rev)throw stale();
 let e;try{e=makeEvent(project(j.events),cmd,j.events);}catch(err){throw new Fault(422,err.message);}
 const rows=await db.batch([q(db,"INSERT INTO ledger(owner,stream,seq,id,body) SELECT owner,stream,?,?,? FROM heads WHERE owner=? AND stream=? AND rev=?",e.seq,e.id,JSON.stringify(e),owner,h.stream,h.rev),q(db,"UPDATE heads SET rev=? WHERE owner=? AND stream=? AND rev=? AND EXISTS(SELECT 1 FROM ledger WHERE owner=? AND stream=? AND id=?)",e.seq,owner,h.stream,h.rev,owner,h.stream,e.id)]);
 if(!rows[0].meta.changes)throw stale();return {id:e.id,replayed:false};
}
export async function recover(db,owner,r){
 const j=await read(db,owner);if(r.stream!==j.stream||r.expected!==j.rev)throw stale();
 let s;try{s=await verify(r.bundle);}catch(e){throw new Fault(422,e.message);}
 const incoming=r.bundle.events;
 check(incoming[0].command.data.realm===(owner.endsWith("|test")?"test":"live"),422,"Test and employment backups belong to separate workspaces.");
 if(j.rev>1){const common=Math.min(j.rev,incoming.length);check(j.events.slice(0,common).every((e,i)=>JSON.stringify(e)===JSON.stringify(incoming[i])),409,"Divergent backup. Restore it to a fresh private installation to preserve both histories.");if(incoming.length<=j.rev)return {unchanged:true};}
 if(!r.confirm)return {count:incoming.length,sessions:Object.keys(s.sessions).length,archives:Object.keys(s.archives).length};
 const stream=crypto.randomUUID(),audit=makeEvent(s,{id:crypto.randomUUID(),kind:"restore",reason:"Confirmed backup recovery",data:{detail:r.bundle.checksum}},incoming);
 const rows=[...incoming,audit];for(let i=0;i<rows.length;i+=20)await db.batch(rows.slice(i,i+20).map(e=>q(db,"INSERT INTO ledger(owner,stream,seq,id,body) VALUES(?,?,?,?,?)",owner,stream,e.seq,e.id,JSON.stringify(e))));
 const change=await q(db,"UPDATE heads SET stream=?,rev=? WHERE owner=? AND stream=? AND rev=?",stream,rows.length,owner,j.stream,j.rev).run();if(!change.meta.changes)throw stale();return {restored:true};
}
export async function dispatch(req,db,email){
 const json=(v,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"private, no-store","Vary":"Cookie","X-Content-Type-Options":"nosniff"}});
 try{const owner=authorised(req,email),u=new URL(req.url);check(db,503,"Private database unavailable.");const session=db.withSession?db.withSession("first-primary"):db;
 if(req.method==="GET")return json(await read(session,owner,u.searchParams.get("stream"),Number(u.searchParams.get("since")||0)));
 const raw=await req.text();check(raw.length<=32*1024*1024,413,"Maximum JSON import is 32 MiB.");let r;try{r=JSON.parse(raw);}catch{throw new Fault(400,"Invalid JSON.");}
 return json(r.op==="restore"?await recover(session,owner,r):await write(session,owner,r));}
 catch(e){return json({error:e instanceof Fault?e.message:"Database operation failed. Refresh to check whether the last action reached storage."},e instanceof Fault?e.status:503);}
}
