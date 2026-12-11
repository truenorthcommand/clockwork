"use client";
import React,{useEffect,useState,useRef} from "react";
import {Client} from "./client.mjs";
import {add,archives,days,fmt,form,issues,live,monday,rule,rates,summary,total,wall} from "./model.mjs";
import {download} from "./exchange.mjs";
import {Shell,Dashboard} from "./Dashboard";
import {Button,Edit,Modal} from "./Forms";
import Timesheet from "./Timesheet";
import {Directory,History,Settings} from "./Records";
const pages=["Dashboard","Timesheet","History","Sites","Settings"];
export default function Workspace({makeClient}){
 const [client]=useState(()=>makeClient?makeClient():new Client()),[,paint]=useState(0),[page,setPage]=useState("Dashboard"),[now,N]=useState(null),[test,T]=useState(false);
 const [week,W]=useState(""),[modal,M]=useState(null),[error,err]=useState(""),[message,msg]=useState(""),[busy,B]=useState(false),lock=useRef(false),[sel,setSel]=useState(""),[settingsKey,SK]=useState(0);
 useEffect(()=>{client.notify=()=>paint(x=>x+1);const refresh=()=>{if(!document.hidden)client.refresh();},time=()=>N(new Date().toISOString()),off=()=>{client.online=false;client.error="Offline. Clock actions can be queued on this device.";client.notify();};
 const hash=()=>{setPage(pages.find(p=>"#"+p.toLowerCase()===location.hash)||"Dashboard");M(null);};T(new URLSearchParams(location.search).get("test")==="1");hash();time();refresh();
 const clock=setInterval(time,1000),poll=setInterval(refresh,15000);window.addEventListener("online",refresh);window.addEventListener("offline",off);window.addEventListener("focus",refresh);window.addEventListener("hashchange",hash);document.addEventListener("visibilitychange",refresh);
 return()=>{clearInterval(clock);clearInterval(poll);window.removeEventListener("online",refresh);window.removeEventListener("offline",off);window.removeEventListener("focus",refresh);window.removeEventListener("hashchange",hash);document.removeEventListener("visibilitychange",refresh);client.notify=()=>{};};},[client]);
 useEffect(()=>{if(!message)return;const id=setTimeout(()=>msg(""),8500);return()=>clearTimeout(id);},[message]);
 const ready=client.ready,s=client.view,p=ready?s.profile.main:null,gmt=now?wall(now,"Europe/London").slice(0,10):"",z=p&&gmt?rule(s,gmt).zone:"Europe/London",day=now?wall(now,z).slice(0,10):"",w=day?monday(day):"",chosen=week||w;
 const a=ready?live(s):null,working=a?.day||day,td=ready&&working?total(s,working,now):{},wk=ready&&w?summary(s,w,add(w,6),now):{},st=a?"Working":td.list?.some(x=>x.status==="incomplete")?"Needs attention":td.list?.length?"Shift completed":ready?"Not working":client.error?"Sign-in required":"Connecting";
 const syn=client.conflict?"Needs attention":client.queue.length?"Pending sync":client.online&&ready?"Synced":ready?"Offline":client.error?"Disconnected":"Connecting";
 const baseline=()=>({rev:client.events.length,stream:client.stream});
 function open(m){err("");M({...m,base:baseline(),tag:crypto.randomUUID()});}
 function go(n){M(null);setPage(n);if(n!=="History")setSel("");if(location.hash!=="#"+n.toLowerCase())location.hash=n.toLowerCase();window.scrollTo(0,0);}
 async function save(kind,data,reason,base=null,next=null){
 if(lock.current)return false;B(true);lock.current=true;err("");try{const out=await client.submit({id:crypto.randomUUID(),kind,data,reason},base);if(next)open({kind:next});else M(null);
 if(["rule","profile"].includes(kind))SK(v=>v+1);msg(out==="pending"?"Clock action saved on this device. Database confirmation is pending.":kind==="approve"?"Timesheet approved and archived.":"Saved to your private records.");return true;}
 catch(e){err(e.message);msg(e.message);return false;}finally{B(false);lock.current=false;}}
 useEffect(()=>{const media=window.matchMedia("(prefers-color-scheme: dark)"),apply=()=>document.documentElement.dataset.appearance=p?.appearance==="system"?(media.matches?"dark":"light"):p?.appearance||"light";apply();media.addEventListener("change",apply);return()=>media.removeEventListener("change",apply);},[p?.appearance]);
 const actions=Object.fromEntries(["night","correct","choose","note","travel"].map(k=>[k,()=>open({kind:k,day:working})]));
 actions.clock=()=>{if(a)save("finish",{session:a.id,when:new Date().toISOString()},"Finished work");else if(td.list?.length)open({kind:"additional",day});else save("start",{day,when:new Date().toISOString(),zone:z,site:p.selected},"Started work");};actions.day=d=>open({kind:"day",day:d});actions.timesheet=()=>go("Timesheet");
 const showWeek=d=>{W(d);go("Timesheet");};
 const deck=page==="Dashboard"?<Dashboard now={now} zone={z} status={st} activeStart={a?.start} site={a?.site?.name||s.sites[p?.selected]?.name} today={{...td,title:working===day?"Today":"Working day",label:working?fmt(working,{day:"numeric",month:"short"}):""}} week={{...wk,target:ready&&w?rates(s,w).weekly*60:null,label:w?fmt(w,{day:"numeric",month:"short"})+" – "+fmt(add(w,6),{day:"numeric",month:"short"}):""}} days={w?days(w).map(d=>({day:d,claim:ready?total(s,d,now).claim:null,current:d===day})):[]} actions={actions} disabled={!ready||busy||!!client.conflict}/>:!ready||!day?<section className="cw-box"><h2>Private working records</h2><p>{client.error||"Connecting to your private database…"}</p></section>:
 page==="Timesheet"?<Timesheet week={chosen} setWeek={W} form={form(s,chosen)} issues={issues(s,chosen)} archives={archives(s,chosen)} revision={s.revisions[chosen]?.number??(archives(s,chosen).length?null:1)} base={baseline()} onMileage={(value,b)=>save("mileage",{value,week:chosen},"Confirmed vehicle mileage",b)} onApprove={()=>save("approve",{week:chosen},"Approved weekly timesheet",baseline())} onDay={actions.day} onCorrect={d=>open({kind:"correct",day:d})} onSettings={()=>go("Settings")} busy={busy} notify={msg}/>:
 page==="History"?<History s={s} events={client.events} day={day} zone={z} open={open} siteStart={sel} showWeek={showWeek}/>:page==="Sites"?<Directory s={s} open={open} history={id=>{setSel(id);go("History");}}/>:<Settings key={settingsKey} s={s} day={day} client={client} save={save} notify={msg} busy={busy} test={test}/>;
 return <Shell page={page} go={go} name={p?.name} employer={p?.employer} sync={syn} onSync={()=>open({kind:"sync"})} dateLabel={day?fmt(day,{weekday:"long",day:"numeric",month:"long",year:"numeric"}):null}>
 {test&&<div className="cw-alert">Isolated test records · <a href="/">Return to employment records</a></div>}
 {(!ready&&client.error||ready&&(!client.online||client.queue.length||!client.disk||client.conflict))?<div className="cw-alert" role="status">{client.conflict||(!client.disk?"Offline storage is unavailable in this browser.":client.error||"Clock actions are awaiting database confirmation.")} {!ready?<a target="_top" href={"/signin-with-chatgpt?return_to="+encodeURIComponent(test?"/?test=1":"/")}>Sign in</a>:null} <Button onClick={()=>open({kind:"sync"})}>Review status</Button></div>:null}
 {a&&Date.parse(now)-Date.parse(a.start)>16*3600000&&<div className="cw-alert">Shift open since {wall(a.start,a.zone).replace("T"," ").slice(0,16)}. Check for a missed clock-out. <Button onClick={()=>open({kind:"correct",session:a,day:a.day})}>Correct hours</Button></div>}
 {deck}
 {modal?.kind==="sync"?<Modal title="Synchronisation" close={()=>M(null)} error={error}><strong>{syn}</strong><p>{client.error||"Only acknowledged database writes are shown as synced."}</p>{client.conflict&&<p>{client.conflict}</p>}{client.queue.map(q=><p key={q.id}>{q.command.kind} · {q.command.data.when} UTC</p>)}{!!client.queue.length&&<Button onClick={()=>download(JSON.stringify(client.queue,null,2),"CLOCKWORK_pending_actions.json","application/json")}>Export pending actions</Button>}{client.conflict&&[false,true].map(discard=><Button key={String(discard)} onClick={()=>{if(window.confirm(discard?"Discard the first queued clock action and audit the decision?":"Retry the original timestamps against current records?"))client.resolve(discard).catch(e=>err(e.message));}}>{discard?"Discard first action":"Retry original times"}</Button>)}<Button onClick={()=>client.refresh()}>Check connection</Button></Modal>:modal&&ready?<Edit key={modal.tag} modal={modal} s={s} events={client.events} day={day} zone={z} close={()=>M(null)} open={open} submit={(k,d,r,n)=>save(k,d,r,modal.base,n)} busy={busy} error={error}/>:null}
 {message&&<div className="cw-toast" role="status">{message}<button aria-label="Dismiss message" onClick={()=>msg("")}>×</button></div>}</Shell>;
}
