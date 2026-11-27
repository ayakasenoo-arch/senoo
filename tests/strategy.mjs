import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const code=fs.readFileSync(new URL('../src/worker.js',import.meta.url),'utf8').replace(/^import [^\n]*\n/gm, '').replace('export default {','const worker = {');
const ctx=vm.createContext({TextEncoder,Date,console});
vm.runInContext(code+`\n globalThis.test={normalizeKpis,enrichReport,applyVerifiedFacts,currentTokyoWeek};`,ctx);
const t=ctx.test, row={name:'架電',approaches:20,responses:8,invites:2,nextTarget:4};
assert.equal(t.normalizeKpis([row])[0].invites,2);assert.throws(()=>t.normalizeKpis([row,row]));assert.throws(()=>t.normalizeKpis([{...row,invites:-1}]));
const f={week:t.currentTokyoWeek(),goal:6,actual:2,targetGap:4,achievementRate:33.3,linearProjection:3.5,remainingFullCalendarDays:3,requiredPerRemainingFullDay:1.33,linkedCount:0,unmatched:2,weeklyHistory:[],totalStudents:0,stages:{},legacyStages:0,nextGoal:4};
const a=t.applyVerifiedFacts({hypotheses:[],recommended_actions:[]},f);t.enrichReport(a,f,{kpis:[row]},[]);assert.match(a.weekly_report,/2.5名不足/);assert.match(a.recovery.join(),/40件/);assert.match(a.kpi_review.join(),/10.0%/);assert.match(a.weekly_report,/合計：4名/);
for(const goal of [null,2,0]){const x={...f,goal,targetGap:goal===null?null:goal-2};const a=t.applyVerifiedFacts({hypotheses:[],recommended_actions:[]},x);t.enrichReport(a,x,{kpis:[]},[]);assert.ok(a.recovery.length);assert.match(a.kpi_review.join(),/未記録/);}
console.log('Strategy tests passed');
