#!/usr/bin/env node
// Read-only, two-site smoke-check for freshly provisioned Cloudflare test accounts.
// Does NOT test credentials, writing, Workers AI quotas or browser UI.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const args=process.argv.slice(2);
function parseBase(raw){let u;try{u=new URL(raw)}catch{throw Error('テストURLが正しくありません')}
 if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('https://〜/ の正規のテストサイトURLだけ入力してください');
 return u.origin;
}
function main(){
 if(!args.includes('--test-only'))throw Error('必ず独立した新規テスト支部2つのURLを指定し、最後に --test-only を付けてください。');
 const inputs=args.filter(x=>x!=='--test-only');
 if(inputs.length!==2)throw Error('使い方: npm run smoke:two -- https://test1.workers.dev https://test2.workers.dev --test-only');
 const a=parseBase(inputs[0]),b=parseBase(inputs[1]);if(a===b)throw Error('テストサイト2つが同一URLです。違う2アカウントのサイトを指定してください。');
 const lines=['# 全国版 We蓮説｜2サイト読み取り検査','',`実施日時（UTC）: ${new Date().toISOString()}`,'','この検査はHTTPの読取結果のみ。2アカウント独立・管理画面・DB移行・AI・スマホ画面・無料枠・1042/10007解決は別途証拠が必要。',''];
 let pass=true;
 for(const [i,url] of [a,b].entries()){
  const r=spawnSync(process.execPath,['scripts/smoke-urls.mjs',url],{cwd:process.cwd(),encoding:'utf8',timeout:120000});
  const ok=r.status===0;pass&&=ok;
  lines.push(`## ${i+1}サイト目：${url}`,`結果：${ok?'HTTP読取検査 合格':'HTTP読取検査 不合格'}`,'','```',(r.stdout||'')+(r.stderr||''),'```','');
  process.stdout.write(`${i+1}サイト目 ${ok?'PASS':'FAIL'}：${url}\n`);
 }
 lines.push('## 最終判断',pass?'HTTP読取検査のみ合格。全国正式配布GOは未判定。':'HTTP読取検査に不合格あり。全国正式配布不可。','');
 fs.mkdirSync('reports',{recursive:true});const output=path.join('reports',`two-sites-${new Date().toISOString().replace(/[:.]/g,'-')}.md`);
 fs.writeFileSync(output,lines.join('\n'),'utf8');console.log('結果を保存しました: '+output);
 if(!pass)process.exitCode=1;
}
try{main()}catch(e){console.error('安全に中止: '+e.message);process.exitCode=2}
