import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../src/worker.js',import.meta.url),'utf8').replace(/^import [^\n]*\n/gm, '').replace('export default {','const worker = {');
const context=vm.createContext({TextEncoder,Date,console,Intl});
vm.runInContext(code+'\nglobalThis.t={invitationRollup,reconcileHistoricWeeks,invitationWeek,eligibleForPond};',context);
const {invitationRollup,reconcileHistoricWeeks,invitationWeek}=context.t;
const hist=['2026-10-22','2026-10-29','2026-11-05','2026-11-12'];
// Stored original history must not be recalculated from November 1 bulk import.
const state={members:[
 {id:'A',name:'a',weekly:{'2026-10-22':2,'2026-10-29':2,'2026-11-05':1,'2026-11-12':4,'2026-11-19':3}},
 {id:'B',name:'b',weekly:{'2026-10-22':1,'2026-10-29':2,'2026-11-05':0,'2026-11-12':4,'2026-11-19':3}}
]};
const students=[];
for(let i=0;i<16;i++)students.push({student_id:`bulk-${i}`,member_id:i<9?'A':'B',application_date:'2026-11-01',counted_week:'',source:i<5?'メール一斉送信':'口コミ'});
for(let i=0;i<6;i++)students.push({student_id:`new-${i}`,member_id:i<3?'A':'B',application_date:'2026-11-20',counted_week:'2026-11-19',source:i<2?'個別メール':'架電'});
students.push({...students[0]}); // deliberate duplicated student id
const raw=invitationRollup(students);
assert.equal(raw.studentWeekTotals['2026-10-29'],16); // exact reason old release is unsafe for historic weekly
const out=reconcileHistoricWeeks(state,raw);
assert.deepEqual(hist.map(w=>out.studentWeekTotals[w]),[3,4,1,8]);
assert.equal(out.studentWeekTotals['2026-11-19'],6);
assert.equal(Object.values(out.studentWeekTotals).reduce((a,n)=>a+n,0),22);
assert.equal(out.autoInvites.A['2026-10-22'],2);
assert.equal(out.autoInvites.A['2026-11-12'],4);
assert.equal(out.autoInvites.B['2026-11-05'],0);
assert.equal(out.autoInvites.A['2026-11-19'],3);
assert.equal(out.autoInvites.B['2026-11-19'],3);
assert.equal(out.sourcesByWeek['2026-10-29']['未設定'],4);
assert.equal(out.sourcesByWeek['2026-10-29']['メール一斉送信']||0,0);
assert.equal(out.sourcesByWeek['2026-11-19']['個別メール'],2);
assert.equal(out.sourcesByWeek['2026-11-19']['架電'],4);
assert.equal(out.pondInvites.A['2026-10-29'],4); // historical CRM still drives pond, excluding 5 emails
assert.equal(out.pondInvites.B['2026-10-29'],7);
assert.equal(out.pondInvites.A['2026-11-19'],1);
assert.equal(out.pondInvites.B['2026-11-19'],3);
const counts={...out.studentWeekTotals};
reconcileHistoricWeeks(state,raw); // must not mutate original weekly series
assert.deepEqual(Object.fromEntries(Object.entries(out.studentWeekTotals)),counts);
assert.equal(out.aggregationMode,'historic-weekly-plus-student-current');
assert.equal(out.cutoverWeek,'2026-11-19');
assert.equal(invitationWeek('2026-11-18'),'2026-11-12');
assert.equal(invitationWeek('2026-11-19'),'2026-11-19');
console.log('Historical weekly retention 3/4/1/8, current 6, cumulative 22, personal pond excludes email: PASS');
