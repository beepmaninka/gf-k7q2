'use strict';
const zagrebDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Zagreb',year:'numeric',month:'2-digit',day:'2-digit'});
const dayTitle=new Intl.DateTimeFormat('hr-HR',{weekday:'short',day:'numeric',month:'numeric',timeZone:'UTC'});
const weekSchool=[0,1,2,3];
function dateKey(value=new Date()){return zagrebDate.format(new Date(value));}
function shiftDate(day,n){return new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);}
function currentWeek(today=dateKey()){
  const monday=shiftDate(today,-((new Date(today).getUTCDay()+6)%7));
  const dates=Array.from({length:7},(_,i)=>shiftDate(monday,i));
  const edits=data.weekEdits?.[monday]??{};
  const completed=new Map();
  const occupied=new Set();
  for(const entry of data.history){
    if(!entry.sets.length)continue;
    const day=dateKey(entry.date);
    if(day<monday||day>dates[6])continue;
    const id=entry.splitId??splits.findIndex(([title])=>title===entry.title);
    occupied.add(day);
    if(weekSchool.includes(id)&&!completed.has(id))completed.set(id,day);
  }
  for(const day of dates){if(scheduledTemplate(day))occupied.add(day);}
  let cursor=monday;
  const items=weekSchool.map(id=>{
    const original=dates[id===3?4:id];
    if(completed.has(id))return {id,day:completed.get(id),status:'done',original};
    if(edits[id]?.skip)return {id,day:null,status:'skip',original};
    while(occupied.has(cursor))cursor=shiftDate(cursor,1);
    const earliest=edits[id]?.after??original;
    let day=[earliest,original,cursor].sort().at(-1);
    while(occupied.has(day))day=shiftDate(day,1);
    if(day>dates[6])return {id,day:null,status:'unplaced',original};
    cursor=shiftDate(day,1);
    return {id,day,status:'planned',original};
  });
  const customDone=data.history.filter(entry=>entry.templateId&&dateKey(entry.date)>=monday&&dateKey(entry.date)<=dates[6]).length;
  return {monday,dates,items,today,count:completed.size+customDone};
}
function editWeek(week,id,change){
  data.weekEdits??={};
  data.weekEdits[week.monday]??={};
  data.weekEdits[week.monday][id]=change;
  save();render();
}
let targetWeekOffset=0;
function renderTargets(){
  const current=currentWeek();
  const week=targetWeekOffset?currentWeek(shiftDate(current.monday,targetWeekOffset*7)):current;
  view.innerHTML=`<section class="hero target-hero"><div class="eyebrow">Tvoj raspored</div><h1>Ciljevi.</h1><p class="muted">Otvori dan za pregled vježbi i serija.</p></section><section class="target-calendar"></section>`;
  renderWeek(view.querySelector('.target-calendar'),week,true);renderPersonalTargets();renderOverdrive();
}
function scheduledTemplate(day){
  return templateLibrary().find(plan=>plan.id===data.templateDates?.[day]);
}
function planForCalendarDay(week,manual){
  if(manual)return {custom:data.custom,selection:data.selection};
  const template=scheduledTemplate(week.today);
  if(template&&!data.history.some(entry=>entry.templateId===template.id&&entry.sets.length&&dateKey(entry.date)===week.today)){
    return {custom:template,selection:null};
  }
  return {custom:null,selection:week.items.find(item=>item.day===week.today&&item.status==='planned')?.id??null};
}
function templateAssignments(day){
  const templates=templateLibrary();
  if(day<dateKey()||!templates.length)return '';
  return `<details><summary>Rasporedi moj trening</summary><label>Predložak<select id="assignWorkout"><option value="">Bez vlastitog plana</option>${templates.map((plan,i)=>`<option value="${i}" ${scheduledTemplate(day)?.id===plan.id?'selected':''}>${escapeHtml(plan.title)}</option>`).join('')}</select></label><button class="quiet" id="saveDayPlan">Spremi termin</button></details>`;
}
function previewTrainingDay(week,day){
  const item=week.items.find(entry=>entry.day===day);
  const template=scheduledTemplate(day);
  const title=dayTitle.format(new Date(day));
  const completedTemplate=template&&data.history.find(entry=>entry.templateId===template.id&&dateKey(entry.date)===day);
  const done=Boolean(completedTemplate)||(!template&&item?.status==='done');
  const session=completedTemplate??(done?data.history.find(entry=>dateKey(entry.date)===day&&(entry.splitId??splits.findIndex(([name])=>name===entry.title))===item.id):null);
  const key=JSON.stringify([item?.id,data.minutes]);
  const draft=week.monday===currentWeek().monday&&data.planDraft?.key===key?data.planDraft.plan:null;
  const plan=done?[]:template?template.exercises:item?(draft??trainingPlan(item.id)):[];
  const entries=done?[...new Set(session?.sets.map(set=>set.id)??[])].map(id=>{
    const setPlan=session.sets.filter(set=>set.id===id);
    return {...setPlan[0],rounds:setPlan.length,setPlan,tempo:''};
  }):plan.filter(move=>availableMove(move.id)).map(clampExerciseWeights);
  const heading=template?.title??(item?splits[item.id][0]:'Slobodan dan');
  const action=!done&&entries.length?'<button class="primary" id="startCalendar">Kreni s treningom</button>':'';
  const details=entries.length?`<div class="catalog-options">${entries.map((move,i)=>`<button class="catalog-option quiet" data-preview="${i}">${exerciseImage(move.id,'alt=""')}<span><strong>${moves[move.id][0]}</strong><small>${done?move.rounds+' odrađenih serija':move.setPlan?`${move.rounds} zasebno postavljenih serija`:`${move.rounds} × ${move.reps}${timedExercise(move.id)?' s':''}${move.weight?' · '+formatNumber(move.weight)+' '+weightText(move.id):''}`}</small></span><b aria-hidden="true">›</b></button>`).join('')}</div>`:'<p>Nema dostupnih planiranih vježbi.</p>';
  const routines=done?renderRoutineHistory(session?.routineLog):entries.length
    ?renderRoutine('warmup',template?.routines?.warmup)+renderRoutine('stretch',selectedStretches(entries,template?.routines?.stretch)):'';
  const sheet=dialogFor(title,`<h2>${escapeHtml(heading)}</h2>${done?'<p class="muted">Odrađeno</p>':''}${details}${routines}${action}${templateAssignments(day)}`);
  wireRoutinePlayer(sheet);
  sheet.querySelectorAll('[data-preview]').forEach(button=>button.onclick=()=>showExercise(entries[Number(button.dataset.preview)]));
  sheet.querySelector('#startCalendar')?.addEventListener('click',()=>{
    sheet.close();
    if(data.active&&!data.active.ended){showCurrentWorkout();return;}
    if(template){useTemplate(template,true);return;}
    data.custom=null;data.selection=item.id;manualSelection=true;
    openTab('plan');view.querySelector('#start')?.click();
  });
  sheet.querySelector('#saveDayPlan')?.addEventListener('click',()=>{
    const key=sheet.querySelector('#assignWorkout').value;
    data.templateDates??={};
    if(key==='')delete data.templateDates[day];
    else data.templateDates[day]=templateLibrary()[Number(key)].id;
    sheet.close();save();render();previewTrainingDay(week,day);
  });
}
function renderWeek(container=view.querySelector('.plan-schedule'),week=currentWeek(),browse=false){
  const panel=document.createElement('section');
  panel.className='week-board';
  const fmt=day=>dayTitle.format(new Date(day));
  panel.innerHTML=`${browse?'<div class="week-nav row"><button class="quiet" data-prev-week>Prethodni</button><button class="quiet" data-next-week>Sljedeći</button></div>':''}<div class="week-top"><div><div class="eyebrow">Tjedni plan</div><small>${fmt(week.dates[0])} – ${fmt(week.dates[6])}</small></div><div class="week-compact-score" aria-label="${week.count} od 4 treninga snage"><strong>${week.count}<span>/4</span></strong><span class="week-segments" aria-hidden="true">${Array.from({length:4},(_,i)=>`<i class="${i<week.count?'done':''}"></i>`).join('')}</span></div></div>
  <div class="week-strip" aria-label="Kalendar treninga">${week.dates.map((day,i)=>{const scheduled=scheduledTemplate(day);const done=scheduled?data.history.some(s=>s.templateId===scheduled.id&&dateKey(s.date)===day):week.items.some(x=>x.day===day&&x.status==='done');const planned=Boolean(scheduled)||week.items.some(x=>x.day===day&&x.status==='planned');return `<button type="button" data-training-day="${day}" class="week-day ${done?'done':planned?'planned':''} ${day===dateKey()?'today':''}" aria-label="${fmt(day)} · ${done?'odrađeno':planned?'planirano':'slobodno'}"><small>${['PON','UTO','SRI','ČET','PET','SUB','NED'][i]}</small><strong>${Number(day.slice(-2))}</strong><i></i></button>`;}).join('')}</div>
  <details class="card week-detail" ${week.items.some(x=>x.status==='unplaced')?'open':''}><summary>Raspored i izmjene</summary>${week.items.map(item=>`<div class="line week-item"><div><strong>${splits[item.id][0]}</strong><br><small>${item.status==='done'?'Odrađeno · '+fmt(item.day):item.status==='skip'?'Preskočeno ovaj tjedan':item.status==='unplaced'?'Nema slobodnog termina do nedjelje':fmt(item.day)+(item.day!==item.original?' · pomaknuto':'')}</small></div><div class="group">${item.status==='planned'? `<button class="quiet" data-preview-day="${item.day}">Vježbe</button>${targetWeekOffset!==0&&browse?'':`<button class="quiet" data-postpone="${item.id}">Odgodi</button><button class="quiet" data-skip-week="${item.id}">Preskoči</button>`}`:item.status==='skip'||item.status==='unplaced'&&data.weekEdits?.[week.monday]?.[item.id]?`<button class="quiet" data-restore="${item.id}">Vrati u plan</button>`:''}</div></div>`).join('')}</details>`;
  container.append(panel);
  panel.querySelectorAll('[data-training-day],[data-preview-day]').forEach(button=>button.onclick=()=>previewTrainingDay(week,button.dataset.trainingDay??button.dataset.previewDay));
  for(const [selector,step] of [['[data-prev-week]',-1],['[data-next-week]',1]]){
    const button=panel.querySelector(selector);
    if(!button)continue;
    button.disabled=targetWeekOffset+step<0||targetWeekOffset+step>4;
    button.onclick=()=>{targetWeekOffset+=step;render();};
  }
  panel.querySelectorAll('[data-postpone]').forEach(button=>button.onclick=()=>{const id=Number(button.dataset.postpone);const item=week.items.find(x=>x.id===id);editWeek(week,id,{after:shiftDate(item.day,1)});});
  panel.querySelectorAll('[data-skip-week]').forEach(button=>button.onclick=()=>editWeek(week,Number(button.dataset.skipWeek),{skip:true}));
  panel.querySelectorAll('[data-restore]').forEach(button=>button.onclick=()=>editWeek(week,Number(button.dataset.restore),{}));
}

