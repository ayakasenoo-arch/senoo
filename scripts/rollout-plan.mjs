#!/usr/bin/env node
// 全国展開のオフライン計画表。GitHubやCloudflareへ通信・書き込みをしない。
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {createShareLink} from './create-share-link.mjs';

export function branchSlug(name){
  if(typeof name!=='string'||!name.trim()||name.length>60||/[\r\n\x00-\x1f\x7f]/.test(name)) throw Error('支部名は1〜60文字で指定してください');
  const branch=name.trim();
  let hash=2166136261;
  for(const cp of Array.from(branch)){hash^=cp.codePointAt(0); hash=Math.imul(hash,16777619)}
  const clean=branch.toLowerCase().normalize('NFKC').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,18);
  return `we-ren-${clean?clean+'-':''}${(hash>>>0).toString(36)}`;
}
export function parseCSV(src){
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<src.length;i++){
    const ch=src[i];
    if(quoted){if(ch==='"'&&src[i+1]==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;}
    else if(ch==='"'){if(field!=='')throw Error('CSVの引用符が不正です');quoted=true;}
    else if(ch===','){row.push(field);field='';}
    else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&src[i+1]==='\n')i++;row.push(field);field='';if(row.some(x=>x.trim()))rows.push(row);row=[];}
    else field+=ch;
  }
  if(quoted)throw Error('CSVの引用符が閉じられていません');
  row.push(field);if(row.some(x=>x.trim()))rows.push(row);
  return rows;
}
export function csvField(value){let s=String(value??'');if(/^[=+@-]/.test(s))s="'"+s;return /[,\r\n"]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
export function planFor(branches,repo=''){
  if(!Array.isArray(branches)||branches.length<1||branches.length>300)throw Error('支部は1〜300件を指定してください');
  let link='';if(repo)link=createShareLink(repo).deploy;
  const seen=new Set(),seenSlug=new Set();
  return branches.map((b,i)=>{
    const name=String(b||'').trim();const k=name.normalize('NFKC').toLowerCase();
    if(seen.has(k))throw Error(`同じ支部名が重複しています: ${name}`);seen.add(k);
    const slug=branchSlug(name);if(seenSlug.has(slug))throw Error(`Worker名が重複しています: ${name}`);seenSlug.add(slug);
    return {id:i+1,name,worker:slug,database:slug+'-d1',link,cloudflare:'未確認',setup:'未確認',databaseTest:'未確認',privacyTest:'未確認',uiTest:'未確認',aiQuota:'未確認',approved:'未承認',go:'NO-GO'};
  });
}
export function toCSV(plan){
 const header=['No','支部名','推奨Worker名','推奨D1名','導入リンク候補（未検証）','Cloudflare独立アカウント','初期設定','D1検査','学生情報分離','PC/スマホ実機','AI/無料枠','責任者承認','運用開始判定'];
 const rows=plan.map(r=>[r.id,r.name,r.worker,r.database,r.link,r.cloudflare,r.setup,r.databaseTest,r.privacyTest,r.uiTest,r.aiQuota,r.approved,r.go]);
 return '\ufeff'+[header,...rows].map(row=>row.map(csvField).join(',')).join('\r\n')+'\r\n';
}
export function main(args=process.argv.slice(2)){
 const file=args[0];if(!file||file.startsWith('--'))throw Error('使い方: npm run rollout:plan -- ./支部一覧.csv [--repo https://github.com/組織/リポジトリ] [--out ./全国展開管理表.csv]');
 const get=x=>{const i=args.indexOf(x);if(i<0)return '';if(i===args.length-1)throw Error(x+' の値がありません');return args[i+1]};
 const repo=get('--repo'),output=get('--out')||path.resolve('全国展開管理表.csv');
 const matrix=parseCSV(fs.readFileSync(file,'utf8').replace(/^\ufeff/,''));
 const head=matrix.shift();const idx=head.indexOf('支部名');if(idx<0)throw Error('CSVの1行目に「支部名」列が必要です');
 const plan=planFor(matrix.map(r=>r[idx]),repo);
 if(path.resolve(output)===path.resolve(file))throw Error('元の支部一覧CSVを上書きできません');
 fs.writeFileSync(output,toCSV(plan),'utf8');
 console.log(`${plan.length}支部分の展開管理表を作成: ${output}\n全行NO-GOで初期化。これは導入の実行や安全確認の合格を意味しません。`);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{main()}catch(e){console.error('計画表を作成できません: '+e.message);process.exitCode=1}}
