"use client";
import {useEffect,useRef,useState} from "react";
import {choices,wall,fmt,hm,live,rule,total,makeEvent,project,detail,sessions} from "./model.mjs";
export function F({title,children}){return <label className="cw-field"><span>{title}</span>{children}</label>;}
export function Modal({title,close,children,error}){const ref=useRef();useEffect(()=>{ref.current.showModal();const prev=document.body.style.overflow;document.body.style.overflow="hidden";return()=>{document.body.style.overflow=prev;};},[]);
return <dialog className="cw-dialog" ref={ref} onCancel={e=>{e.preventDefault();close();}}><header><h2>{title}</h2><button aria-label="Close" onClick={close}>×</button></header><div className="cw-form">{children}{error&&<p role="alert" className="cw-alert">{error}</p>}</div></dialog>;}
export const Button=({children,...props})=><button type="button" className="cw-button" {...props}>{children}</button>;
export function Edit({modal:m,s,events,day,zone,close,open,submit,busy,error}){
 const old=m.session||{},site=m.site||{},kind=m.kind,d0=m.day||old.day||day;
 const [d,setD]=useState(d0),[from,setFrom]=useState(wall(old.start,old.zone||zone)),[to,setTo]=useState(wall(old.end,old.zone||zone)),[foldA,setFoldA]=useState(old.start||""),[foldB,setFoldB]=useState(old.end||"");
 const z=old.zone||rule(s,d||day).zone,info=detail(s,d),[siteId,setSite]=useState(old.id ? (old.site?.id || "") : (s.profile.main.selected || "")),[reason,setReason]=useState(""),[active,setActive]=useState(old.status==="open");
 const [v,V]=useState({night:detail(s,d0).night,note:kind==="site" ? site.note||"" : kind==="correct" ? old.note||"" : detail(s,d0).note,travel:detail(s,d0).travel??"",...site});
 const field=(k,val)=>V(o=>({...o,[k]:val})),sites=Object.values(s.sites).filter(x=>!x.archived||x.id===old.site?.id).sort((a,b)=>a.name.localeCompare(b.name));
 const [q,search]=useState("");
 function changeDate(next){if(!next)return;setD(next);if(["note","travel","night"].includes(kind)){const a=detail(s,next);V({...a,travel:a.travel??""});}}
 const dateInput=<F title="Working date"><input type="date" value={d} required onChange={e=>changeDate(e.target.value)}/></F>;
 const why=(required=true)=><F title={"Reason for amendment"+(required?"":" (optional)")}><input maxLength={480} required={required} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Reason for this change"/></F>;
 const siteSelect=<F title="Work site"><select value={siteId} onChange={e=>setSite(e.target.value)}><option value="">Site unassigned</option>{sites.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></F>;
 const titles={correct:"Correct hours",night:"Record night away",travel:"Adjust travel deduction",note:"Daily note",choose:"Select work site",site:"Site details",additional:"Start additional shift",day:"Working day",rollback:"Restore record version"};
 const wrap=children=><Modal title={titles[kind]} close={close} error={error}>{children}</Modal>;
 const btn=(label,action,disabled=false)=><Button disabled={busy||disabled} onClick={action}>{label}</Button>;
 if(kind==="correct"){
 const instant=(value,choice)=>{if(!value)return null;const opts=choices(value,z);if(opts.length===1)return opts[0];if(opts.includes(choice))return choice;throw Error(opts.length?"Choose the first or second occurrence of the repeated hour.":"This local time does not exist. Check the clock change.");};
 let data,preview,issue="",previous;try{data={id:old.id||null,day:d,zone:z,start:instant(from,foldA),end:instant(to,foldB),site:siteId||null,note:v.note||"",active};const next=Object.fromEntries(Object.entries(s).map(([k,x])=>[k,{...x}]));project([makeEvent(s,{kind,id:"form-preview",reason:"Correction preview",data},events)],next);preview=total(next,d);if(old.day&&old.day!==d)previous=total(next,old.day);}catch(e){issue=e.message;}
 const input=(label,value,set,choice,choose)=><div><F title={label}><input type="datetime-local" step=".001" value={value} onChange={e=>{set(e.target.value);choose("");}}/></F>{choices(value,z).length===2&&<F title="Repeated hour"><select value={choice} onChange={e=>choose(e.target.value)}><option value="">Choose occurrence</option>{choices(value,z).map((x,i)=><option key={x} value={x}>{i?"Second":"First"} · {x.slice(11,16)} UTC</option>)}</select></F>}</div>;
 return wrap(<>{dateInput}<F title="Session to correct"><select value={old.id||""} onChange={e=>open({kind:"correct",day:d,session:s.sessions[e.target.value]})}><option value="">Create missed session</option>{Object.values(s.sessions).filter(x=>x.day===d||x.id===old.id).map(x=><option value={x.id} key={x.id}>{wall(x.start,x.zone).slice(11,16)||"Missing start"} – {wall(x.end,x.zone).slice(11,16)||"Open"} · {x.status}</option>)}</select></F>
 {siteSelect}<div className="cw-two">{input("Actual start date and time",from,setFrom,foldA,setFoldA)}{input("Actual finish date and time",to,setTo,foldB,setFoldB)}</div><small>{z}{from&&to&&from.slice(0,10)!==to.slice(0,10)?" · Overnight session":""}</small>
 {from&&!to&&<label className="cw-check"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/>This shift is still running</label>}
 {(!from||!to)&&!active&&<p className="cw-hint">Missing timestamps will remain flagged for correction.</p>}{why()}<F title="Explanatory note (optional)"><textarea value={v.note||""} onChange={e=>field("note",e.target.value)}/></F>
 {preview&&<div className="cw-totals">{[["Gross",preview.gross],["Travel",preview.travel],["Claimable",preview.claim]].map(([k,n])=><div key={k}><small>{k}</small><b>{hm(n)}</b></div>)}</div>}
 {previous&&<p>Previous day after reassignment · {hm(previous.gross)} gross, {hm(previous.travel)} travel, {hm(previous.claim)} claimable.</p>}{issue&&<p className="cw-hint">{issue}</p>}
 {btn("Confirm correction",()=>submit(kind,data,reason),!reason.trim()||!!issue)}
 {old.id&&old.status!=="void"&&btn("Void session",()=>window.confirm("Void this session and preserve its audit history?")&&submit("void",{id:old.id},reason),!reason.trim())}</>);
 }
 if(["note","travel","night"].includes(kind)){
 const initialValue={night:false,travel:null,note:""}[kind];
 const previouslyChanged=events.some(e=>e.changes.some(c=>c.table==="days"&&c.key===d&&(c.before?.[kind]??initialValue)!==(c.after?.[kind]??initialValue)));
 const value=kind==="travel"?(v.travel===""?null:Number(v.travel)):v[kind];return wrap(<>{dateInput}
 {kind==="night"?<F title="Accommodation night"><select value={String(v.night)} onChange={e=>field("night",e.target.value==="true")}><option value="true">Yes</option><option value="false">No</option></select></F>:kind==="travel"?<F title={"Travel minutes · standard "+rule(s,d).travel}><input type="number" min="0" max="1440" placeholder="Use standard deduction" value={v.travel} onChange={e=>field("travel",e.target.value)}/></F>:<F title="Private daily note"><textarea maxLength={3000} value={v.note} onChange={e=>field("note",e.target.value)}/></F>}
 {why(previouslyChanged)}{btn("Confirm "+(kind==="night"?"night away":kind),()=>submit(kind,{day:d,value},reason.trim()||titles[kind]),value===info[kind]||(previouslyChanged&&!reason.trim()))}</>);
 }
 if(kind==="choose")return wrap(<><F title="Search work sites"><input value={q} onChange={e=>search(e.target.value)} placeholder="Site or town"/></F>{sites.filter(x=>(x.name+" "+x.town).toLowerCase().includes(q.toLowerCase())).map(x=><Button key={x.id} onClick={()=>{if(!live(s)||window.confirm("Apply this site to the active shift? Changing an assigned site starts a new segment."))submit("choose",{site:x.id,when:new Date().toISOString()},"Selected "+x.name);}}>{x.name} {x.town&&"· "+x.town}</Button>)}{!sites.length&&<p>No sites recorded yet.</p>}{btn("Add work site",()=>open({kind:"site",returnTo:"choose"}))}</>);
 if(kind==="site")return wrap(<>{[["name","Site name"],["town","Town"],["address","Address (optional)"],["note","Site notes (optional)"]].map(([k,l])=><F key={k} title={l}><input value={v[k]||""} onChange={e=>field(k,e.target.value)}/></F>)}{site.id&&<><label className="cw-check"><input type="checkbox" checked={!!v.archived} onChange={e=>field("archived",e.target.checked)}/>Archive site</label>{why()}</>}{btn(site.id?"Confirm site changes":"Add site",()=>submit(kind,{...v,id:site.id||null},reason||"Added work site",m.returnTo),!v.name?.trim()||(site.id&&!reason.trim()))}</>);
 if(kind==="additional")return wrap(<>{dateInput}<p>Combine this session with the selected working date. The daily travel deduction applies once.</p>{btn("Start shift now",()=>submit("start",{day:d,when:new Date().toISOString(),zone,site:s.profile.main.selected},"Started additional working session"))}</>);
 if(kind==="rollback")return wrap(<><p>{m.change.table} · {m.change.key} · version {m.version}</p><pre>{JSON.stringify(m.change[m.side],null,2)}</pre>{why()}{btn("Confirm rollback",()=>submit("rollback",{table:m.change.table,key:m.change.key,side:m.side,version:m.version},reason),!reason.trim())}</>);
 if(kind==="day"){const v=total(s,d);return wrap(<><h3>{fmt(d)}</h3><p>{hm(v.gross)} gross · {hm(v.travel)} travel · {hm(v.claim)} claimed</p>{v.list.map(x=><Button key={x.id} onClick={()=>open({kind:"correct",day:d,session:x})}>{wall(x.start,x.zone).slice(11,16)||"Missing start"} – {wall(x.end,x.zone).slice(11,16)||"Missing finish"} · {x.site?.name||"Site unassigned"}</Button>)}{v.note&&<p>{v.note}</p>}{["correct","night","travel","note",...(!live(s)?["additional"]:[])].map(k=><Button key={k} onClick={()=>open({kind:k,day:d})}>{titles[k]}</Button>)}</>);}
 return null;
}
