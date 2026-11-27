import assert from 'node:assert/strict';
import {deploymentPlan} from '../scripts/deploy.mjs';
const db={binding:'DB',database_name:'branch-isolated'};
assert.deepEqual(deploymentPlan({d1_databases:[db]}),['provision','migrate','deploy']);
assert.deepEqual(deploymentPlan({d1_databases:[{...db,database_id:'00000000-0000-0000-0000-000000000000'}]}),['provision','migrate','deploy']);
assert.deepEqual(deploymentPlan({d1_databases:[{...db,database_id:'11111111-2222-4333-8444-555555555555'}]}),['migrate','deploy']);
assert.throws(()=>deploymentPlan({d1_databases:[]}));
assert.throws(()=>deploymentPlan({d1_databases:[{...db,database_id:'INVALID'}]}));
console.log('Cloudflare初回: 自動作成→移行→Worker。更新: 移行→Worker。ID不正は拒否: PASS');
