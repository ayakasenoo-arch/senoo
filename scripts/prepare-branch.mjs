// LOCAL-ONLY helper. Does not call Cloudflare or publish anything.
import fs from 'node:fs';
const branch=(process.argv.slice(2).join(' ')||'').trim();
if(!branch){console.error('使い方: node scripts/prepare-branch.mjs "支部名"');process.exit(1)}
const path=new URL('../wrangler.jsonc',import.meta.url);
const data=JSON.parse(fs.readFileSync(path,'utf8'));
if(data.d1_databases?.[0]?.database_id){console.error('既存のD1 IDがあります。安全のため処理を中止しました。');process.exit(1)}
let hash=2166136261;for(const codepoint of Array.from(branch)){hash^=codepoint.codePointAt(0);hash=Math.imul(hash,16777619)}
const clean=branch.toLowerCase().normalize('NFKC').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,18);
const suffix=(hash>>>0).toString(36);
const slug=`we-ren-${clean?clean+'-':''}${suffix}`;
if(data.name!=='we-rensetsu-nationwide'&&!process.argv.includes('--force')){console.error('設定済みの名前を変更しないため中止しました。上書きする場合は--forceを指定。');process.exit(1)}
data.name=slug;data.d1_databases[0].database_name=slug+'-d1';
fs.writeFileSync(path,JSON.stringify(data,null,2)+'\n');
console.log('支部名：'+branch+'\n推奨Worker名：'+slug+'\nD1名：'+data.d1_databases[0].database_name+'\n※ クラウドへの登録・デプロイは行っていません。');
