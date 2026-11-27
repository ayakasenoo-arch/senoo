import assert from 'node:assert/strict';
import worker from '../src/worker.js';
const errorMessage='D1_ERROR sqlite: private@example.com password=DO_NOT_EXPOSE';
const broken={DB:{prepare(){throw Error(errorMessage)}}};
const oldError=console.error;
console.error=()=>{}; // Expected simulated failures are not production errors.
try{for(const path of ['/api/public','/api/state']){
 const r=await worker.fetch(new Request('https://broken.example'+path),broken);
 assert.equal(r.status,500,`${path} must classify internal failures as 500`);
 const text=await r.text();assert.ok(!text.includes(errorMessage));assert.ok(!text.includes('password='));assert.ok(!text.includes('private@example.com'));
}
}finally{console.error=oldError}
console.log('内部エラーの秘匿: DBエラー・秘密情報は公開APIに出さない: PASS');
