import {empty,project,makeEvent} from "./model.mjs";
async function disk(mode,fn){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("clockwork-outbox",1);r.onupgradeneeded=()=>r.result.createObjectStore("requests",{keyPath:"id"});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error("Offline storage unavailable."));});
 try{return await new Promise((ok,fail)=>{const t=db.transaction("requests",mode),r=fn(t.objectStore("requests"));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>fail(Error("Browser storage failed."));});}finally{db.close();}}
const durable={all:()=>disk("readonly",s=>s.getAll()),put:v=>disk("readwrite",s=>s.put(v)),del:id=>disk("readwrite",s=>s.delete(id))};
export async function api(method,body,query=""){
 const url=new URL("/api/records",location.origin);if(new URLSearchParams(location.search).get("test")==="1")url.searchParams.set("test","1");for(const [k,v] of new URLSearchParams(query))url.searchParams.set(k,v);
 let r;try{r=await fetch(url,{method,credentials:"same-origin",redirect:"error",cache:"no-store",...(body?{body:JSON.stringify(body),headers:{"Content-Type":"application/json","X-Clockwork-Operation":"write"}}:{})});}catch{throw Object.assign(Error("Connection unavailable."),{status:0});}
 const o=await r.json().catch(()=>({error:"The owner session could not be read. Sign in again."}));if(!r.ok||o.error)throw Object.assign(Error(o.error),{status:r.status});return o;
}
export class Client{
 constructor(net=api,store=durable){this.net=net;this.store=store;this.events=[];this.data=empty();this.queue=[];this.owner=null;this.stream="";this.ready=false;this.online=false;this.error="";this.conflict="";this.disk=true;this.tail=Promise.resolve();this.notify=()=>{};}
 run(fn){const r=this.tail.then(fn,fn);this.tail=r.catch(()=>{});return r;}
 async read(){const j=await this.net("GET",null,new URLSearchParams({stream:this.stream,since:String(this.events.length)}).toString());
 if(j.owner!==this.owner){this.queue=[];try{this.queue=(await this.store.all()).filter(q=>q.owner===j.owner).sort((a,b)=>a.order-b.order);this.disk=true;}catch{this.disk=false;}}
 this.events=j.after?[...this.events,...j.events]:j.events;this.data=j.after?project(j.events,this.data):project(j.events);this.owner=j.owner;this.stream=j.stream;this.ready=true;this.online=true;this.error="";
 for(const q of [...this.queue])if(this.events.some(e=>e.id===q.id)){await this.store.del(q.id);this.queue=this.queue.filter(v=>v.id!==q.id);}
 if(!this.queue.length)this.conflict="";}
 get view(){if(!this.queue.length||this.conflict)return this.data;const s=Object.fromEntries(Object.entries(this.data).map(([t,v])=>[t,{...v}])),h=[...this.events];
 for(const q of this.queue){if(q.stream!==this.stream||q.expected!==h.length)break;try{const e=makeEvent(s,q.command,h);project([e],s);h.push(e);}catch{break;}}return s;}
 fail(e){this.online=false;this.error=e.message;if([401,403].includes(e.status)){this.ready=false;this.data=empty();this.events=[];this.owner=null;this.stream="";this.queue=[];this.conflict="";}this.notify();}
 async flush(){while(this.queue.length&&!this.conflict){const q=this.queue[0];if(q.expected!==this.events.length||q.stream!==this.stream){this.conflict="Another device changed the journal. Review the pending clock action.";break;}
 try{await this.net("POST",{command:q.command,expected:q.expected,stream:q.stream});await this.read();if(this.queue[0]?.id===q.id){this.error="Awaiting database acknowledgement.";break;}}
 catch(e){if([409,422].includes(e.status)){this.conflict=e.message;await this.read();}else this.fail(e);break;}}}
 refresh(){return this.run(async()=>{try{await this.read();await this.flush();}catch(e){this.fail(e);}this.notify();});}
 submit(cmd,base){return this.run(async()=>{
 if(!this.ready)throw Error("Open CLOCKWORK online and sign in first.");if(this.conflict)throw Error("Resolve the pending action first.");
 if(base&&(base.rev!==this.events.length||base.stream!==this.stream))throw Error("The records changed while this form was open. Reopen it to review the newer values.");
 const clock=["start","finish"].includes(cmd.kind);
 if(clock&&this.disk){const s=this.view;makeEvent(s,cmd,this.events);const q={command:cmd,id:cmd.id,owner:this.owner,stream:this.stream,expected:this.events.length+this.queue.length,order:Math.max(Date.now(),(this.queue.at(-1)?.order||0)+1)};
 await this.store.put(q);this.queue.push(q);this.notify();if(this.online)await this.flush();this.notify();
 return this.events.some(e=>e.id===cmd.id)?"saved":"pending";}
 if(!this.online||this.queue.length)throw Error("Reconnect and synchronise before saving this change.");
 try{const ack=await this.net("POST",{stream:this.stream,expected:base?.rev??this.events.length,command:cmd});if(ack.id!==cmd.id)throw Error("Action not acknowledged.");await this.read();}
 catch(e){if(e.status===409)await this.read();else if(e.status!==422)this.fail(e);throw e;}finally{this.notify();}return "saved";});}
 resolve(discard){return this.run(async()=>{await this.read();const first=this.queue[0];if(!first)return;
 if(discard){await this.net("POST",{expected:this.events.length,stream:this.stream,command:{kind:"discard",id:crypto.randomUUID(),reason:"Owner discarded pending clock action",data:{detail:JSON.stringify(first.command)}}});await this.store.del(first.id);this.queue.shift();await this.read();}
 let seq=this.events.length;for(const q of this.queue){q.expected=seq++;q.stream=this.stream;await this.store.put(q);}this.conflict="";await this.flush();this.notify();});}
}

