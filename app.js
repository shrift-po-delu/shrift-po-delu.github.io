import {pairs,rankPairs,fontUrl} from './data.js';

const $ = selector => document.querySelector(selector);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = () => reduceMotion.matches ? 'instant' : 'smooth';
const carousel=$('#pair-carousel'),track=$('#pair-track');
let orderedPairs=[...pairs],activeIndex=0,selectedPair=pairs[0],role='',suppressClick=false;
const uniqueFonts=[...new Set(pairs.flatMap(p=>[p.head,p.body]))];
const el=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n;};
const fontSlug=name=>name.toLowerCase().replaceAll(' ','');

function renderCards(startIndex=0){
  track.replaceChildren();
  orderedPairs.forEach((pair,index)=>{
    const card=el('article','pair-card');card.dataset.id=pair.id;
    card.setAttribute('role','group');card.setAttribute('aria-roledescription','карточка');card.setAttribute('aria-label',`${index+1} из ${pairs.length}: ${pair.head} и ${pair.body}`);
    card.style.setProperty('--head-font',`'${pair.head}'`);card.style.setProperty('--body-font',`'${pair.body}'`);
    card.dataset.wide=String(['Unbounded','Montserrat Alternates','Russo One'].includes(pair.head));
    if(role==='Только основной текст')card.classList.add('role-body');
    if(role==='Только заголовок')card.classList.add('role-heading');
    const top=el('div','card-top');top.append(el('span','',pair.label),el('span','',String(pairs.findIndex(p=>p.id===pair.id)+1).padStart(2,'0')));
    const button=el('button','button button-dark','Примерить пару');button.type='button';button.setAttribute('aria-label',`Примерить ${pair.head} и ${pair.body}`);
    button.addEventListener('click',()=>{if(suppressClick)return;selectPair(pair.id);$('#tryon').scrollIntoView({behavior:smooth()});});
    card.append(top,el('h3','card-title',pair.title),el('p','card-text',pair.text),el('p','card-name',`${pair.head} + ${pair.body}`),button);track.append(card);
  });
  requestAnimationFrame(()=>{goToCard(startIndex,false);updateCarousel();});
}
function goToCard(index,animated=true){
  const cards=[...track.children];index=Math.max(0,Math.min(index,cards.length-1));
  const card=cards[index];if(!card)return;
  carousel.scrollTo({left:card.offsetLeft-carousel.offsetLeft+card.offsetWidth/2-carousel.clientWidth/2,behavior:animated?smooth():'instant'});
}
function updateCarousel(){
  const bounds=carousel.getBoundingClientRect(),center=carousel.scrollLeft+carousel.clientWidth/2;
  let closest=Infinity,nextActive=0;
  [...track.children].forEach((card,index)=>{
    // offsetWidth is untransformed: scaling therefore does not feed back into distance.
    const distance=Math.abs(card.offsetLeft-carousel.offsetLeft+card.offsetWidth/2-center);
    const progress=Math.max(0,1-distance/(card.offsetWidth+12));
    card.style.setProperty('--scale',(0.84+0.16*progress).toFixed(4));
    card.style.setProperty('--opacity',(0.82+0.18*progress).toFixed(3));
    if(distance<closest){closest=distance;nextActive=index;}
  });
  activeIndex=nextActive;
  [...track.children].forEach((card,i)=>card.classList.toggle('is-active',i===activeIndex));
  $('#pair-counter').textContent=`${String(activeIndex+1).padStart(2,'0')} / ${orderedPairs.length}`;
  $('#pair-progress').style.transform=`scaleX(${(activeIndex+1)/orderedPairs.length})`;
  $('#pair-prev').disabled=activeIndex===0;$('#pair-next').disabled=activeIndex===orderedPairs.length-1;
}
let carouselFrame=0;
carousel.addEventListener('scroll',()=>{if(!carouselFrame)carouselFrame=requestAnimationFrame(()=>{updateCarousel();carouselFrame=0;});},{passive:true});
$('#pair-prev').addEventListener('click',()=>goToCard(activeIndex-1));$('#pair-next').addEventListener('click',()=>goToCard(activeIndex+1));
carousel.addEventListener('keydown',event=>{if(event.target!==carousel)return;const keys={ArrowRight:activeIndex+1,ArrowLeft:activeIndex-1,Home:0,End:orderedPairs.length-1};if(event.key in keys){event.preventDefault();goToCard(keys[event.key]);}});
// Vertical wheel advances only when the pointer is over the actual carousel.
// At either end normal page scrolling resumes; trackpad horizontal scroll stays native.
let lastWheel=0;
carousel.addEventListener('wheel',event=>{
  if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||Math.abs(event.deltaY)<3)return;
  const direction=Math.sign(event.deltaY),canMove=direction>0?activeIndex<orderedPairs.length-1:activeIndex>0;
  if(!canMove)return;
  event.preventDefault();const now=performance.now();if(now-lastWheel>380){lastWheel=now;goToCard(activeIndex+direction);}
},{passive:false});
let drag=null;
carousel.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'||event.button!==0)return;drag={x:event.clientX,left:carousel.scrollLeft,id:event.pointerId,moved:false};suppressClick=false;});
carousel.addEventListener('pointermove',event=>{if(!drag)return;const delta=event.clientX-drag.x;if(Math.abs(delta)>6){drag.moved=true;suppressClick=true;carousel.classList.add('dragging');carousel.setPointerCapture(event.pointerId);carousel.scrollLeft=drag.left-delta;}});
const finishDrag=()=>{if(!drag)return;const moved=drag.moved;drag=null;carousel.classList.remove('dragging');if(moved){goToCard(activeIndex);setTimeout(()=>{suppressClick=false;},0);}};
carousel.addEventListener('pointerup',finishDrag);carousel.addEventListener('pointercancel',finishDrag);
new ResizeObserver(()=>{goToCard(activeIndex,false);updateCarousel();}).observe(carousel);

