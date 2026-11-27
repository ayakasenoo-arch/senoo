import {authReady, strongSecret} from './secrets.js';
import {UserInputError} from './user-errors.js';
// Nationwide extension. No real student records are embedded in this package.
// Separate schema, role-gated design editing and strictly validated public config.
const BOUND=400000;
const MAX_IMAGE=280000;
const json=(value,status=200,extra={})=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra}});
const now=()=>new Date().toISOString();
const str=(v,max=100)=>{if(typeof v!=='string')throw new UserInputError('文字列の形式が不正です');const s=v.trim();if(s.length>max)throw new UserInputError('文字数の上限を超えています');return s};
const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T00:00:00Z'));
const isoWeek=d=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-((x.getUTCDay()+3)%7));return x.toISOString().slice(0,10)};
const hex=x=>typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x);
const fonts=['serif','sans','modern'];
const icons=['🌸','🌟','🌊','🌱','🔥','🌈','🕊️','🚀','☀️','💎','🌿','✨'];
const stages=['はじまり','芽吹き','一歩','広がり','前進','成長','共鳴','飛躍','到達','実現'];
const defaults={siteName:'We蓮説',symbol:'🌸',concept:'成長を育む',primary:'#435c4b',accent:'#a68179',background:'#eae4d7',font:'serif',backgroundAssetId:null,desktopPosition:50,mobilePosition:50,stageNames:stages};
function validateTheme(v){if(!v||typeof v!=='object'||Array.isArray(v))throw new UserInputError('デザイン設定が不正です');const c={...defaults};
 for(const k of ['siteName','concept'])if(v[k]!==undefined)c[k]=str(v[k],k==='siteName'?35:120);
 if(!c.siteName)throw new UserInputError('サイト名を設定してください');
 if(v.symbol!==undefined)c.symbol=str(v.symbol,6);
 if(!c.symbol)throw new UserInputError('シンボルを設定してください');
 for(const k of ['primary','accent','background'])if(v[k]!==undefined){if(!hex(v[k]))throw new UserInputError('色は #RRGGBB 形式で指定してください');c[k]=v[k].toLowerCase()}
 if(v.font!==undefined){if(!fonts.includes(v.font))throw new UserInputError('フォント設定が不正です');c.font=v.font}
 for(const k of ['desktopPosition','mobilePosition'])if(v[k]!==undefined){if(!Number.isInteger(v[k])||v[k]<0||v[k]>100)throw new UserInputError('画像位置は0〜100で指定してください');c[k]=v[k]}
 if(v.backgroundAssetId!==undefined){if(v.backgroundAssetId!==null&&!/^[a-f0-9-]{36}$/.test(v.backgroundAssetId))throw new UserInputError('画像IDが正しくありません');c.backgroundAssetId=v.backgroundAssetId}
 if(v.stageNames!==undefined){if(!Array.isArray(v.stageNames)||v.stageNames.length!==10)throw new UserInputError('成長ステージ名は10段階必要です');c.stageNames=v.stageNames.map(s=>str(s,20));if(c.stageNames.some(s=>!s))throw new UserInputError('ステージ名は空欄にできません')}
 return c;
}
const PROFILE_DEFAULT={branchName:'',term:'',activityStart:'',activityEnd:'',analysisStart:'',goal:63,vision:'',started:false};
function validateProfile(input,prev){if(!input||typeof input!=='object')throw new UserInputError('支部情報が不正です');
 const p={...PROFILE_DEFAULT,...prev};
 for(const [field,max] of [['branchName',60],['term',50],['vision',2500]])if(input[field]!==undefined)p[field]=str(input[field],max);
 for(const field of ['activityStart','activityEnd','analysisStart'])if(input[field]!==undefined){const x=str(input[field],10);if(x&&!date(x))throw new UserInputError('日付が正しくありません');p[field]=x}
 if(input.goal!==undefined){if(!Number.isInteger(input.goal)||input.goal<1||input.goal>1000000)throw new UserInputError('目標人数は1〜1,000,000で指定してください');p.goal=input.goal}
 if(p.activityStart&&!p.analysisStart)p.analysisStart=isoWeek(p.activityStart);
 if(p.analysisStart)p.analysisStart=isoWeek(p.analysisStart);
 if(p.activityStart&&p.activityEnd&&p.activityStart>p.activityEnd)throw new UserInputError('活動終了日が開始日より前です');
 p.started=!!prev.started;return p;
}
function profileComplete(p){return !!(p.branchName&&p.term&&p.vision&&p.activityStart&&p.activityEnd&&p.analysisStart&&p.goal>0&&p.activityEnd>=p.activityStart);}
async function readProfile(env){const row=await env.DB.prepare('SELECT value,version FROM branch_settings WHERE key=?').bind('profile').first();return row?{data:JSON.parse(row.value),version:row.version}:{data:{...PROFILE_DEFAULT},version:0}}
async function readPublished(env){const row=await env.DB.prepare('SELECT value,version FROM branch_settings WHERE key=?').bind('published_theme').first();return row?{data:JSON.parse(row.value),version:row.version}:{data:null,version:0}}
async function requireRole(req,env,h,designer=false){const sess=await h.session(req,env);if(!sess)return {error:json({error:'管理用パスワードでログインしてください'},401)};
 if(designer){const token=h.cookieToken(req);if(!token)return {error:json({error:'デザイン権限の再認証が必要です'},403)};const hash=await h.sha256(token);const allowed=await env.DB.prepare('SELECT token_hash FROM studio_access WHERE token_hash=?').bind(hash).first();if(!allowed)return {error:json({error:'責任者・副責任者のデザイン権限が必要です'},403)};}
 return {sess};}
