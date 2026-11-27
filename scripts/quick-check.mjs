#!/usr/bin/env node
// Fast, local-only preflight; no cloud writes. Full suite remains npm run check.
import {spawnSync} from 'node:child_process';
const tasks=[
 ['Syntax','node',['--check','src/worker.js']],
 ['Student counts','node',['tests/student-only.mjs']],
 ['Historical weeks','node',['tests/historical-cutover.mjs']],
 ['AI strategy','node',['tests/strategy.mjs']],
 ['Branch isolation','node',['tests/branch-isolation.mjs']],
 ['Feature parity','node',['tests/feature-parity.mjs']],
 ['Deployment safety','node',['tests/deploy-plan.mjs']],
 ['Privacy','node',['tests/public-privacy.mjs']],
 ['Release audit','node',['scripts/release-audit.mjs']],
];
let failed=0;
for(const [label,bin,args] of tasks){
 const t=Date.now();const r=spawnSync(bin,args,{encoding:'utf8'});
 const ok=r.status===0;
 console.log(`${ok?'PASS':'FAIL'} ${label} (${((Date.now()-t)/1000).toFixed(1)}s)`);
 if(!ok){failed++;process.stderr.write((r.stdout||'')+(r.stderr||''));}
}
console.log(`\n${tasks.length-failed}/${tasks.length} checks passed. ${failed?'STOP: fix errors before deploy.':'Fast preflight passed; run npm run check before release.'}`);
process.exitCode=failed?1:0;
