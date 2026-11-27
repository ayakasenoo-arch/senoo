import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../src/worker.js', import.meta.url),'utf8').replace(/^import [^\n]*\n/gm, '').replace('export default {','const worker = {');
const context=vm.createContext({TextEncoder,Date,console,Intl});
vm.runInContext(code+'\n globalThis.test={invitationRollup,eligibleForPond,invitationWeek,isEmailInvitationSource,weekCount};',context);
const t=context.test;
const oldWeek='2026-11-12', currentWeek='2026-11-19';
// 16 last week, 6 this week, old handwritten amounts remain 16 and 6 in app_state
// but MUST NOT be combined with the student rollup.
const rows=[];
for(let i=0;i<16;i++)rows.push({student_id:`old-${i}`,member_id:i%2===0?'staff-a':'staff-b',counted_week:i<8?oldWeek:'',application_date:'2026-11-18',source:i%4===0?'メール一斉送信':'口コミ'});
for(let i=0;i<6;i++)rows.push({student_id:`new-${i}`,member_id:'staff-a',counted_week:currentWeek,application_date:'2026-11-21',source:i<2?'個別メール':'架電'});
// duplicate by student id cannot count again, even if source included twice
rows.push({...rows[0]});
const r=t.invitationRollup(rows);
assert.equal(r.studentWeekTotals[oldWeek],16);
assert.equal(r.studentWeekTotals[currentWeek],6);
assert.equal(Object.values(r.studentWeekTotals).reduce((a,b)=>a+b,0),22);
assert.equal(r.autoInvites['staff-a'][oldWeek],8);
assert.equal(r.autoInvites['staff-a'][currentWeek],6);
assert.equal(r.pondInvites['staff-a'][oldWeek],4);
assert.equal(r.pondInvites['staff-b'][oldWeek],8);
assert.equal(r.pondInvites['staff-a'][currentWeek],4);
assert.equal( Object.values(r.pondInvites).flatMap(x=>Object.values(x)).reduce((a,b)=>a+b,0),16);
assert.equal(t.isEmailInvitationSource('個別メール'),true);
assert.equal(t.isEmailInvitationSource('メール一斉送信'),true);
assert.equal(t.eligibleForPond('口コミ'),true);
assert.equal(t.eligibleForPond(''),false);
assert.equal(t.invitationWeek('2026-11-18'),oldWeek);
assert.equal(t.invitationWeek('2026-11-19'),currentWeek);
const extra=t.invitationRollup([{student_id:'unassigned',member_id:'',application_date:'2026-11-19',source:'SNS'}]);
assert.equal(extra.studentWeekTotals[currentWeek],1);
assert.equal(extra.unattributedWeeks[currentWeek],1);
console.log('Student-only counts, historical manual records, weekly grouping and pond-email exclusions: PASS');
