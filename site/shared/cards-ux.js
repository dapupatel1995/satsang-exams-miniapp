/* First-time swipe tip for the flashcard pages: the first time someone sees an answer,
   show "← Again · Got it →" over the card and nudge it once. Never shown again after that
   (kept in this browser and in the synced app prefs, so other devices skip it too). */
(function(){
const K='hint_swipe',card=document.getElementById('card'),stage=document.getElementById('stage');if(!card||!stage)return;
const seen=()=>{try{if(localStorage.getItem('ux:'+K))return true}catch(e){}return !!(window.Prefs&&Prefs.get(K))};
let tip=null;
function done(){if(!tip)return;tip.remove();tip=null;card.classList.remove('nudge');try{localStorage.setItem('ux:'+K,'1')}catch(e){}try{window.Prefs&&Prefs.set(K,1)}catch(e){}obs.disconnect()}
const hand='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V12m0-1a1.5 1.5 0 0 1 3 0v3.5A6.5 6.5 0 0 1 11.5 21h-.6a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-1.9L8 15V11"/></svg>';
const obs=new MutationObserver(()=>{
  if(tip&&!card.classList.contains('flipped')){done();return}
  if(tip||!card.classList.contains('flipped')||seen())return;
  tip=document.createElement('div');tip.className='coach';tip.setAttribute('role','status');
  tip.innerHTML='<span class="l">← Again</span><span class="hand">'+hand+'</span><span class="r">Got it →</span>';
  stage.appendChild(tip);card.classList.add('nudge');
  setTimeout(()=>{if(tip)card.classList.remove('nudge')},1800);
  setTimeout(()=>{document.addEventListener('pointerdown',done,{once:true,capture:true});document.addEventListener('keydown',done,{once:true,capture:true})},400);
});
obs.observe(card,{attributes:true,attributeFilter:['class']});
})();
