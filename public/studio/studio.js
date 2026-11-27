import {$,request,post,put,enter,msg,error,format} from '/site-utility.js';
let state=null,proposals=[],draft=null,draftVersion=0,saveQueue=Promise.resolve(),timer=null;
const fields=['siteName','concept','symbol','font','desktopPosition','mobilePosition'];
function current(){if(!draft)throw Error('最初にデザイン案を選んでください');return {...draft};}
function queueSave(){clearTimeout(timer);timer=setTimeout(()=>save().catch(error),550)}
async function save(){clearTimeout(timer);const desired=current();saveQueue=saveQueue.catch(()=>{}).then(async()=>{const r=await put('/api/studio',{version:draftVersion,theme:desired});draftVersion=r.version;state.draftVersion=r.version;state.draft=r.draft;$('#revision').textContent=`共有下書き 第${draftVersion}版｜自動保存済み`;return r;});return saveQueue;}
function opt(value,label){const e=document.createElement('option');e.value=value;e.textContent=label;return e}
function listChoices(){const palette=$('#palette'),stages=$('#stages');palette.replaceChildren();stages.replaceChildren();
 proposals.forEach((p,i)=>{palette.append(opt(String(i),`${i+1}案：${p.siteName} の配色`));stages.append(opt(String(i),`${i+1}案：${p.siteName} のステージ`));});}
function edit(d){draft=structuredClone(d);for(const key of fields)$('#'+key).value=draft[key]??'';
 const pi=proposals.findIndex(x=>x.primary===draft.primary&&x.accent===draft.accent&&x.background===draft.background);
 $('#palette').value=String(pi<0?0:pi);const si=proposals.findIndex(x=>JSON.stringify(x.stageNames)===JSON.stringify(draft.stageNames));$('#stages').value=String(si<0?0:si);
 $('#desktopValue').textContent=draft.desktopPosition+'%';$('#mobileValue').textContent=draft.mobilePosition+'%';drawPreview();}
function make(tag,cls,value){const el=document.createElement(tag);if(cls)el.className=cls;if(value!==undefined)el.textContent=String(value);return el}
function drawProposals(){const list=$('#proposals');list.replaceChildren();for(let i=0;i<proposals.length;i++){
 const p=proposals[i],card=make('article','nw-proposal');card.style.background=`linear-gradient(145deg,${p.background},white)`;card.style.borderColor=p.primary;
 const symbol=make('span','symbol',p.symbol),name=make('h3','',p.siteName),concept=make('p','',p.concept),btn=make('button','',`${i+1}案を下書きに採用`);
 name.style.color=p.primary;btn.style.background=p.primary;btn.onclick=()=>{edit(p);save().then(()=>{msg('採用したデザイン案を共有下書きに保存しました。');loadHistory()}).catch(error)};
 card.append(symbol,name,concept,btn);list.append(card);}}
