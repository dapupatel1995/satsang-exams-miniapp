/* Polish pass helpers shared by every page (load after tg.js and prefs.js).
   UI.toast(text)       short confirmation at the bottom of the screen
   UI.celebrate()       small confetti burst + success buzz (skipped with reduced motion)
   UI.textSize()        Small / Medium / Large dialog; saved in Prefs key "ts" (synced) and localStorage "ux:ts"
   UI.tsName()          name of the current text size, for button labels
   UI.ring(pct,colour,size,stroke)  SVG progress ring
   UI.empty(title,text) friendly empty-state row */
(function(){
const root=document.documentElement,LS='ux:ts',N={s:'Small',m:'Medium',l:'Large'};
const getTs=()=>{let v;try{v=window.Prefs&&Prefs.get('ts')}catch(e){}if(!N[v]){try{v=localStorage.getItem(LS)}catch(e){}}return N[v]?v:'m'};
const apply=()=>{root.dataset.ts=getTs();subs.forEach(f=>{try{f()}catch(e){}})};
const subs=[];
const hap=k=>{try{window.App&&App.haptic(k)}catch(e){}};
const reduced=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const OK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
let tEl=null,tT=0;
function toast(text){
  if(!tEl){tEl=document.createElement('div');tEl.className='ux-toast';tEl.setAttribute('role','status');tEl.setAttribute('aria-live','polite');document.body.appendChild(tEl)}
  tEl.innerHTML=OK+'<span></span>';tEl.lastChild.textContent=text;
  requestAnimationFrame(()=>tEl.classList.add('on'));clearTimeout(tT);tT=setTimeout(()=>tEl.classList.remove('on'),1800);
}
function celebrate(){
  hap('ok');if(reduced())return;
  const w=document.createElement('div');w.className='ux-confetti';w.setAttribute('aria-hidden','true');
  const c=['#ff7a1a','#e2367a','#3b6cff','#14b86a','#ffb400'];
  for(let k=0;k<40;k++){const i=document.createElement('i');
    i.style.cssText=`left:${Math.random()*100}%;background:${c[k%5]};animation-delay:${(Math.random()*.3).toFixed(2)}s;animation-duration:${(1.5+Math.random()*1).toFixed(2)}s;--dx:${Math.round((Math.random()-.5)*140)}px;--r:${Math.round(Math.random()*720)}deg`;w.appendChild(i)}
  document.body.appendChild(w);setTimeout(()=>w.remove(),2800);
}
function textSize(){
  return new Promise(res=>{
    const s=document.createElement('div');s.className='ux-scrim';
    const seg=()=>Object.keys(N).map(k=>`<button type="button" role="radio" aria-checked="${k===getTs()}" data-ts="${k}"><span style="font-size:${k==='s'?16:k==='m'?20:25}px">A</span>${N[k]}</button>`).join('');
    s.innerHTML=`<div class="ux-dlg" role="dialog" aria-modal="true" aria-labelledby="uxh"><h3 id="uxh">Text size</h3><p class="ux-prev">Jai Swaminarayan! This is how the words in the app will look.</p><div class="ux-seg" role="radiogroup" aria-label="Text size">${seg()}</div><button type="button" class="ux-done">Done</button></div>`;
    document.body.appendChild(s);requestAnimationFrame(()=>s.classList.add('on'));
    const done=()=>{s.remove();document.removeEventListener('keydown',key);res(getTs())};
    const key=e=>{if(e.key==='Escape')done()};document.addEventListener('keydown',key);
    s.addEventListener('click',e=>{if(e.target===s||e.target.closest('.ux-done'))return done();const b=e.target.closest('[data-ts]');if(!b)return;
      const v=b.dataset.ts;try{localStorage.setItem(LS,v)}catch(_){}try{window.Prefs&&Prefs.set('ts',v,true)}catch(_){}
      apply();hap('sel');s.querySelector('.ux-seg').innerHTML=seg()});
    const dl=s.querySelector('.ux-dlg');dl.tabIndex=-1;dl.focus({preventScroll:true});
  });
}
function ring(p,col,size,sw){size=size||44;sw=sw||5;const r=(size-sw)/2,v=Math.max(0,Math.min(100,p||0));
  return`<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="tr" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="${sw}"/>`+
    (v>0?`<circle class="fg" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" pathLength="100" stroke-dasharray="${v.toFixed(1)} 100"/>`:'')+'</svg>'}
const TICK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const empty=(t,d)=>`<div class="ux-empty" role="note"><span class="ei">${TICK}</span><span><b>${t}</b><small>${d}</small></span></div>`;
apply();
if(window.Prefs)Prefs.onChange(apply);
window.UI={toast,celebrate,textSize,tsName:()=>N[getTs()],onTextSize:f=>subs.push(f),ring,empty,reduced};

/* ---------- flashcard pages: deck menu with fewer choices, text size link ---------- */
if(root.dataset.pg==='cards'){
  const sheet=document.getElementById('sheet'),ct=document.getElementById('ct'),co=document.getElementById('co'),reset=document.getElementById('reset');
  if(sheet&&ct&&co){
    const d=document.createElement('details');d.className='ux-more';
    d.innerHTML='<summary>More options <small>question type, order</small><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></summary>';
    const h1=ct.previousElementSibling,h2=co.previousElementSibling;
    h1.before(d);[h1,ct,h2,co].forEach(n=>d.appendChild(n));
    /* open it when the deck already uses a non-default type or order */
    const sync=()=>{const t=ct.querySelector('[aria-pressed=true]'),o=co.querySelector('[aria-pressed=true]');if((t&&t.dataset.v!=='all')||(o&&o.dataset.v!=='smart'))d.open=true};
    document.getElementById('openf').addEventListener('click',()=>setTimeout(sync,0));
  }
  if(reset){
    const w=document.createElement('div');w.className='ux-links';reset.before(w);
    const b=document.createElement('button');b.className='quiet';b.id='tsz';b.type='button';
    const lab=()=>{b.textContent='Text size: '+N[getTs()]};lab();subs.push(lab);
    b.addEventListener('click',()=>UI.textSize());w.appendChild(b);w.appendChild(reset);
  }
}
})();
