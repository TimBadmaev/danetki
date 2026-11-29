'use strict';
const ALL='Все';
const CATEGORIES=[{"name":"Детективы","icon":"🕵️","desc":"Улики, обман и неожиданные расследования"},{"name":"Тайны и мистика","icon":"🌒","desc":"Странные события с логичным объяснением"},{"name":"История","icon":"🏛️","desc":"Загадки в декорациях прошлого"},{"name":"Мифы и легенды","icon":"⚡","desc":"Боги, герои и секреты древних сказаний"},{"name":"Любовь и отношения","icon":"💌","desc":"Свидания, чувства и недоразумения"},{"name":"Жизнь и быт","icon":"🏡","desc":"Неожиданное рядом с нами"},{"name":"Юмор и абсурд","icon":"😄","desc":"Весёлые ситуации с подвохом"},{"name":"Путешествия","icon":"🌍","desc":"Дороги, города и приключения"},{"name":"Наука и техника","icon":"🔬","desc":"Гаджеты, физика и хитрые явления"},{"name":"Природа и животные","icon":"🌿","desc":"Животные и загадки природы"},{"name":"Логика и парадоксы","icon":"🧩","desc":"Нестандартное мышление без подсказки"}];
const KEY='danetki-curated-v2-progress';
const el=id=>document.getElementById(id);
const levelName=['','Лёгкая','Средняя','Сложная'];
let state={done:[],fav:[]};
try{const stored=JSON.parse(localStorage.getItem(KEY)||'{}');if(Array.isArray(stored.done))state.done=stored.done.filter(Number.isInteger);if(Array.isArray(stored.fav))state.fav=stored.fav.filter(Number.isInteger)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}};
let current=null, category=ALL, seconds=0, ticker=null, roundCount=0, shownHints=0, answerShown=false, toastTimer=null;
let filtered=[];
// Путь хранится отдельно от прогресса, чтобы прежние 184 отметки не пропали.
let levelMode='progressive';
try {const saved=localStorage.getItem('danetki-v5-level-mode');if(['progressive','1','2','3'].includes(saved)) levelMode=saved;}catch(e){}
const modeNames={progressive:'По нарастающей','1':'Новичок','2':'Опытный','3':'Эксперт'};
function ordered(items){return items.slice().sort((a,b)=>a.level-b.level||a.id-b.id)}
function currentPool(){return ordered(STORIES.filter(s=>(category===ALL||s.cat===category)&&(levelMode==='progressive'||String(s.level)===levelMode)))}
function firstUnplayed(excludeId){const pool=currentPool();return pool.find(s=>!state.done.includes(s.id)&&s.id!==excludeId)||pool.find(s=>s.id!==excludeId)||pool[0]}
function chooseLevel(mode){
 if(!['progressive','1','2','3'].includes(mode))return;
 levelMode=mode;
 try{localStorage.setItem('danetki-v5-level-mode',mode)}catch(e){}
 el('difficulty').value=mode==='progressive'?'all':mode;
 document.querySelectorAll('.levelCard').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 const detail=mode==='progressive'?'сначала лёгкие, затем средние и сложные.':mode==='1'?'короткие задачи для разминки.':mode==='2'?'более хитрые сюжеты.':'самые сложные разгадки.';
 el('levelSelection').textContent='Выбран режим «'+modeNames[mode]+'»: '+detail;
 updateStartPanel();draw();
}
function updateStartPanel(){
 const pool=currentPool(),played=pool.filter(s=>state.done.includes(s.id)).length;
 el('startSummary').textContent=(levelMode==='progressive'?'🚀 ':'★ ')+modeNames[levelMode]+' · '+(category===ALL?'все темы':category);
 el('startSub').textContent='Историй: '+pool.length+' · осталось непройденных: '+(pool.length-played)+'. '+(levelMode==='progressive'?'Порядок: ★ → ★★ → ★★★.':'Можно в любой момент сменить уровень.');
}

