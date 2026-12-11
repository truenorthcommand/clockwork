"use client";
import React from 'react';
import ClockFace from './ClockFace';
import './dashboard.css';

const shapes = {
  Dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></>,
  Timesheet: <><rect x="5" y="5" width="14" height="16" rx="1.5"/><path d="M9 5V3h6v2M9 10h6m-6 4h6"/></>,
  History: <><path d="M4 10a8.5 8.5 0 1 1 .7 6M2.5 5v5h5"/><path d="M12 7v5l3 1.7"/></>,
  Sites: <><path d="M19 10c0 5-7 11-7 11s-7-6-7-11a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/></>,
  Settings: <><path d="M9 4.6 9.7 3h4.6l.7 1.6 2 1.1 1.9-.1 2.2 3.9-1 1.4v2.2l1 1.5-2.2 3.8-1.9-.1-2 1.2-.7 1.5H9.7L9 19.5l-1.9-1.2-1.9.1L3 14.6l1-1.5v-2.2l-1-1.4 2.2-3.9 1.9.1Z"/><circle cx="12" cy="12" r="2.8"/></>,
  lock: <><rect x="5.5" y="10.2" width="13" height="10.2" rx="1.5"/><path d="M8.4 10V7.6a3.6 3.6 0 0 1 7.2 0V10"/></>,
  panel: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></>,
  next: <path d="m9 6 6 6-6 6"/>,
  cloud: <><path d="M6.2 17.8a4.7 4.7 0 0 1-.7-9.3 6.7 6.7 0 0 1 12.9.8 4.3 4.3 0 0 1-.5 8.5Z"/><path d="m9.4 13.3 1.8 1.8 3.6-3.8"/></>,
  pending: <><path d="M6.1 17.8a4.7 4.7 0 0 1-.6-9.3 6.7 6.7 0 0 1 12.9.8 4.3 4.3 0 0 1-.5 8.5Z"/><path d="M12 10.6v2.8m0 1.8v.1"/></>,
  stopwatch: <><path d="M9 2.8h6m-3 0v2.5m5.4 1.2L19 5"/><circle cx="12" cy="13.4" r="7.4"/><path d="M12 9v4.7l2.8 1.5"/></>,
  clock: <><circle cx="12" cy="12" r="8.6"/><path d="M12 6.7v5.7l3.7 2"/></>,
  pencil: <><path d="m4.2 15.9 10.9-11a2 2 0 0 1 2.8 0l1.3 1.3a2 2 0 0 1 0 2.8L8.3 20l-5.2 1 1.1-5.1Z"/><path d="m13.4 6.8 4 4M13 21h8"/></>,
  moon: <path d="M20.6 15.3a8.9 8.9 0 0 1-11.8-12A9.1 9.1 0 1 0 20.6 15.3Z"/>,
  notes: <><path d="M5 4h13a1 1 0 0 1 1 1v15H5Z"/><path d="M8.5 4v16m3-11h4m-4 4h4"/></>,
  calendar: <><rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M7.5 3v4M16.5 3v4M3.5 10.3h17m-12.2 4.4h.5m3.2 0h.5m3.2 0h.5"/></>,
  sliders: <><path d="M3.5 8h5m3.5 0h8.5m-17 8H13m3.5 0h4"/><circle cx="10.2" cy="8" r="1.8"/><circle cx="14.8" cy="16" r="1.8"/></>,
  play: <path d="m7.2 4.7 11.2 7.2-11.2 7.3Z" fill="currentColor"/>, stop: <rect x="6.5" y="6.5" width="11" height="11" rx=".7" fill="currentColor"/>,
};
function Icon({name,size=20}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shapes[name]}</svg>;
}
const sections=['Dashboard','Timesheet','History','Sites','Settings'];
const captions={Dashboard:'Clock in. Clock out. Everything else taken care of.',Timesheet:'Review and prepare your weekly Kentlincs timesheet.',History:'Working records, earnings and amendments.',Sites:'Your work locations and the hours recorded at each site.',Settings:'Employment terms, vehicle details and data recovery.'};
const labelFor=(v,fallback)=>typeof v==='string'?v:v?.label||v?.text||v?.status||fallback;
function initials(name){return String(name||'').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'CW';}
export function Shell({page='Dashboard',go,name,employer,sync,onSync,children,dateLabel}){
  const current=sections.find(s=>s.toLowerCase()===String(page).toLowerCase())||'Dashboard';
  const syncText=labelFor(sync,'Connecting'),ok=/^(synced|synchronised|synchronized|up to date|online)$/i.test(syncText);
  function menu(mobile){return <nav className={mobile?'cw-bottom':'cw-nav'} aria-label={mobile?'Mobile navigation':'Main navigation'}>{sections.map(s=><a key={s} href={'#'+s.toLowerCase()} aria-current={current===s?'page':undefined} onClick={e=>{if(go){e.preventDefault();go(s);}}}><Icon name={s} size={mobile?20:19}/><span>{s}</span>{!mobile&&current===s&&<i/>}</a>)}</nav>;}
  return <div className="cw-shell"><aside className="cw-rail"><div className="cw-brand"><img src="/clockwork-mark.svg" width="40" height="40" alt=""/><div><b>CLOCKWORK</b><small>CARBON &amp; CHAOS</small></div></div><div className="cw-rail-rule"/>{menu(false)}<div className="cw-rail-foot"><div className="cw-lock"><Icon name="lock" size={15}/>Owner-only workspace</div><div className="cw-identity"><span className="cw-avatar">{initials(name)}</span><div><strong>{name||'Private workspace'}</strong><small>{employer||'CLOCKWORK'}</small></div></div></div></aside>
    <main className="cw-main"><div className="cw-top"><div className="cw-crumb"><span className="cw-desktop-crumb"><Icon name="panel" size={16}/>Workspace</span><span className="cw-mobile-brand"><img src="/clockwork-mark.svg" width="21" height="21" alt=""/>CLOCKWORK</span><Icon name="next" size={13}/><b>{current}</b></div><div className="cw-top-right"><button type="button" className={'cw-sync '+(ok?'cw-synced':'')} onClick={onSync}><Icon name={ok?'cloud':'pending'} size={17}/>{syncText}</button><span className="cw-top-avatar" aria-label={name}>{initials(name)}</span></div></div>
    <div className="cw-content"><header className="cw-heading">{dateLabel&&<div className="cw-date"><i/>{dateLabel}</div>}<h1>{current}</h1><p>{captions[current]}</p></header>{children}</div></main>{menu(true)}</div>;
}
function duration(m){if(m==null||!Number.isFinite(Number(m)))return '––:––';const n=Math.max(0,Math.floor(Number(m)));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function clockParts(value,zone){if(value==null)return null;const dt=new Date(value);if(!Number.isFinite(+dt))return null;return Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',timeZoneName:'short',hourCycle:'h23'}).formatToParts(dt).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));}
function Heading({icon,children,aside}){return <div className="cw-panel-title"><span><Icon name={icon}/><h2>{children}</h2></span>{aside}</div>;}
const quick=[['correct','Correct hours','Amend a work session','pencil'],['night','Night away','Record an overnight stay','moon'],['choose','Select site','Set your work location','Sites'],['note','Daily note','Add a shift note','notes']];
export function Dashboard({now,zone='Europe/London',status,activeStart,site,today={},week={},days=[],actions={},disabled=false}){
  today=today||{};week=week||{};
  const current=clockParts(now,zone),start=clockParts(activeStart,zone),statusText=labelFor(status,activeStart?'Working':'Not working');
  const active=!!activeStart, completed=!active&&/complete|finished/i.test(statusText),attention=/attention|incomplete|conflict/i.test(statusText);
  const millis=active&&now!=null?+new Date(now)-+new Date(activeStart):0;
  const seconds=Number.isFinite(millis)?Math.max(0,Math.floor(millis/1000)):0;
  const siteName=typeof site==='string'?site:site?.name,showSite=siteName||'Select work site';
  const off=disabled||!actions.clock,target=Number(week.target)||0,claim=Number(week.claim)||0;
  const elapsed=(disabled&&activeStart==null?'––:––:––':duration(Math.floor(seconds/60))+':'+String(seconds%60).padStart(2,'0'));
  return <div className="cw-dash"><div className="cw-hero-row"><section className="cw-instrument" aria-label="Shift clock"><div className="cw-grid"/><div className="cw-instrument-head"><h2><Icon name="stopwatch" size={19}/>Shift clock</h2><span className={'cw-state '+(active?'cw-working':attention?'cw-attention':'')}><i/>{statusText}</span></div>
    <div className="cw-face-row"><div className="cw-digital"><span className="cw-clock-label"><i/>Local time {current?.timeZoneName&&<small>{current.timeZoneName}</small>}</span><div className="cw-digits" aria-label={'Local time '+(current?current.hour+':'+current.minute:'unavailable')}>{current?.hour||'––'}<b>:</b>{current?.minute||'––'}<small>:{current?.second||'––'}</small></div><button type="button" className="cw-site-btn" disabled={disabled||!actions.choose} onClick={actions.choose}><Icon name="Sites" size={16}/><span>{showSite}</span><Icon name="next" size={14}/></button></div><div className="cw-dial"><ClockFace hours={Number(current?.hour)||0} minutes={Number(current?.minute)||0} seconds={Number(current?.second)||0}/></div></div>
    <div className="cw-clock-bottom"><button type="button" className="cw-primary" disabled={off} onClick={actions.clock}><Icon name={active?'stop':'play'} size={18}/>{active?'Finish work':completed?'Start additional shift':'Start work'}</button><div className="cw-elapsed"><span><i className={active?'cw-live':''}/>{active?'Session elapsed':'Session timer'}</span><strong>{elapsed}</strong>{start&&<small>Started {start.hour}:{start.minute}</small>}</div></div></section>
    <section className="cw-card cw-today"><Heading icon="clock" aside={today.label?<small className="cw-day-tag">{today.label}</small>:null}>{today.title||'Today'}</Heading><div className="cw-today-inner"><div className="cw-major"><span>Claimable time</span><strong>{duration(today.claim)}</strong></div><div className="cw-stat"><span>Gross working time</span><strong>{duration(today.gross)}</strong></div><button type="button" className="cw-stat cw-stat-btn" disabled={disabled||!actions.travel} onClick={actions.travel}><span>Travel deduction <Icon name="sliders" size={14}/></span><strong>{duration(today.travel)}</strong></button><div className="cw-stat"><span>Night away</span><b>{today.night==null?'—':today.night?'Yes':'No'}</b></div></div></section></div>
    <section className="cw-quick"><h2>Quick actions</h2><div>{quick.map(([key,label,detail,icon])=><button key={key} type="button" onClick={actions[key]} disabled={disabled||!actions[key]}><span className="cw-quick-icon"><Icon name={icon} size={21}/></span><span className="cw-quick-name"><strong>{label}</strong><small>{detail}</small></span><span className="cw-quick-chevron"><Icon name="next" size={15}/></span></button>)}</div></section>
    <section className="cw-card cw-week"><Heading icon="calendar" aside={<button type="button" className="cw-sheet-link" onClick={actions.timesheet} disabled={!actions.timesheet}>View timesheet <Icon name="next" size={14}/></button>}>This week</Heading><div className="cw-week-content"><div className="cw-week-left">{week.label&&<span>{week.label}</span>}<div className="cw-week-value">{duration(week.claim)} <small>/ {duration(week.target)}</small></div><div className="cw-meter" role="meter" aria-label="Weekly claimable hours" aria-valuemin={0} aria-valuenow={claim} aria-valuemax={Math.max(1,claim,target)} aria-valuetext={duration(week.claim)+' of '+duration(week.target)}><i style={{width:Math.min(100,target?claim/target*100:0)+'%'}}/></div><small>Claimable hours this week</small></div><div className="cw-week-metrics"><div><span><Icon name="clock" size={16}/>Overtime estimate</span><strong>{duration(week.ot)}</strong></div><div><span><Icon name="moon" size={16}/>Nights away</span><strong>{week.nights==null?'––':String(week.nights).padStart(2,'0')}</strong></div></div></div>
    {!!days.length&&<div className="cw-strip">{days.map((d,i)=>{const key=d.day||i, dayNumber=typeof key==='string'&&/^\d{4}-\d\d-\d\d$/.test(key)?Number(key.slice(-2)):'';const label=d.label||['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i];return <button type="button" key={key} className={d.current?'cw-current':''} onClick={()=>actions.day?.(d.day)} disabled={disabled||!actions.day}><span>{label}{dayNumber&&!/\d/.test(label)?<em>{dayNumber}</em>:null}</span><b>{d.claim==null||d.claim===0?'—':duration(d.claim)}</b></button>;})}</div>}</section></div>;
}
export default Dashboard;
