import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import process from 'node:process';
const htmls=['public/index.html','public/setup/index.html','public/students/index.html','public/studio/index.html','public/chatgpt/index.html','public/achievements/index.html'];
let count=0;
for(const file of htmls){
 const html=fs.readFileSync(file,'utf8');
 const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
 for(const match of scripts){const body=match[1].trim();if(body){new vm.Script(body,{filename:file});count++}}
 assert.ok(html.includes('</html>'),`HTML broken: ${file}`);
}
for(const file of ['public/nationwide-theme.js','public/site-utility.js','public/studio/studio.js','public/setup/setup.js','public/chatgpt/chatgpt.js','public/achievements/achievements.js']){
 execFileSync(process.execPath,['--check',file]);count++;
}
console.log(`公開サイト6画面・外部JS6ファイル: JS構文${count}本 PASS`);