$('#filter-form').addEventListener('submit',event=>{
  event.preventDefault();const filters=Object.fromEntries(new FormData(event.currentTarget));role=filters.role;orderedPairs=rankPairs(filters);renderCards();
  const selected=Object.values(filters).filter(Boolean);const countLabel=selected.length===1?'параметр':selected.length<5?'параметра':'параметров';$('#filter-summary').textContent=selected.length?`${selected.length} ${countLabel}`:'Необязательно';
  const matches=orderedPairs[0].reasons?.filter(x=>x!==role)||[];
  $('#selection-note').textContent=selected.length?(matches.length?`Сначала сочетания по параметрам: ${matches.join(' · ')}. Все 15 пар доступны.`:'Точного совпадения нет. Попробуйте ближайшие сочетания или измените параметры.'):'Листайте сочетания. Центральная карточка — в фокусе.';
  $('#parameters').open=false;carousel.focus({preventScroll:true});carousel.scrollIntoView({behavior:smooth(),block:'center'});
});
$('#filter-form').addEventListener('reset',()=>{role='';orderedPairs=[...pairs];renderCards();$('#filter-summary').textContent='Необязательно';$('#selection-note').textContent='Параметры сброшены. В подборке все 15 пар.';});

function renderCatalog(showAll=false){
  const query=$('#font-search').value.trim().toLocaleLowerCase('ru');
  const matching=uniqueFonts.filter(name=>name.toLocaleLowerCase('ru').includes(query));
  const names=query||showAll?matching:['Yeseva One','Lora','Golos Text'];
  const list=$('#catalog-results');list.replaceChildren();
  names.forEach(name=>{const row=el('div','catalog-row'),title=el('span','font-name',name);title.style.fontFamily=`'${name}'`;const button=el('button','','Примерить');button.setAttribute('aria-label',`Примерить шрифт ${name}`);button.addEventListener('click',()=>{selectPair(pairs.find(p=>p.head===name||p.body===name).id);$('#tryon').scrollIntoView({behavior:smooth()});});row.append(title,button);list.append(row);});
  if(!names.length){list.append(el('p','catalog-empty','Такого шрифта пока нет. Попробуйте другое название или выберите готовую пару.'));}
  $('#catalog-more').hidden=!!query||showAll;
  $('#search-status').textContent=query?`Найдено: ${matching.length}`:showAll?'30 шрифтов с кириллицей и латиницей':'Попробуйте Yeseva One, Lora или Golos Text';
}
$('#search-form').addEventListener('submit',event=>{event.preventDefault();renderCatalog(true);});
$('#font-search').addEventListener('input',()=>renderCatalog());$('#catalog-more').addEventListener('click',()=>renderCatalog(true));