function renderPersonalTargets(){
  const goals=data.personalTargets??{weekly:4,fat:17};
  const since=currentWeek().monday;
  const count=data.history.filter(entry=>entry.sets?.length&&dateKey(entry.date)>=since&&dateKey(entry.date)<=dateKey()).length;
  const latest=data.measurements?.find(entry=>entry.fat>0);
  const panel=document.createElement('section');panel.className='card';
  panel.innerHTML=`<h2>Moji ciljevi</h2><p>Ovaj tjedan · ${count} / ${goals.weekly} treninga snage</p><p>Tjelesna masnoća · cilj ${formatNumber(goals.fat)} %</p>${latest?`<small>Zadnje mjerenje · ${formatNumber(latest.fat)} % · ${escapeHtml(latest.source)} · ${dateKey(latest.date)}</small>`:''}
    <details><summary>Uredi ciljeve</summary><form><label>Treninzi tjedno<input required name="weekly" type="number" min="1" max="7" value="${goals.weekly}"></label><label>Ciljani postotak masnoće<input required name="fat" type="number" min="1" max="74" step="0.1" value="${goals.fat}"></label><button class="quiet">Spremi ciljeve</button></form></details>`;
  panel.querySelector('form').onsubmit=event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    data.personalTargets={weekly:Number(fields.get('weekly')),fat:Number(fields.get('fat'))};save();render();
  };
  view.querySelector('.hero').after(panel);
}

