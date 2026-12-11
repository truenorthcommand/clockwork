import {empty,project,makeEvent,assert,types} from "./model.mjs";
export async function checksum(events){const raw=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(events)));return [...new Uint8Array(raw)].map(b=>b.toString(16).padStart(2,"0")).join("");}
export async function backup(events){return {format:"CLOCKWORK",version:1,exportedAt:new Date().toISOString(),checksum:await checksum(events),events};}
export async function verify(b){
 assert(b?.format==="CLOCKWORK"&&b.version===1&&Array.isArray(b.events)&&b.events.length,"Choose a complete CLOCKWORK v1 JSON backup.");
 assert(await checksum(b.events)===b.checksum,"The backup checksum does not match.");
 const s=empty(),history=[],ids=new Set();
 for(const e of b.events){assert(e.seq===history.length+1&&!ids.has(e.id)&&(e.seq===1)===(e.kind==="setup"),"Invalid audit sequence.");
 const expected=makeEvent(s,e.command,history,e.at);assert(JSON.stringify(expected)===JSON.stringify(e),"Stored values, previous version or archived PDF failed validation.");ids.add(e.id);project([expected],s);history.push(expected);}
 return s;
}
export function csv(events){
 const records=project(events),rows=[["entry","table","key","sequence","when_utc","reason","working_date","start_utc","finish_utc","site","previous_version","before_json","after_json","event_json"]];
 for(const t of types)for(const [key,v] of Object.entries(records[t]))rows.push(["current",t,key,"","","",v.day||"",v.start||"",v.end||"",v.site?.name||"","","",JSON.stringify(v),""]);
 for(const e of events){rows.push(["event","","",e.seq,e.at,e.reason,"","","","","","","",JSON.stringify(e)]);for(const c of e.changes)rows.push(["change",c.table,c.key,e.seq,e.at,e.reason,c.after?.day||"",c.after?.start||"",c.after?.end||"",c.after?.site?.name||"",c.previousVersion,JSON.stringify(c.before),JSON.stringify(c.after),""]);}
 return "\uFEFF"+rows.map(r=>r.map(v=>{const s=String(v??"");return '"'+(/^[=+@\-\t\r]/.test(s)?"'":"")+s.replaceAll('"','""')+'"';}).join(",")).join("\r\n");
}
export function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}

