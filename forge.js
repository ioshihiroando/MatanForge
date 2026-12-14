/* Matan Forge: разделённые режимы, каталог и постановка движения. */
const STUDY_KEY='matan-forge-study-v1';
let studyFilter=0,studyQuery='',heroDirection=1;
function stateFor(m){
  if(modeStates[m])return modeStates[m];
  let result=initial();
  try{result=loadState(localStorage.getItem(m==='study'?STUDY_KEY:SAVE_KEY));}catch{}
  if(m==='study'){result.studyMode=true;if(!result.drafts)result.drafts={};if(!result.started)result.room='academy1';}
  modeStates[m]=result;return result;
}
function changeMode(m){
  save(); const old=s; mode=m;s=stateFor(m);studyQuery='';clearTimeout(toastTimer);toast.classList.remove('visible');
  for(const key of ['music','effects','mute','motion'])s[key]=old[key];
  modal=null;position=24;heroDirection=1;emotion='determined';s.started=true;
  if(m==='study'){view='study';if(!s.puzzle&&!s.battle){studySelect(s.learning?.id||s.studyTopic||'statement');}else if(s.puzzle){topic=taskBy(s.puzzle.task).skill;}studyFilter=0;}
  else{view=has(s,s.room)&&s.room===regionOf(room()).bossRoom&&!active()?'ending':'world';topic=s.learning?.id||regionOf(room()).topics[0];}
  save();render();
  if(m==='campaign'&&s.room==='arrival'&&!has(s,'arrival'))open('story');
  else if(s.learning&&!active()){topic=s.learning.id;modal='lesson';render();}
}
function studySelect(id){
  const t=topicBy(id);if(!t||active())return false;
  topic=id;s.studyTopic=id;s.room='academy'+(t.chapter||1);
  if(s.learning&&s.learning.id!==id){(s.drafts||={})[s.learning.id]=s.learning;s.learning=null;}
  save();return true;
}
function studyPractice(id){
  if(active()||!studySelect(id))return;
  const pool=TASKS.filter(q=>q.skill===id),q=chooseTask(s,pool.map(q=>q.id));
  if(!q){say('В этой теме доступна проверка внутри урока.');return;}
  modal=null;view='study';startPuzzle(s,q.id,'review');save();render();
}
function studyBack(){
  if(active()){say('Заверши задание или нажми «К каталогу».');return;}
  modal=null;view='study';save();render();
}
function forgeAction(name){
  switch(name){
    case 'begin':changeMode('campaign');return true;
    case 'study-mode':changeMode('study');return true;
    case 'study-back':studyBack();return true;
    case 'recover-scene':recoverScene();return true;
    case 'study-lesson':startLesson(topic);return true;
    case 'study-book':modal='book';render();return true;
    case 'study-practice':studyPractice(topic);return true;
    case 'study-next':if(s.puzzle?.status==='solved'){let id=taskBy(s.puzzle.task).skill;finishPuzzle(s);studyPractice(id);}return true;
    case 'study-all':studyFilter=0;studyQuery='';render();return true;
    default:return false;
  }
}
function forgeTitle(){
  let c=stateFor('campaign'),a=stateFor('study');
  return `<main class="forge-title" ${background('region1')}><div class="forge-sky"></div>${ambientFX()}<div class="forge-brand"><div class="brand-rule">✦ &nbsp; АКАДЕМИЯ ПРЕДЕЛА &nbsp; ✦</div><h1>Matan <em>Forge</em></h1><p>Расколотая аксиома</p></div><div class="forge-title-hero">${pic('hero','','Лиор')}<div class="forge-hero-caption">ЛИОР <span>· УЧЕНИК АКАДЕМИИ</span></div></div><section class="forge-entry"><div class="entry-heading"><span>КУДА ОТПРАВИМСЯ?</span><h2>Выбери свой путь</h2><p>Один мир, два способа изучать математический анализ.</p></div><div class="mode-cards"><button class="mode-card campaign-card" data-act="begin" ${background('region0')}><div class="mode-rune">${icon('sword')}</div><div class="mode-info"><small>01 / ПРИКЛЮЧЕНИЕ</small><h3>Сюжетная кампания</h3><p>Расколотая аксиома. Шесть регионов, тайна Элиаса, выборы и теория по порядку.</p><div class="mode-progress"><i style="width:${100*c.certified.length/TOPICS.length}%"></i></div><span class="mode-count">${c.certified.length} из ${TOPICS.length} уроков</span><strong>${c.started?'Продолжить путешествие':'Начать путешествие'} <span>→</span></strong></div></button><button class="mode-card study-card" data-act="study-mode" ${background('libraryNew')}><div class="mode-rune">${icon('book')}</div><div class="mode-info"><small>02 / АКАДЕМИЯ</small><h3>Свободное изучение</h3><p>Любая тема сразу. Уроки, конспекты и практика без похода и потери HP.</p><div class="mode-progress"><i style="width:${100*a.certified.length/TOPICS.length}%"></i></div><span class="mode-count">${a.certified.length} из ${TOPICS.length} уроков</span><strong>Открыть Академию <span>→</span></strong></div></button></div><div class="forge-menu-bottom">${act('settings','⚙ Настройки','outline')}${act('toggle-mute',s.mute?'♪ Включить звук':'♪ Выключить звук','outline')}${act('axiom-exam','Экзаменационная арена','outline')}<span>Два независимых сохранения</span></div></section><footer class="forge-footer"><span>МАТЕМАТИЧЕСКИЙ АНАЛИЗ · I СЕМЕСТР</span><span>${TOPICS.length} тем · ${TASKS.length} заданий · 24 экзаменационных вопроса</span></footer></main>`;
}
function studyHeader(){return `<header class="top forge-study-header"><a class="wordmark" data-act="title" href="#">Matan Forge <span>/ АКАДЕМИЯ</span></a><nav aria-label="Навигация">${act('study-back','Каталог тем')}${act('axiom-exam','Экзамен')}${act('book','Кодекс')}${act('syllabus','Программа')}${act('journal','Дневник')}${act('settings','Настройки')}${act('recover-scene','↻ Сцена')}${act('title','Главное меню')}</nav><div class="chapter-tag">СВОБОДНЫЙ РЕЖИМ</div></header>`;}
function studyRows(){
  const q=studyQuery.toLowerCase().trim().replace(/ё/g,'е').replace(/^№\s*(\d+)$/, '$1');
  let list=TOPICS.filter(t=>{let l=LESSONS[t.id];let txt=[t.title,t.symbol,t.definition,t.intuition,t.theorem,t.exam?'вопрос '+t.exam:'',l.npc,t.exam===24?'Тейлор Маклорен остаточный член':''].join(' ').toLowerCase().replace(/ё/g,'е');return (!studyFilter||q||studyFilter===(t.chapter||1))&&(!q||txt.includes(q)||String(t.exam||'')===q);});
  return list.length?list.map(t=>{let checked=s.certified.includes(t.id),m=mastery(s,t.id),draft=s.learning?.id===t.id||s.drafts?.[t.id];return `<button class="study-row ${topic===t.id?'chosen':''}" data-study-topic="${t.id}" aria-pressed="${topic===t.id}"><span class="study-symbol">${esc(t.symbol)}</span><span><b>${esc(t.title)}</b><small>Книга ${t.chapter||1}${t.exam?' · экзамен №'+t.exam:''}${draft?' · есть черновик':''}</small></span><i class="${checked?'cert':''}" title="${checked?'Урок пройден':'Урок не пройден'}">${checked?'✓':'○'}</i></button>`;}).join(''):'<p class="study-empty">Ничего не найдено. Выбери «Все темы» или измени запрос.</p>';
}
function refreshStudyList(){const el=document.querySelector('#study-list');if(el)el.innerHTML=studyRows();}
function studyScreen(){let t=topicBy(topic)||TOPICS[0],l=LESSONS[t.id],c=REGIONS[(t.chapter||1)-1],npc=NPCS[l.npc]||NPCS['Элиас · запись'],pool=TASKS.filter(q=>q.skill===t.id),count=pool.filter(q=>s.records[q.id]?.independent).length,draft=s.learning?.id===t.id||s.drafts?.[t.id];return `<div class="forge-study ${s.motion?'':'reduce-motion'}">${studyHeader()}<main class="academy-main" ${background('region'+(c.id-1))}><div class="academy-shade"></div><section class="academy-heading"><div class="kicker">СВОБОДНОЕ ИЗУЧЕНИЕ · БЕЗ ОГРАНИЧЕНИЙ ПО ГЛАВАМ</div><h1>Обсерватория знаний</h1><p>Выбери любую тему — даже Тейлора или Лопиталя, не проходя предыдущие главы.</p><div class="academy-count"><span>${s.certified.length} / ${TOPICS.length} уроков</span><div><i style="width:${100*s.certified.length/TOPICS.length}%"></i></div><span>${Object.values(s.records).filter(r=>r.independent>0).length} задач самостоятельно</span></div></section><div class="academy-layout"><aside class="academy-catalog"><div class="catalog-top"><h2>Атлас тем</h2><input id="study-search" type="search" placeholder="Поиск темы или № экзамена" value="${esc(studyQuery)}" aria-label="Поиск тем"><div class="chapter-filters"><button data-study-chapter="0" class="${studyFilter===0?'selected':''}">Все</button>${REGIONS.map(r=>`<button data-study-chapter="${r.id}" class="${studyFilter===r.id?'selected':''}" title="${esc(r.name)}">${r.id}</button>`).join('')}</div></div><div id="study-list" class="study-list">${studyRows()}</div></aside><article class="study-detail"><div class="study-art" ${background('region'+(c.id-1))}>${ambientFX()}<div class="study-mentor ${npc.portrait?'mentor-portrait':''}">${pic(actorArt(npc.art),'',l.npc)}</div><div class="study-art-caption"><span>НАСТАВНИК</span><b>${esc(l.npc)}</b></div></div><div class="study-leaf"><div class="kicker">КНИГА ${c.id} · ${esc(c.name.toUpperCase())}</div><h2>${esc(t.title)}</h2>${sourceStamp(t)}<div class="study-actions">${act('study-lesson',draft?'Продолжить урок':'Сюжетный урок','primary')}${act('study-book','Теория и конспект','ink')}${act('study-practice','Практика без боя','ink',!pool.length)}</div><p class="study-intro">${esc(t.intuition)}</p><div class="study-preview-formula">${esc(t.definition)}</div><div class="study-stats"><span>${s.certified.includes(t.id)?'✓ Урок завершён':'○ Урок ещё не завершён'}</span><span>${count} / ${pool.length} задач самостоятельно</span></div><p class="study-footnote">Свободный режим не открывает главы сюжетной кампании. Ошибки здесь не отнимают здоровье.</p></div></article></div></main></div>`;}
/* Отдельная постановка для разных типов существа. */
function foeMotion(f,id){return ({manuscript:'ink',gargoyle:'heavy',islandTurtle:'heavy',webSpider:'web',spiralSnail:'heavy',crystalSwarm:'swarm',crystalMoth:'fly',mistWraith:'mist',mossGolem:'heavy',jumpFox:'swift',clockFalcon:'fly',timeScorpion:'web',gryphon:'fly',raven:'fly',ouroboros:'serpent',serpent:'serpent',mirage:'mist',mirrorBeast:'mist',stag:'swift',bridgeBeast:'heavy',chronos:'clock',forgeBeast:'clock',mage:'ink',boss:'clock',guard:'heavy'})[f.art]||'heavy';}
function foeLine(f,b,profile){let lines={heavy:['«Мой закон не сокрушить силой».','«Покажи мне точное основание».'],fly:['«Поймай момент — не торопись с выводом».','«Твоя формула выдержит проверку?»'],web:['«Одна неверная связь — и сеть затянется».','«Найди правильную зависимость».'],ink:['«Я перепишу смысл твоих слов».','«Восстанови то, что было написано».'],mist:['«Ты видишь истину или её отражение?»','«Не доверяй одному наблюдению».'],swarm:['«Одного осколка недостаточно».','«Свяжи разрозненные части».'],swift:['«Успей понять, а не угадать».','«Где моя слабость?»'],serpent:['«Каждый новый шаг меняет путь».','«Найди закон всех шагов».'],clock:['«Каждое изменение подчинено закону».','«Докажи своё решение».']};return f.name+': '+(lines[profile]||lines.heavy)[b.turn%2];}
function battleDuration(){return animating?.kind==='hero'&&animating.act==='ward'?940:animating?.act==='spell'?1280:1180;}
function heroPose(){return 'hero';}
function ambientFX(){if(!s.motion)return '';return `<div class="ambient-motes" aria-hidden="true">${Array.from({length:7},(_,i)=>`<i style="--x:${(i*37+9)%100}%;--y:${(i*19+15)%90}%;--delay:${-i*.83}s;--life:${4+i%5}s;--size:${2+i%4}px"></i>`).join('')}</div>`;}
function combatFX(a,profile){let counter=a.kind==='enemy',name=counter?({heavy:'УДАР СТРАЖА',fly:'ПИКИРОВАНИЕ',web:'ЛОВУШКА',ink:'ПРОКЛЯТЫЕ ЧЕРНИЛА',mist:'МИРАЖ',swarm:'ОСКОЛОЧНЫЙ ШКВАЛ',swift:'ВЫПАД',serpent:'БРОСОК',clock:'РАЗРЯД МЕХАНИЗМА'})[profile]:a.act==='spell'?'РАЗРЯД ПЕЧАТИ':a.act==='ward'?'СОСРЕДОТОЧЕНИЕ':'УДАР ПОСОХОМ';return `<div class="forge-fx ${counter?'counter-fx':'hero-fx'}" aria-hidden="true"><div class="cast-seal">${icon('crystal')}<i></i><i></i></div><div class="energy-trail"></div><div class="impact-ring"></div><div class="impact-flash"></div>${Array.from({length:16},(_,i)=>`<i class="spark" style="--a:${i*22.5}deg;--r:${42+i%5*13}px;--d:${i%4*22}ms"></i>`).join('')}<div class="combat-callout">${esc(name)}</div><div class="damage-fx">${a.damage?'−'+a.damage:a.act==='ward'?'Защита':'Отражено'}</div></div>`;}

