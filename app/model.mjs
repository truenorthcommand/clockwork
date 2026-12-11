import {renderTimesheetPdf} from "./timesheet-pdf.mjs";
export const assert=(v,m)=>{if(!v)throw Error(m);};
export const dateOK=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>="1900-01-01"&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d);
export function add(d,n){const v=new Date(d+"T12:00Z");v.setUTCDate(v.getUTCDate()+n);return v.toISOString().slice(0,10);}
export const monday=d=>add(d,-((new Date(d+"T12:00Z").getUTCDay()+6)%7));
export const days=w=>Array.from({length:7},(_,i)=>add(w,i));
export const fmt=(d,opt={day:"2-digit",month:"2-digit",year:"numeric"})=>new Intl.DateTimeFormat("en-GB",{timeZone:"UTC",...opt}).format(new Date(d+"T12:00Z"));
export const hm=n=>String(Math.floor((n||0)/60)).padStart(2,"0")+":"+String(Math.floor((n||0)%60)).padStart(2,"0");
export const money=n=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(n);
const cache=new Map();
export function wall(t,z="Europe/London"){
 if(!t)return "";if(!cache.has(z))cache.set(z,new Intl.DateTimeFormat("sv-SE",{timeZone:z,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}));
 return cache.get(z).format(new Date(t)).replace(" ","T")+"."+new Date(t).toISOString().slice(20,23);
}
export function choices(v,z){
 if(!v)return [];const guess=Date.parse(v+"Z");if(!Number.isFinite(guess))return [];
 const offsets=[-36,-12,0,12,36].map(h=>{const t=guess+h*3600000;return Date.parse(wall(t,z)+"Z")-t;});
 return [...new Set(offsets)].map(off=>new Date(guess-off).toISOString()).filter(t=>wall(t,z)===new Date(guess).toISOString().slice(0,-1)).sort();
}
export const base="1900-01-01";
export const types=["profile","rules","sites","sessions","days","mileage","archives","revisions"];
export const empty=()=>Object.fromEntries(types.map(t=>[t,{}]));
export const rule=(s,d)=>s.rules[Object.keys(s.rules).filter(k=>k<=d).sort().at(-1)];
export const rates=(s,d)=>s.archives[monday(d)+"/1"]?.rates[d]||rule(s,d);
export const live=s=>Object.values(s.sessions).find(x=>x.status==="open");
export const sessions=(s,d)=>Object.values(s.sessions).filter(x=>x.day===d&&x.status!=="void").sort((a,b)=>(a.start||a.end||"").localeCompare(b.start||b.end||""));
export const detail=(s,d)=>s.days[d]||{night:false,travel:null,note:""};
export const archives=(s,w)=>Object.values(s.archives).filter(x=>x.week===w).sort((a,b)=>a.number-b.number);
export function total(s,d,now=null){
 const list=sessions(s,d),info=detail(s,d),ms=list.reduce((n,x)=>{const end=x.status==="complete"?x.end:x.status==="open"?now:null;return n+(end&&x.start?Math.max(0,Date.parse(end)-Date.parse(x.start)):0);},0);
 const gross=Math.floor(ms/60000),travel=Math.min(gross,info.travel??rates(s,d).travel);return {gross,travel,claim:gross-travel,night:info.night,list,note:info.note};
}
export function summary(s,from,to,now=null){
 const result={gross:0,travel:0,claim:0,basic:0,ot:0,nights:0,otPay:0,allowance:0,extra:0};
 const dates=[...new Set([...Object.values(s.sessions).map(x=>x.day),...Object.keys(s.days)])].filter(d=>d>=monday(from)&&d<=to).sort();
 let wk="",used=0;for(const d of dates){const w=monday(d);if(w!==wk){used=0;wk=w;}const v=total(s,d,now),r=rates(s,d),basic=Math.min(v.claim,Math.max(0,Math.round(rates(s,w).weekly*60)-used)),ot=v.claim-basic;used+=v.claim;if(d<from)continue;
 for(const k of ["gross","travel","claim"])result[k]+=v[k];result.basic+=basic;result.ot+=ot;result.otPay+=ot/60*r.salary/52/r.weekly*r.mult;if(v.night){result.nights++;result.allowance+=r.night;}}
 result.extra=result.otPay+result.allowance;return result;
}
function clockCell(t,z,d){if(!t)return "";const str=wall(t,z),local=str.slice(0,10);return str.slice(11,16)+(local===d?"":local===add(d,1)?" overnight":" ("+fmt(local)+")");}
export function form(s,w){
 const p=archives(s,w).at(-1)?.profile||s.profile.main;
 return {name:p.name,vehicleReg:p.reg,mileage:s.mileage[w]?.value||"",periodFrom:fmt(w),periodTo:fmt(add(w,6)),rows:days(w).map((d,i)=>{const v=total(s,d),worked=v.list.some(x=>x.status==="complete");
 return {day:["Mon","Tue","Wed","Thurs","Fri","Sat","Sun"][i],date:fmt(d,{day:"2-digit",month:"2-digit"}),start:v.list.map(x=>clockCell(x.start,x.zone,d)),finish:v.list.map(x=>clockCell(x.end,x.zone,d)),gross:worked?hm(v.gross):"",travel:worked?hm(v.travel):"",claimed:worked?hm(v.claim):"",night:v.night?"Yes":v.list.length?"No":"",sites:[...new Set(v.list.map(x=>x.site?.name).filter(Boolean))]};})};
}
export function issues(s,w){
 const p=archives(s,w).at(-1)?.profile||s.profile.main,ss=days(w).flatMap(d=>sessions(s,d)),e=[];
 if(!p.confirmed||!p.reg)e.push("Confirm the vehicle registration in Settings.");if(!s.mileage[w])e.push("Enter vehicle mileage.");
 if(!ss.length&&!days(w).some(d=>detail(s,d).night))e.push("Record work or a night away.");
 ss.forEach(x=>{if(x.status!=="complete")e.push(fmt(x.day)+" · missing "+(!x.start?"start":"finish")+" time.");if(!x.site)e.push(fmt(x.day)+" · site unassigned.");});
 return [...new Set(e)];
}
export function pdf64(f){const bytes=renderTimesheetPdf(f);let out="";for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(out);}
export function project(events,s=empty()){
 for(const e of events)for(const c of e.changes){if(c.after===null)delete s[c.table][c.key];else s[c.table][c.key]=c.after;}return s;
}
const text=(x,n=500,required=false)=>typeof x==="string"&&x.length<=n&&(!required||x.trim());
const idOK=x=>typeof x==="string"&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,80}$/.test(x)&&!Object.hasOwn(Object.prototype,x);
const iso=x=>typeof x==="string"&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x;
const num=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
export function validate(s){
 const p=s.profile.main;assert(p&&text(p.name,120,true)&&text(p.employer,120,true)&&text(p.reg,20)&&typeof p.confirmed==="boolean"&&(!p.confirmed||p.reg.trim())&&["light","dark","system"].includes(p.appearance)&&(!p.selected||s.sites[p.selected]),"Check employee, registration and appearance.");
 assert(s.rules[base],"Opening employment rules missing.");
 for(const [d,r] of Object.entries(s.rules)){assert(dateOK(d)&&num(r.salary,0,1e7)&&num(r.weekly,.1,168)&&num(r.mult,0,20)&&Number.isInteger(r.travel)&&num(r.travel,0,1440)&&num(r.night,0,1e5),"Check the effective date and payment settings.");wall(0+1,r.zone);assert(text(r.zone,80,true),"Enter an IANA time zone.");}
 for(const [k,v] of Object.entries(s.sites))assert(idOK(k)&&text(v.name,120,true)&&text(v.town,180)&&text(v.address,400)&&text(v.note,1000)&&typeof v.archived==="boolean","Check the site details.");
 const all=Object.values(s.sessions).filter(x=>x.status!=="void"), spans=all.filter(x=>x.start&&(x.end||x.status==="open")).sort((a,b)=>a.start.localeCompare(b.start));
 assert(all.filter(x=>x.status==="open").length<=1,"A shift is already running.");
 for(const [k,x] of Object.entries(s.sessions)){assert(idOK(k)&&dateOK(x.day)&&text(x.note,2000)&&["complete","open","incomplete","void"].includes(x.status)&&(!x.start||iso(x.start))&&(!x.end||iso(x.end))&&(!x.start||!x.end||x.end>x.start),"Invalid session dates. Check the actual start and finish.");wall(1,x.zone);
 assert(!x.site||s.sites[x.site.id],"Unrecognised work site.");if(x.status==="open")assert(x.start&&!x.end,"Active sessions need a start time.");if(x.status==="complete")assert(x.start&&x.end,"Completed sessions need both times.");}
 for(let i=1;i<spans.length;i++)assert(spans[i-1].end&&spans[i].start>=spans[i-1].end,"Working sessions overlap.");
 const knownStart=new Set(),knownEnd=new Set();for(const x of all){for(const [v,set] of [[x.start,knownStart],[x.end,knownEnd]])if(v){assert(!set.has(v),"Duplicate working timestamp.");set.add(v);}
 if(x.status==="incomplete")for(const t of [x.start,x.end].filter(Boolean))assert(!spans.some(v=>v.start<t&&(!v.end||t<v.end)),"Known timestamp overlaps existing work.");}
 for(const [d,x] of Object.entries(s.days))assert(dateOK(d)&&typeof x.night==="boolean"&&text(x.note,3000)&&(x.travel===null||(Number.isInteger(x.travel)&&num(x.travel,0,1440))),"Invalid date, note or travel minutes.");
 for(const [w,x] of Object.entries(s.mileage))assert(dateOK(w)&&monday(w)===w&&/^\d{1,9}$/.test(x.value),"Enter whole odometer miles.");
}
export function makeEvent(s,cmd,history,at=new Date().toISOString()){
 const {kind,id,data:d={},reason}=cmd;assert(idOK(id)&&text(reason,480,true)&&iso(at),"A valid action and reason are required.");
 const n=Object.fromEntries(types.map(t=>[t,{...s[t]}])),changes=[],weeks=new Set();
 function set(table,key,after){assert(typeof key==="string"&&!Object.hasOwn(Object.prototype,key),"Invalid record key.");const before=n[table][key]??null;
 if(JSON.stringify(before)===JSON.stringify(after))return;
 const prev=history.findLast(e=>e.changes.some(c=>c.table===table&&c.key===key))?.seq||0;changes.push({table,key,before,after,previousVersion:prev});
 if(after===null)delete n[table][key];else n[table][key]=after;
 if(table==="sessions")for(const v of [before,after].filter(Boolean))weeks.add(monday(v.day));
 if(table==="mileage")weeks.add(key);if(table==="days"&&(before?.night!==after?.night||before?.travel!==after?.travel))weeks.add(monday(key));}
 const p=s.profile.main,a=live(s);const pick=(id,old)=>!id?null:old?.id===id?old:(assert(s.sites[id]&&!s.sites[id].archived,"Select an active site."),{id,...s.sites[id]});
 const actual=t=>{assert(iso(t)&&Date.parse(t)<=Date.parse(at)+300000,"Actual timestamp is invalid or in the future.");return t;};
 const wk=()=>assert(dateOK(d.week)&&d.week===monday(d.week),"Choose a reporting week.");
 switch(kind){
 case "setup":assert(!p,"Settings already exist.");set("profile","main",d.profile);set("rules",base,d.rules);break;
 case "start":assert(!a,"A shift is already running.");set("sessions",id,{id,day:d.day,start:actual(d.when),end:null,status:"open",zone:d.zone,site:pick(d.site??p.selected),note:""});break;
 case "finish":assert(a&&a.id===d.session,"This session is no longer active.");set("sessions",a.id,{...a,end:actual(d.when),status:"complete"});break;
 case "correct":{const key=d.id||id,old=s.sessions[key];assert(!d.id||old,"Session unavailable.");set("sessions",key,{id:key,day:d.day,start:d.start?actual(d.start):null,end:d.end?actual(d.end):null,status:d.start&&d.end?"complete":d.active?"open":"incomplete",zone:d.zone,site:pick(d.site,old?.site),note:d.note||""});break;}
 case "void":assert(s.sessions[d.id]&&s.sessions[d.id].status!=="void","Session already voided.");set("sessions",d.id,{...s.sessions[d.id],status:"void"});break;
 case "site":{const k=d.id||id;assert(idOK(k),"Invalid site.");set("sites",k,{id:k,name:d.name.trim(),town:d.town||"",address:d.address||"",note:d.note||"",archived:!!d.archived});if(d.archived&&p.selected===k)set("profile","main",{...p,selected:null});break;}
 case "choose":{const site=pick(d.site);set("profile","main",{...p,selected:site?.id||null});if(a&&a.site?.id!==site?.id){if(a.site&&d.when!==a.start){set("sessions",a.id,{...a,end:actual(d.when),status:"complete"});set("sessions",id,{...a,id,site,start:d.when,note:""});}else set("sessions",a.id,{...a,site});}break;}
 case "night":case "travel":case "note":set("days",d.day,{...detail(s,d.day),[kind]:d.value});break;
 case "mileage":wk();set("mileage",d.week,{value:String(d.value)});break;
 case "profile":set("profile","main",{name:d.name,employer:d.employer,reg:d.reg.trim().toUpperCase(),confirmed:d.confirmed,appearance:d.appearance,selected:p.selected});break;
 case "rule":set("rules",d.day,d.rule);break;
 case "rollback":{const e=history.find(e=>e.seq===d.version),c=e?.changes.find(c=>c.key===d.key&&c.table===d.table);assert(c&&e.kind!=="setup"&&!["archives","revisions"].includes(c.table)&&["before","after"].includes(d.side),"Choose a restorable version.");let v=c[d.side];if(!v&&c.table==="sessions")v={...s.sessions[c.key],status:"void"};if(!v&&c.table==="sites")v={...s.sites[c.key],archived:true};set(c.table,c.key,v);break;}
 case "approve":{wk();const err=issues(s,d.week);assert(!err.length,err.join(" "));const last=archives(s,d.week).at(-1);assert(!last||s.revisions[d.week],"Already approved.");const number=(last?.number||0)+1,f=form(s,d.week);set("archives",d.week+"/"+number,{number,week:d.week,form:f,profile:last?.profile||p,rates:Object.fromEntries(days(d.week).map(k=>[k,rates(s,k)])),earnings:summary(s,d.week,add(d.week,6)),pdf:pdf64(f),approvedAt:at});if(s.revisions[d.week])set("revisions",d.week,null);break;}
 case "restore":case "discard":assert(text(d.detail,2000,true),"Missing audit detail.");break;
 default:throw Error("Unknown action.");}
 validate(n);for(const w of weeks){const last=archives(s,w).at(-1);if(last)set("revisions",w,{number:last.number+1,form:form(n,w),changedAt:at});}
 assert(changes.length||["restore","discard"].includes(kind),"These values are already recorded.");
 return {seq:history.length+1,id,at,kind,reason,command:cmd,changes};
}