function renderOverdrive(){
  const panel=document.createElement('section');
  panel.className='card';
  const block=data.overdrive;
  if(!block){
    panel.innerHTML='<h2>Overdrive · četiri tjedna</h2><p>Prati kontinuitet prema svojem tjednom cilju, od dana kad kreneš.</p><button class="quiet">Pokreni izazov</button>';
    panel.querySelector('button').onclick=()=>{
      data.overdrive={start:dateKey(),weekly:data.personalTargets?.weekly??4};save();render();
    };
  }else{
    const today=dateKey();
    const weeks=Array.from({length:4},(_,i)=>{
      const start=shiftDate(block.start,i*7),end=shiftDate(start,6);
      const days=new Set(data.history.filter(entry=>entry.sets?.length).map(entry=>dateKey(entry.date)).filter(day=>day>=start&&day<=end&&day<=today));
      return {start,end,count:days.size};
    });
    const done=today>weeks[3].end;
    panel.innerHTML=`<h2>Overdrive · ${done?'završni pregled':'četiri tjedna'}</h2><p>${dayTitle.format(new Date(block.start))} – ${dayTitle.format(new Date(weeks[3].end))}</p>${weeks.map((week,i)=>`<div class="line"><strong>Tjedan ${i+1}</strong> · ${week.count} / ${block.weekly} dana treninga ${week.count>=block.weekly?'✓':''}</div>`).join('')}`;
    if(done){
      const restart=document.createElement('button');restart.className='quiet';restart.textContent='Novi četverotjedni izazov';
      restart.onclick=()=>{data.overdriveHistory??=[];data.overdriveHistory.push({...block,weeks});delete data.overdrive;save();render();};panel.append(restart);
    }
  }
  view.append(panel);
}
