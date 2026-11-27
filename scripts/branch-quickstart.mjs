#!/usr/bin/env node
// One-command local branch preparation + fast checks. Never deploys.
import {spawnSync} from 'node:child_process';
const args=process.argv.slice(2);
if(args.length!==1||!args[0].trim()){
 console.error('使い方: npm run branch:quickstart -- "支部名"');process.exit(2);
}
function run(file,argv){const r=spawnSync(process.execPath,[file,...argv],{stdio:'inherit'});if(r.status!==0)process.exit(r.status||1)}
run('scripts/prepare-branch.mjs',[args[0]]);
run('scripts/quick-check.mjs',[]);
run('scripts/deploy.mjs',['--plan']);
console.log('\n準備完了（ローカルのみ）。Cloudflareへの公開・DB作成は未実施。');
console.log('公開前に npm run check、Secrets設定、対象支部・専用D1の確認をしてください。');
