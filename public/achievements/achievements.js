import {$,request,post,put,enter,msg,error} from '/site-utility.js';
let raw=null,branch=null,visible=12,ordered=[],currentId=null,canManage=false,currentSignature='';
const count=(m,w)=>Number(raw.pondInvites?.[m.id]?.[w]||0);
const total=m=>Object.values(raw.pondInvites?.[m.id]||{}).reduce((a,b)=>a+Number(b||0),0);
const autoTotal=m=>Object.values(raw.autoInvites?.[m.id]||{}).reduce((a,b)=>a+Number(b||0),0);
const stage=m=>Math.min(5,Math.floor(Math.min(total(m),5)));
const find=id=>raw.data.members.find(m=>m.id===id);
function order(){const s=$('#search').value.trim().toLocaleLowerCase();const all=raw.data.members.filter(m=>(m.active!==false||$('#showHidden').checked)&&m.name.toLocaleLowerCase().includes(s));
 const mode=$('#sort').value;
 all.sort((a,b)=>mode==='name'?a.name.localeCompare(b.name,'ja'):mode==='asc'?total(a)-total(b):mode==='stage'?stage(b)-stage(a):total(b)-total(a));ordered=all;currentSignature=ordered.map(m=>m.id+':'+total(m)).join('|');drawCards();}
function node(tag,txt,cls){const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(cls)el.className=cls;return el;}
function drawCards(){const target=$('#cards');target.replaceChildren();const steps=branch?.theme?.stageNames||[];for(const m of ordered.slice(0,visible)){
 const card=node('button',undefined,'nw-member-card');card.type='button';card.append(node('div',branch?.theme?.symbol||'🌱','emoji'),node('b',m.name),node('small',`${total(m)}人｜${steps[Math.max(0,stage(m)*2-1)]||`第${stage(m)}段階`}`),node('small',m.active===false?'活動終了':'活動中'));
 card.onclick=()=>showDetail(m.id);target.append(card)}$('#more').disabled=visible>=ordered.length;$('#more').hidden=visible>=ordered.length;}
function showDetail(id){const m=find(id);if(!m)return;currentId=id;$('#details').classList.remove('nw-hidden');$('#detailName').textContent=m.name;
 const week=Object.keys(raw.pondInvites?.[m.id]||{}).sort().at(-1)||'';const current=week?count(m,week):0;
 const stageNow=stage(m);const next=Math.max(0,5-total(m));const body=$('#detailInfo');body.replaceChildren();body.append(node('p',`今週：${current}人 ／ 累計：${total(m)}人 ／ 全計上：${autoTotal(m)}人`),node('p',`成長ステージ：${stageNow} / 5｜次の段階まであと${Math.max(0,stageNow>=5?0:1)}人｜個人目標まであと${next}人`));
 const weeks=raw.pondInvites?.[m.id]||{};for(const w of Object.keys(weeks).sort().reverse().slice(0,10))body.append(node('p',`${w} 週：${weeks[w]}人`,'nw-subtle'));
 $('#toggleHidden').hidden=!canManage;$('#toggleHidden').textContent=m.active===false?'支部員を復元する':'活動終了・非表示にする';$('#details').scrollIntoView({behavior:'smooth'});}
async function load(initial=false){const [b,p]=await Promise.all([request('/api/state'),request('/api/public')]);if(initial)branch=p;const before=currentSignature;raw=b;$('#summary').textContent=`累計 ${Object.values(b.studentWeekTotals||{}).reduce((a,n)=>a+Number(n||0),0)}人 ／ 目標${p.goal}人`;
 if(!initial&&before&&before!==raw.data.members.filter(m=>m.active!==false||$('#showHidden').checked).map(m=>m.id+':'+total(m)).join('|')){$('#orderNotice').classList.remove('nw-hidden');return;}
 $('#gate').classList.add('nw-hidden');$('#achievements').classList.remove('nw-hidden');order();if(currentId)showDetail(currentId);}
$('#login').onclick=async()=>{try{await enter();await load(true);try{await request('/api/studio');canManage=true}catch{canManage=false}msg('認証しました。')}catch(e){error(e)}};
for(const field of ['search','sort','showHidden'])$('#'+field).addEventListener('input',()=>{visible=12;order()});
$('#more').onclick=()=>{visible+=12;drawCards()};$('#reorder').onclick=()=>{$('#orderNotice').classList.add('nw-hidden');order()};$('#close').onclick=()=>$('#details').classList.add('nw-hidden');
$('#toggleHidden').onclick=async()=>{if(!canManage)return;const m=find(currentId);if(!m)return;if(!confirm(`${m.name}さんを${m.active===false?'復元':'活動終了・非表示に変更'}します。実績や学生の情報は削除しません。`))return;try{
 const next=structuredClone(raw.data);const target=next.members.find(x=>x.id===currentId);target.active=m.active===false;
 await put('/api/state',{revision:raw.revision,state:next});await load();msg('支部員の状態を更新しました。')}catch(e){error(e)}};
load(true).then(async()=>{try{await request('/api/studio');canManage=true}catch{canManage=false}}).catch(()=>{});
setInterval(()=>{if(!document.hidden&&raw)load().catch(()=>{})},60000);
