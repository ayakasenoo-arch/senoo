#!/usr/bin/env node
// Cloudflare Deploy to Cloudflare: install through a public GitHub template.
// Wrangler >=4.45 can provision a new D1 on initial `wrangler deploy`.
// Already-installed sites run migrations against their own DB and never recreate it.
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import process from 'node:process';
import {pathToFileURL} from 'node:url';

export function deploymentPlan(config){
 const database=config?.d1_databases?.find(d=>d.binding==='DB');
 if(!database?.database_name)throw Error('DB バインディングの database_name がありません。');
 const id=String(database.database_id||'').trim();
 const bootstrap=!id || id==='00000000-0000-0000-0000-000000000000';
 if(!bootstrap&&!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id))throw Error('D1のdatabase_idが不正です。');
 return bootstrap?['provision','migrate','deploy']:['migrate','deploy'];
}
function runWrangler(...args){
 const bin=process.platform==='win32'?'npx.cmd':'npx';
 const out=spawnSync(bin,['--no-install','wrangler',...args],{stdio:'inherit',shell:process.platform==='win32'});
 if(out.error)throw out.error;
 if(out.status!==0)throw Error('Wrangler failed: '+args.join(' '));
}
function load(){return JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'))}
export function deployMain(argv=process.argv){
 const conf=load();const plan=deploymentPlan(conf);
 if(argv.includes('--plan')){console.log('実施予定: '+plan.join(' → '));console.log('※ 計画表示のみ。クラウドの変更なし。');return;}
 if(plan[0]==='provision'){
  console.log('Cloudflare新規支部導入: D1自動作成をリクエストします。');
  console.log('※ 初回は空DBのままWorkerが一時的に作成されます。初期設定完了までは運用しないでください。');
  runWrangler('deploy');
  // Cloudflare automatically writes the ID back to Wrangler config on provisioning.
  const provisioned=load();
  if(deploymentPlan(provisioned)[0]==='provision'){
   throw Error('D1の自動作成後にdatabase_idが設定ファイルへ反映されませんでした。誤ったDBへの移行を避けるため中断します。CloudflareのD1一覧で新規作成を確認し、配布担当者へ連絡してください。');
  }
 }
 const ready=load();const db=ready.d1_databases.find(x=>x.binding==='DB');
 console.log('デプロイ対象の確認: Worker='+ready.name+' / 専用D1='+db.database_name);
 console.log('既存データを残したままD1マイグレーションを適用');
 runWrangler('d1','migrations','apply','DB','--remote');
 console.log('Workerをデプロイ');runWrangler('deploy');
 console.log('デプロイ処理完了。/api/health、/setup/、実際の管理ログインを必ず確認してください。');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{deployMain()}catch(e){console.error('導入を安全に中断しました: '+e.message);process.exitCode=1}
}
