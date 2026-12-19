/* Daily Challenge scores for each Telegram user, one record per exam.
   Kept in its OWN CloudStorage key "game": flashcard progress keys (fc_*, pv_*, pc_*) and "app_prefs" are never touched.
   Value: {"<examId>":{u:updatedAtMs,xp,st:streak,bs:best streak,ld:last day played 'YYYY-MM-DD',br:best practice run,
           h:{'YYYY-MM-DD':'1101-'} last 30 days, t:{d:day,a:'10'} today's game in progress}}
   Per exam the newest record wins, so two devices never wipe each other. localStorage "tggame" is the cache,
   and the only store outside Telegram. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const cloud=(tg&&tg.initData&&tg.isVersionAtLeast&&tg.isVersionAtLeast('6.9'))?tg.CloudStorage:null;
const CK='game',LK='tggame';
const parse=(s,d)=>{try{const v=s?JSON.parse(s):d;return v&&typeof v==='object'?v:d}catch(e){return d}};
let d=parse((()=>{try{return localStorage.getItem(LK)}catch(e){return null}})(),{});
const subs=[];let timer=null,dirty=false;
const saveLocal=()=>{try{localStorage.setItem(LK,JSON.stringify(d))}catch(e){}};
const merge=r=>{let ch=false;for(const k in r){const e=r[k];if(!e||typeof e!=='object')continue;if(!d[k]||(e.u||0)>(d[k].u||0)){d[k]=e;ch=true}else if((e.u||0)<(d[k].u||0))dirty=true}for(const k in d)if(!r[k])dirty=true;return ch};
const trim=()=>{for(const k in d){const h=d[k].h;if(!h)continue;const ks=Object.keys(h).sort();while(ks.length>30)delete h[ks.shift()]}};
const get=()=>new Promise(res=>{try{cloud.getItem(CK,(e,v)=>res(e?null:v))}catch(e){res(null)}});
async function flush(){timer=null;if(!cloud||!dirty)return;dirty=false;
  const r=parse(await get(),{});if(merge(r)){saveLocal();subs.forEach(f=>f())}
  trim();try{cloud.setItem(CK,JSON.stringify(d),e=>{if(e){dirty=true;schedule(8000)}})}catch(e){dirty=true;schedule(8000)}}
const schedule=ms=>{if(!cloud)return;clearTimeout(timer);timer=setTimeout(flush,ms==null?800:ms)};
const ready=(async()=>{if(!cloud)return false;const v=await Promise.race([get(),new Promise(r=>setTimeout(()=>r(undefined),2500))]);
  if(v===undefined)return false;const ch=merge(parse(v,{}));saveLocal();if(dirty)schedule(300);if(ch)subs.forEach(f=>f());return ch})();
function flushNow(){if(timer){clearTimeout(timer);flush()}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow()});
window.addEventListener('pagehide',flushNow);
window.Game={ready,cloud:!!cloud,
  get:k=>d[k]?JSON.parse(JSON.stringify(d[k])):null,
  put(k,v){v.u=Math.max(Date.now(),(d[k]?d[k].u+1:0));d[k]=v;trim();saveLocal();dirty=true;schedule()},
  onChange:f=>subs.push(f),flush:flushNow};
/* shared helpers for the home screen and the game */
const pad=n=>String(n).padStart(2,'0');
Game.day=(o=0)=>{const t=new Date();t.setDate(t.getDate()+o);return`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}`};
/* streak that still counts today: played today or yesterday */
Game.streak=r=>r&&(r.ld===Game.day(0)||r.ld===Game.day(-1))?r.st||0:0;
Game.level=xp=>{const l=Math.floor((1+Math.sqrt(1+8*(xp||0)/50))/2);const need=n=>25*n*(n-1);return{l,from:need(l),to:need(l+1)}};
Game.LEVELS=['Beginner','Learner','Explorer','Scholar','Achiever','Expert','Champion','Master','Legend'];
Game.title=l=>Game.LEVELS[Math.min(l,Game.LEVELS.length)-1];
})();
