import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {renderTimesheetPdf} from '../app/timesheet-pdf.mjs';
import {archivedPdf,claimSum,dateStamp,filename,mondayOf,onDate,pairedSessions,reviewIssues,weekRange} from '../app/timesheet-review.mjs';
const library=path.resolve(process.argv[2]||'node_modules'); if(!library) throw new Error('Supply the path to installed React, React DOM and esbuild node_modules.');
const require=createRequire(path.resolve(library,'..','package.json'));
const {build}=require('esbuild');const React=require('react');const {renderToStaticMarkup}=require('react-dom/server');
const dir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../app');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'clockwork-sheet-ui-'));
const week='2026-12-07';const form={name:'Test Employee',vehicleReg:'TEST 123',mileage:'12345',periodFrom:week,periodTo:'2026-12-13',rows:Array.from({length:7},(_,i)=>({day:['Mon','Tue','Wed','Thurs','Fri','Sat','Sun'][i],date:`${7+i}/12`}))};
Object.assign(form.rows[0],{start:['06:00','18:00'],finish:['10:00','02:00 (+1 day)'],gross:'12:00',travel:'01:00',claimed:'11:00',night:'Yes',sites:['QA One','QA Two']});
Object.assign(form.rows[1],{start:'18:00',finish:'06:00 (+1 day)',gross:'12:00',travel:'01:00',claimed:'11:00',night:'No',sites:'QA Three'});
const reports=[];function check(label,fn){fn();reports.push(label);}
try {
 const result=await build({entryPoints:[path.join(dir,'Timesheet.jsx')],platform:'node',format:'cjs',bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},external:['react','react/jsx-runtime'],nodePaths:[library],logLevel:'silent'});
 const out={exports:{}};new Function('require','module','exports',result.outputFiles[0].text)(require,out,out.exports); const Timesheet=out.exports.default;
 const css=await build({entryPoints:[path.join(dir,'timesheet.css')],bundle:true,write:false,logLevel:'silent'});assert.equal(css.warnings.length,0);assert(css.outputFiles[0].text.includes('@media (max-width: 740px)'));
 reports.push('JSX bundles for Node, scoped CSS parses with no build warnings and has mobile rules');
 check('day assignment and reporting navigation handle leap days, BST start, year boundary and invalid dates',()=>{assert.equal(mondayOf('2027-01-01'),'2026-12-28');assert.equal(mondayOf('2028-02-29'),'2028-02-28');assert.equal(onDate('2026-03-23',6),'2026-03-29');assert.equal(mondayOf('2026-03-29'),'2026-03-23');assert(Number.isNaN(dateStamp('2026-02-30')));assert.match(weekRange(week),/7 Dec – 13 Dec 2026/);});
 check('split and incomplete times remain separate pairs, and HH:MM totals remain integer-minute based',()=>{assert.equal(claimSum(form.rows),'22:00');assert.deepEqual(pairedSessions(form.rows[0]),[['06:00','10:00'],['18:00','02:00 (+1 day)']]);assert.deepEqual(pairedSessions({start:['','16:00'],finish:['04:00','']}),[['','04:00'],['16:00','']]);assert.equal(claimSum([{claimed:'03:58'},{claimed:'01:07'}]),'05:05');assert.equal(claimSum([{claimed:'4.75'}]),'—');});
 const pdf=renderTimesheetPdf(form);const base64=Buffer.from(pdf).toString('base64');const arch={number:1,week,form:structuredClone(form),pdf:base64};
 check('archive bytes round-trip unchanged, invalid archives fail and renamed live form cannot change archived bytes or filename',()=>{assert.deepEqual(archivedPdf(base64),pdf);assert.throws(()=>archivedPdf('broken'),/PDF/);assert.throws(()=>archivedPdf(Buffer.from('%PDF-bad').toString('base64')),/incomplete/);const clone=structuredClone(form);clone.name='Changed';assert.equal(filename(arch.form.name,week,1),'Kentlincs_Timesheet_Test_Employee_2026-12-07.pdf');assert.match(filename(clone.name,week,2),/_Rev02\.pdf$/);assert.match(filename(clone.name,week,2,true),/_Rev02_Preview\.pdf$/);assert.deepEqual(archivedPdf(arch.pdf),pdf);});
 const props={week,setWeek(){},form,issues:[],archives:[],revision:1,onMileage(){},onApprove(){},onDay(){},onCorrect(){},onSettings(){},notify(){}};
 const ui=x=>renderToStaticMarkup(React.createElement(Timesheet,{...props,...x}));
 check('seven accessible review buttons, split sessions, controls, standard registration, gross and claimable values render',()=>{let html=ui({});assert.equal((html.match(/aria-label="Review /g)||[]).length,7);assert(html.includes('02:00 (+1 day)'));assert(html.includes('22:00'));assert(html.includes('Vehicle mileage'));assert(html.includes('Preview timesheet'));assert(html.includes('Approve timesheet'));assert(!html.includes('Download approved PDF'));});
 check('critical issue prevents approval; dated issues route corrections, vehicle issues route Settings, informational issues do not block',()=>{const html=ui({issues:[{message:'Finish missing',date:week},'Vehicle registration needs confirmation']});assert.match(html,/disabled=""[^>]*><svg[^]*?Approve timesheet/);assert.match(html,/Action required before approval/);assert.match(html,/Vehicle settings/);assert.deepEqual(reviewIssues([{message:'Checked',severity:'info'}]),[{text:'Checked',critical:false,date:null}]);});
 check('missing mileage links to the odometer and dated model errors identify the affected day',()=>{
   const html=ui({issues:['Enter vehicle mileage.','09/12/2026 · site unassigned.']});
   assert(html.includes('Enter mileage'));assert(!html.includes('Vehicle settings'));
   assert.equal(reviewIssues(['09/12/2026 · site unassigned.'])[0].date,'2026-12-09');
 });
 check('archived week exposes its stored version and independent PDF action; revised candidate uses a new revision',()=>{const html=ui({archives:[arch,{...arch,week:'2026-11-30'}],revision:null});assert(html.includes('Download approved PDF'));assert.equal((html.match(/Original timesheet/g)||[]).length,1);assert(!html.includes('Approve timesheet'));const modified=ui({archives:[arch],revision:2});assert(modified.includes('Approve revision'));assert(modified.includes('Original timesheet'));});
 check('unavailable data stays pending rather than presenting false zero records',()=>{const html=ui({form:null});assert(html.includes('Waiting for working records'));assert(!html.includes('Approve timesheet'));});
 console.log(reports.map((t,i)=>`${i+1}. PASS ${t}`).join('\n'));
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
