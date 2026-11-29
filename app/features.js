'use strict';
/* Данетки 7.0. Автономные игровые вечера и локальная аналитика.
   Нет внешних серверных запросов и передачи данных о пользователе. */
const V6_VERSION='danetki-v6-party-20261125';
const V6_KEYS={settings:'danetki-v6-settings',session:'danetki-v6-session',feedback:'danetki-v6-feedback',custom:'danetki-v6-custom',metrics:'danetki-v6-metrics'};
const v6Get=(k,fall)=>{try{const x=JSON.parse(localStorage.getItem(k));return x??fall}catch(e){return fall}};
const v6Put=(k,obj)=>{try{localStorage.setItem(k,JSON.stringify(obj))}catch(e){}};
const V6_PACKS=[
 {id:'starter',emoji:'🎉',name:'Начать за 10 минут',desc:'Быстрая разминка без сложных правил',minutes:10,ids:[17,35,61,82,12,49]},
 {id:'company',emoji:'😄',name:'Весёлая компания',desc:'Смешные и неожиданные развязки',minutes:20,ids:[19,34,89,159,226,227,157]},
 {id:'detective',emoji:'🕵️',name:'Детективный вечер',desc:'Пропажи, улики и неожиданные версии',minutes:30,ids:[48,49,54,78,150,151,7]},
 {id:'family',emoji:'👨‍👩‍👧',name:'Семейный вечер',desc:'Без мрачных сюжетов и жутких деталей',minutes:20,ids:[17,35,61,66,82,94,99,250]},
 {id:'couple',emoji:'💌',name:'Вдвоём',desc:'Свидания, сюрпризы и тёплые истории',minutes:20,ids:[131,133,135,215,216,217]},
 {id:'mystery',emoji:'🌒',name:'Вечер загадок',desc:'Таинственные события с разумным ответом',minutes:25,ids:[138,143,144,145,139,141,21]},
 {id:'expert',emoji:'🧠',name:'Испытание экспертов',desc:'Более трудные задачи и детали',minutes:35,ids:[3,7,11,33,55,62]},
 {id:'season',emoji:'🎬',name:'Тайна кинотеатра',desc:'Бонусный мини-сериал из 5 связанных дел',minutes:25,ids:[276,277,278,279,280]}
];
const v6Settings=Object.assign({hideDark:false,analytics:false},v6Get(V6_KEYS.settings,{}));
let v6Feedback=v6Get(V6_KEYS.feedback,{}),v6Custom=v6Get(V6_KEYS.custom,[]),v6Metrics=v6Get(V6_KEYS.metrics,[]),v6Session=v6Get(V6_KEYS.session,null);
const v6Editorial=STORIES.filter(s=>s.editorial).length;
if(!Array.isArray(v6Custom))v6Custom=[];
if(!Array.isArray(v6Metrics))v6Metrics=[];
const v6ValidStory=s=>s&&Number.isInteger(s.id)&&typeof s.title==='string'&&typeof s.story==='string'&&typeof s.solution==='string'&&Array.isArray(s.hints)&&s.hints.length===2&&Array.isArray(s.qa);
const v6NewCustom=()=>v6Custom.filter(v6ValidStory).slice(0,100).map(x=>({...x,origin:'Авторская',cat:'Мои истории',sensitive:!!x.sensitive,editorial:false}));
STORIES.push(...v6NewCustom().filter(s=>!STORIES.some(o=>o.id===s.id)));
function v6Track(event,details={}){if(!v6Settings.analytics)return;v6Metrics.push({event,at:new Date().toISOString(),...details});v6Metrics=v6Metrics.slice(-1500);v6Put(V6_KEYS.metrics,v6Metrics)}
function v6SaveSession(){v6Put(V6_KEYS.session,v6Session)}
function v6SafeStory(s){return !v6Settings.hideDark||!s.sensitive}
const v6PrevFiltered=getFiltered;
getFiltered=function(){return v6PrevFiltered().filter(v6SafeStory)};
const v6PrevPool=currentPool;
currentPool=function(){return v6PrevPool().filter(v6SafeStory)};
function v6RefreshCounts(){setDoneLabel();categories();updateStartPanel();draw();v6UpdatePartyList();v6UpdateExtras()}
function v6FilteredPack(pack){const all=pack.ids.map(id=>STORIES.find(x=>x.id===id)).filter(Boolean);return all.filter(s=>pack.id==='family'?!s.sensitive:v6SafeStory(s))}
function v6UpdatePartyList(){el('partyGrid').innerHTML=V6_PACKS.map(p=>{const allowed=v6FilteredPack(p).length;return `<button class="partyCard" type="button" data-party="${p.id}" aria-label="Начать ${safe(p.name)}"><span class="bigIcon">${p.emoji}</span><strong>${safe(p.name)}</strong><span class="partySubtitle">${safe(p.desc)}</span><span class="partyTime">${allowed} историй · ≈${p.minutes} мин</span></button>`}).join('');el('partyGrid').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>v6StartParty(b.dataset.party)));el('resumeParty').classList.toggle('hiddenV6',!v6Session||!Array.isArray(v6Session.ids)||v6Session.index>=v6Session.ids.length)}
function v6StartParty(slug){const p=V6_PACKS.find(x=>x.id===slug);if(!p)return;const ids=v6FilteredPack(p).map(s=>s.id);if(!ids.length){toast('Подходящих историй нет, измените ограничения');return}v6Session={id:slug,name:p.name,ids,index:0,started:new Date().toISOString(),solved:0,skipped:0,questions:0,hints:0,rounds:[]};v6SaveSession();v6UpdatePartyList();v6Track('party_start',{pack:slug,total:ids.length});v6OpenSession()}
function v6OpenSession(){if(!v6Session)return;const id=v6Session.ids[v6Session.index];if(id==null){v6FinishSession();return}if(v6Settings.hideDark&&STORIES.find(s=>s.id===id)?.sensitive){v6Session.index++;v6SaveSession();v6OpenSession();return}show(id)}
function v6UpdateRibbon(){const b=el('sessionRibbon');if(!v6Session||!current){b.classList.add('hiddenV6');return}b.classList.remove('hiddenV6');el('sessionName').textContent=v6Session.name;el('sessionStep').textContent=`История ${Math.min(v6Session.index+1,v6Session.ids.length)} из ${v6Session.ids.length} · решено ${v6Session.solved}`;el('sessionSkip').textContent='⏭ Пропустить';}
function v6EndRound(solved){if(!v6Session){if(solved&&!state.done.includes(current?.id))el('markDone').click();if(!solved)toast('Пропущено');return}if(solved&&!state.done.includes(current.id))el('markDone').click();v6Session.solved+=Number(solved);v6Session.skipped+=Number(!solved);v6Session.questions+=roundCount;v6Session.hints+=shownHints;v6Session.rounds.push({id:current.id,solved,questions:roundCount,hints:shownHints,seconds});v6Track(solved?'story_solved':'story_skipped',{id:current.id,seconds,questions:roundCount,hints:shownHints});v6Session.index++;v6SaveSession();v6OpenSession()}
function v6FinishSession(){if(!v6Session)return;const result={...v6Session};v6Track('party_finish',{pack:result.id,solved:result.solved,skipped:result.skipped});v6Session=null;v6SaveSession();const panel=el('sessionFinish');el('sessionFinishTitle').textContent=`🎉 ${result.name}: партия завершена!`;el('sessionFinishStats').innerHTML=`<strong>✅ ${result.solved} разгадано</strong><strong>↪ ${result.skipped} пропущено</strong><strong>❓ ${result.questions} ответов</strong><strong>💡 ${result.hints} подсказок</strong>`;panel.classList.add('on');panel.scrollIntoView({behavior:'smooth',block:'start'});el('sessionRibbon').classList.add('hiddenV6');v6UpdatePartyList()}
function v6CancelSession(){v6Session=null;v6SaveSession();el('sessionRibbon').classList.add('hiddenV6');toast('Партия завершена без итогов');v6UpdatePartyList()}
const v6OrigShow=show;
show=function(id){v6OrigShow(id);if(!current)return;el('sessionFinish').classList.remove('on');el('storyFlag').textContent=current.sensitive?'⚠ Возможны мрачные детали':'';el('storyStatus').textContent=current.editorial?'Подборка редактора · без реальных плейтестов':'Разгадка ещё не проверена игроками';el('reviewPanel').classList.add('hiddenV6');el('autoQuestion').value='';el('autoResult').textContent='';v6UpdateRibbon();v6SetRating();v6Track('story_open',{id:current.id,pack:v6Session?.id||'catalog'})};
const v6OrigToggle=toggleSolution;
el('reveal').removeEventListener('click',v6OrigToggle);
el('reveal').addEventListener('click',()=>{v6OrigToggle();el('reviewPanel').classList.toggle('hiddenV6',!answerShown)});
const v6OrigNext=next;
el('next').removeEventListener('click',v6OrigNext);
el('next').addEventListener('click',()=>{if(v6Session){v6EndRound(false)}else v6OrigNext()});
const v6OrigHint=hint;
hint=function(n){const prev=shownHints;v6OrigHint(n);if(shownHints>prev)v6Track('hint_used',{id:current?.id,hint:shownHints})};
// Handlers for previously installed hint buttons call the old function; track with additional click handlers.
el('hintOne').addEventListener('click',()=>v6Track('hint_click',{id:current?.id,n:1}));el('hintTwo').addEventListener('click',()=>v6Track('hint_click',{id:current?.id,n:2}));
function v6SetRating(){const key=String(current?.id||'');const item=v6Feedback[key]||{};el('reviewButtons').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rating)===item.rating)));el('ratingStatus').textContent=item.rating?`Твоя оценка: ${item.rating} из 5`:'Оценка сохранится только на этом устройстве';el('flagButtons').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(item.flag===b.dataset.flag)))}
function v6Rate(rating,flag){if(!current)return;const key=String(current.id);const old=v6Feedback[key]||{};v6Feedback[key]={...old,...(rating?{rating}:{}),...(flag?{flag}:{}),at:new Date().toISOString()};v6Put(V6_KEYS.feedback,v6Feedback);v6SetRating();v6Track('story_feedback',{id:current.id,rating:rating||null,flag:flag||null});toast('Спасибо! Оценка сохранена на телефоне')}
function v6Url(id,view='player'){const b=location.protocol.startsWith('http')?new URL(location.pathname,location.href):new URL('https://timbadmaev.github.io/danetki/');b.search='?view='+view;b.hash='game-'+id;return b.href}
async function v6Share(){if(!current)return;const message=`🧩 Данетка: ${current.title}\n${current.story}\n\nОтвет не показывается автоматически.`;const url=v6Url(current.id,'player');if(navigator.share){try{await navigator.share({title:'Данетка: '+current.title,text:message,url});v6Track('share',{id:current.id});return}catch(e){if(e?.name==='AbortError')return}}try{await navigator.clipboard.writeText(message+'\n'+url);toast('История и ссылка скопированы')}catch(e){const t=document.createElement('textarea');t.value=message+'\n'+url;document.body.append(t);t.select();try{document.execCommand('copy');toast('Ссылка скопирована')}catch(e){toast(url)}t.remove()}v6Track('share',{id:current.id})}
function v6SetPlayerMode(enabled){document.body.classList.toggle('playerMode',enabled);if(current){const u=new URL(location.href);if(enabled)u.searchParams.set('view','player');else u.searchParams.delete('view');history.replaceState(null,'',u.href)}el('modeToggle').textContent=enabled?'🎙 Вернуться к ведущему':'👥 Показать игрокам';el('playerTitle').textContent=current?'Загадка: '+current.title:'Загадка';}
function v6AutoAnswer(){const q=el('autoQuestion').value.trim();if(!current||!q)return;const norm=s=>String(s).toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[?!.,:;()«»"'–—-]/g,' ').replace(/\s+/g,' ').trim();const nq=norm(q);const verified=current.qa.find(x=>norm(x.q)===nq);if(verified){el('autoResult').textContent='На этот проверочный вопрос: '+verified.a;return}el('autoResult').textContent='Пока не могу надёжно ответить. Спроси у ведущего или выбери один из проверочных вопросов после разгадки. Непроверенные ответы я не придумываю.'}
function v6UpdateExtras(){const ratings=Object.values(v6Feedback).filter(x=>Number.isInteger(x?.rating));const average=ratings.length?(ratings.reduce((s,x)=>s+x.rating,0)/ratings.length).toFixed(1):'—';el('localStats').textContent=`Оценено загадок: ${ratings.length} · средняя оценка: ${average}/5 · локальных событий: ${v6Metrics.length} · своих загадок: ${v6Custom.length}`;el('privacyStatus').textContent=v6Settings.analytics?'Локальный журнал включён, данные никому не отправляются':'Локальный журнал выключен; оценки и прогресс всё равно сохраняются на устройстве';el('countTotalV6').textContent=STORIES.length}
function v6Download(obj,name){const blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)}
function v6Export(){v6Download({format:'danetki-backup',version:6,exported:new Date().toISOString(),progress:state,settings:v6Settings,feedback:v6Feedback,customStories:v6Custom,metrics:v6Metrics,session:v6Session},'danetki-backup-v6.json');toast('Резервная копия создана')}
function v6ImportFile(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const x=JSON.parse(reader.result);if(x.format!=='danetki-backup'||x.version!==6)throw Error('Это не резервная копия Данеток 6');if(!confirm('Заменить местные данные сохранённой копией?'))return;state={done:Array.isArray(x.progress?.done)?x.progress.done.filter(Number.isInteger):[],fav:Array.isArray(x.progress?.fav)?x.progress.fav.filter(Number.isInteger):[]};save();v6Feedback=x.feedback&&typeof x.feedback==='object'?x.feedback:{};v6Custom=Array.isArray(x.customStories)?x.customStories.slice(0,100).filter(v6ValidStory):[];v6Metrics=Array.isArray(x.metrics)?x.metrics.slice(-1500):[];Object.assign(v6Settings,{hideDark:!!x.settings?.hideDark,analytics:!!x.settings?.analytics});v6Put(V6_KEYS.feedback,v6Feedback);v6Put(V6_KEYS.custom,v6Custom);v6Put(V6_KEYS.metrics,v6Metrics);v6Put(V6_KEYS.settings,v6Settings);toast('Восстановлено. Перезапустите игру');setTimeout(()=>location.reload(),250)}catch(e){toast('Ошибка импорта: '+e.message)}};reader.readAsText(file)}
function v6SubmitStory(e){e.preventDefault();const form=e.currentTarget;const value=id=>form.querySelector('[name="'+id+'"]').value.trim();const title=value('title').slice(0,90),intro=value('story').slice(0,800),solution=value('solution').slice(0,1200);if(title.length<5||intro.length<20||solution.length<20){toast('Нужны название, условие и развязка');return}const id=100000+Date.now()%100000000;const s={id,title,story:intro,solution,hints:[value('hint1')||'Попробуйте посмотреть на ситуацию иначе.',value('hint2')||'Не каждое слово в истории следует понимать буквально.'],qa:[{q:'Отвечает ли разгадка условиям задачи?',a:'Да'}],level:Math.min(3,Math.max(1,Number(value('level'))||2)),cat:'Мои истории',origin:'Авторская',editorial:false,sensitive:form.querySelector('[name="sensitive"]').checked,testStatus:'личная история без модерации'};v6Custom.push(s);STORIES.push(s);v6Put(V6_KEYS.custom,v6Custom);form.reset();v6RefreshCounts();toast('История добавлена только на этом устройстве')}
function v6ReportSummary(){const e=Object.values(v6Feedback);const flags=e.filter(v=>v?.flag);return {stories:STORIES.length,editorial:STORIES.filter(s=>s.editorial).length,feedback:e.length,flagged:flags.length,rated:e.filter(v=>v.rating).length,metrics:v6Settings.analytics?v6Metrics.length:0}}
function v6OpenSettings(){el('hideDark').checked=v6Settings.hideDark;el('metricToggle').checked=v6Settings.analytics;v6UpdateExtras()}
function v6ToggleDark(enabled){v6Settings.hideDark=enabled;v6Put(V6_KEYS.settings,v6Settings);v6RefreshCounts();toast(enabled?'Мрачные сюжеты скрыты':'Все сюжеты доступны')}
// Screen registration. Existing story flow and progress keys are preserved.
function v6Setup(){
 const party=el('partySection');if(!party)return;
 el('hideDark').checked=v6Settings.hideDark;el('metricToggle').checked=v6Settings.analytics;v6UpdatePartyList();v6UpdateExtras();
 el('hideDark').addEventListener('change',e=>v6ToggleDark(e.target.checked));
 el('metricToggle').addEventListener('change',e=>{v6Settings.analytics=e.target.checked;v6Put(V6_KEYS.settings,v6Settings);v6UpdateExtras()});
 el('resumeParty').addEventListener('click',v6OpenSession);el('back').addEventListener('click',v6UpdatePartyList);
 el('sessionSkip').addEventListener('click',()=>v6EndRound(false));
 el('sessionSolve').addEventListener('click',()=>v6EndRound(true));
 el('sessionQuit').addEventListener('click',v6CancelSession);
 el('playAgain').addEventListener('click',()=>{el('sessionFinish').classList.remove('on');home();el('partySection').scrollIntoView({behavior:'smooth'})});
 el('shareResults').addEventListener('click',()=>{const txt=el('sessionFinishTitle').textContent+'\n'+el('sessionFinishStats').textContent.trim();if(navigator.share)navigator.share({text:txt}).catch(()=>{});else navigator.clipboard?.writeText(txt).then(()=>toast('Итоги скопированы'))});
 el('shareStory').addEventListener('click',v6Share);
 el('modeToggle').addEventListener('click',()=>v6SetPlayerMode(!document.body.classList.contains('playerMode')));
 el('backToHost').addEventListener('click',()=>v6SetPlayerMode(false));
 el('autoAsk').addEventListener('click',v6AutoAnswer);
 el('autoQuestion').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();v6AutoAnswer()}});
 el('reviewButtons').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>v6Rate(Number(b.dataset.rating),null)));
 el('flagButtons').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>v6Rate(null,b.dataset.flag)));
 el('exportData').addEventListener('click',v6Export);
 el('downloadMetrics').addEventListener('click',()=>v6Download({format:'danetki-quality-feedback',exported:new Date().toISOString(),summary:v6ReportSummary(),reviews:v6Feedback,events:v6Settings.analytics?v6Metrics:[]},'danetki-feedback.json'));
 el('importData').addEventListener('change',e=>v6ImportFile(e.target.files[0]));
 el('customForm').addEventListener('submit',v6SubmitStory);
 el('exportStories').addEventListener('click',()=>v6Download({format:'danetki-community-submission',version:1,stories:v6Custom},'my-danetki-stories.json'));
 el('continueToStories').addEventListener('click',()=>el('storyListHeader').scrollIntoView({behavior:'smooth'}));
 if(new URLSearchParams(location.search).get('view')==='player')v6SetPlayerMode(true);
 if(current)show(current.id);
 v6RefreshCounts();
}
v6Setup();
