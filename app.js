import {pairs,rankPairs,fontUrl} from './data.js';

const $ = selector => document.querySelector(selector);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = () => reduceMotion.matches ? 'instant' : 'smooth';
const carousel=$('#pair-carousel'),track=$('#pair-track');
let orderedPairs=[...pairs],activeIndex=0,selectedPair=pairs[0],suppressClick=false;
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
}
let carouselFrame=0;
carousel.addEventListener('scroll',()=>{if(!carouselFrame)carouselFrame=requestAnimationFrame(()=>{updateCarousel();carouselFrame=0;});},{passive:true});
carousel.addEventListener('keydown',event=>{const keys={ArrowRight:activeIndex+1,ArrowLeft:activeIndex-1,Home:0,End:orderedPairs.length-1};if(event.key in keys){event.preventDefault();goToCard(keys[event.key]);}});
// Leave vertical scrolling to the page, including over the carousel.
track.addEventListener('click', event => {
  const card = event.target.closest('.pair-card');
  if (card && !suppressClick && !event.target.closest('button')) goToCard([...track.children].indexOf(card));
});
let drag=null;
carousel.addEventListener('pointerdown',event=>{if(event.pointerType!=='mouse'||event.button!==0)return;drag={x:event.clientX,left:carousel.scrollLeft,id:event.pointerId,moved:false};suppressClick=false;});
carousel.addEventListener('pointermove',event=>{if(!drag)return;const delta=event.clientX-drag.x;if(Math.abs(delta)>6){drag.moved=true;suppressClick=true;carousel.classList.add('dragging');carousel.setPointerCapture(event.pointerId);carousel.scrollLeft=drag.left-delta;}});
const finishDrag=()=>{if(!drag)return;const moved=drag.moved;drag=null;carousel.classList.remove('dragging');if(moved){updateCarousel();goToCard(activeIndex);setTimeout(()=>{suppressClick=false;},0);}};
carousel.addEventListener('pointerup',finishDrag);carousel.addEventListener('pointercancel',finishDrag);
new ResizeObserver(()=>{goToCard(activeIndex,false);updateCarousel();}).observe(carousel);

const questions = [
  [
    "project",
    "Для какого проекта?",
    [
      "Любой проект",
      "Плакат",
      "Сайт",
      "Презентация",
      "Журнал",
      "Бренд"
    ]
  ],
  [
    "mood",
    "Какое настроение?",
    [
      "Любое настроение",
      "Спокойное",
      "Серьёзное",
      "Игривое",
      "Смелое",
      "Элегантное"
    ]
  ],
  [
    "role",
    "Где будет работать шрифт?",
    [
      "Заголовок и основной текст",
      "Только заголовок",
      "Только основной текст"
    ]
  ],
  [
    "shape",
    "Какой характер букв ближе?",
    [
      "Любая форма",
      "С засечками",
      "Без засечек",
      "Рукописный"
    ]
  ],
  [
    "contrast",
    "Какой контраст нужен?",
    [
      "Любой контраст",
      "Выраженный",
      "Мягкий"
    ]
  ],
  [
    "audience",
    "Для кого проект?",
    [
      "Любая аудитория",
      "Широкая",
      "Молодёжная",
      "Взрослая"
    ]
  ]
];
const wizard = $('#wizard'), options = $('#options'), next = $('#next');
const answers = {};
let step = 0;
function drawStep() {
  const done = step === questions.length;
  const title = $('#question');
  options.replaceChildren();
  $('#progress').textContent = done ? 'Результаты подбора' : `Вопрос ${step+1} из ${questions.length}`;
  $('.meter div').style.width = (done ? 100 : (step+1)*100/questions.length)+'%';
  next.textContent = done ? 'Начать заново' : step===5 ? 'Показать пары' : 'Далее';
  next.disabled = false;
  options.classList.toggle('results',done);
  if (done) {
    title.textContent = 'Подходящие пары';
    const filters = Object.fromEntries(questions.map(([key,,values])=>[key,values[answers[key]] || '']));
    rankPairs(filters).slice(0,3).forEach(pair=>{
      const item = el('button','result');
      const heading = el('span','result-title',pair.title.replace('\n',' '));
      const body = el('span','result-copy',pair.text);
      heading.style.fontFamily=pair.head;
      body.style.fontFamily=pair.body;
      const name=el('span','result-name',pair.head+' + '+pair.body);
      item.append(name);
      if(filters.role!=='Только основной текст')item.append(heading);
      if(filters.role!=='Только заголовок')item.append(body);
      item.append(el('span','result-action','Примерить пару'));
      item.onclick=()=>{
        selectPair(pair.id);
        wizard.close('try');
      };
      options.append(item);
    });
  } else {
    const [key,label,values]=questions[step];
    title.textContent=label;
    next.disabled=answers[key]===undefined;
    values.forEach((value,i)=>{
      const tile=el('button','choice',value);
      tile.setAttribute('aria-pressed',String(answers[key]===i));
      tile.onclick=()=>{
        answers[key]=i;
        for(const other of options.children)other.setAttribute('aria-pressed',String(other===tile));
        next.disabled=false;
      };
      options.append(tile);
    });
  }
  wizard.scrollTop=0;
  title.focus({preventScroll:true});
  if (!reduceMotion.matches) $('#stage').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
}
$('#start').onclick=()=>{
  wizard.returnValue='';
  document.body.classList.add('modal-open');
  wizard.showModal();
  drawStep();
};
$('#dismiss').onclick=()=>wizard.close();
$('#back').onclick=()=>{
  if (!step) return wizard.close();
  step--;
  drawStep();
};
next.onclick=()=>{
  if(step===questions.length){
    step=0;
    for(const key in answers)delete answers[key];
  } else step++;
  drawStep();
};
wizard.onclose=()=>{
  document.body.classList.remove('modal-open');
  const tryPair=wizard.returnValue==='try';
  (tryPair?$('#preview-pair'):$('#start')).focus({preventScroll:true});
  if(tryPair)$('#tryon').scrollIntoView({behavior:smooth()});
};

