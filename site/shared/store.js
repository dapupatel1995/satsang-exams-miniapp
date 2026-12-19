/* Progress store for the Mini App.
   Inside Telegram: saved per user with Telegram CloudStorage (follows them to every device).
   Outside Telegram: saved in this browser only (localStorage). localStorage is also the fast local cache in Telegram.

   Each section opens its own namespace, e.g. Store.open('fc'). A namespace is a map id -> value.
   Cloud layout (limits: 1024 keys, 4096 chars per value):
     <ns>_m          {"v":schemaVersion,"n":shardCount,"c":clearedAt}
     <ns>_s00..s31   JSON {id:[updatedAtSeconds,value]} for the ids that hash to that shard
   Merging is per id: the newer entry wins, so two devices never wipe each other's progress.
   Updating the app never touches these keys. If the saved format must change, bump `version`
   and pass `migrate(entries, oldVersion)`; old saves are upgraded, never dropped. */
(function(){
const tg=window.Telegram&&window.Telegram.WebApp;
const cloud=(tg&&tg.initData&&tg.isVersionAtLeast&&tg.isVersionAtLeast('6.9'))?tg.CloudStorage:null;
const SHARDS=32,MAX=4096;
const now=()=>Math.floor(Date.now()/1000);
const hash=s=>{let x=5381;for(let i=0;i<s.length;i++)x=((x*33)^s.charCodeAt(i))>>>0;return x%SHARDS};
const parse=(s,d)=>{try{return s?JSON.parse(s):d}catch(e){return d}};
const call=(fn,...a)=>new Promise((res,rej)=>{try{fn.call(cloud,...a,(e,v)=>e?rej(e):res(v))}catch(e){rej(e)}});
const getItems=async keys=>{const o={};for(let i=0;i<keys.length;i+=16)Object.assign(o,await call(cloud.getItems,keys.slice(i,i+16)));return o};
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

function open(ns,opt){
  opt=opt||{}; // localKey can isolate a new namespace's browser cache without changing cloud keys
  const V=opt.version||1,LK=opt.localKey||'tgstore:'+ns,MK=ns+'_m',key=i=>ns+'_s'+String(i).padStart(2,'0');
  const loc=parse(lsGet(LK),{})||{};
  let d=loc.d||{},c=loc.c||0;
  if(loc.v&&loc.v<V&&opt.migrate)d=opt.migrate(d,loc.v)||d;
  const dirty=new Set(),subs=[];
  let metaDirty=false,timer=null,loaded=!cloud,readOnly=false,busy=false,staleKeys=[];
  const saveLocal=()=>lsSet(LK,JSON.stringify({v:V,c,d}));
  const emit=()=>subs.forEach(f=>{try{f()}catch(e){console.error(e)}});
  const allDirty=()=>{for(let i=0;i<SHARDS;i++)dirty.add(i);metaDirty=true};
  const purge=()=>{let ch=false;for(const id in d)if(d[id][0]<=c){delete d[id];ch=true}return ch};
  const merge=r=>{let ch=false;for(const id in r){const e=r[id];if(!Array.isArray(e)||e[0]<=c)continue;const l=d[id];if(!l||e[0]>l[0]){d[id]=e;ch=true}}return ch};
  const schedule=ms=>{if(!cloud)return;clearTimeout(timer);timer=setTimeout(flush,ms==null?1200:ms)};

  async function readCloud(){
    const m=parse((await getItems([MK]))[MK],null);
    if(!m){if(Object.keys(d).length)allDirty();else metaDirty=true;return false}
    if(m.v>V){readOnly=true}
    let ch=false;
    if((m.c||0)>c){c=m.c;ch=purge()}else if(c>(m.c||0))allDirty();
    const n=m.n||SHARDS,keys=Array.from({length:n},(_,i)=>key(i)),vals=await getItems(keys);
    let remote={};keys.forEach(k=>Object.assign(remote,parse(vals[k],{})));
    if(m.v<V){if(opt.migrate)remote=opt.migrate(remote,m.v)||remote;allDirty()}
    if(n!==SHARDS){allDirty();if(n>SHARDS)staleKeys=keys.slice(SHARDS)}
    ch=merge(remote)||ch;
    for(const id in d){const r=remote[id];if(!r||d[id][0]>r[0])dirty.add(hash(id))}
    return ch}

  async function flush(){
    timer=null;
    if(!cloud||readOnly||(!dirty.size&&!metaDirty))return;
    if(!loaded||busy){schedule(800);return}
    busy=true;const ids=[...dirty],mWas=metaDirty;dirty.clear();metaDirty=false;
    try{
      const keys=ids.map(key),vals=await getItems([MK,...keys]),m=parse(vals[MK],null);
      if(m&&m.v>V){readOnly=true;return}
      let ch=false;
      if(m&&(m.c||0)>c){c=m.c;ch=purge()}
      if(m&&(m.n||SHARDS)===SHARDS){const r={};keys.forEach(k=>Object.assign(r,parse(vals[k],{})));ch=merge(r)||ch}
      if(ch){saveLocal();emit()}
      const out=ids.map(()=>({}));
      for(const id in d){const j=ids.indexOf(hash(id));if(j>=0)out[j][id]=d[id]}
      for(let j=0;j<ids.length;j++){const s=JSON.stringify(out[j]);if(s.length>MAX){console.warn('Store shard too large, kept on this device only',keys[j],s.length);continue}await call(cloud.setItem,keys[j],s)}
      if(!m||mWas||m.n!==SHARDS||m.v!==V||(m.c||0)!==c)await call(cloud.setItem,MK,JSON.stringify({v:V,n:SHARDS,c}));
      if(staleKeys.length){await call(cloud.removeItems,staleKeys);staleKeys=[]}
    }catch(e){ids.forEach(i=>dirty.add(i));metaDirty=metaDirty||mWas;console.warn('Cloud save failed, will retry',e);schedule(8000)}
    finally{busy=false}
  }

  const ready=(async()=>{
    if(!cloud)return false;
    try{const ch=await readCloud();loaded=true;saveLocal();if(ch)emit();if(dirty.size||metaDirty)schedule(300);return ch}
    catch(e){console.warn('Cloud load failed, using this device',e);loaded=true;return false}
  })();

  /* returns a promise, so callers (like Clear progress) can wait for the cloud save */
  const flushNow=()=>{if(timer){clearTimeout(timer);return flush()}return Promise.resolve()};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushNow()});
  window.addEventListener('pagehide',flushNow);

  return{
    cloud:!!cloud,ready,
    get:id=>{const e=d[id];return e?e[1]:undefined},
    all:()=>{const o={};for(const id in d)if(d[id][1]!=null)o[id]=d[id][1];return o},
    set(id,val){d[id]=[Math.max(now(),c+1),val];dirty.add(hash(id));saveLocal();schedule()},
    del(id){this.set(id,null)},
    clear(){c=now();d={};allDirty();saveLocal();schedule(200)},
    onChange:f=>subs.push(f),
    flush:flushNow,
    /* wait (up to ~6 s) until every change has reached the cloud; true when it did */
    async saveNow(){if(!cloud)return true;await ready;for(let n=0;n<20;n++){if(!dirty.size&&!metaDirty&&!busy)return true;if(!busy&&!readOnly){clearTimeout(timer);await flush()}if(dirty.size||metaDirty||busy)await new Promise(r=>setTimeout(r,300))}return !dirty.size&&!metaDirty}
  };
}
window.Store={open};
})();
