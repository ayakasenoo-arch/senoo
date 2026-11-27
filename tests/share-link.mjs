import assert from 'node:assert/strict';
import {createShareLink,normalizeRepository} from '../scripts/create-share-link.mjs';
const got=createShareLink('https://github.com/Example-Org/WeRensetsu-Nationwide/');
assert.equal(got.repository,'https://github.com/Example-Org/WeRensetsu-Nationwide');
assert.equal(new URL(got.deploy).searchParams.get('url'),got.repository);
for(const bad of ['http://github.com/o/r','https://evil.com/o/r','https://github.com/o/r/blob/main','https://github.com/o/r?token=foo','https://github.com/o/r#fragment','https://username:password@github.com/o/r','https://github.com/o','']){
 assert.throws(()=>normalizeRepository(bad),undefined,`Unsafe repository URL accepted: ${bad}`);
}
console.log('全国共通導入リンク生成: URL形式チェック・外部アクセスなし: PASS');
