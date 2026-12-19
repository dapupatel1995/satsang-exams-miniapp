/* App settings for each Telegram user (which exam they picked, where they left off in each section).
   Kept apart from progress: one CloudStorage key "app_prefs" (progress keys like fc_s00 are never touched).
   Value: {"<key>":[updatedAtMs,value],...}; per-key newest wins, so two devices never wipe each other.
   localStorage "tgprefs" is the fast cache, and the only store outside Telegram. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const cloud=(tg&&tg.initData&&tg.isVersionAtLeast&&tg.isVersionAtLeast('6.9'))?tg.CloudStorage:null;
const CK='app_prefs',LK='tgprefs';
const parse=(s,d)=>{try{const v=s?JSON.parse(s):d;return v&&typeof v==='object'?v:d}catch(e){return d}};
let d=parse((()=>{try{return localStorage.getItem(LK)}catch(e){return null}})(),{});
const subs=[];let timer=null,dirty=false;
const saveLocal=()=>{try{localStorage.setItem(LK,JSON.stringify(d))}catch(e){}};
const merge=r=>{let ch=false;for(const k in r){const e=r[k];if(!Array.isArray(e))continue;if(!d[k]||e[0]>d[k][0]){d[k]=e;ch=true}else if(e[0]<d[k][0])dirty=true}for(const k in d)if(!r[k])dirty=true;return ch};
const get=()=>new Promise(res=>{try{cloud.getItem(CK,(e,v)=>res(e?null:v))}catch(e){res(null)}});
async function flush(){timer=null;if(!cloud||!dirty)return;dirty=false;
  const r=parse(await get(),{});if(merge(r)){saveLocal();subs.forEach(f=>f())}
  /* keep it under the 4096-character limit: drop the oldest "last_" entries first */
  let s=JSON.stringify(d);while(s.length>4000){const old=Object.keys(d).filter(k=>k.startsWith('last_')).sort((a,b)=>d[a][0]-d[b][0])[0];if(!old)break;delete d[old];s=JSON.stringify(d)}
  try{cloud.setItem(CK,s,e=>{if(e){dirty=true;schedule(8000)}})}catch(e){dirty=true;schedule(8000)}}
const schedule=ms=>{if(!cloud)return;clearTimeout(timer);timer=setTimeout(flush,ms==null?1000:ms)};
const ready=(async()=>{if(!cloud)return false;const v=await Promise.race([get(),new Promise(r=>setTimeout(()=>r(undefined),2500))]);
  if(v===undefined)return false;const ch=merge(parse(v,{}));saveLocal();if(dirty)schedule(300);if(ch)subs.forEach(f=>f());return ch})();
function flushNow(){if(timer){clearTimeout(timer);flush()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow()});
window.addEventListener('pagehide',flushNow);
window.Prefs={ready,cloud:!!cloud,
  get:k=>d[k]?d[k][1]:undefined,
  set(k,v,soon){d[k]=[Math.max(Date.now(),(d[k]?d[k][0]+1:0)),v];saveLocal();dirty=true;schedule(soon?100:1000)},
  onChange:f=>subs.push(f),flush:flushNow};
})();
