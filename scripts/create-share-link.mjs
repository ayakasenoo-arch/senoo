#!/usr/bin/env node
// Offline-only helper: make the official Cloudflare Deploy URL after a public GitHub repo exists.
// This never reads credentials, connects to Cloudflare or publishes anything.
import {pathToFileURL} from 'node:url';

export function normalizeRepository(raw){
 if(typeof raw!=='string'||raw.length>512)throw Error('GitHubの公開リポジトリURLを入力してください。');
 let u;try{u=new URL(raw.trim())}catch{throw Error('URLが正しくありません。https://github.com/組織/リポジトリ の形式で入力してください。')}
 if(u.protocol!=='https:'||u.hostname!=='github.com'||u.username||u.password||u.port||u.search||u.hash){
  throw Error('公開GitHubリポジトリの HTTPS URL だけ指定できます。');
 }
 const parts=u.pathname.replace(/\/$/,'').split('/').filter(Boolean);
 if(parts.length!==2||parts.some(x=>!(/^[a-zA-Z0-9_.-]{1,100}$/.test(x)))||parts[1].startsWith('.')){
  throw Error('https://github.com/組織/リポジトリ の形式で入力してください。');
 }
 return `https://github.com/${parts[0]}/${parts[1].replace(/\.git$/,'')}`;
}
export function createShareLink(raw){
 const repo=normalizeRepository(raw);
 return {repository:repo,deploy:`https://deploy.workers.cloudflare.com/?url=${encodeURIComponent(repo)}`};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const arg=process.argv.find((x,i)=>i>1&&!x.startsWith('--'));
  if(!arg)throw Error('使い方: npm run share:link -- https://github.com/組織/公開リポジトリ');
  const output=createShareLink(arg);
  if(process.argv.includes('--json'))console.log(JSON.stringify({...output,verified_public:false,approved_for_nationwide:false},null,2));
  else console.log(`\n公開リポジトリ候補: ${output.repository}\nCloudflare導入リンク候補: ${output.deploy}\n\n※ このツールはURLの形を作るだけです。公開実在性、権限、初回導入成功、1042解消、責任者承認は確認していません。\n`);
 }catch(e){console.error(e.message);process.exitCode=1}
}
