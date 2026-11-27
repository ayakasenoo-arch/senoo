#!/usr/bin/env node
// Read-only release smoke checks. NO student records, secret values or writes.
const base=process.argv[2];
if(!base){console.error('使用法: node scripts/smoke-urls.mjs https://<test-worker>.workers.dev');process.exit(2)}
let root;try{root=new URL(base)}catch{console.error('URLを確認してください');process.exit(2)}
if(root.protocol!=='https:'||root.username||root.password||root.search||root.hash){console.error('httpsのサイトURLのみ指定してください');process.exit(2)}
const tests=[
 ['/api/health',200,'json'],['/api/public',200,'json'],['/api/state',200,'json'],
 ['/api/students',401,'json'],['/setup/',200,'html'],['/students/',200,'html'],
 ['/studio/',200,'html'],['/chatgpt/',200,'html'],['/achievements/',200,'html']
];
let failures=0;
for(const [path,expected,kind] of tests){
 try{
  const r=await fetch(new URL(path,root),{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{accept:kind==='json'?'application/json':'text/html'}});
  let ok=r.status===expected;
  if(r.headers.get('location'))ok=false;
  if(ok&&kind==='json'){
   const o=await r.json();
   if(path==='/api/health')ok=o.worker===true&&o.database===true;
   if(path==='/api/public')ok=typeof o.ready==='boolean'&&typeof o.branchName==='string'&&!('students'in o)&&!('members'in o);
   if(path==='/api/state')ok=Array.isArray(o.data?.members)&&o.data.members.length===0&&!('autoInvites'in o);
   if(path==='/api/students')ok=typeof o.error==='string';
  }
  if(ok&&kind==='html'){const contentType=r.headers.get('content-type')||'';ok=contentType.includes('text/html')&&(await r.text()).includes('<html')}
  console.log((ok?'PASS ':'FAIL ')+path+' status='+r.status);
  if(!ok)failures++;
 }catch(e){console.error('FAIL '+path+' 通信できません: '+e.message);failures++}
}
if(failures){console.error(`公開前チェックに${failures}件の不合格があります。全国配布しないでください。`);process.exitCode=1}
else console.log('公開用の読み取り検査は合格。書き込み・実画面操作・無料枠は別途確認が必要です。');
