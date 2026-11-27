import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const cwd=process.cwd();
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'we-ren-branch-audit-'));
try{
 for(const name of ['src','scripts','migrations','public','tests','.github']) fs.cpSync(path.join(cwd,name),path.join(dir,name),{recursive:true});
 for(const name of ['package.json','package-lock.json','.gitignore','wrangler.jsonc'])fs.copyFileSync(path.join(cwd,name),path.join(dir,name));
 const file=path.join(dir,'wrangler.jsonc'),o=JSON.parse(fs.readFileSync(file,'utf8'));
 o.name='we-ren-test1234';o.d1_databases[0].database_name='we-ren-test1234-d1';o.d1_databases[0].database_id='12345678-1234-4321-8765-abcdef123456';
 fs.writeFileSync(file,JSON.stringify(o));
 const output=spawnSync(process.execPath,['scripts/release-audit.mjs'],{cwd:dir,encoding:'utf8'});
 assert.equal(output.status,0,output.stdout+'\n'+output.stderr);
 const template=spawnSync(process.execPath,['scripts/release-audit.mjs','--template'],{cwd:dir,encoding:'utf8'});
 assert.notEqual(template.status,0,'支部に割り当てられたD1 IDをマスターテンプレートとして誤検査');
 console.log('公開GitHubマスター無ID監査／導入済み支部のCloudflare書き込みID監査の分離: PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