function updateLicenses(pair){
  $('#license-cards').replaceChildren();
  [pair.head,pair.body].forEach(name=>{
    const card=el('article','license-card'),title=el('h3','',name);title.style.fontFamily=`'${name}'`;
    const text=el('p','','Бесплатно для личных и коммерческих проектов.');
    const link=el('a','button button-dark','Открыть в Google Fonts ↗');link.href=fontUrl(name);link.target='_blank';link.rel='noopener noreferrer';
    const meta=el('div','license-meta'),license=name==='Ubuntu'?'Ubuntu Font Licence':'SIL Open Font License 1.1';
    const source=el('a','','Текст лицензии');source.href=`./assets/fonts/LICENSE-${fontSlug(name)}.txt`;source.target='_blank';source.rel='noopener';meta.append(el('span','',license),source);
    card.append(title,text,link,meta);$('#license-cards').append(card);
  });
}
function selectPair(id){
  selectedPair=pairs.find(p=>p.id===id)||pairs[0];$('#preview-pair').value=selectedPair.id;
  $('#preview-label').textContent=`${selectedPair.head} + ${selectedPair.body}`;
  $('#preview-head').style.fontFamily=`'${selectedPair.head}'`;
  $('#preview-body').style.fontFamily=`'${selectedPair.body}'`;
  $('#why-head-title').textContent=`${selectedPair.head} в заголовке`;$('#why-body-title').textContent=`${selectedPair.body} в основном тексте`;
  $('#why-head').textContent=selectedPair.headWhy;$('#why-body').textContent=selectedPair.bodyWhy;$('#why-together').textContent=selectedPair.why;
  $('#why-letter').style.fontFamily=`'${selectedPair.head}'`;$('#cyrillic-sample').style.fontFamily=`'${selectedPair.head}'`;$('#latin-sample').style.fontFamily=`'${selectedPair.body}'`;
  updateLicenses(selectedPair);applyText(false);$('#preview-status').textContent=`Выбрана пара ${selectedPair.head} + ${selectedPair.body}. Ваш текст сохранён в полях примерки.`;
}
function updateSize(){const px=Number($('#font-size').value);$('#font-size-value').textContent=`${px} px`;$('#preview-head').style.fontSize=`clamp(28px, ${px/14.4}vw, ${px}px)`;if(innerWidth<701)$('#preview-head').style.fontSize=`${Math.round(px*.64)}px`;}
function applyText(announce=true){
  $('#preview-head').textContent=$('#headline-input').value||'Ваш заголовок';$('#preview-body').textContent=$('#body-input').value||'Ваш основной текст';updateSize();
  if(!reduceMotion.matches){const box=$('.preview-type');box.classList.remove('preview-flash');void box.offsetWidth;box.classList.add('preview-flash');}
  if(announce)$('#preview-status').textContent=`Текст обновлён. ${selectedPair.head} + ${selectedPair.body}.`;
}
pairs.forEach(pair=>{const option=el('option','',`${pair.head} + ${pair.body}`);option.value=pair.id;$('#preview-pair').append(option);});
$('#preview-pair').addEventListener('change',event=>selectPair(event.target.value));
$('#try-form').addEventListener('submit',event=>{event.preventDefault();applyText();if(innerWidth<1001)$('#preview').scrollIntoView({behavior:smooth(),block:'center'});});
$('#font-size').addEventListener('input',updateSize);
$('#next-preview').addEventListener('click',()=>selectPair(pairs[(pairs.indexOf(selectedPair)+1)%pairs.length].id));
$('#preview-theme').addEventListener('click',()=>{const light=$('#preview').classList.toggle('is-light');$('#preview-theme').setAttribute('aria-label',light?'Включить тёмный фон примерки':'Включить светлый фон примерки');});

