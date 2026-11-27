import assert from 'node:assert/strict';
import worker from '../src/worker.js';
function site(name, goal, label){
 const data={branchName:name,term:'2027春',goal,vision:'テストVision',analysisStart:'2026-11-19',started:true};
 const theme={siteName:label,symbol:'🌱',primary:'#324d42',accent:'#abcdef',background:'#eeeeee'};
 const map=new Map([['profile',{value:JSON.stringify(data),version:1}],['published_theme',{value:JSON.stringify(theme),version:1}]]);
 return {DB:{prepare(sql){let bound=[];return {bind(...args){bound=args;return this},async first(){if(sql.includes('FROM branch_settings'))return map.get(bound[0])||null;throw Error('Unexpected query');}}}}};
}
const a=site('A支部',21,'Aのサイト');const b=site('B支部',55,'Bのサイト');
async function publicView(env){const r=await worker.fetch(new Request('https://branch.example/api/public'),env);assert.equal(r.status,200);return r.json()}
const ap=await publicView(a),bp=await publicView(b);
assert.equal(ap.branchName,'A支部');assert.equal(bp.branchName,'B支部');
assert.equal(ap.goal,21);assert.equal(bp.goal,55);
assert.equal(ap.theme.siteName,'Aのサイト');assert.equal(bp.theme.siteName,'Bのサイト');
assert.ok(!JSON.stringify(ap).includes('Bのサイト'));assert.ok(!JSON.stringify(bp).includes('Aのサイト'));
console.log('支部間データ分離: 2つの独立したDB環境で公開設定が混在しない: PASS');
