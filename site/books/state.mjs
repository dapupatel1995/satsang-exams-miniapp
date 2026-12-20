import {exams} from './catalog.mjs';
export const lastKey=(exam,book)=>exam+':'+book+':last';
export const marksKey=(exam,book)=>exam+':'+book+':marks';
const tg=window.Telegram?.WebApp;
const user=window.App?.inTg ? window.App.user?.id : null;
const cloud=user && tg?.isVersionAtLeast?.('6.9') ? tg.CloudStorage : null;
const account=user ?? (window.App?.inTg ? crypto.randomUUID() : 'guest');
const cache='tgstore:bookread_v2:'+account;
const parse=s=>s?JSON.parse(s):{};
function local(key){try{return parse(localStorage.getItem(key))||{}}catch{return {}}}
const data=Object.create(null), listeners=new Set();
const keys=exams.flatMap(e=>e.books.flatMap(b=>[lastKey(e.id,b.id),marksKey(e.id,b.id)]));
const page=n=>Number.isInteger(n)&&n>0&&n<100000;
function merge(source,legacy=false,target=data){
  let changed=false;
  for(const k of keys){
    const row=source?.[k];
    if(!Array.isArray(row)||!Number.isSafeInteger(row[0]))continue;
    const [stamp,value]=row;
    if(k.endsWith(':last')?!page(value):!(Array.isArray(value)&&value.length<=50&&value.every(page)))continue;
    // Older readers wrote page 1 on open even when Telegram failed to load.
    const time=legacy ? (value===1?1:stamp*1000) : stamp;
    if(time>(target[k]?.[0]||0)){target[k]=[time,value];changed=true}
  }
  return changed;
}
merge(local(cache));
merge(local('tgstore:bookread_v1:'+account).d,true);
function persist(){
  try{localStorage.setItem(cache,JSON.stringify(data))}catch{}
}
function call(method,...args){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Telegram timeout')),7000);
    cloud[method](...args,(error,value)=>{
      clearTimeout(timer);
      if(error)reject(error);else resolve(value);
    });
  });
}
const label=document.getElementById('storage')||document.getElementById('saveStatus');
const show=text=>{label.textContent=text};
let migrated=false;
let active=false,again=false,timer,retries=0;
const key=id=>'books_v2_'+id;
// Keep separate keys so editing one book or bookmark cannot replace other progress.
const field=k=>'read3_'+k.replaceAll(':','_');
const pending=new Set();
const details=document.getElementById('comparison');
function compare(remote){
  if(!details||!cloud)return;
  const exam=document.getElementById('exam').value;
  const rows=exams.find(e=>e.id===exam)?.books||[];
  const describe=(map,id)=>{
    const last=map[lastKey(exam,id)]?.[1];
    const marks=map[marksKey(exam,id)]?.[1]||[];
    return 'page '+(last||'—')+' · bookmarks '+(marks.join(', ')||'—');
  };
  details.textContent=['Telegram account ending '+String(user).slice(-3),
    ...rows.map(b=>b.title+'\nDevice: '+describe(data,b.id)+'\nTelegram: '+describe(remote,b.id))].join('\n\n');
}
const previous={};let latest={};
document.getElementById('exam')?.addEventListener('change',()=>compare(latest));
async function sync(){
  if(!cloud){show('Reading progress stays on this device.');return}
  clearTimeout(timer);
  if(active){again=true;return}
  active=true;again=false;
  show('Checking Telegram…');
  try{
    merge(local(cache));
    const remote=await call('getItems',exams.map(e=>key(e.id)));
    if(!remote||typeof remote!=='object')throw Error('Missing reply');
    const received=Object.create(null);
    for(const e of exams)merge(parse(remote[key(e.id)]),false,received);
    // Recover older cloud-only progress without writing to the legacy store.
    if(!migrated){
      try{
        const meta=parse(await call('getItem','bookread_v1_m'));
        if(meta?.n===32){
          for(let start=0;start<32;start+=16){
            const names=Array.from({length:16},(_,i)=>'bookread_v1_s'+String(start+i).padStart(2,'0'));
            const old=await call('getItems',names);
            for(const name of names)merge(parse(old[name]),true,previous);
          }
        }
        migrated=true;
      }catch{/* A legacy read must not block syncing this device's current data. */}
    }
    for(let i=0;i<keys.length;i+=16){
      const group=keys.slice(i,i+16);
      const values=await call('getItems',group.map(field));
      if(!values||typeof values!=='object')throw Error('Missing reply');
      for(const k of group)if(values[field(k)])merge({[k]:parse(values[field(k)])},false,received);
    }
    merge(previous,false,received);
    const changed=merge(received);
    persist();
    if(changed)listeners.forEach(fn=>fn());
    // Only actual reader edits are eligible for upload. Never publish a cached
    // snapshot merely because the user opened the catalog or requested a check.
    for(const k of [...pending]){
      const row=data[k],payload=JSON.stringify(row);
      if((received[k]?.[0]||0)<row[0]){
        await call('setItem',field(k),payload);
        if(await call('getItem',field(k))!==payload)throw Error('Unconfirmed write');
        received[k]=row;
      }
      if(data[k]===row)pending.delete(k);
    }
    latest=received;compare(received);
    retries=0;
    const different=keys.some(k=>JSON.stringify(data[k]?.[1])!==JSON.stringify(received[k]?.[1]));
    show(different?'Device and Telegram differ. Local progress retained.':'This device matches Telegram’s reply.');
  }catch{
    show('Telegram sync unconfirmed. Keep this screen open and retry.');
    if(retries++<3)timer=setTimeout(sync,5000);
  }finally{
    active=false;
    if(again)timer=setTimeout(sync,50);
  }
}
export const state={
  get:k=>data[k]?.[1],
  set(k,v){
    data[k]=[Math.max(Date.now(),(data[k]?.[0]||0)+1),v];
    persist();
    if(cloud){pending.add(k);show('Saving to Telegram…');clearTimeout(timer);timer=setTimeout(sync,250)}
  },
  onChange:fn=>listeners.add(fn),
  ready:sync()
};
export const marks=(exam,book)=>state.get(marksKey(exam,book))||[];
if(cloud){
  const button=document.createElement('button');
  button.textContent='Check Telegram';button.onclick=()=>{retries=0;return sync()};
  label.after(button);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()});
  window.addEventListener('online',sync);
}