function hexColor(c,back){return /^#[0-9a-f]{6}$/i.test(c||'')?c:back}
function drawPreview(){if(!draft)return;for(const [type,container] of [['desktop','#previewDesktop'],['mobile','#previewMobile']]){
 const box=$(container);box.replaceChildren();const h=make('div','preview-head');h.textContent=`${draft.symbol}  ${draft.siteName}　｜　${state?.profile?.branchName||'支部'}`;h.style.color=draft.primary;
 const hero=make('div','preview-hero');hero.style.background=`linear-gradient(135deg,${draft.background},${draft.accent}55)`;if(draft.backgroundAssetId){hero.style.backgroundImage=`linear-gradient(90deg,${draft.background}cc, transparent),url('/api/assets/${draft.backgroundAssetId}')`;hero.style.backgroundPosition=`${type==='mobile'?draft.mobilePosition:draft.desktopPosition}% center`;}
 const textBox=make('div','preview-copy');const title=make('h2','',draft.siteName);title.style.fontFamily=draft.font==='serif'?'"Yu Mincho",serif':'"Yu Gothic",sans-serif';title.style.color=draft.primary;
 textBox.append(title,make('p','',draft.concept));const mark=make('div','preview-icon',draft.symbol);hero.append(textBox,mark);
 const stats=make('div','preview-data');stats.append(make('div','','累計達成 12 / 30人'),make('div','','今週 3 / 5人'));
 stats.style.color=draft.primary;box.append(h,hero,stats);
 const suite=make('div','');suite.style.padding='15px';const panels=[['今週のKPI','実績 3 / 5名｜達成率60%'],['成長ステージ',`第4段階：${draft.stageNames[3]} ｜ 次：${draft.stageNames[4]}`],['学生管理（管理画面）','グループ未作成 2｜面談待ち 3'],['AI戦略分析（管理画面）','事実 → 仮説 → 施策別効果 → 次週の優先施策']];
 for(const [heading,desc] of panels){const panel=make('div','');panel.style.cssText='padding:11px;border-bottom:1px solid #ddd';panel.append(make('strong','',heading),make('p','nw-muted',desc));suite.append(panel)}
 box.append(suite);}}
async function refresh(){const s=await request('/api/studio');state=s;draftVersion=s.draftVersion;$('#visionLabel').textContent=`${s.profile.branchName||'支部未設定'}｜Vision：${(s.profile.vision||'初回設定画面で入力してください').slice(0,250)}`;
 $('#revision').textContent=`共有下書き 第${draftVersion}版`;if(s.draft)edit(s.draft);
 $('#gate').classList.add('nw-hidden');$('#studioApp').classList.remove('nw-hidden');showHistory(s);
}
function showHistory(s){const select=$('#pastProposal');select.replaceChildren(...(s.proposalSets||[]).map(v=>opt(String(v.id),`${format(v.created_at)}｜${v.source}`)));
 const list=$('#versions'),hist=$('#history');list.replaceChildren();hist.replaceChildren();for(const v of s.versions){const li=make('li','');const button=make('button','ghost','下書きへ復元');button.style.padding='5px 9px';button.dataset.version=v.id;button.onclick=async()=>{if(!confirm('公開履歴を下書きに読み戻します。現在のサイトにはまだ反映しません。'))return;try{const r=await post('/api/studio/restore',{id:v.id,version:draftVersion});draftVersion=r.version;state.draft=r.draft;edit(r.draft);await loadHistory();msg('公開履歴を下書きに復元しました。プレビュー確認後に承認してください。')}catch(e){error(e)}};li.append(document.createTextNode(`${format(v.created_at)}｜${v.actor}　`),button);list.append(li)}
 for(const v of s.history){hist.append(make('li','',`${format(v.created_at)}｜${v.actor}｜${v.kind}`))}
 if(!s.versions.length)list.append(make('li','nw-muted','公開履歴はまだありません'));if(!s.history.length)hist.append(make('li','nw-muted','変更履歴はまだありません'));}
async function loadHistory(){state=await request('/api/studio');showHistory(state);}
$('#loadProposal').onclick=()=>{const found=(state?.proposalSets||[]).find(x=>String(x.id)===$('#pastProposal').value);if(!found)return;proposals=found.proposals;listChoices();drawProposals();msg('過去の3案を表示しました。採用すると新しい共有下書きになります。')};
$('#login').onclick=async()=>{try{await enter();await refresh();msg('デザイン管理画面へログインしました。')}catch(e){error(e)}};
$('#generate').onclick=async()=>{try{$('#generate').disabled=true;const res=await post('/api/studio/proposals',{});proposals=res.proposals;listChoices();drawProposals();msg(`3案を作成しました：${res.source}。案を選んで共有下書きに保存してください。`);}catch(e){error(e)}finally{$('#generate').disabled=false}};
for(const key of fields){$('#'+key).addEventListener('input',()=>{if(!draft)return;draft[key]=['desktopPosition','mobilePosition'].includes(key)?Number($('#'+key).value):$('#'+key).value;$('#desktopValue').textContent=draft.desktopPosition+'%';$('#mobileValue').textContent=draft.mobilePosition+'%';drawPreview();queueSave()});}
$('#palette').onchange=()=>{if(!draft)return;const x=proposals[Number($('#palette').value)];if(!x)return;for(const k of ['primary','accent','background'])draft[k]=x[k];drawPreview();queueSave()};
$('#stages').onchange=()=>{if(!draft)return;const x=proposals[Number($('#stages').value)];if(!x)return;draft.stageNames=[...x.stageNames];drawPreview();queueSave()};
$('#save').onclick=async()=>{try{await save();await loadHistory();msg('共有下書きを保存しました。')}catch(e){error(e)}};
$('#undo').onclick=async()=>{try{await saveQueue;const r=await post('/api/studio/undo',{version:draftVersion});draftVersion=r.version;edit(r.draft);await loadHistory();msg('直前の編集を戻しました。')}catch(e){error(e)}};
$('#publish').onclick=async()=>{if(!confirm('パソコン・スマホのプレビューを確認しましたか？承認すると全員のサイトへ即時反映します。'))return;try{await save();const r=await post('/api/studio/publish',{version:draftVersion,confirm:true});await loadHistory();msg('公開しました。公開ホームで確認できます。')}catch(e){error(e)}};
$('#jsonImport').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>100000)throw Error('JSONファイルは100KB以下にしてください');const cfg=JSON.parse(await file.text());const r=await post('/api/studio/import',{version:draftVersion,config:cfg});proposals=r.proposals;listChoices();drawProposals();msg('ChatGPTのデザイン案を読み込みました。下書きに採用する案を選んでください。')}catch(e){error(e)}};
function copy(t){return navigator.clipboard.writeText(t).then(()=>msg('プロンプトをコピーしました。ChatGPTに貼り付けて利用してください。'))}
$('#copyPrompt').onclick=()=>copy(`以下のVisionから異なる世界観のデザインを3案作成してください。結果は余計な文章なしのJSON設定ファイルとして出力。format:"we-vision-v1", proposals:[{siteName,symbol,concept,primary,accent,background,font,stageNames}]。色は#RRGGBB、fontはserif/sans/modern、stageNamesは10個の短い日本語。画像のURLやHTMLは入れない。支部：${state?.profile?.branchName||''}。Vision：${state?.profile?.vision||''}`).catch(error);
$('#imagePrompt').onclick=()=>copy(`WebサイトのVision背景画像を横長16:9で生成してください。文字とロゴは入れない。テーマ：${draft?.concept||''}。Vision：${state?.profile?.vision||''}。色の方向性：${draft?.primary||''} と ${draft?.accent||''}。左右に余白を持たせ、スマホでも中央を切り抜きやすい構図。`).catch(error);
async function compress(file){const bitmap=await createImageBitmap(file);const max=1400;let factor=Math.min(1,max/Math.max(bitmap.width,bitmap.height));if(factor>1)factor=1;for(let attempts=0;attempts<6;attempts++){
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
 const blob=await new Promise(r=>canvas.toBlob(r,'image/webp',Math.max(.4,.82-attempts*.07)));if(blob?.size<=280000){bitmap.close?.();return blob}factor*=.8;}
 bitmap.close?.();throw Error('画像を280KB以下に圧縮できませんでした。');}
$('#imageFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(!draft)throw Error('先にデザイン案を選んでください');if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('PNG/JPEG/WebPの画像を選んでください');const blob=await compress(file);
 const r=await fetch('/api/studio/assets',{method:'POST',credentials:'same-origin',headers:{'content-type':'image/webp'},body:blob});const out=await r.json();if(!r.ok)throw Error(out.error||'保存できませんでした');draft.backgroundAssetId=out.id;drawPreview();await save();msg('画像を圧縮して採用しました。');}catch(e){error(e)}};
$('#removeImage').onclick=()=>{if(!draft)return;draft.backgroundAssetId=null;drawPreview();queueSave()};
refresh().catch(()=>{});