// The phone is never persisted, logged or sent. It exists only in this input
// until submit/close. Native dialog provides a focus trap and Escape behaviour.
const dialog=$('#auth-dialog');let lastFocus=null;
function resetAuth(){ $('#auth-form').reset();$('#auth-phone').removeAttribute('aria-invalid');$('#phone-error').textContent='';$('#auth-form').hidden=false;$('#auth-success').hidden=true;$('#auth-title').textContent='Вход по телефону';}
document.querySelectorAll('[data-login]').forEach(button=>button.addEventListener('click',()=>{lastFocus=document.activeElement;resetAuth();dialog.showModal();document.body.classList.add('modal-open');$('#auth-phone').focus();}));
$('#auth-close').addEventListener('click',()=>dialog.close());$('#auth-done').addEventListener('click',()=>{dialog.close();$('#pairs').scrollIntoView({behavior:smooth()});});
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{resetAuth();document.body.classList.remove('modal-open');lastFocus?.focus({preventScroll:true});});
$('#auth-form').addEventListener('submit',event=>{event.preventDefault();const digits=$('#auth-phone').value.replace(/\D/g,'');if(digits.length<10||digits.length>15){$('#phone-error').textContent='Введите номер: от 10 до 15 цифр.';$('#auth-phone').setAttribute('aria-invalid','true');$('#auth-phone').focus();return;}$('#auth-phone').value='';$('#auth-form').hidden=true;$('#auth-success').hidden=false;$('#auth-title').textContent='Готово';$('#auth-done').focus();});
$('#auth-phone').addEventListener('input',()=>{$('#auth-phone').removeAttribute('aria-invalid');$('#phone-error').textContent='';});

const menuToggle=$('.menu-toggle');menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');$('#mobile-nav').hidden=!open;});
$('#mobile-nav').addEventListener('click',event=>{if(event.target.closest('a')){menuToggle.setAttribute('aria-expanded','false');$('#mobile-nav').hidden=true;}});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!$('#mobile-nav').hidden){menuToggle.setAttribute('aria-expanded','false');$('#mobile-nav').hidden=true;menuToggle.focus();}});

// A single frame per scroll: only transform/opacity, no continuous animation loop.
let pageFrame=0;
function updateScroll(){
  const y=scrollY,total=document.documentElement.scrollHeight-innerHeight;
  $('.reading-progress').style.transform=`scaleX(${total>0?y/total:0})`;
  if(!reduceMotion.matches){
    const hero=$('.hero'),inHero=y<hero.offsetHeight;
    if(inHero){$('.hero-image').style.transform=`translateY(${y*.12}px) scale(1.04)`;$('.hero-letter').style.transform=`translateY(${y*-.09}px)`;}
    const language=$('.language-section'),rect=language.getBoundingClientRect();
    if(rect.top<innerHeight&&rect.bottom>0){const offset=(rect.top+rect.height/2-innerHeight/2)*.04;$('.language-image').style.transform=`translateY(${Math.max(-20,Math.min(20,offset))}px) scale(1.08)`;}
  }
  pageFrame=0;
}
addEventListener('scroll',()=>{if(!pageFrame)pageFrame=requestAnimationFrame(updateScroll);},{passive:true});
addEventListener('resize',()=>{updateSize();if(innerWidth>700){$('#mobile-nav').hidden=true;menuToggle.setAttribute('aria-expanded','false');}updateScroll();},{passive:true});
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08,rootMargin:'0px 0px -24px 0px'});
if(!reduceMotion.matches)document.body.classList.add('motion-enabled');
document.querySelectorAll('.reveal').forEach(node=>observer.observe(node));
reduceMotion.addEventListener('change',()=>{document.body.classList.toggle('motion-enabled',!reduceMotion.matches);updateScroll();});

renderCards(1);renderCatalog();selectPair(pairs[0].id);updateScroll();
