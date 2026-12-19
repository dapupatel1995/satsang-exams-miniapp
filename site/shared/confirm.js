/* A small "are you sure?" dialog, used before erasing progress.
   Confirm.ask({title, text, items:[...], choices:[[value,label],...], ok:'Clear'}) resolves to the chosen value
   (or true when there are no choices), or null if the user cancels. Cancel is the big, safe button. */
(function(){
const css=`.cf-scrim{position:fixed;inset:0;z-index:50;background:rgba(10,4,20,.5);display:grid;place-items:center;padding:20px;opacity:0;transition:opacity .18s}
.cf-scrim.on{opacity:1}
.cf{width:100%;max-width:360px;background:var(--card);color:var(--ink);border-radius:22px;padding:20px 18px 16px;box-shadow:0 20px 50px -20px rgba(0,0,0,.5);font:15px/1.45 Mukta,system-ui,sans-serif}
.cf h3{font:800 19px/1.25 Outfit,sans-serif;margin:0 0 6px}
.cf p{margin:0 0 8px;color:var(--soft)}
.cf ul{margin:0 0 12px;padding-left:20px}
.cf li{margin:2px 0}
.cf label{display:flex;gap:10px;align-items:center;padding:9px 12px;border:1.5px solid var(--line);border-radius:12px;margin:0 0 6px;font-weight:600;cursor:pointer}
.cf label:has(input:checked){border-color:var(--bad)}
.cf input{accent-color:var(--bad);width:18px;height:18px;margin:0}
.cf .bt{display:grid;gap:8px;margin-top:14px}
.cf button{font:800 16px Outfit,sans-serif;height:48px;border-radius:14px;border:0;cursor:pointer}
.cf .no{background:var(--ink);color:var(--card)}
.cf .yes{background:transparent;color:var(--bad);box-shadow:inset 0 0 0 1.5px var(--bad)}`;
let st=null;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ask(o){
  if(!st){st=document.createElement('style');st.textContent=css;document.head.appendChild(st)}
  return new Promise(res=>{
    const s=document.createElement('div');s.className='cf-scrim';
    s.innerHTML=`<div class="cf" role="alertdialog" aria-modal="true" aria-labelledby="cfh"><h3 id="cfh">${E(o.title)}</h3>${o.text?`<p>${E(o.text)}</p>`:''}`+
      (o.choices?o.choices.map(([v,l],k)=>`<label><input type="radio" name="cfc" value="${E(v)}" ${k?'':'checked'}>${E(l)}</label>`).join(''):'')+
      (o.items?`<p style="margin-top:10px">This erases:</p><ul>${o.items.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:'')+
      `<p>${E(o.note||'This cannot be undone.')}</p><div class="bt"><button class="no" data-r="0">Cancel</button><button class="yes" data-r="1">${E(o.ok||'Clear')}</button></div></div>`;
    document.body.appendChild(s);requestAnimationFrame(()=>s.classList.add('on'));s.querySelector('.no').focus();
    const done=v=>{s.remove();document.removeEventListener('keydown',key);res(v)};
    const key=e=>{if(e.key==='Escape')done(null)};document.addEventListener('keydown',key);
    s.addEventListener('click',e=>{if(e.target===s)return done(null);const b=e.target.closest('[data-r]');if(!b)return;
      if(b.dataset.r==='0')return done(null);const c=s.querySelector('input[name=cfc]:checked');done(c?c.value:true)});
  });
}
window.Confirm={ask};
})();
