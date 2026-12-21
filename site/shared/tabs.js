/* Bottom tab bar: Home, Study, Books, Practice, Notebook.
   Shown on the dashboard, Books and My Notebook. Flashcards, notes and the game are full-screen focus pages without it.
   Tabs.mount({active:'home'|'study'|'books'|'practice'|'notebook', base:'' or '../', x:examId, onTab:fn(tab) (home page only), leave:fn(href) (save before leaving)}) */
(function(){
const css=`
.tabbar{position:fixed;left:0;right:0;bottom:0;z-index:15;background:color-mix(in srgb,var(--card) 92%,transparent);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);box-shadow:0 -1px 0 color-mix(in srgb,var(--ink) 9%,transparent);padding:0 max(6px,var(--sr)) var(--sb) max(6px,var(--sl))}
.tabbar .in{max-width:560px;margin:0 auto;display:grid;grid-template-columns:repeat(5,minmax(0,1fr))}
.tabbar a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;height:58px;text-decoration:none;color:var(--soft);font:600 clamp(10px,3vw,12px)/1.1 Outfit,sans-serif;letter-spacing:.01em;position:relative;transition:color .15s}
.tabbar a svg{width:24px;height:24px;transition:transform .2s cubic-bezier(.2,.7,.3,1)}
.tabbar a[aria-current=page]{color:var(--acc)}
.tabbar a[aria-current=page] svg{transform:translateY(-1px)}
.tabbar a[aria-current=page]::before{content:"";position:absolute;top:6px;width:52px;height:30px;border-radius:15px;background:color-mix(in srgb,var(--acc) 14%,transparent);z-index:-1}
.tabbar a:active svg{transform:scale(.9)}
.tabbar a:focus-visible{outline:2px solid var(--acc);outline-offset:-4px;border-radius:12px}
.tabbar .dotn{position:absolute;top:6px;left:calc(50% + 8px);min-width:16px;height:16px;border-radius:8px;background:var(--bad);color:#fff;font:800 10px/16px Outfit,sans-serif;text-align:center;padding:0 4px}
body.has-tabs .wrap{padding-bottom:calc(84px + var(--sb))}
@media (prefers-reduced-motion:reduce){.tabbar a,.tabbar a svg{transition:none}}`;
const I={
 books:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21"/></svg>',
 home:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9"/></svg>',
 study:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="3" y="6" width="13" height="15" rx="3"/><path d="M8 3h10a3 3 0 0 1 3 3v12"/></svg>',
 practice:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9" fill="currentColor"/></svg>',
 notebook:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6z"/><path d="M6 3v18M3.5 7H6M3.5 12H6M3.5 17H6M10 8h5M10 12h5"/></svg>'};
const L={home:'Home',study:'Study',books:'Books',practice:'Practice',notebook:'Notebook'};
let nav=null,opts={};
function hrefOf(t){const b=opts.base||'';return ['notebook','books'].includes(t)?b+t+'/?x='+encodeURIComponent(opts.x||''):(b||'./')+'?tab='+t}
function paint(){nav.innerHTML='<div class="in">'+['home','study','books','practice','notebook'].map(t=>`<a href="${hrefOf(t)}" data-tab="${t}"${t===opts.active?' aria-current="page"':''}>${I[t]}<span>${L[t]}</span>${t==='practice'&&opts.badge?`<span class="dotn">${opts.badge>99?'99+':opts.badge}</span>`:''}</a>`).join('')+'</div>'}
window.Tabs={
  mount(o){opts=Object.assign({},opts,o);
    if(!nav){const s=document.createElement('style');s.textContent=css;document.head.appendChild(s);
      nav=document.createElement('nav');nav.className='tabbar';nav.setAttribute('aria-label','Main');document.body.appendChild(nav);
      nav.addEventListener('click',e=>{const a=e.target.closest('a[data-tab]');if(!a)return;const t=a.dataset.tab;
        try{window.App&&App.haptic('light')}catch(_){}
        if(opts.onTab&&!['notebook','books'].includes(t)){e.preventDefault();opts.onTab(t);return}
        if(t===opts.active){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});return}
        if(opts.leave){e.preventDefault();opts.leave(a.getAttribute('href'))}})}
    document.body.classList.add('has-tabs');nav.hidden=false;if(opts.acc)nav.style.setProperty('--acc',opts.acc);paint()},
  set(t){opts.active=t;if(nav)paint()},
  badge(n){opts.badge=n;if(nav)paint()},
  hide(){if(nav)nav.hidden=true;document.body.classList.remove('has-tabs')}
};
})();