let showAll=false;
function renderCatalog(){
  const query=$('#font-search').value.trim().toLocaleLowerCase('ru');
  const matching=uniqueFonts.filter(name=>name.toLocaleLowerCase('ru').includes(query));
  const names=query||showAll?matching:['Yeseva One','Lora','Golos Text'];
  const list=$('#catalog-results');
  if(list.classList.contains('is-visible')) list.classList.add('entered');
  list.replaceChildren();
  names.forEach(name=>{const row=el('div','catalog-row'),title=el('span','font-name',name);title.style.fontFamily=`'${name}'`;const button=el('button','','Примерить');button.setAttribute('aria-label',`Примерить шрифт ${name}`);button.addEventListener('click',()=>{selectPair(pairs.find(p=>p.head===name||p.body===name).id);$('#tryon').scrollIntoView({behavior:smooth()});});row.append(title,button);list.append(row);});
  if(!names.length){list.append(el('p','catalog-empty','Такого шрифта пока нет. Попробуйте другое название или выберите готовую пару.'));}
  $('#catalog-more').hidden=!!query;
  $('#catalog-more').textContent=showAll?'Свернуть список':'Показать все 30 шрифтов';
  $('#catalog-more').setAttribute('aria-expanded',String(showAll));
  $('#search-status').textContent=query?`Найдено: ${matching.length}`:'';
}
$('#search-form').addEventListener('submit',event=>{event.preventDefault();if(!$('#font-search').value.trim())showAll=true;renderCatalog();});
$('#font-search').addEventListener('input',()=>renderCatalog());$('#catalog-more').addEventListener('click',()=>{showAll=!showAll;renderCatalog();if(!showAll)$('#catalog-title').scrollIntoView({behavior:'instant'});});

function updateLicenses(pair){
  const grid=$('#license-cards');
  if(grid.classList.contains('is-visible')) grid.classList.add('entered');
  grid.replaceChildren();
  [pair.head,pair.body].forEach(name=>{
    const card=el('article','license-card'),title=el('h3','',name);
    const text=el('p','','Бесплатно для личных и коммерческих проектов.');
    const link=el('a','button button-dark','Открыть в Google Fonts');link.href=fontUrl(name);link.target='_blank';link.rel='noopener noreferrer';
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
  $('#why-letter').style.fontFamily=`'${selectedPair.head}'`;
  $('#why-sample').style.fontFamily=selectedPair.body;
  $('#why-sample').textContent=selectedPair.text;
  updateLicenses(selectedPair);applyText(false);$('#preview-status').textContent=`Выбрана пара ${selectedPair.head} + ${selectedPair.body}.`;
}
let customSize = false;
function updateSize(){
  if(!customSize) $('#font-size').value = innerWidth<701 ? Math.min(56,Math.floor(innerWidth*.12)) : 72;
  const px=Number($('#font-size').value);$('#font-size-value').textContent=px+' px';$('#preview-head').style.fontSize=px+'px';}
function applyText(announce=true){
  $('#preview-head').textContent=$('#headline-input').value||'Ваш заголовок';$('#preview-body').textContent=$('#body-input').value||'Ваш основной текст';updateSize();
  if(!reduceMotion.matches){const box=$('.preview-type');box.classList.remove('preview-flash');void box.offsetWidth;box.classList.add('preview-flash');}
  if(announce)$('#preview-status').textContent=`Текст обновлён. ${selectedPair.head} + ${selectedPair.body}.`;
}
pairs.forEach(pair=>{const option=el('option','',`${pair.head} + ${pair.body}`);option.value=pair.id;$('#preview-pair').append(option);});
$('#preview-pair').addEventListener('change',event=>selectPair(event.target.value));
$('#try-form').addEventListener('submit',event=>{event.preventDefault();applyText();if(innerWidth<1001)$('#preview').scrollIntoView({behavior:smooth(),block:'center'});});
$('#font-size').addEventListener('input',()=>{customSize=true;updateSize();});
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
document.querySelectorAll('.reveal, .motion-group').forEach(node=>observer.observe(node));
reduceMotion.addEventListener('change',()=>{document.body.classList.toggle('motion-enabled',!reduceMotion.matches);updateScroll();});


renderCards(1);renderCatalog();selectPair(pairs[0].id);updateScroll();

// Align the ink of the capital to the lowercase у, independent of font metrics.
const measure = document.createElement('canvas').getContext('2d');
function inkOffset(node, glyph) {
  const style = getComputedStyle(node);
  measure.font = style.fontSize+' '+style.fontFamily;
  const m = measure.measureText(glyph);
  return (parseFloat(style.lineHeight)+m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2-m.actualBoundingBoxAscent;
}
function alignLetter(){
  const title=$('#hero-title'), letter=$('.hero-letter');
  const top=$('.hero-content').offsetTop+title.offsetTop+parseFloat(getComputedStyle(title).lineHeight);
  letter.style.setProperty('--align',top+inkOffset(title,'у')-inkOffset(letter,'Ш')+'px');
}
document.fonts.ready.then(alignLetter);
addEventListener('resize',alignLetter);
