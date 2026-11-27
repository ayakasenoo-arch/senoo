import {$,request,post,enter,msg,error} from '/site-utility.js';
let context=null,plan=null,previewVersion=null;
const safeString=v=>JSON.stringify(v,null,2);
function promptText(){
 const requestText=$('#requestText').value.trim();
 const snapshot={branch:context.profile,designDraft:context.themeDraft||context.publishedTheme};
 return `あなたは各支部専用サイトの設定補助者です。下記の操作依頼に沿ったJSONを1件だけ作成してください。JSON以外の文章は出さないでください。\n\n`+
 `操作依頼：${requestText||'Visionに合わせたサイト名とデザインを提案して'}\n\n`+
 `現在のサイト設定（学生情報・管理パスワードは含みません）：\n${safeString(snapshot)}\n\n`+
 `必須フォーマット：{"format":"we-rensetsu-chatgpt-ops-v1","action":"update-branch または update-theme-draft","changes":{...},"note":"提案理由"}\n`+
 `1回につき1アクション。update-branchで変更できる項目はbranchName,term,activityStart,activityEnd,analysisStart,goal,visionのみ。`+
 `update-theme-draftで変更できる項目はsiteName,symbol,concept,primary,accent,background,font,stageNames,desktopPosition,mobilePositionのみ。`+
 `色は#RRGGBB、fontはserif/sans/modern、stageNames指定時は10件。`+
 `まだサイトへ変更を加えず、公開承認・学生操作・パスワード変更を含めず、変更したい項目だけchangesに記載してください。`;
}
async function load(){context=await request('/api/chatgpt/context');$('#gate').classList.add('nw-hidden');$('#assistantCard').classList.remove('nw-hidden');$('#importCard').classList.remove('nw-hidden');msg('支部設定を読み込みました。ChatGPTの提案を安全に取り込めます。')}
$('#login').onclick=async()=>{try{await enter();await load()}catch(e){error(e)}};
$('#copyPrompt').onclick=async()=>{
 try{
  const text=promptText();if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);
  else {const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();if(!document.execCommand('copy'))throw Error('コピーに失敗しました');t.remove()}
  msg('ChatGPTへの依頼文をコピーしました。ChatGPTに貼り付けてください。');
 }catch(e){error(e)}
};
$('#planFile').onchange=async()=>{try{const f=$('#planFile').files?.[0];if(!f)return;if(f.size>20000)throw Error('設定ファイルは20KB以下にしてください');$('#planJson').value=await f.text();$('#review').classList.add('nw-hidden');msg('ファイルを読み込みました。次に「変更内容を安全に確認する」を押してください。')}catch(e){error(e)}};
$('#planJson').oninput=()=>{$('#review').classList.add('nw-hidden');plan=null};
$('#previewPlan').onclick=async()=>{
 try{const raw=$('#planJson').value;if(raw.length>20000)throw Error('JSONが大きすぎます');plan=JSON.parse(raw);const result=await post('/api/chatgpt/preview',{plan});previewVersion=result.version;
  const p=result.preview;$('#reviewText').textContent=safeString({操作:p.action,説明:p.note,変更する項目:p.changedFields,変更前:p.before,変更後:p.after});$('#review').classList.remove('nw-hidden');msg('変更前と変更後を表示しました。まだ保存はしていません。');
 }catch(e){plan=null;previewVersion=null;$('#review').classList.add('nw-hidden');error(e)}
};
$('#applyPlan').onclick=async()=>{
 if(!plan||previewVersion===null)return;
 if(!confirm('表示された変更内容を確認しましたか？支部設定またはVision下書きに保存します（サイト公開はしません）。'))return;
 try{await post('/api/chatgpt/apply',{plan,version:previewVersion,confirm:true});plan=null;previewVersion=null;$('#review').classList.add('nw-hidden');await load();msg('変更を保存しました。デザイン下書きは公開されていません。')}catch(e){error(e)}
};
load().catch(()=>{});
