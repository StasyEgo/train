'use strict';
(() => {
  const {exercises,sessions,handstand}=window.WORKOUT_DATA, plans=[...sessions,...handstand], month=sessions.filter(p=>p.kind!=='archive'), byId=Object.fromEntries(exercises.map(x=>[x.id,x]));
  const KEY='silnee.workout.v1';
  let storageOK=true, state={version:1,selected:'w1',lastPlan:'w1',lastSkill:'hs1',sessions:{}};
  const $=id=>document.getElementById(id);
  const art=(id,pose)=>window.WORKOUT_ASSETS?.[id+'-'+pose]||`assets/${id}-${pose}.png`;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validSession=s=>plans.some(x=>x.id===s);
  const isSkill=id=>handstand.some(x=>x.id===id);
  function blank(id){const p=plans.find(x=>x.id===id);return {marks:{},weights:Object.fromEntries((p?.items||[]).filter(i=>i.initialWeight!==undefined).map(i=>[i.id,i.initialWeight])),holds:{},notes:''};}
  function normalize(raw){
    if(!raw||raw.version!==1||typeof raw.sessions!=='object'||raw.sessions===null||Array.isArray(raw.sessions)) throw new Error('Неверный формат резервной копии.');
    const selected=validSession(raw.selected)?raw.selected:'w1';
    const out={version:1,selected,lastPlan:validSession(raw.lastPlan)&&!isSkill(raw.lastPlan)?raw.lastPlan:(!isSkill(selected)?selected:'w1'),lastSkill:isSkill(raw.lastSkill)?raw.lastSkill:(isSkill(selected)?selected:'hs1'),sessions:{}};
    for(const plan of plans){const src=raw.sessions[plan.id];if(!src||typeof src!=='object')continue;const dest=blank(plan.id);dest.notes=typeof src.notes==='string'?src.notes.slice(0,10000):'';
      for(const item of exercises){const m=src.marks?.[item.id];if(m&&typeof m==='object'){const statuses={};for(let n=1;n<=12;n++){if(['done','skip'].includes(m[n]))statuses[n]=m[n];}if(Object.keys(statuses).length)dest.marks[item.id]=statuses;}
        if(typeof src.weights?.[item.id]==='string')dest.weights[item.id]=src.weights[item.id].slice(0,32);
        if(typeof src.holds?.[item.id]==='string')dest.holds[item.id]=src.holds[item.id].slice(0,12);
      }out.sessions[plan.id]=dest;
    }return out;
  }
  try{const saved=localStorage.getItem(KEY);if(saved)state=normalize(JSON.parse(saved));}catch(e){storageOK=false;}
  const plan=()=>plans.find(x=>x.id===state.selected)||sessions[0];
  function current(id=state.selected){return state.sessions[id]??(state.sessions[id]=blank(id));}
  function status(s,item,n){return s.marks[item.id]?.[n]||'';}
  function progress(p){const s=state.sessions[p.id]||{marks:{}};let total=0,done=0,skips=0,exDone=0;for(const it of p.items){if(it.optional)continue;let marked=0;for(let i=1;i<=it.sets;i++){total++;const m=status(s,it,i);if(m==='done'){done++;marked++;}if(m==='skip'){skips++;marked++;}}if(marked===it.sets)exDone++;}return {total,done,skips,marked:done+skips,exDone,complete:done+skips===total&&done>0};}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;}catch(e){storageOK=false;}const label=storageOK?'Сохраняется автоматически':'Нет доступа к хранилищу. Скачай резервную копию.';$('saveState').textContent=label;$('storageSide').textContent=storageOK?'Сохраняется на этом устройстве':'Хранилище недоступно';$('notice').hidden=storageOK;$('notice').textContent='Локальное хранилище недоступно. Отметки пока работают, но могут пропасть после перезагрузки. Скачай резервную копию в настройках.';}
  function saveAndRender(){render();save();}
  const phases=[
    {id:'warm',name:'Разминка',icon:'↗'},
    {id:'strength',name:'Тренажёры',icon:'▥'},
    {id:'free',name:'Свободные веса',icon:'◇'},
    {id:'core',name:'Пилатес, кор и баланс',icon:'◎'},
    {id:'prep',name:'Подводящие упражнения',icon:'↗'},
    {id:'ball',name:'Контроль мяча',icon:'◉'},
    {id:'reaction',name:'Реакция и координация',icon:'↯'},
    {id:'attack',name:'Техника нападения',icon:'↗'},
    {id:'cool',name:'Заминка',icon:'≈'}
  ];
  const phaseOf=it=>it.phase||byId[it.id].phase;
  const sessionName=p=>p.kind==='archive'?'01 Пятница':p.kind==='handstand'?`Уровень ${p.number}`:p.kind==='home'?`Домашняя тренировка ${p.number}`:`Тренировка ${p.number}`;
  function phaseTime(group,items,p){
    if(group.id==='strength')return items.length+' тренажёров';
    if(group.id==='warm')return p.kind==='home'?'2 минуты':'18 минут';
    if(group.id==='cool')return p.kind==='home'?'2 минуты':p.kind==='archive'?'8–10 минут':'10–12 мин';
    if(['free','core','prep'].includes(group.id))return items.length+' упр.';
    return items.reduce((n,it)=>n+parseInt(it.duration,10),0)+' мин';
  }
  function setMark(item,n,mark){const s=current();const m=s.marks[item.id]??(s.marks[item.id]={});if(mark)m[n]=mark;else delete m[n];if(!Object.keys(m).length)delete s.marks[item.id];saveAndRender();}
  function allMarks(item,mark){const s=current();if(!mark)delete s.marks[item.id];else{s.marks[item.id]={};for(let n=1;n<=item.sets;n++)s.marks[item.id][n]=mark;}saveAndRender();}
  function renderMonth(){const complete=month.filter(p=>progress(p).complete).length,total=month.length;$('monthCount').textContent=complete+'/'+total;$('progressRing').style.setProperty('--progress',complete/total*100+'%');$('monthPct').textContent=Math.round(complete/total*100)+'% выполнено';$('monthMessage').textContent=complete===total?'Месяц завершён!':complete===0?'Начни новый цикл':'Так держать!';}
  function navButton(s){
    const p=progress(s),skill=s.kind==='handstand';
    const title=skill?s.title:s.kind==='archive'?'Пятница':s.kind==='home'?'Сб · Дом':s.shortDay;
    const sub=skill?s.day:s.kind==='archive'?'':s.kind==='home'?'Волейбол':'Тренировка '+s.number;
    return `<button type="button" class="week-button ${s.kind==='home'?'home-button':''}" data-session="${s.id}" aria-current="${s.id===state.selected}" aria-label="${sessionName(s)}, ${esc(s.day)}${p.complete?', завершена':''}"><span class="day-num">${String(s.number).padStart(2,'0')}</span><span class="day-text"><strong>${esc(title)}</strong>${sub?`<small>${esc(sub)}</small>`:''}</span><span class="day-status">${p.complete?'✓':p.marked?'◐':'·'}</span></button>`;
  }
  function renderNav(){
    const skill=plan().kind==='handstand';
    $('tabPlan').setAttribute('aria-pressed',String(!skill));$('tabHandstand').setAttribute('aria-pressed',String(skill));
    $('introKicker').textContent=skill?'КАЛИСТЕНИКА · БАЛАНС':'ВОЛЕЙБОЛ · СИЛОВАЯ БАЗА';
    $('introTitle').innerHTML=skill?'Стойка на руках<span class="dot">.</span>':'Твой первый<br class="mobile-break"> месяц в зале<span class="dot">.</span>';
    $('introText').textContent=skill?'Три уровня: контроль тела, подготовка к опоре на руки, стойка и баланс.':'Две тренировки в зале и одна короткая практика с мячом дома в неделю.';
    $('monthOverview').hidden=skill;
    $('sidebarTitle').textContent=skill?'Стойка на руках':'План месяца';$('sidebarHint').textContent=skill?'3 уровня':'4 недели';
    $('weekNav').className=skill?'weeks skill-nav':'weeks';
    if(skill){$('weekNav').innerHTML=handstand.map(s=>`<div class="week-block skill-block"><div class="week-label">Уровень ${s.number}</div>${navButton(s)}</div>`).join('');return;}
    const html=[`<div class="week-block archive-block">${navButton(sessions[0])}</div>`];
    for(let w=1;w<=4;w++){const ps=month.filter(s=>s.week===w);const count=ps.filter(s=>progress(s).complete).length;html.push(`<div class="week-block"><div class="week-label">Нед. ${w}<span class="done-count">${count}/${ps.length}</span></div>${ps.map(navButton).join('')}</div>`)}
    $('weekNav').innerHTML=html.join('');
  }
  function renderHead(){const p=plan(),pr=progress(p);const meta=p.kind==='handstand'?`Уровень ${p.number} · ${p.day} · ${p.duration}`:p.kind==='archive'?p.duration:`Неделя ${p.week} · ${p.day} · ${p.duration}${p.kind==='home'?' · ДОМА':''}`;$('sessionHead').innerHTML=`<div class="session-head"><div class="session-top"><div><div class="session-meta">${esc(meta)}</div><h2>${sessionName(p)}</h2><p class="subtitle">${esc(p.title)} — ${esc(p.note)}</p></div><div class="session-count"><strong>${pr.exDone}/${p.items.filter(it=>!it.optional).length}</strong><span>пунктов закрыто</span></div></div><div class="session-track" role="progressbar" aria-label="Прогресс занятия" aria-valuemin="0" aria-valuemax="${pr.total}" aria-valuenow="${pr.marked}"><div style="width:${pr.marked/pr.total*100}%"></div></div><div class="session-bottom"><span>${pr.complete?'✓ Занятие завершено':pr.marked?'В процессе':'Готова начать?'}</span><span>${pr.done} выполнено · ${pr.skips} пропущено</span></div>${p.kind==='archive'&&!pr.complete?`<button type="button" class="complete-session-btn" data-complete-session>Отметить тренировку выполненной</button>`:''}</div>`;}
  function renderExercise(it){const e=byId[it.id],s=current();const marks=Array.from({length:it.sets},(_,i)=>status(s,it,i+1)),done=marks.every(m=>m==='done'),ski=marks.every(m=>m==='skip'),part=marks.some(Boolean)&&!done&&!ski;const weighted=e.phase==='strength'||e.weighted;const dose=e.type==='time'?it.duration:`${it.sets} × ${it.reps}`;return `<article class="exercise-card ${done?'done':ski?'skipped':''}" data-exercise="${it.id}"><div class="exercise-row"><input type="checkbox" class="check-main" aria-label="Отметить все подходы: ${esc(e.name)}" data-all="${it.id}" ${done?'checked':''} data-part="${part}"><button type="button" class="exercise-info" data-detail="${it.id}" aria-label="Инструкция: ${esc(e.name)}"><span class="thumb"><img src="${art(it.id,'a')}" alt="" loading="lazy"></span><span class="exercise-title"><span class="exercise-name">${esc(e.name)}</span><span class="exercise-detail">${esc(e.muscles)}</span>${it.optional?'<span class="status-mini">По желанию · после оценки спины</span>':''}${ski?'<span class="status-mini">Пропущено</span>':''}</span></button><span class="dose">${esc(dose)}${it.rest?`<small>отдых ${esc(it.rest)}</small>`:''}</span><button type="button" class="skip-btn" data-skip="${it.id}" aria-label="${ski?'Отменить пропуск':'Пропустить'}: ${esc(e.name)}">${ski?'Вернуть':'Пропуск'}</button><button type="button" data-detail="${it.id}" class="chevron-btn" aria-label="Открыть инструкцию"><span class="chevron" aria-hidden="true">›</span></button></div>${e.type==='sets'?`<div class="sets-row">${marks.map((m,i)=>`<label class="set-chip ${m==='done'?'done':m==='skip'?'skipped':''}"><input type="checkbox" data-set="${it.id}" data-n="${i+1}" aria-label="${esc(e.name)}, подход ${i+1}" ${m==='done'?'checked':''}><span>Подход ${i+1}${m==='skip'?' · пропуск':''}</span></label><button type="button" class="small-skip" data-skip-one="${it.id}" data-n="${i+1}" title="${m==='skip'?'Отменить пропуск подхода':'Пропустить подход'}" aria-label="${m==='skip'?'Отменить пропуск':'Пропустить'} подход ${i+1}">${m==='skip'?'↶':'–'}</button>`).join('')}${weighted?`<label class="weight-label">${e.id==='gravitron'?'Помощь, кг':'Вес, кг'}<input type="text" inputmode="decimal" maxlength="32" placeholder="${esc(it.suggested||'кг')}" aria-label="${e.id==='gravitron'?'Противовес':'Вес'}, кг: ${esc(e.name)}" data-weight="${it.id}" value="${esc(s.weights[it.id]||'')}"></label>`:''}${it.measure==='sec'?`<label class="weight-label">Лучшее, сек<input type="text" inputmode="decimal" maxlength="12" placeholder="сек" aria-label="Лучшее удержание, сек: ${esc(e.name)}" data-hold="${it.id}" value="${esc(s.holds[it.id]||'')}"></label>`:''}</div>`:''}</article>`;}
  function renderList(){const p=plan();$('exerciseGroups').innerHTML=phases.map(group=>{const items=p.items.filter(it=>phaseOf(it)===group.id);if(!items.length)return '';return `<div class="group-header"><span class="group-icon" aria-hidden="true">${group.icon}</span><h3>${group.name}</h3><span class="time">${phaseTime(group,items,p)}</span></div><div class="exercise-list">${items.map(renderExercise).join('')}</div>`;}).join('');document.querySelectorAll('[data-part="true"]').forEach(el=>el.indeterminate=true);}
  function render(){renderMonth();renderNav();renderHead();renderList();$('sessionNotes').value=current().notes;const skill=plan().kind==='handstand',seq=skill?handstand:sessions,last=plan().id===seq.at(-1).id;$('nextSession').textContent=last?(skill?'К первому уровню ↺':'К первой тренировке ↺'):(skill?'Следующий уровень →':'Следующая тренировка →');$('nextSession').setAttribute('aria-label',$('nextSession').textContent);}
  function switchSession(id){if(!validSession(id))return;state.selected=id;if(isSkill(id))state.lastSkill=id;else state.lastPlan=id;saveAndRender();if(innerWidth<680)$('sessionHead').scrollIntoView({behavior:'smooth',block:'start'});}
  $('tabPlan').addEventListener('click',()=>switchSession(state.lastPlan||'w1'));
  $('tabHandstand').addEventListener('click',()=>switchSession(state.lastSkill||'hs1'));
  function openDetail(id){const e=byId[id],it=plan().items.find(i=>i.id===id);if(!e||!it)return;const pr=status(current(),it,1);const formatted=e.type==='time'?it.duration:`${it.sets} × ${it.reps}`;const list=l=>l.map(line=>`<li>${esc(line)}</li>`).join('');$('detailContent').innerHTML=`<div class="dialog-top"><div><span class="eyebrow">${esc(phases.find(p=>p.id===phaseOf(it)).name.toUpperCase())} · ${sessionName(plan()).toUpperCase()}</span><h2 id="detailTitle">${esc(e.name)}</h2><p class="detail-sub">${esc(e.en)}</p></div><button class="close-btn" data-close="exerciseDialog" aria-label="Закрыть">×</button></div><div class="detail-dose"><span class="pill">${esc(formatted)}</span>${it.rest?`<span class="pill">Отдых ${esc(it.rest)}</span>`:''}<span class="pill">${e.phase==='strength'?'Тренажёр':e.weighted?'Гантели':'Без тренажёра'}</span></div><div class="poses"><figure class="pose"><img src="${art(e.id,'a')}" alt="${esc(e.labels[0])}"><figcaption>${esc(e.labels[0])}</figcaption></figure><figure class="pose"><img src="${art(e.id,'b')}" alt="${esc(e.labels[1])}"><figcaption>${esc(e.labels[1])}</figcaption></figure></div><p class="detail-caption">Условные схемы движения; не фотографии конкретной модели.</p><div class="detail-info"><h3>${e.phase==='strength'?'Как настроить':'Подготовка'}</h3><ol>${list(e.setup)}</ol><h3>Как выполнять</h3><ol>${list(e.technique)}</ol><div class="feeling"><strong>${plan().kind==='home'?'Что тренируем':'Что работает'}:</strong> ${esc(e.muscles)}.<br><strong>Ощущения:</strong> ${esc(e.feel)}</div><div class="warning-box"><strong>Важно:</strong> ${esc(e.warning)}</div></div><div class="detail-actions"><button type="button" class="outline-btn" data-modal-skip="${e.id}">Пропустить упражнение</button><button type="button" class="main-btn" data-close="exerciseDialog">Понятно</button></div>`;$('exerciseDialog').showModal();}
  $('sessionHead').addEventListener('click',e=>{if(!e.target.closest('[data-complete-session]')||plan().kind!=='archive')return;const record=current();for(const it of plan().items){record.marks[it.id]={};for(let n=1;n<=it.sets;n++)record.marks[it.id][n]='done';}saveAndRender();});
  $('weekNav').addEventListener('click',e=>{const b=e.target.closest('[data-session]');if(b)switchSession(b.dataset.session);});
  $('exerciseGroups').addEventListener('click',e=>{let b=e.target.closest('[data-detail]');if(b){openDetail(b.dataset.detail);return;}b=e.target.closest('[data-skip]');if(b){const it=plan().items.find(i=>i.id===b.dataset.skip);const skipped=Array.from({length:it.sets},(_,i)=>status(current(),it,i+1)).every(x=>x==='skip');allMarks(it,skipped?'':'skip');return;}b=e.target.closest('[data-skip-one]');if(b){const it=plan().items.find(i=>i.id===b.dataset.skipOne),n=Number(b.dataset.n);setMark(it,n,status(current(),it,n)==='skip'?'':'skip');}});
  $('exerciseGroups').addEventListener('change',e=>{let b=e.target;if(b.dataset.all){const it=plan().items.find(i=>i.id===b.dataset.all);allMarks(it,b.checked?'done':'');}else if(b.dataset.set){const it=plan().items.find(i=>i.id===b.dataset.set);setMark(it,Number(b.dataset.n),b.checked?'done':'');}});
  $('exerciseGroups').addEventListener('input',e=>{if(e.target.dataset.weight){current().weights[e.target.dataset.weight]=e.target.value.slice(0,32);save();}else if(e.target.dataset.hold){current().holds[e.target.dataset.hold]=e.target.value.slice(0,12);save();}});
  $('sessionNotes').addEventListener('input',e=>{current().notes=e.target.value.slice(0,10000);save();});
  $('nextSession').addEventListener('click',()=>{const seq=isSkill(state.selected)?handstand:sessions;switchSession(seq[(seq.findIndex(p=>p.id===state.selected)+1)%seq.length].id);});
  $('settingsOpen').addEventListener('click',()=>$('settingsDialog').showModal());$('safetyOpen').addEventListener('click',()=>$('safetyDialog').showModal());
  document.addEventListener('click',e=>{const close=e.target.closest('[data-close]');if(close)$(close.dataset.close).close();const skip=e.target.closest('[data-modal-skip]');if(skip){const it=plan().items.find(i=>i.id===skip.dataset.modalSkip);allMarks(it,'skip');$('exerciseDialog').close();}});
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}}));
  $('exportData').addEventListener('click',()=>{const file=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download='silnee-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);});
  $('importData').addEventListener('click',()=>$('importFile').click());$('importFile').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>500000)throw new Error('Файл слишком большой.');const imported=normalize(JSON.parse(await file.text()));if(!confirm('Заменить текущий прогресс данными из резервной копии?'))return;state=imported;saveAndRender();$('importMessage').textContent='Резервная копия восстановлена.';}catch(err){$('importMessage').textContent='Не удалось импортировать: '+err.message;}});
  $('resetSession').addEventListener('click',()=>{if(confirm(`Сбросить все отметки, веса и заметки: ${sessionName(plan())}?`)){delete state.sessions[state.selected];saveAndRender();$('settingsDialog').close();}});
  $('resetAll').addEventListener('click',()=>{if(confirm('Удалить весь прогресс, веса и заметки, включая стойку? Это действие нельзя отменить без резервной копии.')){state={version:1,selected:'w1',lastPlan:'w1',lastSkill:'hs1',sessions:{}};saveAndRender();$('settingsDialog').close();}});
  render();save();
})();
