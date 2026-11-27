import fs from 'node:fs';
import assert from 'node:assert/strict';
const conf=JSON.parse(fs.readFileSync('wrangler.jsonc','utf8'));
const db=conf.d1_databases?.find(x=>x.binding==='DB');
assert.equal(conf.main,'src/worker.js');
// GitHub template and per-branch clones differ: Cloudflare writes a NEW D1 ID on installation.
// General audit allows well-formed branch IDs, while --template checks that the master ZIP has none.
assert.match(conf.name, /^[a-z][a-z0-9-]{2,62}$/, 'Worker名の形式が不正です');
assert.match(db?.database_name||'', /^[a-z][a-z0-9-]{2,62}$/, 'D1名の形式が不正です');
assert.ok(!/kansai|original|production/i.test(conf.name+' '+db.database_name), '既存本番に誤配布しそうな名前は拒否');
if(db?.database_id) assert.match(db.database_id, /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i, 'D1 IDの形式が不正です');
if(process.argv.includes('--template')){
 assert.equal(conf.name,'we-rensetsu-nationwide', '公開マスターテンプレートのWorker名が変更されています');
 assert.equal(db?.database_name,'we-rensetsu-nationwide', 'マスターテンプレートのD1名が変更されています');
 assert.ok(!db?.database_id, '公開マスターテンプレートに既存のDB IDが含まれています');
}
assert.equal(conf.assets?.binding,'ASSETS');
assert.equal(conf.ai?.binding,'AI');
assert.ok(conf.assets?.run_worker_first?.includes('/api/*'));
for(const path of ['src/worker.js','src/nationwide.js','src/secrets.js','src/user-errors.js',
 ...[1,2,3,4].map(x=>`migrations/${String(x).padStart(4,'0')}_${['','init','nationwide','initial_modules','closed_week_ledger'][x]}.sql`),
 ...['index.html','students/index.html','achievements/index.html','studio/index.html','setup/index.html','chatgpt/index.html'].map(x=>'public/'+x),
 'scripts/deploy.mjs','scripts/create-share-link.mjs','scripts/smoke-two.mjs','.github/workflows/safety-check.yml','package-lock.json']){
 assert.ok(fs.existsSync(path),'必須ファイルなし: '+path);
}
for(const f of ['.dev.vars','.env','.env.local','wrangler.toml','wrangler.json'])assert.ok(!fs.existsSync(f),'秘密情報を含み得るファイルが残存: '+f);
const ignored=fs.readFileSync('.gitignore','utf8');
for(const forbidden of ['node_modules/','.wrangler/','.dev.vars','.env','backup/'])assert.ok(ignored.includes(forbidden),`.gitignore不足: ${forbidden}`);
const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
assert.equal(pkg.scripts.deploy,'node scripts/deploy.mjs');
assert.ok(pkg.scripts.check.includes('tests/branch-isolation.mjs'));
const sensitive=/(f6d471c8-a664-4697-8801-e6b088707b1a|we-ren-tv3j1u|20030925sakura|2cbab8a5fded)/i;
for(const f of ['src/worker.js','src/nationwide.js','src/secrets.js','scripts/deploy.mjs','tests/deploy-plan.mjs','wrangler.jsonc']){
 assert.ok(!sensitive.test(fs.readFileSync(f,'utf8')),'以前の個人環境の識別子が残存: '+f);
}
console.log('配布ソース監査: 秘密ファイル・既存環境IDなし／必須画面・DB移行あり：'+(process.argv.includes('--template')?'マスター無ID検査 ':'支部の正常ID許容 ')+'PASS');
