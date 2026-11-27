import assert from 'node:assert/strict';
import {handleNationwide,validateTheme,validateProfile,candidateFromVision,importDesign,profileComplete,branchPublic,isoWeek} from '../src/nationwide.js';
class Db{
 constructor(){this.settings=new Map();this.access=new Set();this.draft=null;this.history=[];this.published=[];this.proposals=[];this.assets=new Map();this.limits=new Map();this.serial=0;}
 prepare(sql){const db=this;let args=[];return {bind(...v){args=v;return this},async first(){
  if(sql.includes('SELECT value,version FROM branch_settings'))return db.settings.get(args[0])||null;
  if(sql.includes('SELECT token_hash FROM studio_access'))return db.access.has(args[0])?{token_hash:args[0]}:null;
  if(sql.includes('SELECT value,version FROM studio_draft'))return db.draft;
  if(sql.includes('SELECT old_value FROM studio_history'))return db.history.at(-1)||null;
  if(sql.includes('SELECT value FROM studio_published WHERE id'))return db.published.find(x=>x.id===args[0])||null;
  if(sql.includes('SELECT id FROM design_assets'))return db.assets.has(args[0])?{id:args[0]}:null;
  if(sql.includes('SELECT count(*) AS n FROM design_assets'))return {n:db.assets.size};
  if(sql.includes('SELECT mime,bytes FROM design_assets'))return db.assets.get(args[0])||null;
  if(sql.includes('SELECT hits,until FROM login_limits'))return db.limits.get(args[0])||null;
  return null;
 },async all(){
  if(sql.includes('FROM sqlite_master'))return {results:['app_state','sessions','login_limits','students','student_invitation_events','student_invitation_settings','student_audit','weekly_strategy','branch_settings','studio_access','studio_draft','studio_history','studio_published','design_assets','closed_week_ledger','studio_proposal_sets'].map(name=>({name}))};
  if(sql.includes('FROM studio_history'))return {results:[...db.history].reverse().slice(0,30)};
  if(sql.includes('FROM studio_published'))return {results:[...db.published].reverse().slice(0,30)};
  if(sql.includes('FROM studio_proposal_sets'))return {results:[...db.proposals].reverse().slice(0,30)};
  if(sql.includes('FROM design_assets'))return {results:[...db.assets.entries()].map(([id,x])=>({id,...x}))};
  return {results:[]};
 },async run(){
  if(sql.includes("INSERT INTO branch_settings(key,value,version) VALUES('published_theme'")){const old=db.settings.get('published_theme');if(old&&old.version!==args[1])return {meta:{changes:0}};db.settings.set('published_theme',{value:args[0],version:old?old.version+1:1});return {meta:{changes:1}}}
  if(sql.startsWith('INSERT INTO branch_settings(key,value,version)')){const key=args[0],existing=db.settings.get(key);if(existing&&existing.version!==args[2])return {meta:{changes:0}};db.settings.set(key,{value:args[1],version:existing?existing.version+1:1});return {meta:{changes:1}}}
  if(sql.includes('UPDATE branch_settings SET value=')){const row=db.settings.get('profile');if(row?.version!==args[1])return {meta:{changes:0}};db.settings.set('profile',{value:args[0],version:row.version+1});return {meta:{changes:1}}}
  if(sql.includes('INSERT OR REPLACE INTO studio_access')){db.access.add(args[0]);return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO studio_draft')){if(db.draft&&db.draft.version!==args[3])return {meta:{changes:0}};db.draft={value:args[0],version:(db.draft?.version||0)+1};return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO studio_history')){db.history.push({id:++db.serial,actor:args[0],kind:args[1],old_value:args[2],new_value:args[3],created_at:args[4]});return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO studio_published')){db.published.push({id:++db.serial,actor:args[0],value:args[1],created_at:args[2]});return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO studio_proposal_sets')){db.proposals.push({id:++db.serial,actor:args[0],source:args[1],value:args[2],created_at:args[3]});return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO login_limits')){db.limits.set(args[0],{hits:args[1],until:args[2]});return {meta:{changes:1}}}
  if(sql.includes('DELETE FROM login_limits')){db.limits.delete(args[0]);return {meta:{changes:1}}}
  if(sql.includes('DELETE FROM studio_history')){db.history=db.history.slice(-100);return {meta:{changes:1}}}
  if(sql.includes('INSERT INTO design_assets')){db.assets.set(args[0],{mime:args[1],bytes:new Uint8Array(args[2]),created_at:args[3]});return {meta:{changes:1}}}
  if(sql.includes('DELETE FROM design_assets WHERE id=')){db.assets.delete(args[0]);return {meta:{changes:1}}}
  if(sql.includes('DELETE FROM design_assets WHERE id NOT IN')){for(const k of [...db.assets.keys()])if(!args.includes(k))db.assets.delete(k);return {meta:{changes:1}}}
  if(sql.includes('DELETE FROM design_assets')){db.assets.clear();return {meta:{changes:1}}}
  return {meta:{changes:1}};
 }};}
}
const db=new Db();const env={DB:db,AI:{run:async()=>({response:'invalid'})},ASSETS:{fetch:async()=>new Response('ok')},ADMIN_PASSWORD:'admin-password-long',SESSION_SECRET:'TH8-cz4P-Sq9Mv0-Hs72Fr5-Wj69Dm2P9',DESIGN_APPROVAL_PASSWORD:'designer-password-long'};
let admin=false;const h={session:async()=>admin?{actor:'責任者'}:null,cookieToken:()=> 'token',sha256:async s=>'hash-'+s,sameOrigin:r=>r.headers.get('origin')==='https://branch.example',sameSecret:async(a,b)=>a===b};
async function call(path,method='GET',body,opts={}){const headers={'origin':'https://branch.example',...(body?{'content-type':'application/json'}:{}),...(opts.headers||{})};const req=new Request('https://branch.example'+path,{method,headers,body:body===undefined?undefined:(typeof body==='string'?body:JSON.stringify(body))});const rsp=await handleNationwide(req,env,h);if(!rsp)throw Error('Route missing: '+path);if(opts.raw)return rsp;return {status:rsp.status,...await rsp.json()}}
const a=candidateFromVision('星がつながる未来','試験支部');assert.equal(a.length,3);assert.equal(new Set(a.map(x=>x.siteName)).size,3);
assert.equal(isoWeek('2026-11-25'),'2026-11-19');assert.equal(profileComplete({branchName:'',vision:''}),false);
assert.throws(()=>validateTheme({siteName:'x',primary:'red'}));assert.throws(()=>importDesign({format:'bad',proposals:a}));
assert.equal((await call('/api/public')).ready,false);
assert.equal((await call('/api/branch')).status,401);admin=true;
assert.equal((await call('/api/studio')).status,403);assert.equal((await call('/api/studio/unlock','POST',{password:'wrong'})).status,403);
assert.equal((await call('/api/studio/unlock','POST',{password:'designer-password-long'})).unlocked,true);
const profile={branchName:'試験支部',term:'2027年春期',vision:'星がつながる未来',activityStart:'2026-11-25',activityEnd:'2027-04-01',goal:30};
const saved=await call('/api/branch','PUT',{version:0,profile});assert.equal(saved.data.analysisStart,'2026-11-19');assert.equal(saved.version,1);
assert.equal((await call('/api/branch/start','POST',{})).status,400);
const generated=await call('/api/studio/proposals','POST',{});assert.equal(generated.proposals.length,3);
assert.equal((await call('/api/studio/import','POST',{version:0,config:{format:'we-vision-v1',proposals:a}})).proposals.length,3);
let d=await call('/api/studio','PUT',{version:0,theme:generated.proposals[0]});assert.equal(d.version,1);
assert.equal((await call('/api/studio','PUT',{version:0,theme:generated.proposals[1]})).status,409);
assert.equal((await call('/api/studio/publish','POST',{version:1,confirm:false})).status,400);
let published=await call('/api/studio/publish','POST',{version:1,confirm:true});assert.equal(published.version,1);
assert.equal((await call('/api/public')).ready,false);
assert.equal((await call('/api/branch/start','POST',{})).started,true);
const ready=await call('/api/public');assert.equal(ready.ready,true);assert.equal(ready.branchName,'試験支部');assert.equal(ready.goal,30);assert.equal(ready.theme.siteName,generated.proposals[0].siteName);
d=await call('/api/studio','PUT',{version:1,theme:generated.proposals[1]});assert.equal(d.version,2);
const restored=await call('/api/studio/restore','POST',{version:2,id:db.published[0].id});assert.equal(restored.draft.siteName,generated.proposals[0].siteName);
const archive=await call('/api/studio');assert.equal(archive.versions.length,1);assert.ok(archive.proposalSets.length>=2);
const wrongOrigin=new Request('https://branch.example/api/studio',{method:'PUT',headers:{origin:'https://evil.example'},body:JSON.stringify({version:3,theme:generated.proposals[0]})});assert.equal((await handleNationwide(wrongOrigin,env,h)).status,403);
const byteImage=new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,0]);const imgReq=new Request('https://branch.example/api/studio/assets',{method:'POST',headers:{origin:'https://branch.example','content-type':'image/png'},body:byteImage});const imgRsp=await handleNationwide(imgReq,env,h);assert.equal(imgRsp.status,200);
const img=await imgRsp.json();admin=false;const publicImg=await call('/api/assets/'+img.id,'GET',undefined,{raw:true});admin=true;assert.equal(publicImg.status,404); // unapproved image is private
const draftWithImage={...restored.draft,backgroundAssetId:img.id};d=await call('/api/studio','PUT',{version:restored.version,theme:draftWithImage});assert.equal(d.version,4);
assert.equal((await call('/api/studio/publish','POST',{version:4,confirm:true})).version,2);
const publishedImage=await call('/api/assets/'+img.id,'GET',undefined,{raw:true});assert.equal(publishedImage.status,200);assert.equal(publishedImage.headers.get('content-type'),'image/png');
const validation=validateProfile({analysisStart:'2026-11-25'},{activityStart:'2026-11-25',activityEnd:'2026-12-03',goal:10,branchName:'a',term:'b',vision:'c',started:false});assert.equal(validation.analysisStart,'2026-11-19');
assert.deepEqual(Object.keys(branchPublic({started:false},null)).includes('vision'),false);
// ChatGPT-assisted actions must be role gated, previewed, and explicitly approved.
const opsCtx=await call('/api/chatgpt/context');assert.equal(opsCtx.format,'we-rensetsu-chatgpt-ops-v1');assert.equal('students' in opsCtx,false);assert.equal('ADMIN_PASSWORD' in opsCtx,false);
const opsPlan={format:'we-rensetsu-chatgpt-ops-v1',action:'update-branch',changes:{goal:47},note:'累計目標を更新'};
const opsPreview=await call('/api/chatgpt/preview','POST',{plan:opsPlan});assert.equal(opsPreview.pending,true);assert.equal(opsPreview.preview.after.goal,47);assert.equal((await call('/api/branch')).data.goal,30);
assert.equal((await call('/api/chatgpt/apply','POST',{plan:opsPlan,version:opsPreview.version})).status,400);
assert.equal((await call('/api/branch')).data.goal,30);
assert.equal((await call('/api/chatgpt/apply','POST',{plan:opsPlan,version:opsPreview.version,confirm:true})).applied,true);
assert.equal((await call('/api/branch')).data.goal,47);
assert.equal((await call('/api/chatgpt/apply','POST',{plan:opsPlan,version:opsPreview.version,confirm:true})).status,409);
const currentTheme=(await call('/api/studio')).draft;const publishedTheme=(await call('/api/public')).theme.siteName;
const themePlan={format:'we-rensetsu-chatgpt-ops-v1',action:'update-theme-draft',changes:{siteName:'新しい星の旅'}};
const themePreview=await call('/api/chatgpt/preview','POST',{plan:themePlan});assert.equal(themePreview.preview.after.siteName,'新しい星の旅');
assert.equal((await call('/api/chatgpt/apply','POST',{plan:themePlan,version:themePreview.version,confirm:true})).draft.siteName,'新しい星の旅');
assert.equal((await call('/api/public')).theme.siteName,publishedTheme); // Never auto-publish
await assert.rejects(()=>call('/api/chatgpt/preview','POST',{plan:{...themePlan,changes:{student_id:'personal'}}}));
admin=false;assert.equal((await call('/api/chatgpt/context')).status,401);admin=true;
console.log('Nationwide APIs: setup, roles, 3 proposals, import, optimistic draft, publish, restore, private image, free-read public config: PASS');
