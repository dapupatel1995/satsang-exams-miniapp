import { exams, findExam } from './catalog.mjs';
import { state, lastKey, marks } from './state.mjs';
const select = document.getElementById('exam');
const list = document.getElementById('list');
for (const e of exams) select.add(new Option(e.name,e.id));
select.value = findExam(new URLSearchParams(location.search).get('x'))?.id || exams[0].id;
function draw() {
  const exam = findExam(select.value);
  list.replaceChildren();
  for (const book of exam.books) {
    const a = document.createElement('a'); a.className='book';
    a.href='reader.html?x='+exam.id+'&b='+book.id;
    const icon=document.createElement('span'); icon.className='cover'; icon.textContent='▤'; icon.setAttribute('aria-hidden','true');
    const copy=document.createElement('span');
    const title=document.createElement('strong');title.textContent=book.title;
    const desc=document.createElement('small');
    const page=state.get(lastKey(exam.id,book.id));
    desc.textContent=(Number.isInteger(page)&&page>0?'Continue · Page '+page:'Read textbook')+(marks(exam.id,book.id).length?' · '+marks(exam.id,book.id).length+' bookmarks':'');
    const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent='›';arrow.setAttribute('aria-hidden','true');
    copy.append(title,desc);a.append(icon,copy,arrow);list.append(a);
  }
}
select.addEventListener('change',()=>{history.replaceState(null,'','?x='+select.value);draw()});
App.back('../?tab=study');
document.getElementById('saveStatus').textContent=state.cloud?'Reading progress syncs through Telegram when available.':'Reading progress stays in this browser.';
draw();state.ready.then(draw);state.onChange(draw);