const MOTION_ACTORS=new Set(['guard','mage','boss','gryphon','raven','ouroboros','serpent','mirage','mirrorBeast','stag','bridgeBeast','chronos','forgeBeast','manuscript','gargoyle','islandTurtle','webSpider','spiralSnail','crystalSwarm','crystalMoth','mistWraith','mossGolem','jumpFox','clockFalcon','timeScorpion','mira','ren','ida','elias','tessa']);
function actorArt(name){return ({guardIdle:'guard',guardBlock:'guard',mageIdle:'mage',magePages:'mage',mageCast:'mage',mageHurt:'mage'})[name]||name;}

// These lines name the creature's own law rather than generic aggression.
const FOE_VOICES={
 guard:['«Моя печать утверждает: исключений нет. Найдёшь хотя бы одно?»','«Не меч. Точный контрпример!»'],
 mage:['«Я храню каждую твою ошибку. Попробуем тот же закон иначе».','«Ты переписал ошибочную страницу».'],
 boss:['«Никто не покинет Архив без строгого основания».','«Твоя истина выдержала проверку. Но что насчёт следующей?»'],
 gryphon:['«У каждого острова есть границы. Назови их точно».','«Карта стала яснее. Не потеряй путь».'],raven:['«Крылья двух королевств пересекаются не везде».','«Ты нашёл область, которую я скрывал».'],
 ouroboros:['«Сколько ступеней потребуется, чтобы удержаться у цели?»','«Один шаг — ещё не вся последовательность».'],serpent:['«Мои кольца повторяют закон. Продолжи его».','«Закон восстановлен».'],
 mirage:['«Я изменяю изображение в самой точке. Изменится ли предел?»','«Ты отличил приближение от значения».'],mirrorBeast:['«Подойди с двух сторон. Совпадут ли отражения?»','«Оба отражения больше не спорят».'],
 stag:['«Не каждый разорванный путь можно восстановить одним значением».','«Ты увидел, что скрывается между берегами».'],bridgeBeast:['«Мосту мало одной красивой доски. Нужен закон соединения».','«Условие проверено. Мост держится».'],
 chronos:['«Часы не знают догадок. Они знают скорость изменения».','«Механизм поддался. Осталась следующая связь».'],forgeBeast:['«Назови не только скорость, но и причину её изменения».','«Шестерни вновь совпали».'],
 manuscript:['«Одно слово — и верное утверждение станет ложным».','«Чернила уступают точной формулировке».'],gargoyle:['«Все камни безупречны, так гласит моя печать».','«Один контрпример оказался сильнее камня».'],
 islandTurtle:['«Земля кончается здесь. Или это только верхняя грань?»','«Ты отделил границу от принадлежащей точки».'],webSpider:['«Я связываю элементы. Проверь каждую нить».','«Неверные связи разорваны».'],
 spiralSnail:['«Моя раковина растёт по закону. Что произойдёт вдали?»','«Ты заметил закономерность хвоста».'],crystalSwarm:['«Осколки не обещают сходимости. Докажи её или опровергни».','«Ты собрал разрозненные наблюдения».'],
 crystalMoth:['«Я лечу к свету. Мои значения не обязаны быть равны цели».','«Ты точно определил, к чему приближаться».'],mistWraith:['«Туман скрывает малые величины. Сравни их порядок».','«Ты различил величину и её приближение».'],
 mossGolem:['«Швы моего тела — места разрыва. Какие из них можно исправить?»','«Закон соединения восстановлен».'],jumpFox:['«Я прыгаю через щель. Совпадут ли значения с обеих сторон?»','«Ты различил прыжок и исчезнувшую точку».'],
 clockFalcon:['«Скорость крыла меняется каждую секунду. Найди её точно».','«Ты уловил мгновение изменения».'],timeScorpion:['«Нулевая скорость ещё не означает вершину».','«Ты проверил характер точки, а не только число».']
};
function battleDialogue(f,b,profile){
 if(b.memory)return 'Хранитель: «Ты ответил: '+b.memory.answer+'. Теперь проверим тот же принцип иначе».';
 if(b.status==='open')return FOE_VOICES[f.art]?f.name+': '+FOE_VOICES[f.art][1]:'Лиор: «Печать разрушена. Теперь мой ход».';
 if(b.status==='failed'||b.status==='dead')return 'Лиор: «Не угадал. Сначала разберу причину, потом попробую снова». ';
 return FOE_VOICES[f.art]?f.name+': '+FOE_VOICES[f.art][0]:foeLine(f,b,profile);
}
/* Presentation-only transitions. Never delay navigation or obscure the stage. */
let sceneStamp='',pageStamp='',taskStamp='',detailStamp='',modalStamp='',castStamp='';
function motionMark(root,selector,kind){
  root.querySelectorAll(selector).forEach((el,i)=>{
    el.classList.add('motion-'+kind);
    el.style.setProperty('--motion-delay',Math.min(i,5)*35+'ms');
  });
}
function sceneTransition(){
  const kind=s.battle?'battle':s.puzzle?'puzzle':'world';
  const sk=[mode,view,view==='title'?'menu':view==='study'&&!active()?'catalog':s.room,kind].join(':');
  const mk=modal||'';
  const pk=modal==='lesson'?`lesson:${s.learning?.id}:${s.learning?.page}`:modal==='book'?`book:${topic}`:modal==='cut'?`cut:${cutIndex}`:modal==='story'?`story:${s.room}:${axiomFrame}:${has(s,s.room)}`:modal==='axiomExam'?`exam:${getExam()?.answers?.length??'start'}`:mk;
  const tk=active()?`${kind}:${active().task}:${active().status}`:'';
  const dk=view==='study'&&!active()?topic:'';
  const cast=overlay.querySelector('.axiom-other')?.getAttribute('src')||'';
  const changed=sk!==sceneStamp, opened=mk!==modalStamp, pageChanged=pk!==pageStamp;
  const taskChanged=tk!==taskStamp, detailChanged=dk!==detailStamp, castChanged=cast!==castStamp;
  sceneStamp=sk;pageStamp=pk;taskStamp=tk;detailStamp=dk;modalStamp=mk;castStamp=cast;
  if(!s.motion||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(changed){
    motionMark(app,'.forge-brand,.entry-heading,.mode-card,.forge-menu-bottom,.academy-heading,.academy-catalog,.loc-label,.mission-ribbon,.battle-header,.puzzle-heading,.dialogue-ribbon,.routebar,.ending-card','rise');
    motionMark(app,'.stage .hero-sprite,.puzzle-stage .hero-sprite,.battle-arena:not([class*="anim-"]) .hero-sprite','hero-in');
    motionMark(app,'.world-foe,.world-npc,.battle-arena:not([class*="anim-"]) .enemy-sprite,.puzzle-npc','guest-in');
  }
  if((changed||detailChanged)&&dk){motionMark(app,'.study-leaf,.study-art-caption','leaf');}
  if(taskChanged&&tk){motionMark(app,'.challenge-title,.combat-paper .feedback,.combat-tactics','rise');}
  if(opened&&mk){
    // No animation on the overlay itself: it is never used as a transition curtain.
    motionMark(overlay,'.map-head,.map-bottom,.modal-head,.book-top,.lesson-caption,.axiom-caption','rise');
    motionMark(overlay,'.map-node','node');
    if(!['story','cut','axiomCamp','lesson','book','map'].includes(mk))motionMark(overlay,'.panel-modal','panel');
    motionMark(overlay,'.axiom-lior,.axiom-other,.lesson-figures .hero-sprite,.lesson-npc','guest-in');
  }
  if(pageChanged){
    motionMark(overlay,'.lesson-paper,.book-page,.exam-paper','leaf');
    motionMark(overlay,'.axiom-speaker,.axiom-caption > p,.axiom-choices,.axiom-dots','line');
    if(castChanged&&!opened)motionMark(overlay,'.axiom-other','guest-in');
  }
  if(opened&&!mk&&!changed){motionMark(app,'.loc-label,.dialogue-ribbon,.study-art-caption','rise');}
  const speaker=overlay.querySelector('.axiom-speaker')?.textContent;
  if(speaker){overlay.querySelector('.axiom-lior')?.classList.toggle('motion-listener',speaker!=='Лиор');overlay.querySelector('.axiom-other')?.classList.toggle('motion-listener',speaker==='Лиор');}
}
