'use client';
import React, {useEffect, useId, useRef, useState} from 'react';
import {renderTimesheetPdf} from './timesheet-pdf.mjs';
import {archivedPdf, claimSum, dayShort, entryLines, filename, fullDate, mondayOf, onDate, pairedSessions, reviewIssues, weekRange} from './timesheet-review.mjs';
import './timesheet.css';

const DAY_NAMES = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const SHEET_HEADERS = ['Day','Date','Start time','Finish time','Total hours','Less Travel','Total claimed','Night away','Site details'];
const SHEET_FIELDS = ['day','date','start','finish','gross','travel','claimed','night','sites'];
const iconPaths = {
  prev:'m14 6-6 6 6 6', next:'m10 6 6 6-6 6', calendar:'M4 8h16M7 3v4m10-4v4M5 5h14a1 1 0 0 1 1 1v14H4V6a1 1 0 0 1 1-1Z',
  doc:'M6 3h8l4 4v14H6Z M14 3v5h4 M9 12h6m-6 4h6', down:'M12 3v11m-5-5 5 5 5-5M4 16v4h16v-4',
  tick:'m4 12 5 5L20 6', close:'m6 6 12 12M18 6 6 18', stack:'M4 7h16v13H4z M3 3h18v4H3z M9 11h6',
};
function Icon({name}) {return <svg aria-hidden="true" className="cwt-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]}/></svg>;}
function Button({children,className='',...props}) {return <button type="button" className={`cwt-btn ${className}`} {...props}>{children}</button>;}
function PdfDialog({title,children,onClose,wide=false}) {
  const ref=useRef(null); const id=useId();
  useEffect(()=>{const el=ref.current;if (el?.showModal){el.showModal(); return ()=>{if(el.open)el.close();};} if(el) el.open=true;},[]);
  return <dialog ref={ref} aria-labelledby={id} className={`cwt-dialog ${wide?'cwt-dialog-wide':''}`} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="cwt-dialog-body"><div className="cwt-dialog-head"><h2 id={id}>{title}</h2><Button className="cwt-iconbtn" onClick={onClose} aria-label="Close dialogue"><Icon name="close"/></Button></div>{children}</div>
  </dialog>;
}
function prettyPeriod(value) {const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);return m?`${m[3]}/${m[2]}/${m[1]}`:value;}
function Paper({form}) {
  return <div className="cwt-paper-scroll" role="region" aria-label="Employer form layout" tabIndex="0"><div className="cwt-paper">
    <div className="cwt-paper-meta">{[['Name',form.name],['Vehicle Reg',form.vehicleReg],['Vehicle Mileage',form.mileage],['Period from',`${prettyPeriod(form.periodFrom)}    to ${prettyPeriod(form.periodTo)}`]].map(([label,value])=><div key={label}><span>{label}</span><span>{value}</span></div>)}</div>
    <table className="cwt-paper-grid"><colgroup>{[55,58,87,91,76,73,86,75,171].map((size,i)=><col key={i} style={{width:`${size/772*100}%`}}/>)}</colgroup><thead><tr>{SHEET_HEADERS.map(h=><th key={h}>{h}</th>)}</tr></thead>
      <tbody>{form.rows.map((row,i)=><tr key={i}>{SHEET_FIELDS.map(field=><td key={field}>{entryLines(row[field]).join('\n')}</td>)}</tr>)}</tbody></table>
  </div></div>;
}
function FilePreview({preview,onClose,onApprove}) {
  const [native,setNative]=useState(false);
  useEffect(()=>()=>URL.revokeObjectURL(preview.url),[preview.url]);
  return <PdfDialog title={preview.archived?'Archived timesheet':'Timesheet preview'} onClose={onClose} wide>
    <div className="cwt-preview-tools"><span>{weekRange(preview.week)} · {preview.archived?'Approved':'Unapproved preview'} · v{preview.number}</span>
      <div><Button onClick={()=>setNative(v=>!v)}>{native?'View form layout':'View actual PDF'}</Button><a className="cwt-btn cwt-primary" href={preview.url} download={preview.filename}><Icon name="down"/> Download PDF</a>{onApprove&&<Button onClick={onApprove}>Approve this version</Button>}</div></div>
    {native?<><iframe className="cwt-reader" src={preview.url} title="Actual generated A4 landscape timesheet"/><a className="cwt-textbtn" href={preview.url} target="_blank" rel="noopener noreferrer">Open PDF in its own tab</a></>:<Paper form={preview.form}/>}
  </PdfDialog>;
}
function startDownload(bytes,name) {
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const a=document.createElement('a'); a.href=url; a.download=name; document.body.append(a);
  try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
}
function PrintableCells({row,isoDay,index,onDay}) {
  const pairs=pairedSessions(row); const sites=entryLines(row.sites).filter(Boolean); const night=row.night===true?'Yes':row.night===false?'No':(row.night || '—');
  return <tr onClick={()=>onDay(isoDay)}>
    <th scope="row" className="cwt-day"><button type="button" onClick={e=>{e.stopPropagation();onDay(isoDay);}} aria-label={`Review ${DAY_NAMES[index]} ${fullDate(isoDay)}`}><strong>{DAY_NAMES[index]}</strong><small>{dayShort(isoDay)}</small></button></th>
    <td className="cwt-sessions">{pairs.length?pairs.map(([a,b],i)=><span key={i}>{a || 'Start missing'} <i>–</i> {b || 'Finish missing'}</span>):<span className="cwt-faint">No sessions</span>}</td>
    <td className="cwt-gross" data-label="Gross">{row.gross || '—'}</td><td className="cwt-travel" data-label="Less travel">{row.travel || '—'}</td><td className="cwt-claim" data-label="Claimable">{row.claimed || '—'}</td>
    <td className="cwt-night" data-label="Night away">{night}</td><td className="cwt-site" data-label="Site">{sites.length?sites.join(' · '):'—'}</td>
  </tr>;
}

