import assert from 'node:assert/strict';
import fs from 'node:fs';
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const style=fs.readFileSync(new URL('../public/nationwide-theme.js',import.meta.url),'utf8');
assert.match(html,/id="footerBranch"/);
assert.match(html,/id="footerSite"/);
assert.match(html,/活動開始週から選択した週まで/);
assert.ok(!html.includes("if(week<'2026-10-22')return"),'新しい支部の選択週が関西の固定日でブロックされる');
assert.ok(!html.includes('CORPORATE BRANCH'),'新規支部へ企業支部固定ブランドを流用してしまう');
for(const key of ["#footerBranch","#footerSite",".pond-watermark",".vision-edition",".vision-footer h1"]){assert.ok(style.includes(key),key+' の支部ブランド反映なし');}
console.log('新規支部UI: 支部名・サイト名・Vision表記・分析開始日がハードコードされない: PASS');
