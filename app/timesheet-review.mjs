const DAY = 86400000;
const dateFmt = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', timeZone:'UTC'});
const fullFmt = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});
const weekEndFmt = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
const iso = value => new Date(value).toISOString().slice(0,10);

export function dateStamp(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const stamp = Date.parse(`${value}T12:00:00Z`);
  return Number.isFinite(stamp) && iso(stamp) === value ? stamp : NaN;
}
export function mondayOf(value) {
  const stamp = dateStamp(value);
  if (!Number.isFinite(stamp)) return null;
  return iso(stamp - ((new Date(stamp).getUTCDay() + 6) % 7) * DAY);
}
export function onDate(week, offset) { return iso(dateStamp(week) + offset * DAY); }
export function fullDate(value) { return fullFmt.format(dateStamp(value)); }
export function dayShort(value) { return dateFmt.format(dateStamp(value)); }
export function weekRange(week) { return `${dayShort(week)} – ${weekEndFmt.format(dateStamp(onDate(week,6)))}`; }
export function filename(name, week, number, preview = false) {
  const cleanName = String(name || '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'');
  if (!cleanName || mondayOf(week) !== week || !Number.isSafeInteger(number) || number < 1) throw new Error('Check the employee name, reporting week and version before downloading this document.');
  return `Kentlincs_Timesheet_${cleanName}_${week}${number > 1 ? `_Rev${String(number).padStart(2,'0')}`:''}${preview?'_Preview':''}.pdf`;
}
export function archivedPdf(encoded) {
  if (typeof encoded !== 'string' || !encoded) throw new Error('The archived PDF is unavailable. Keep the archive and check your backup.');
  let binary;
  try { binary = atob(encoded); } catch { throw new Error('The archived PDF could not be decoded. Check your backup.'); }
  if (!binary.startsWith('%PDF-') || !binary.slice(-100).includes('%%EOF')) throw new Error('The archived PDF is incomplete. Check your backup.');
  return Uint8Array.from(binary, character => character.charCodeAt(0));
}
export function entryLines(value) {
  return (Array.isArray(value) ? value : [value]).flatMap(item=>String(item ?? '').replace(/\r/g,'').split('\n'));
}
export function pairedSessions(row) {
  const starts=entryLines(row.start), finishes=entryLines(row.finish);
  return Array.from({length:Math.max(starts.length, finishes.length)},(_,i)=>[starts[i] || '',finishes[i] || '']).filter(([a,b])=>a||b);
}
export function claimSum(rows) {
  let total = 0;
  for (const row of rows) {
    if (!row.claimed) continue;
    const match = /^(\d+):([0-5]\d)$/.exec(row.claimed);
    if (!match) return '—';
    total += Number(match[1]) * 60 + Number(match[2]);
  }
  return `${String(Math.floor(total / 60)).padStart(2,'0')}:${String(total % 60).padStart(2,'0')}`;
}
export function reviewIssues(issues) {
  return (Array.isArray(issues) ? issues : []).map(issue => {
    if (typeof issue === 'string') {
      const date = /^(\d{2})\/(\d{2})\/(\d{4}) · /.exec(issue);
      const dateKey = date ? [date[3], date[2], date[1]].join('-') : null;
      return {text: issue, critical: true, date: Number.isFinite(dateStamp(dateKey)) ? dateKey : null};
    }
    return {
    text: String(issue?.message ?? issue?.text ?? issue?.reason ?? 'Check this working record.'),
    critical: issue?.critical ?? !['warning','info','note'].includes(issue?.severity),
    date: [issue?.date,issue?.day,issue?.workDate].find(v=>Number.isFinite(dateStamp(v))) ?? null,
    };
  });
}