export default function Timesheet({week,setWeek,form,issues=[],archives=[],revision,onMileage,onApprove,onDay,onCorrect,onSettings,busy=false,notify,base}) {
  const [mileage,setMileage]=useState(String(form?.mileage??'')); const [working,setWorking]=useState(false);
  const [error,setError]=useState(''); const [preview,setPreview]=useState(null); const [confirmation,setConfirmation]=useState(null);
  const mileageInput=useRef(null); const editBase=useRef(null); const [seen,setSeen]=useState(null); const mileageId=useId(); const weekId=useId();
  const key=JSON.stringify([week,revision,form,issues]); const validWeek=Boolean(week&&mondayOf(week)===week);
  const existing=(Array.isArray(archives)?archives:[]).filter(a=>a?.week===week).slice().sort((a,b)=>b.number-a.number);
  const pending=busy||working; const dirty=mileage!==String(form?.mileage??'');
  const problems=reviewIssues(issues); const critical=problems.filter(i=>i.critical);
  const version=Number.isSafeInteger(revision)&&revision>0?revision:null;
  const latest=existing[0]; const available=validWeek && Array.isArray(form?.rows) && form.rows.length===7;
  useEffect(()=>{if(!editBase.current)setMileage(String(form?.mileage??''));},[week,form?.mileage]);
  useEffect(()=>{editBase.current=null;setMileage(String(form?.mileage??''));setConfirmation(null);setPreview(null);setError('');setSeen(null);},[week]);
  function report(err){const message=err?.message || 'The operation could not be completed.';setError(message);if(notify)notify(message);}
  function changeWeek(value){const monday=mondayOf(value);if(!monday||monday===week)return;if(dirty&&!window.confirm('Discard the unsaved mileage and change reporting week?'))return;setWeek(monday);}
  async function guarded(action){if(pending)return;setWorking(true);setError('');try{await action();}catch(err){report(err);}finally{setWorking(false);}}
  function showPreview(archive){try{
    setError('');const data=archive?.form??form;const num=archive?.number??version??1;const archiveWeek=archive?.week??week;
    const name=filename(data.name,archiveWeek,num,!archive);const bytes=archive?archivedPdf(archive.pdf):renderTimesheetPdf(data);
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));setPreview({form:data,week:archiveWeek,number:num,filename:name,url,archived:Boolean(archive)});
    if(!archive)setSeen(key);
  }catch(err){report(err);}}
  function saveArchive(archive){try{setError('');startDownload(archivedPdf(archive.pdf),filename(archive.form.name,archive.week,archive.number));}catch(err){report(err);}}
  function reviewApproval(){try{
    if(pending||dirty||critical.length||!version)return;
    // Re-render the exact candidate before allowing approval, including capacity and glyph checks.
    if(seen!==key){showPreview(null);return;}
    renderTimesheetPdf(form);setError('');setConfirmation({key,version});
  }catch(err){report(err);}}
  async function approve(){if(!confirmation||confirmation.key!==key||pending||dirty||critical.length||version!==confirmation.version)return;
    await guarded(async()=>{renderTimesheetPdf(form);const result=await onApprove();if(result!==false)setConfirmation(null);});}
  return <section className="cwt-root" aria-label="Timesheet">
    <div className="cwt-mast"><div className="cwt-weeknav" aria-label="Select reporting week">
      <Button className="cwt-iconbtn" aria-label="Previous reporting week" disabled={!validWeek||pending} onClick={()=>changeWeek(onDate(week,-7))}><Icon name="prev"/></Button>
      <label className="cwt-weekpicker" htmlFor={weekId}><Icon name="calendar"/><span>{validWeek?weekRange(week):'Choose week'}</span><input id={weekId} type="date" aria-label="Choose a date in the reporting week" value={validWeek?week:''} disabled={pending} onChange={e=>changeWeek(e.target.value)}/></label>
      <Button className="cwt-iconbtn" aria-label="Next reporting week" disabled={!validWeek||pending} onClick={()=>changeWeek(onDate(week,7))}><Icon name="next"/></Button></div></div>
    {error&&<div className="cwt-alert" role="alert">{error}</div>}
    {!available?<p role="status" className="cwt-panel">Waiting for working records for this reporting week.</p>:<>
      <div className="cwt-stats"><div><span>Claimable hours</span><strong>{claimSum(form.rows)}</strong></div><div><span>Working sessions</span><strong>{form.rows.reduce((n,r)=>n+pairedSessions(r).length,0)}</strong></div><div><span>Nights away</span><strong>{form.rows.filter(r=>r.night==='Yes'||r.night===true).length}</strong></div></div>
      {problems.length>0&&<div className="cwt-issues" aria-label="Items to review"><h2>{critical.length?'Action required before approval':'Review notes'}</h2><ul>{problems.map((item,i)=><li key={i}><div>{item.text}</div>{item.date?<Button onClick={()=>onCorrect(item.date)}>Correct hours</Button>:/mileage/i.test(item.text)?<Button onClick={()=>mileageInput.current?.focus()}>Enter mileage</Button>:/vehicle|registration/i.test(item.text)?<Button onClick={()=>onSettings()}>Vehicle settings</Button>:null}</li>)}</ul></div>}
      <div className="cwt-layout"><div className="cwt-panel cwt-records"><div className="cwt-panel-head"><h2>Working records</h2><Button className="cwt-textbtn" onClick={()=>onCorrect(week)}>Correct hours</Button></div>
        <div className="cwt-table-scroll"><table className="cwt-review-table"><thead><tr>{['Working day','Sessions','Gross','Travel','Claimable','Night away','Site'].map(label=><th key={label} scope="col">{label}</th>)}</tr></thead><tbody>{form.rows.map((row,i)=><PrintableCells key={i} row={row} isoDay={onDate(week,i)} index={i} onDay={onDay}/>)}</tbody></table></div></div>
        <aside className="cwt-panel cwt-actions"><div className="cwt-panel-head"><h2>Weekly return</h2><span className="cwt-state">{version===null&&latest?'Approved':version>1?`Revision ${version}`:'Draft'}</span></div>
          <dl className="cwt-meta"><div><dt>Employee</dt><dd>{form.name||'Enter in Settings'}</dd></div><div><dt>Vehicle registration</dt><dd>{form.vehicleReg||'Unconfirmed'} <button type="button" className="cwt-inlinelink" onClick={()=>onSettings()}>Settings</button></dd></div></dl>
          <label className="cwt-label" htmlFor={mileageId}>Vehicle mileage</label><div className="cwt-mileage"><input ref={mileageInput} id={mileageId} value={mileage} inputMode="decimal" autoComplete="off" maxLength={48} placeholder="Enter mileage" disabled={pending} onChange={e=>{editBase.current ||= base;setMileage(e.target.value);}}/><Button disabled={!dirty||pending} onClick={()=>guarded(async()=>{if(await onMileage(mileage.trim(),editBase.current)!==false)editBase.current=null;})}>Save</Button></div>
          <div className="cwt-stack"><Button disabled={pending||dirty} onClick={()=>showPreview(!version&&latest?latest:null)}><Icon name="doc"/> Preview timesheet</Button>
          {version?<Button className="cwt-primary" disabled={pending||dirty||critical.length>0} onClick={reviewApproval}><Icon name="tick"/>{version>1?'Approve revision':'Approve timesheet'}</Button>:latest?<Button className="cwt-primary" onClick={()=>saveArchive(latest)}><Icon name="down"/> Download approved PDF</Button>:null}</div>
          {dirty&&<p className="cwt-help">Save the mileage to update the preview.</p>}</aside></div>
      <section className="cwt-panel cwt-archive"><div className="cwt-panel-head"><h2>Approved versions</h2><Icon name="stack"/></div>{existing.length?<ul>{existing.map(archive=><li key={`${archive.week}-${archive.number}`}><div><strong>{archive.number===1?'Original timesheet':`Revision ${String(archive.number).padStart(2,'0')}`}</strong><small>{weekRange(archive.week)}</small></div><div><Button onClick={()=>showPreview(archive)}>Preview</Button><Button aria-label={`Download approved version ${archive.number}`} onClick={()=>saveArchive(archive)}><Icon name="down"/> PDF</Button></div></li>)}</ul>:<p>This week has no approved timesheet.</p>}</section>
    </>}
    {preview&&<FilePreview key={preview.url} preview={preview} onClose={()=>setPreview(null)} onApprove={(!preview.archived&&version&&!critical.length&&!dirty&&!pending&&seen===key)?()=>{setPreview(null);reviewApproval();}:null}/>}
    {confirmation&&<PdfDialog title={confirmation.version>1?'Approve this revision?':'Approve this timesheet?'} onClose={()=>{if(!pending)setConfirmation(null);}}>
      <p>Archive version {confirmation.version} for <strong>{weekRange(week)}</strong>. The saved PDF will keep these working records, registration and mileage.</p>
      <dl className="cwt-confirm-meta"><div><dt>Claimable hours</dt><dd>{claimSum(form.rows)}</dd></div><div><dt>Registration</dt><dd>{form.vehicleReg||'—'}</dd></div><div><dt>Vehicle mileage</dt><dd>{form.mileage||'—'}</dd></div></dl>
      {confirmation.key!==key&&<p role="alert" className="cwt-alert">The records changed. Close this dialogue and review the updated week.</p>}
      {error&&<p role="alert" className="cwt-alert">{error}</p>}
      <div className="cwt-confirm-actions"><Button disabled={pending} onClick={()=>{setConfirmation(null);showPreview(null);}}>Preview PDF</Button><Button className="cwt-primary" disabled={pending||dirty||critical.length>0||confirmation.key!==key} onClick={approve}>{pending?'Saving…':'Confirm and archive'}</Button></div>
    </PdfDialog>}
  </section>;
}
