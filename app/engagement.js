'use strict';
/* Данетки v7: ненавязчивый онбординг, общая загадка дня, тематические ссылки,
   локальная диагностика и карточка-загадка. Не отправляет пользовательские данные. */
(function () {
 const ONBOARDING_KEY='danetki-v7-onboarded';
 const date=new Date();
 const day=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 const shortlist=STORIES.filter(s=>s.editorial && !s.sensitive && s.cat!=='Бонусный сериал' && s.level<3);
 const stableHash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
 const daily=shortlist[stableHash(day)%shortlist.length];
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\x27':'&#39;'}[c]));
 const dailyBox=document.getElementById('v7Daily');
 if(dailyBox&&daily){
  dailyBox.hidden=false;
  dailyBox.innerHTML='<div><span class="v7Eyebrow">Загадка дня · '+esc(day)+'</span><h2>'+esc(daily.title)+'</h2><p>'+esc(daily.story)+'</p><span class="v7Pill">'+esc(daily.cat)+' · '+('★'.repeat(daily.level))+'</span></div><button class="btn primary" id="v7OpenDaily" type="button">Разгадать сегодня</button>';
  document.getElementById('v7OpenDaily').addEventListener('click',()=>{
    show(daily.id);
    if(typeof v6Track==='function')v6Track('daily_open',{id:daily.id});
  });
 }
 // Returning players must not be interrupted. The quick intro is an inline banner, not a blocking modal.
 let completed=false;
 try{completed=localStorage.getItem(ONBOARDING_KEY)==='yes'||state.done.length>0}catch(e){completed=state.done.length>0}
 if(!completed){
  const intro=document.createElement('section');intro.className='v7Intro';intro.id='v7Intro';intro.setAttribute('aria-label','Как играть в Данетки');
  intro.innerHTML='<div><span class="v7Eyebrow">Первые 30 секунд</span><h2>Как играть?</h2><p>1. Ведущий читает загадочную историю.<br>2. Игроки задают вопросы, ведущий отвечает «Да», «Нет» или «Не имеет значения».<br>3. Угадайте, что произошло, а если застряли, откройте подсказку.</p></div><div class="v7IntroActions"><button class="btn primary" id="v7IntroStart" type="button">Начать лёгкую партию</button><button class="btn ghost" id="v7IntroSkip" type="button">Уже умею играть</button></div>';
  const party=document.getElementById('partySection');party?.parentNode?.insertBefore(intro,party);
  const dismiss=()=>{try{localStorage.setItem(ONBOARDING_KEY,'yes')}catch(e){} intro.remove()};
  document.getElementById('v7IntroStart').addEventListener('click',()=>{dismiss();v6StartParty('starter')});
  document.getElementById('v7IntroSkip').addEventListener('click',dismiss);
 }
 // Telegram Mini App adapter: enabled only via BotFather URL with ?platform=telegram.
 if(new URLSearchParams(location.search).get('platform')==='telegram'){
  const script=document.createElement('script');script.src='https://telegram.org/js/telegram-web-app.js';
  script.onload=()=>{try{window.Telegram?.WebApp?.ready();window.Telegram?.WebApp?.expand()}catch(e){}};
  document.head.append(script);
 }
 // Deep links from indexable topic pages. No JS framework or router required.
 const query=new URLSearchParams(location.search);
 const topic=query.get('topic');
 if(topic&&CATEGORIES.some(c=>c.name===topic)){
  setCategory(topic,false);
  if(!location.hash.startsWith('#game-'))document.getElementById('storyListHeader')?.scrollIntoView({behavior:'instant'});
 }
 // A shareable PNG generated locally from the current story without leaking the solution.
 const button=document.getElementById('v7DownloadCard');
 button?.addEventListener('click',()=>{
  const s=current||daily;
  if(!s)return;
  const can=document.createElement('canvas');can.width=1080;can.height=1080;
  const c=can.getContext('2d'); if(!c)return;
  const bg=c.createLinearGradient(0,0,1080,1080);bg.addColorStop(0,'#102b3b');bg.addColorStop(1,'#07121f');c.fillStyle=bg;c.fillRect(0,0,1080,1080);
  c.fillStyle='#7cf2ca';c.font='700 45px system-ui';c.fillText('ДАНЕТКИ · ЗАГАДКА ДЛЯ ДРУЗЕЙ',64,125);
  c.fillStyle='#fff';c.font='700 64px system-ui';
  const wrap=(text,max=28)=>{const words=text.split(' '),lines=[];let line='';for(const word of words){if((line+' '+word).trim().length>max&&line){lines.push(line);line=word}else line=(line+' '+word).trim()}if(line)lines.push(line);return lines};
  let y=230;for(const line of wrap(s.title,28).slice(0,3)){c.fillText(line,64,y);y+=82}
  c.fillStyle='#c7dbe6';c.font='37px system-ui';y+=30;
  for(const line of wrap(s.story,47).slice(0,12)){c.fillText(line,64,y);y+=53}
  c.fillStyle='#7cf2ca';c.font='700 34px system-ui';c.fillText('Ответ внутри игры · timbadmaev.github.io/danetki',64,1010);
  const a=document.createElement('a');a.href=can.toDataURL('image/png');a.download='danetka-'+s.id+'-bez-spoilera.png';a.click();
  if(typeof v6Track==='function')v6Track('share_card',{id:s.id});
 });
 document.getElementById('v7Diagnostics')?.addEventListener('click',()=>{
  if(window.DanetkiDiagnostics?.download)window.DanetkiDiagnostics.download();
 });
 // Give current users a stable link to story pages and clarify local-only feedback.
 window.DanetkiV7={dailyId:daily?.id||null,version:'7.0',contentCount:STORIES.length};
})();
