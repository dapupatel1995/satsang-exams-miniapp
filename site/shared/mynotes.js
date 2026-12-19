/* "My notes": the user's own plain-text note on a Revision Notes chapter.
   Kept apart from progress (Store namespaces fc/pv/pc/rn, game, app_prefs are never touched).
   Inside Telegram each note is ONE CloudStorage key, so it follows the user to every device:
     key   <ns>_<book>_<chapter>      e.g. mnpr_gc_12   (ns is per exam: mnpr = Prarambha)
     value <savedAtMs in base 36>|<text>
   A note is at most MAX characters (CloudStorage values max 4096). Each exam has at most one key per
   chapter (Prarambha 102), well inside the 1024-keys-per-user limit.
   localStorage "tgnotes:<ns>" is the fast cache and the only store outside Telegram.
   Sync rules: a note edited here but not yet saved to the cloud is "pending"; per note the newer save wins.
   A note this device saved earlier that is no longer in the cloud was deleted (or cleared) on another device,
   so it is dropped here too. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const cloud=(tg&&tg.initData&&tg.isVersionAtLeast&&tg.isVersionAtLeast('6.9'))?tg.CloudStorage:null;
const MAX=3000;
const call=(fn,...a)=>new Promise((res,rej)=>{try{fn.call(cloud,...a,(e,v)=>e?rej(e):res(v))}catch(e){rej(e)}});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const parse=(s,d)=>{try{return s?JSON.parse(s):d}catch(e){return d}};
const dec=v=>{const i=v?v.indexOf('|'):-1;if(i<1)return null;const t=parseInt(v.slice(0,i),36);return isFinite(t)?{t,x:v.slice(i+1)}:null};
const opened={};

function open(ns){
  if(opened[ns])return opened[ns];
  const LK='tgnotes:'+ns,P=ns+'_';
  /* d: id ("gc.12") -> {t:savedAtMs, x:text, p:1 while not yet in the cloud}. x '' + p = delete pending */
  let d=(parse(lsGet(LK),{})||{}).d||{};
  const subs=[];let timer=null,busy=false,loaded=!cloud,status=cloud?'loading':'local';
  const k2id=k=>{const r=k.slice(P.length),j=r.lastIndexOf('_');return r.slice(0,j)+'.'+r.slice(j+1)};
  const id2k=id=>{const j=id.lastIndexOf('.');return P+id.slice(0,j)+'_'+id.slice(j+1)};
  const saveLocal=()=>lsSet(LK,JSON.stringify({d}));
  const emit=()=>subs.forEach(f=>{try{f(status)}catch(e){console.error(e)}});
  const setStatus=s=>{if(s!==status){status=s;emit()}};
  const pending=()=>Object.keys(d).filter(id=>d[id].p);
  const schedule=ms=>{if(!cloud)return;clearTimeout(timer);timer=setTimeout(flush,ms==null?800:ms)};

  async function readAll(){
    const keys=(await call(cloud.getKeys)).filter(k=>k.startsWith(P));
    const r={};for(let i=0;i<keys.length;i+=16)Object.assign(r,await call(cloud.getItems,keys.slice(i,i+16)));
    const remote={};for(const k in r){const v=dec(r[k]);if(v)remote[k2id(k)]=v}
    let ch=false;
    for(const id in remote){const l=d[id],c=remote[id];
      if(!l||(!l.p&&(l.t!==c.t||l.x!==c.x))||(l.p&&c.t>l.t)){d[id]={t:c.t,x:c.x};ch=true}}
    for(const id in d)if(!remote[id]){if(d[id].p)continue;delete d[id];ch=true}       /* deleted on another device */
    for(const id in d)if(d[id].p&&!d[id].x&&!remote[id]){delete d[id];ch=true}       /* delete already done */
    return ch}

  async function flush(){
    timer=null;if(!cloud)return;
    const ids=pending();if(!ids.length){if(loaded)setStatus('saved');return}
    if(!loaded||busy){schedule(600);return}
    busy=true;setStatus('saving');
    try{
      /* another device may have saved a newer version since we loaded: newest wins */
      const keys=ids.map(id2k),cur={};for(let i=0;i<keys.length;i+=16)Object.assign(cur,await timeout(call(cloud.getItems,keys.slice(i,i+16)),8000));
      let ch=false;
      for(const id of ids){const e=d[id];if(!e||!e.p)continue;const c=dec(cur[id2k(id)]);
        if(c&&c.t>e.t){d[id]={t:c.t,x:c.x};ch=true;continue}
        const t=e.t;
        if(e.x)await timeout(call(cloud.setItem,id2k(id),t.toString(36)+'|'+e.x),8000);
        else await timeout(call(cloud.removeItem,id2k(id)),8000);
        const now=d[id];if(now&&now.t===t){if(now.x)delete now.p;else delete d[id]}   /* unchanged while saving */
      }
      saveLocal();busy=false;
      if(pending().length)schedule(300);else setStatus('saved');
      if(ch)emit();
    }catch(e){busy=false;console.warn('Note not saved to the cloud yet, will retry',e);setStatus('offline');schedule(8000)}
  }

  const ready=(async()=>{
    if(!cloud)return false;
    try{const ch=await timeout(readAll(),8000);loaded=true;saveLocal();
      if(pending().length)schedule(200);else status='saved';emit();return ch}
    catch(e){console.warn('Notes: cloud load failed, using this device',e);loaded=true;setStatus('offline');if(pending().length)schedule(4000);return false}
  })();
  const flushNow=()=>{if(timer){clearTimeout(timer);return flush()}return Promise.resolve()};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow()});
  window.addEventListener('pagehide',flushNow);

  const api=opened[ns]={
    MAX,cloud:!!cloud,ready,
    get status(){return pending().length&&status==='saved'?'saving':status},
    get:id=>{const e=d[id];return e&&e.x?e.x:''},
    has:id=>!!(d[id]&&d[id].x),
    /* {id:text} of every note that has text */
    all:()=>{const o={};for(const id in d)if(d[id].x)o[id]=d[id].x;return o},
    count:()=>Object.values(d).filter(e=>e.x).length,
    set(id,text){text=String(text||'').slice(0,MAX);if(!text.trim())text='';
      const e=d[id];if((e?e.x:'')===text)return;
      const t=Math.max(Date.now(),e?e.t+1:0);
      if(!cloud){if(text)d[id]={t,x:text};else delete d[id];saveLocal();emit();return}
      d[id]={t,x:text,p:1};saveLocal();setStatus('saving');schedule()},
    del(id){this.set(id,'')},
    /* remove every note of this exam, here and on the account; resolves true once the cloud is done */
    async clear(){d={};saveLocal();clearTimeout(timer);emit();if(!cloud)return true;
      try{await ready;for(let n=0;busy&&n<30;n++)await new Promise(r=>setTimeout(r,200));const keys=(await timeout(call(cloud.getKeys),8000)).filter(k=>k.startsWith(P));
        for(let i=0;i<keys.length;i+=16)await timeout(call(cloud.removeItems,keys.slice(i,i+16)),8000);setStatus('saved');return true}
      catch(e){console.warn('Notes clear: cloud not reached',e);return false}},
    onChange:f=>subs.push(f),
    flush:flushNow,
    async saveNow(){if(!cloud)return true;await ready;for(let n=0;n<20;n++){if(!pending().length&&!busy)return true;if(!busy){clearTimeout(timer);await flush()}if(pending().length||busy)await new Promise(r=>setTimeout(r,300))}return !pending().length}
  };
  return api;
}
window.MyNotes={open,MAX};
})();
