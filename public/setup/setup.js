import {$,request,post,put,enter,msg,error} from '/site-utility.js';
let profileVersion=0,profile=null,studio=null;
function fill(p){for(const k of ['branchName','term','activityStart','activityEnd','analysisStart','goal','vision'])if($('#'+k))$('#'+k).value=p[k]??'';}
function snapshot(){return Object.fromEntries(['branchName','term','activityStart','activityEnd','analysisStart','goal','vision'].map(k=>[k,k==='goal'?Number($('#'+k).value):$('#'+k).value]));}
let diagOk=false;
async function diagnostics(){try{const r=await request('/api/branch/diagnostics');diagOk=r.passed;$('#diagnostics').replaceChildren(...r.checks.map(x=>{const li=document.createElement('li');li.textContent=(x.pass?'✅ ':'❌ ')+x.label+'：'+x.detail;return li}));checks();}catch(e){diagOk=false;error(e)}}
function checks(){if(!profile)return;const items=[['支部名・活動期・活動期間',!!(profile.branchName&&profile.term&&profile.activityStart&&profile.activityEnd)],['累計目標・Vision',!!(profile.goal>0&&profile.vision)],['AI分析開始日',!!profile.analysisStart],['承認済みの公開デザイン',!!studio?.published]];
 $('#checklist').replaceChildren(...items.map(([label,yes])=>{const li=document.createElement('li');li.textContent=(yes?'✅ ':'⬜ ')+label;return li}));$('#start').disabled=items.some(x=>!x[1])||profile.started||!diagOk;
 if(profile.started){$('#start').textContent='運用開始済み';msg('すでに運用開始済みです。公開ホームへ移動できます。');}}
async function load(){const p=await request('/api/branch');profile=p.data;profileVersion=p.version;studio=await request('/api/studio');fill(profile);$('#gate').classList.add('nw-hidden');$('#profileCard').classList.remove('nw-hidden');$('#checkCard').classList.remove('nw-hidden');checks();await diagnostics();}
$('#login').onclick=async()=>{try{await enter();await load();msg('認証しました。支部情報を設定してください。')}catch(e){error(e)}};
$('#saveProfile').onclick=async()=>{try{const result=await put('/api/branch',{version:profileVersion,profile:snapshot()});profile=result.data;profileVersion=result.version;await diagnostics();msg('支部情報を保存しました。Visionデザインの選択へ進めます。')}catch(e){error(e)}};
$('#checkAgain').onclick=()=>diagnostics();
$('#start').onclick=async()=>{if(!confirm('すべて確認済みですか？この支部のWe蓮説の運用を開始します。'))return;try{await post('/api/branch/start',{});location.href='/';}catch(e){error(e)}};
// If the session was already authenticated, studio still requires a previously granted role.
load().catch(()=>{});

// Non-sensitive defaults only. No auto-save or auto-start.
$('#applyPreset').onclick=async()=>{
 try{
  const r=await fetch('/setup/initial-preset.json',{cache:'no-store'});
  if(!r.ok)throw new Error('共通設定を取得できません');
  const preset=await r.json();
  for(const k of ['term','activityStart','activityEnd','analysisStart','goal']){const el=$('#'+k);if(el)el.value=preset[k]??'';}
  msg('参考設定を入力しました。支部名・目標・日付・Visionを確認して保存してください。学生データは含まれません。');
 }catch(e){error(e)}
};