function safe(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fmt(n){return String(n).padStart(2,'0')}
function toast(t){const x=el('toast');x.textContent=t;x.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.classList.remove('show'),1800)}
function setDoneLabel(){el('doneTop').textContent=`${state.done.length}/${STORIES.length}`}
function setCategory(name,shouldScroll=false){category=name;categories();updateStartPanel();draw();if(shouldScroll){el('storyListHeader').scrollIntoView({behavior:'smooth',block:'start'})}}
function categories(){
  const counts=Object.fromEntries(CATEGORIES.map(c=>[c.name,STORIES.filter(s=>s.cat===c.name).length]));const mixes=Object.fromEntries(CATEGORIES.map(c=>[c.name,[1,2,3].map(l=>STORIES.filter(s=>s.cat===c.name&&s.level===l).length)]));
  const choices=[{name:ALL,icon:'✨'},...CATEGORIES];
  el('chips').innerHTML=choices.map(c=>`<button class="chip" data-cat="${safe(c.name)}" aria-pressed="${c.name===category}">${c.icon} ${safe(c.name)} <span class="chipCount">${c.name===ALL?STORIES.length:counts[c.name]}</span></button>`).join('');
  el('chips').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setCategory(b.dataset.cat)));
  el('topicGrid').innerHTML=CATEGORIES.map(c=>`<button class="topicCard" data-cat="${safe(c.name)}" aria-pressed="${c.name===category}"><span class="topicIcon" aria-hidden="true">${c.icon}</span><span class="topicName">${safe(c.name)}</span><span class="topicDesc">${safe(c.desc)}</span><span class="topicCount">${counts[c.name]} историй <span aria-hidden="true">↗</span></span><span class="levelMix">★ ${mixes[c.name][0]} · ★★ ${mixes[c.name][1]} · ★★★ ${mixes[c.name][2]}</span></button>`).join('');
  el('topicGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>setCategory(b.dataset.cat,true)));
}
function getFiltered(){const term=el('search').value.trim().toLocaleLowerCase('ru');const diff=el('difficulty').value;const prog=el('progress').value;const origin=el('originFilter').value;return STORIES.filter(s=>(category===ALL||s.cat===category)&&(origin==='all'||origin==='classic'&&s.origin==='Классика и вариации'||origin==='original'&&s.origin==='Авторская')&&(levelMode==='progressive'||String(s.level)===levelMode)&&(!diff||diff==='all'||String(s.level)===diff)&&(prog==='all'||prog==='new'&&!state.done.includes(s.id)||prog==='done'&&state.done.includes(s.id)||prog==='fav'&&state.fav.includes(s.id))&&(!term||`${s.title} ${s.story} ${s.cat}`.toLocaleLowerCase('ru').includes(term)))}
function draw(){filtered=ordered(getFiltered());el('found').textContent=`${filtered.length} из ${STORIES.length}`;el('library').innerHTML=filtered.length?filtered.map(s=>`<button class="item" data-id="${s.id}" aria-label="Открыть историю: ${safe(s.title)}"><div class="itemtop"><span class="num">ИСТОРИЯ #${fmt(s.id)}</span><span class="mark ${state.done.includes(s.id)?'statusdone':''}">${state.done.includes(s.id)?'✓ Пройдена':state.fav.includes(s.id)?'♥ В избранном':'● Новая'}</span></div><h3>${safe(s.title)}</h3><p>${safe(s.story)}</p><div class="meta"><span class="tag">${safe(s.cat)}</span>${s.origin==='Классика и вариации'?'<span class="tag tagClassic">★ Классика</span>':''}<span class="tag level">${'★'.repeat(s.level)}${'☆'.repeat(3-s.level)}</span></div></button>`).join(''):'<div class="emptystate">По этим условиям историй не нашлось. Попробуйте другой фильтр.</div>';el('library').querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>show(Number(b.dataset.id))))}
function clearRound(){seconds=0;roundCount=0;shownHints=0;answerShown=false;el('hints').innerHTML='';el('hintOne').disabled=false;el('hintTwo').disabled=false;el('solutionBox').classList.add('hidden');el('reveal').textContent='🔒 Показать развязку';el('reveal').setAttribute('aria-expanded','false');el('feedback').className='feedback muted';el('feedback').textContent='Выберите ответ на вопрос игроков';el('countQuestions').textContent='0 ответов';el('timer').textContent='00:00';clearInterval(ticker);ticker=setInterval(()=>{seconds++;el('timer').textContent=`${fmt(Math.floor(seconds/60))}:${fmt(seconds%60)}`},1000)}
function show(id){const s=STORIES.find(x=>x.id===id);if(!s)return;current=s;el('catalog').classList.add('off');el('game').classList.add('on');el('gcat').textContent=s.cat;el('gdiff').textContent='★'.repeat(s.level)+' '+levelName[s.level];el('gtitle').textContent=s.title;el('gstory').textContent=s.story;el('solution').textContent=s.solution;el('qa').innerHTML=s.qa.map(x=>`<div class="qItem">${safe(x.q)} <span class="${x.a==='Да'?'aYes':x.a==='Нет'?'aNo':'aNa'}">${safe(x.a)}</span></div>`).join('');el('position').textContent=`История ${s.id} из ${STORIES.length}`;updateGameStatus();clearRound();window.scrollTo({top:0,behavior:'instant'});try{history.replaceState(null,'','#game-'+s.id)}catch(e){}}
function updateGameStatus(){if(!current)return;el('favorite').textContent=state.fav.includes(current.id)?'♥':'♡';el('favorite').setAttribute('aria-label',state.fav.includes(current.id)?'Убрать из избранного':'Добавить в избранное');el('gstatus').textContent=state.done.includes(current.id)?'✓ Пройдена':'● Новая';el('markDone').textContent=state.done.includes(current.id)?'↩ Вернуть в непройденные':'✓ Отметить как пройденную'}
function home(){el('game').classList.remove('on');el('catalog').classList.remove('off');clearInterval(ticker);setDoneLabel();draw();window.scrollTo({top:0,behavior:'instant'});try{history.replaceState(null,'','#catalog')}catch(e){}}
function answer(text){const fb=el('feedback');fb.className='feedback';fb.textContent=text;fb.style.color=text==='Да'?'var(--mint)':text==='Нет'?'var(--red)':'var(--gold)';roundCount++;el('countQuestions').textContent=`${roundCount} ${roundCount%10===1&&roundCount%100!==11?'ответ':([2,3,4].includes(roundCount%10)&&![12,13,14].includes(roundCount%100)?'ответа':'ответов')}`}
function hint(n){if(!current)return;if(n===2&&shownHints===0){hint(1)}if(n<=shownHints)return;shownHints=n;el('hints').insertAdjacentHTML('beforeend',`<div class="hint"><b>Подсказка ${n}:</b> ${safe(current.hints[n-1])}</div>`);el('hint'+(n===1?'One':'Two')).disabled=true}
function toggleSolution(){if(!current)return;answerShown=!answerShown;el('solutionBox').classList.toggle('hidden',!answerShown);el('reveal').textContent=answerShown?'🙈 Скрыть развязку':'🔒 Показать развязку';el('reveal').setAttribute('aria-expanded',String(answerShown))}
function next(){if(!current)return;const pool=currentPool();if(!pool.length){home();return}const index=pool.findIndex(x=>x.id===current.id);let target=null;for(let step=1;step<=pool.length;step++){const s=pool[(Math.max(index,0)+step)%pool.length];if(!state.done.includes(s.id)&&s.id!==current.id){target=s;break}}target=target||pool.find(s=>s.id!==current.id)||pool[0];show(target.id)}
function random(){const pool=currentPool();const candidates=pool.filter(s=>!state.done.includes(s.id)&&s.id!==current?.id);const list=candidates.length?candidates:pool;if(list.length)show(list[Math.floor(Math.random()*list.length)].id)}
el('search').addEventListener('input',draw);el('difficulty').addEventListener('change',()=>chooseLevel(el('difficulty').value==='all'?'progressive':el('difficulty').value));el('progress').addEventListener('change',draw);el('originFilter').addEventListener('change',draw);el('randomHero').addEventListener('click',random);el('startUnplayed').addEventListener('click',()=>{const s=firstUnplayed();if(s)show(s.id)});el('startRound').addEventListener('click',()=>{const s=firstUnplayed();if(s)show(s.id)});document.querySelectorAll('.levelCard').forEach(b=>b.addEventListener('click',()=>chooseLevel(b.dataset.mode)));el('back').addEventListener('click',home);el('logoHome').addEventListener('click',e=>{e.preventDefault();home()});
el('yesBtn').addEventListener('click',()=>answer('Да'));el('noBtn').addEventListener('click',()=>answer('Нет'));el('naBtn').addEventListener('click',()=>answer('Не имеет значения'));
el('hintOne').addEventListener('click',()=>hint(1));el('hintTwo').addEventListener('click',()=>hint(2));el('reveal').addEventListener('click',toggleSolution);el('resetRound').addEventListener('click',()=>{clearRound();toast('Раунд начат заново')});el('next').addEventListener('click',next);
el('favorite').addEventListener('click',()=>{if(!current)return;state.fav=state.fav.includes(current.id)?state.fav.filter(x=>x!==current.id):[...state.fav,current.id];save();updateGameStatus();toast(state.fav.includes(current.id)?'Добавлено в избранное':'Убрано из избранного')});
el('markDone').addEventListener('click',()=>{if(!current)return;state.done=state.done.includes(current.id)?state.done.filter(x=>x!==current.id):[...state.done,current.id];save();updateGameStatus();setDoneLabel();updateStartPanel();toast(state.done.includes(current.id)?'История пройдена!':'Отметка снята')});
el('copyStory').addEventListener('click',async()=>{if(!current)return;const t=`Данетка: ${current.title}\n\n${current.story}`;try{await navigator.clipboard.writeText(t);toast('История скопирована')}catch(e){const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');toast('История скопирована')}catch(e){toast('Копирование не поддерживается')}ta.remove()}});
el('resetAll').addEventListener('click',()=>el('modal').classList.add('on'));el('cancelReset').addEventListener('click',()=>el('modal').classList.remove('on'));el('modal').addEventListener('click',e=>{if(e.target===el('modal'))el('modal').classList.remove('on')});el('confirmReset').addEventListener('click',()=>{state={done:[],fav:[]};save();setDoneLabel();draw();updateStartPanel();updateGameStatus();el('modal').classList.remove('on');toast('Прогресс сброшен')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&el('modal').classList.contains('on')){el('modal').classList.remove('on');return}if(!el('game').classList.contains('on')||e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='1')answer('Да');if(e.key==='2')answer('Нет');if(e.key==='3')answer('Не имеет значения')});
// Видимая ручная проверка новой версии установленного приложения.
// sw.js сознательно не лежит в precache, поэтому этот запрос идёт в сеть.
const APP_CACHE_VERSION='standalone-danetki-v7-20261129-r2';
let refreshOnControllerChange=false;
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(refreshOnControllerChange){refreshOnControllerChange=false;location.reload()}
  });
}
async function checkForUpdates(){
  const btn=el('checkUpdate'), status=el('updateStatus');
  if(location.protocol!=='https:' || !('serviceWorker' in navigator)){
    status.textContent='Обновление доступно в онлайн-версии игры на GitHub Pages';
    toast('Для обновлений откройте игру по онлайн-ссылке');return;
  }
  btn.disabled=true;
  btn.textContent='↻ Проверяю…';
  status.textContent='Проверяем новую версию…';
  try{
    const response=await fetch('./sw.js?check='+Date.now(),{cache:'no-store'});
    if(!response.ok)throw Error('Ответ сервера '+response.status);
    const swText=await response.text();
    const match=/const CACHE\s*=\s*['\"]([^'\"]+)['\"]/.exec(swText);
    if(!match)throw Error('Неизвестная версия сервера');
    if(match[1]===APP_CACHE_VERSION){
      status.textContent='Версия 6.0 актуальна';
      toast('Уже установлена последняя версия');
      return;
    }
    status.textContent='Новая версия найдена. Загружаем…';
    btn.textContent='↻ Загружаю…';
    refreshOnControllerChange=true;
    let reg=await navigator.serviceWorker.getRegistration('./');
    if(!reg)reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    await reg.update();
    if(reg.waiting)reg.waiting.postMessage({type:'SKIP_WAITING'});
    // iOS иногда откладывает перехват: не выдаём ложное «установлено».
    setTimeout(()=>{
      if(!refreshOnControllerChange)return;
      refreshOnControllerChange=false;
      btn.disabled=false;btn.textContent='↻ Обновить';
      status.textContent='Новая версия загружена. Закройте игру и откройте снова.';
      toast('Закройте и снова откройте приложение');
    },8000);
  }catch(e){
    refreshOnControllerChange=false;
    status.textContent='Не удалось проверить обновление. Проверьте интернет.';
    toast('Не удалось связаться с сервером');
  }finally{
    if(!refreshOnControllerChange){btn.disabled=false;btn.textContent='↻ Обновить';}
  }
}
el('checkUpdate').addEventListener('click',checkForUpdates);
if ('serviceWorker' in navigator && location.protocol==='https:') {
  navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{});
}
categories();chooseLevel(levelMode);setDoneLabel();const init=/^#game-(\d+)$/.exec(location.hash);if(init)show(Number(init[1]));
