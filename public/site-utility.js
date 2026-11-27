export const $=s=>document.querySelector(s);
export const text=(s,value)=>{const e=$(s);if(e)e.textContent=String(value??'')};
export const msg=(value,error=false)=>{const e=$('#message');if(e){e.textContent=value;e.classList.toggle('error',error);e.hidden=!value;}};
export async function request(path,opts={}){const r=await fetch(path,{credentials:'same-origin',cache:'no-store',...opts});let b;try{b=await r.json()}catch{throw Error('サーバー応答を読み取れませんでした')};if(!r.ok)throw Error(b.error||`HTTP ${r.status}`);return b;}
export const post=(path,data)=>request(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
export const put=(path,data)=>request(path,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
export async function enter(){const password=$('#adminPassword')?.value||'',actor=$('#actor')?.value||'担当者';if(!(await request('/api/session')).authenticated){await post('/api/login',{password,actor});}
 const designPassword=$('#designerPassword')?.value||'';if(designPassword)await post('/api/studio/unlock',{password:designPassword});
}
export function error(e){msg(e instanceof Error?e.message:String(e),true)}
export function format(d){return new Date(d).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'});}