async function validImage(env,id){if(!id)return;const row=await env.DB.prepare('SELECT id FROM design_assets WHERE id=?').bind(id).first();if(!row)throw new UserInputError('指定画像が見つかりません')}
function imageType(bytes,mime){if(mime==='image/png'&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)return true;
 if(mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return true;
 if(mime==='image/webp'&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return true;
 return false;}
function branchPublic(p,published){return {ready:p.started,branchName:p.started?p.branchName:'',term:p.started?p.term:'',goal:p.started?p.goal:0,analysisStart:p.started?p.analysisStart:'',theme:p.started?published:null};}
async function diagnostics(env){
 const checks=[];
 const entry=(code,label,pass,detail)=>checks.push({code,label,pass:!!pass,detail});
 const secretOk=authReady(env);
 entry('secrets','3種類のパスワード・認証シークレット',secretOk,secretOk?'設定済み':'CloudflareのSecretsを設定してください');
 try{const rows=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();const names=new Set((rows.results||[]).map(x=>x.name));const required=['app_state','sessions','login_limits','students','student_invitation_events','student_invitation_settings','student_audit','weekly_strategy','branch_settings','studio_access','studio_draft','studio_history','studio_published','design_assets','closed_week_ledger','studio_proposal_sets'];const missing=required.filter(x=>!names.has(x));entry('database','D1の必須テーブル',missing.length===0,missing.length?'未作成：'+missing.join(', '):'必要なテーブルを確認');}
 catch(e){entry('database','D1の必須テーブル',false,'D1接続・マイグレーションを確認してください')}
 entry('assets','静的ファイルの配信設定',!!env.ASSETS,env.ASSETS?'接続済み':'ASSETSバインディングを確認');
 entry('ai','既存AI分析の接続設定',!!env.AI,env.AI?'Workers AIバインディングあり（推論の成功は別途要確認）':'Workers AIバインディングがありません');
 const p=(await readProfile(env)).data;entry('profile','支部名・活動期・Vision・目標',profileComplete(p),profileComplete(p)?'設定済み':'入力が未完了');
 const pub=(await readPublished(env)).data;entry('theme','承認済みのVisionデザイン',!!pub,pub?'公開済み':'Studioでプレビューと公開承認を完了してください');
 return {checks,passed:checks.every(x=>x.pass)};
}

const schemes=[
 {siteName:'未来の航路',symbol:'🌊',concept:'未知へ挑む、波と航路',primary:'#1e5367',accent:'#e1a36b',background:'#e7f1f3',font:'modern',stageNames:['出航','風を読む','帆を上げる','航路を描く','仲間と進む','荒波を越える','水平線','新天地','大海へ','新しい航路']},
 {siteName:'星をつなぐ',symbol:'🌟',concept:'個の光が共鳴する星空',primary:'#353d70',accent:'#cb9c59',background:'#eef0f9',font:'serif',stageNames:['一等星の種','最初の光','ひかり','星の軌跡','星座','夜空を彩る','光の輪','星雲','銀河','満天の星']},
 {siteName:'芽吹く未来',symbol:'🌱',concept:'それぞれの成長が森になる',primary:'#2d644d',accent:'#ad8c61',background:'#eef2e4',font:'sans',stageNames:['種','発芽','若葉','枝葉','つぼみ','開花','新緑','木立','森','豊かな森']}
];
function candidateFromVision(vision,branch){const v=(vision||'').slice(0,1000);let ordered=[...schemes];if(/海|航|船|挑戦|冒険/.test(v))ordered=[schemes[0],schemes[1],schemes[2]];
 else if(/星|輝|光|宇宙|夜/.test(v))ordered=[schemes[1],schemes[2],schemes[0]];
 else if(/森|木|育|成長|花|蓮/.test(v))ordered=[schemes[2],schemes[0],schemes[1]];
 return ordered.map((s,i)=>validateTheme({...s,concept:s.concept+'｜'+branch,backgroundAssetId:null}));}
function importDesign(payload){if(payload.format!=='we-vision-v1'||!Array.isArray(payload.proposals)||payload.proposals.length<1||payload.proposals.length>3)throw new UserInputError('ChatGPT設定ファイルは format: we-vision-v1 と proposals（最大3件）が必要です');return payload.proposals.map(validateTheme)}
async function draftRow(env){const row=await env.DB.prepare('SELECT value,version FROM studio_draft WHERE id=1').first();return row?{data:JSON.parse(row.value),version:row.version}:{data:null,version:0}}
async function updateDraft(env,v,revision,actor,kind='edit'){const before=await draftRow(env);if(before.version!==revision)return json({error:'別の担当者が更新しました。画面を読み直してください'},409);
 const clean=validateTheme(v);await validImage(env,clean.backgroundAssetId);
 const result=await env.DB.prepare('INSERT INTO studio_draft(id,value,version,updated_at,updated_by) VALUES(1,?,1,?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value,version=version+1,updated_at=excluded.updated_at,updated_by=excluded.updated_by WHERE version=?').bind(JSON.stringify(clean),now(),actor,revision).run();
 if(result.meta.changes!==1)return json({error:'更新が競合しました'},409);
 await env.DB.prepare('INSERT INTO studio_history(actor,kind,old_value,new_value,created_at) VALUES(?,?,?,?,?)').bind(actor,kind,JSON.stringify(before.data),JSON.stringify(clean),now()).run();
 await env.DB.prepare('DELETE FROM studio_history WHERE id NOT IN (SELECT id FROM studio_history ORDER BY id DESC LIMIT 100)').run();
 return json({draft:clean,version:revision+1});}
async function safeBody(req){if(Number(req.headers.get('content-length')||0)>BOUND)throw new UserInputError('ファイルが大きすぎます');const t=await req.text();if(t.length>BOUND)throw new UserInputError('サイズが大きすぎます');return JSON.parse(t)}
function assertRevision(v){if(!Number.isSafeInteger(v)||v<0)throw new UserInputError('更新バージョンが不正です')}
async function studioState(env){const [profile,pub,draft,hist,vers,assets]=await Promise.all([
 readProfile(env),readPublished(env),draftRow(env),
 env.DB.prepare('SELECT id,actor,kind,created_at FROM studio_history ORDER BY id DESC LIMIT 30').all(),
 env.DB.prepare('SELECT id,actor,created_at FROM studio_published ORDER BY id DESC LIMIT 30').all(),
 env.DB.prepare('SELECT id,mime,created_at FROM design_assets ORDER BY created_at DESC').all()
 ]);
 const proposalSets=await env.DB.prepare('SELECT id,actor,source,value,created_at FROM studio_proposal_sets ORDER BY id DESC LIMIT 30').all();
 return {profile:profile.data,profileVersion:profile.version,published:pub.data,publishedVersion:pub.version,draft:draft.data,draftVersion:draft.version,history:hist.results||[],versions:vers.results||[],proposalSets:(proposalSets.results||[]).map(p=>({...p,proposals:JSON.parse(p.value)})),assets:(assets.results||[]).map(x=>({...x,url:'/api/assets/'+x.id}))};
}
// ChatGPT-assisted change plans: no student records, passwords, or automatic publishing.
// The user brings a JSON proposal from ChatGPT, previews it on this branch site, and explicitly approves.
const CHATGPT_PLAN_FORMAT='we-rensetsu-chatgpt-ops-v1';
const PROFILE_FIELDS=['branchName','term','activityStart','activityEnd','analysisStart','goal','vision'];
const THEME_FIELDS=['siteName','symbol','concept','primary','accent','background','font','stageNames','desktopPosition','mobilePosition'];
function validateChatGPTPlan(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.format!==CHATGPT_PLAN_FORMAT)throw new UserInputError('ChatGPT操作ファイルの形式が正しくありません');
 if(Object.keys(value).some(k=>!['format','action','changes','note'].includes(k)))throw new UserInputError('操作ファイルに未対応の項目があります');
 if(!['update-branch','update-theme-draft'].includes(value.action))throw new UserInputError('支部設定またはデザイン下書きのみ変更できます');
 if(!value.changes||typeof value.changes!=='object'||Array.isArray(value.changes)||Object.keys(value.changes).length===0)throw new UserInputError('変更内容がありません');
 const fields=value.action==='update-branch'?PROFILE_FIELDS:THEME_FIELDS;
 if(Object.keys(value.changes).some(k=>!fields.includes(k)))throw new UserInputError('許可されない変更項目があります。学生情報・公開承認などはChatGPT操作ファイルでは変更できません');
 if(value.note!==undefined&&typeof value.note!=='string')throw new UserInputError('説明文の形式が正しくありません');
 if(value.note&&value.note.length>500)throw new UserInputError('説明文が長すぎます');
 return {format:CHATGPT_PLAN_FORMAT,action:value.action,changes:Object.fromEntries(Object.entries(value.changes)),note:(value.note||'').trim()};
}
function chatGPTPreview(plan,profile,theme){
 const value=validateChatGPTPlan(plan);
 if(value.action==='update-branch'){
  const after=validateProfile(value.changes,profile);
  return {action:value.action,note:value.note,before:profile,after,changedFields:Object.keys(value.changes)};
 }
 const after=validateTheme({...defaults,...theme,...value.changes});
 return {action:value.action,note:value.note,before:theme,after,changedFields:Object.keys(value.changes)};
}
async function handleNationwide(req,env,h){const u=new URL(req.url),path=u.pathname,method=req.method;
 if(path.startsWith('/api/assets/')){if(method!=='GET')return json({error:'許可されていません'},405);const id=path.slice('/api/assets/'.length);if(!/^[a-f0-9-]{36}$/.test(id))return json({error:'見つかりません'},404);
  const published=await readPublished(env);if(published.data?.backgroundAssetId!==id){const gate=await requireRole(req,env,h,true);if(gate.error)return json({error:'画像は公開されていません'},404);}
  const row=await env.DB.prepare('SELECT mime,bytes FROM design_assets WHERE id=?').bind(id).first();if(!row)return json({error:'画像が見つかりません'},404);
  return new Response(row.bytes instanceof ArrayBuffer?row.bytes:new Uint8Array(row.bytes),{headers:{'content-type':row.mime,'cache-control':published.data?.backgroundAssetId===id?'public, max-age=300':'private, no-store','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}});}
 if(!path.startsWith('/api/branch')&&!path.startsWith('/api/studio')&&!path.startsWith('/api/chatgpt/')&&path!=='/api/public')return null;
 if(path==='/api/public'&&method==='GET'){const [{data},pub]=await Promise.all([readProfile(env),readPublished(env)]);return json(branchPublic(data,pub.data));}
 const gate=await requireRole(req,env,h,path!=='/api/branch'&&path!=='/api/studio/unlock');if(gate.error)return gate.error;
 if(method!=='GET'&&!h.sameOrigin(req))return json({error:'同一サイトからの操作のみ許可されています'},403);
 if(path==='/api/studio/unlock'&&method==='POST'){
  if(!strongSecret(env.DESIGN_APPROVAL_PASSWORD,16))return json({error:'安全なデザイン承認パスワードを設定してください'},503);
  const ip=req.headers.get('cf-connecting-ip')||'unknown',fingerprint=await h.sha256('studio:'+ip+env.SESSION_SECRET);
  const record=await env.DB.prepare('SELECT hits,until FROM login_limits WHERE id=?').bind(fingerprint).first();const n=Date.now(),hits=record?.until>n?Number(record.hits):0;
  if(hits>=5)return json({error:'試行回数が多いため15分後に再試行してください'},429);
  const raw=await safeBody(req),password=str(raw.password||'',300);
  if(!(await h.sameSecret(password,env.DESIGN_APPROVAL_PASSWORD))){await env.DB.prepare('INSERT INTO login_limits(id,hits,until) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET hits=excluded.hits,until=excluded.until').bind(fingerprint,hits+1,n+15*60000).run();return json({error:'デザイン管理用パスワードが違います'},403);}
  await env.DB.prepare('DELETE FROM login_limits WHERE id=?').bind(fingerprint).run();
  await env.DB.prepare('INSERT OR REPLACE INTO studio_access(token_hash,created_at) VALUES(?,?)').bind(await h.sha256(h.cookieToken(req)),now()).run();return json({unlocked:true});}
 if(path==='/api/chatgpt/context'&&method==='GET'){
  const designer=await requireRole(req,env,h,true);if(designer.error)return designer.error;
  const p=await readProfile(env),d=await draftRow(env),pub=await readPublished(env);
  // Only branch settings and theme; never export students, internal staff lists or secrets.
  return json({format:CHATGPT_PLAN_FORMAT,profile:p.data,profileVersion:p.version,themeDraft:d.data,themeVersion:d.version,publishedTheme:pub.data,allowedActions:['update-branch','update-theme-draft']});
 }
 if((path==='/api/chatgpt/preview'||path==='/api/chatgpt/apply')&&method==='POST'){
  const designer=await requireRole(req,env,h,true);if(designer.error)return designer.error;
  const body=await safeBody(req),plan=validateChatGPTPlan(body.plan);
  const p=await readProfile(env),d=await draftRow(env),pub=await readPublished(env);
  const preview=chatGPTPreview(plan,p.data,d.data||pub.data||defaults);
  if(path==='/api/chatgpt/preview')return json({preview,version:plan.action==='update-branch'?p.version:d.version,pending:true});
  if(body.confirm!==true)return json({error:'画面で変更内容を確認してから実行してください'},400);
  assertRevision(body.version);
  if(plan.action==='update-branch'){
   if(p.version!==body.version)return json({error:'支部設定がほかの担当者により更新されました。再度プレビューしてください'},409);
   const result=await env.DB.prepare('INSERT INTO branch_settings(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=version+1 WHERE version=?').bind('profile',JSON.stringify(preview.after),p.version).run();
   if(result.meta.changes!==1)return json({error:'更新の競合が発生しました'},409);
   return json({applied:true,action:plan.action,version:p.version+1});
  }
  if(d.version!==body.version)return json({error:'デザイン下書きが更新されました。再度プレビューしてください'},409);
  await validImage(env,preview.after.backgroundAssetId);
  const result=await updateDraft(env,preview.after,d.version,gate.sess.actor,'chatgpt-approved-draft');
  return result;
 }
 if(path==='/api/branch/diagnostics'&&method==='GET')return json(await diagnostics(env));
 if(path==='/api/branch'&&method==='GET')return json(await readProfile(env));
 if(path==='/api/branch'&&method==='PUT'){
  const designer=await requireRole(req,env,h,true);if(designer.error)return designer.error;
  const body=await safeBody(req),current=await readProfile(env);assertRevision(body.version);
  if(current.version!==body.version)return json({error:'支部設定が更新されています'},409);
  const update=validateProfile(body.profile,current.data),result=await env.DB.prepare('INSERT INTO branch_settings(key,value,version) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=version+1 WHERE version=?').bind('profile',JSON.stringify(update),body.version).run();
  if(result.meta.changes!==1)return json({error:'支部設定の更新が競合しました'},409);return json({data:update,version:body.version+1});}
 if(path==='/api/branch/start'&&method==='POST'){
  const designer=await requireRole(req,env,h,true);if(designer.error)return designer.error;
  const d=await diagnostics(env);if(!d.passed)return json({error:'導入診断をすべて合格させてください',checks:d.checks},400);
  const p=await readProfile(env),theme=await readPublished(env);if(!profileComplete(p.data)||!theme.data)return json({error:'支部情報・活動期・Vision・公開済みデザインを完成させてください'},400);
  if(p.data.started)return json({started:true});
  const r=await env.DB.prepare("UPDATE branch_settings SET value=?,version=version+1 WHERE key='profile' AND version=?").bind(JSON.stringify({...p.data,started:true}),p.version).run();if(r.meta.changes!==1)return json({error:'状態が変更されました。再読み込みしてください'},409);return json({started:true});}
 if(path==='/api/studio'&&method==='GET')return json(await studioState(env));
 if(path==='/api/studio'&&method==='PUT'){const body=await safeBody(req);assertRevision(body.version);return updateDraft(env,body.theme,body.version,gate.sess.actor);}
 if(path==='/api/studio/undo'&&method==='POST'){const body=await safeBody(req);assertRevision(body.version);const item=await env.DB.prepare('SELECT old_value FROM studio_history ORDER BY id DESC LIMIT 1').first();if(!item?.old_value)return json({error:'戻せる変更がありません'},400);const prev=JSON.parse(item.old_value);if(!prev)return json({error:'初期状態より前には戻せません'},400);return updateDraft(env,prev,body.version,gate.sess.actor,'undo');}
 if(path==='/api/studio/restore'&&method==='POST'){const body=await safeBody(req);assertRevision(body.version);if(!Number.isSafeInteger(body.id))return json({error:'履歴IDが不正です'},400);const old=await env.DB.prepare('SELECT value FROM studio_published WHERE id=?').bind(body.id).first();if(!old)return json({error:'その公開履歴は見つかりません'},404);return updateDraft(env,JSON.parse(old.value),body.version,gate.sess.actor,'restore-to-draft');}
 if(path==='/api/studio/publish'&&method==='POST'){const body=await safeBody(req);assertRevision(body.version);if(body.confirm!==true)return json({error:'プレビューの確認が必要です'},400);const d=await draftRow(env);if(!d.data)return json({error:'デザイン案を保存してください'},400);if(d.version!==body.version)return json({error:'別の担当者が下書きを変更しました。再確認してください'},409);
  await validImage(env,d.data.backgroundAssetId);const [p,old]=await Promise.all([readProfile(env),readPublished(env)]);
  const write=await env.DB.prepare("INSERT INTO branch_settings(key,value,version) VALUES('published_theme',?,1) ON CONFLICT(key) DO UPDATE SET value=excluded.value,version=version+1 WHERE version=?").bind(JSON.stringify(d.data),old.version).run();if(write.meta.changes!==1)return json({error:'公開が競合しました'},409);
  await env.DB.prepare('INSERT INTO studio_published(actor,value,created_at) VALUES(?,?,?)').bind(gate.sess.actor,JSON.stringify(d.data),now()).run();return json({published:d.data,version:old.version+1,ready:p.data.started});}
 if(path==='/api/studio/import'&&method==='POST'){const body=await safeBody(req);assertRevision(body.version);const designs=importDesign(body.config);await env.DB.prepare('INSERT INTO studio_proposal_sets(actor,source,value,created_at) VALUES(?,?,?,?)').bind(gate.sess.actor,'ChatGPT設定ファイル',JSON.stringify(designs),now()).run();return json({proposals:designs,source:'ChatGPT設定ファイル'});}
 if(path==='/api/studio/proposals'&&method==='POST'){
  const profile=(await readProfile(env)).data;const local=candidateFromVision(profile.vision,profile.branchName||'私たち');let proposals=local,source='ルールベースの3案（AI利用不可時の代替）';
  if(env.AI&&profile.vision){try{
   const reply=await env.AI.run('@cf/meta/llama-3.1-8b-instruct',{messages:[{role:'system',content:'Return ONLY a compact JSON object with proposals array of exactly 3 visual identities. Each different metaphor and atmosphere. No prose. Props: siteName Japanese<=35, symbol one emoji, concept Japanese<=120, primary accent background hex six digits, font from serif/sans/modern, stageNames 10 short Japanese strings. Do not include links, HTML or backgroundAssetId.'},{role:'user',content:'Branch: '+profile.branchName+'\nVision: '+profile.vision.slice(0,1500)}],max_tokens:1300,temperature:0.85});
   const text=typeof reply.response==='string'?reply.response:'';const block=text.slice(text.indexOf('{'),text.lastIndexOf('}')+1);const value=JSON.parse(block);if(Array.isArray(value.proposals)&&value.proposals.length===3){proposals=value.proposals.map(v=>validateTheme(v));source='Workers AI';}
  }catch(e){console.warn('Vision proposal AI fallback',String(e).slice(0,120))}}
  await env.DB.prepare('INSERT INTO studio_proposal_sets(actor,source,value,created_at) VALUES(?,?,?,?)').bind(gate.sess.actor,source,JSON.stringify(proposals),now()).run();
  return json({proposals,source,prompt:'Vision: '+profile.vision+'。三つの違う世界観で、format=we-vision-v1 のJSON（proposals配列3件）を作成。色は#RRGGBB、fontはserif/sans/modern、各stageNamesは10件。'});}
 if(path==='/api/studio/assets'&&method==='POST'){
  const mime=(req.headers.get('content-type')||'').split(';')[0].toLowerCase();if(!['image/png','image/jpeg','image/webp'].includes(mime))return json({error:'PNG/JPEG/WebPだけアップロードできます'},415);
  const b=new Uint8Array(await req.arrayBuffer());if(!b.length||b.length>MAX_IMAGE||!imageType(b,mime))return json({error:'画像は280KB以下の正しいPNG/JPEG/WebP形式にしてください'},413);
  const history=await env.DB.prepare('SELECT value FROM studio_published').all();const used=[(await readPublished(env)).data,(await draftRow(env)).data,...(history.results||[]).map(x=>JSON.parse(x.value))].map(t=>t?.backgroundAssetId).filter(Boolean);
  if(used.length===0)await env.DB.prepare('DELETE FROM design_assets').run();
  else await env.DB.prepare('DELETE FROM design_assets WHERE id NOT IN ('+used.map(()=>'?').join(',')+')').bind(...used).run();
  const count=await env.DB.prepare('SELECT count(*) AS n FROM design_assets').first();if(count.n>=12)return json({error:'画像保存の上限です。公開履歴の画像が12点を超えています'},413);
  const id=crypto.randomUUID();await env.DB.prepare('INSERT INTO design_assets(id,mime,bytes,created_at) VALUES(?,?,?,?)').bind(id,mime,Array.from(b),now()).run();return json({id,url:'/api/assets/'+id});}
 if(path==='/api/studio/assets'&&method==='DELETE'){const body=await safeBody(req);if(!/^[a-f0-9-]{36}$/.test(body.id||''))return json({error:'画像IDが不正です'},400);
  const used=[(await readPublished(env)).data,(await draftRow(env)).data];const hist=await env.DB.prepare('SELECT value FROM studio_published').all();for(const r of hist.results||[])used.push(JSON.parse(r.value));
  if(used.some(v=>v?.backgroundAssetId===body.id))return json({error:'公開中・下書き・復元履歴で使用する画像は削除できません'},409);
  await env.DB.prepare('DELETE FROM design_assets WHERE id=?').bind(body.id).run();return json({deleted:true});}
 return json({error:'見つかりません'},404);
}
export {readProfile,handleNationwide,validateTheme,validateProfile,candidateFromVision,importDesign,profileComplete,branchPublic,isoWeek,validateChatGPTPlan,chatGPTPreview};
