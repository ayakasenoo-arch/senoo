// 配布用テンプレートのサンプル値をそのまま認証に使わせない。
export function strongSecret(value,minLength){
  if(typeof value!=='string'||value.length<minLength||value.length>500)return false;
  if(/CHANGE[_ -]?ME|PLACEHOLDER|REPLACE[_ -]?ME|YOUR[_ -]?SECRET|ここに|サンプル|example/i.test(value))return false;
  if(/^(.{1,8})\1{3,}$/s.test(value))return false;
  if(new Set(value).size<5)return false;
  return true;
}
export function authReady(env){
  return strongSecret(env?.ADMIN_PASSWORD,16)&&
    strongSecret(env?.DESIGN_APPROVAL_PASSWORD,16)&&
    strongSecret(env?.SESSION_SECRET,32)&&
    env.ADMIN_PASSWORD!==env.DESIGN_APPROVAL_PASSWORD&&
    env.ADMIN_PASSWORD!==env.SESSION_SECRET&&
    env.DESIGN_APPROVAL_PASSWORD!==env.SESSION_SECRET;
}
