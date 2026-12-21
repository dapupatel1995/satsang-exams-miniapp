import { exams, findExam } from './catalog.mjs';
import { state, lastKey, marks } from './state.mjs?v=3';
const select = document.getElementById('exam');
const list = document.getElementById('list');
for (const e of exams) select.add(new Option(e.name,e.id));
select.value = findExam(new URLSearchParams(location.search).get('x'))?.id || exams[0].id;
function draw() {
  const exam = findExam(select.value);
  Tabs.mount({active:'books',base:'../',x:exam.id});
  list.replaceChildren();
  for (const book of exam.books) {
    const a = document.createElement('a'); a.className='book';
    a.href='reader.html?v=3&x='+exam.id+'&b='+book.id;
    const icon=document.createElement('span'); icon.className='cover'; icon.innerHTML='<svg width="27" height="27" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21"/></svg>'; icon.setAttribute('aria-hidden','true');
    const copy=document.createElement('span');
    const title=document.createElement('strong');title.textContent=book.title;
    const desc=document.createElement('small');
    const page=state.get(lastKey(exam.id,book.id));
    const count=marks(exam.id,book.id).length;
    desc.textContent=(page?'Page '+page:'PDF textbook')+(count?' · '+count+' bookmark'+(count===1?'':'s'):'');
    const arrow=document.createElement('span');arrow.className='arrow';arrow.textContent=page?'Continue Reading':'Read Book';
    copy.append(title,desc);a.append(icon,copy,arrow);list.append(a);
  }
}
select.addEventListener('change',()=>{history.replaceState(null,'','?v=3&x='+select.value);draw()});
App.back('../?tab=home');
draw();state.ready.then(draw);state.onChange(draw);
