'use strict';
const defaultRest=75;
const maxSets=12;

function plannedSets(move){
  return move.setPlan??Array.from({length:move.rounds},()=>({reps:move.reps,weight:move.weight}));
}
function makeQueue(plan,pair){
  const autoPair=pair&&!plan.some(move=>move.pairId);
  const entries=plan.map((move,group)=>{
    const pairId=move.pairId??(autoPair&&group<2?'A':null);
    const sets=plannedSets(move).map((set,i)=>({
      ...set,id:move.id,group,round:i+1,rounds:move.rounds,
      tempo:set.tempo??move.tempo,rest:set.rest??move.rest??defaultRest,pairId,style:move.style,
      coachTip:set.coachTip??(i===0?move.coachTip:undefined)
    }));
    if(move.style==='21s')for(const set of sets)set.reps=21;
    const last=sets.at(-1);
    const explicitDrop=sets.some(set=>set.dropStages?.length);
    if(move.style==='drop'&&!explicitDrop&&last?.weight>.5&&!last.toFailure){
      const step=data.profile.weightStep??1;
      const weight=Math.max(.5,Math.min(last.weight-.01,Math.floor(last.weight*.75/step)*step));
      last.dropStages=[{weight:Number(weight.toFixed(2)),reps:last.reps,toFailure:move.lastSetToFailure||undefined}];
    }else if(move.lastSetToFailure&&move.style!=='21s'&&!explicitDrop&&last)last.toFailure=true;
    for(const set of sets)if(set.dropStages)set.style='drop';
    return {pairId,sets};
  });
  const seen=new Set();
  return entries.flatMap(entry=>{
    if(!entry.pairId)return entry.sets;
    if(seen.has(entry.pairId))return [];
    seen.add(entry.pairId);
    const circuit=entries.filter(x=>x.pairId===entry.pairId);
    return Array.from({length:Math.max(...circuit.map(x=>x.sets.length))},(_,i)=>circuit.flatMap(({sets})=>{
      const set=sets[i];
      return set?[set]:[];
    })).flat();
  });
}
function roundCountLabel(n){
  return n+' '+(n===1?'krug':n>=2&&n<=4?'kruga':'krugova');
}
function supersetInfo(queue,set){
  const id=set.pairId||(set.pair?'A':null);
  if(!id)return null;
  const members=queue.filter(item=>(item.pairId||(item.pair?'A':null))===id&&!item.drop);
  const groups=[...new Set(members.map(item=>item.pairSlot??item.group))];
  if(groups.length<2)return null;
  const byRound=new Map();
  for(const item of members){
    if(!byRound.has(item.round))byRound.set(item.round,new Set());
    byRound.get(item.round).add(item.pairSlot??item.group);
  }
  const rounds=[...byRound].filter(([,groups])=>groups.size>1).map(([round])=>round);
  return rounds.length?{id:escapeHtml(String(id)),groups,rounds}:null;
}
function supersetBanner(session,set){
  const block=supersetInfo(session.queue,set);
  if(!block||set.drop||!block.rounds.includes(set.round))return '';
  const position=block.groups.indexOf(set.pairSlot??set.group)+1;
  const following=session.queue[session.index+1];
  const next=following?`Slijedi · ${escapeHtml(moves[following.id][0])}`:'Zadnja serija treninga';
  return `<aside class="superset-live"><div><strong>Superserija ${block.id}</strong><b>Krug ${block.rounds.indexOf(set.round)+1}/${block.rounds.length}</b></div><p><b>${block.id}${position}</b> · Vježba ${position} od ${block.groups.length}</p><small>${next}</small></aside>`;
}
function updateWorkoutClock(){
  const label=document.querySelector('#workoutClock b');
  if(data.active?.started){
    const session=data.active;
    label.textContent=clock(Math.max(0,Math.floor(((session.ended??Date.now())-session.started)/1000)));
  }
}
const restCue={deadline:0,seconds:null};
let lastRestAudioResume=-Infinity;
function resumeRestAudioContext(){
  const now=performance.now();
  if(audio?.state==='running'||now-lastRestAudioResume<450)return;
  lastRestAudioResume=now;
  resumeCueContext();
}
function closeRestMeasurement(session,now=Date.now()){
  if(session.restBegan&&session.until){
    session.measuredRestMs=(session.measuredRestMs??0)+Math.max(0,Math.min(now,session.until)-session.restBegan);
  }
  delete session.restBegan;
}
function closeSetupMeasurement(session){
  if(session.setupBegan){
    session.measuredSetupMs=(session.measuredSetupMs??0)+Math.max(0,Date.now()-session.setupBegan);
    delete session.setupBegan;
  }
}
function checkWorkoutRest(refresh=true){
  const session=data.active;
  if(!session?.until||document.hidden)return;
  const deadline=session.until;
  const now=Date.now();
  checkTimerCue(restCue,deadline,{
    now,retryTick:true,
    tick:seconds=>{
      if(restAudioUntil===deadline)return true;
      if(countRestTone())return true;
      resumeRestAudioContext();
      prepareRestAudio();
      return startRestAudio(deadline,seconds);
    },
    finish:()=>{
      if(restAudioUntil!==deadline)playFinishCue();
    }
  });
  if(now>=deadline){
    closeRestMeasurement(session,now);
    session.until=0;
    restAudioUntil=0;
    save();
    if(refresh&&tab==='plan'&&!sessionMinimized){render();window.scrollTo(0,0);}
    return;
  }
}
function defaultExercise(id){
  const previous=data.history.find(item=>item.sets.some(set=>set.id===id))?.sets.find(set=>set.id===id);
  return {id,reps:(previous?Math.min(previous.reps,100):undefined)??extraExercises[id-9]?.reps??10,weight:Math.min(previous?.weight??moves[id][4],exerciseMaxKg(id)),rounds:3,rest:defaultRest,tempo:timedExercise(id)?'Ravnomjerno disanje':'2 s spuštanje'};
}
function wireSheetMotion(sheet){
  const close=event=>{
    event.preventDefault();
    if(sheet.dataset.closing)return;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){sheet.close();return;}
    sheet.dataset.closing='true';
    sheet.animate([
      {opacity:1,transform:'translateY(0)'},
      {opacity:0,transform:'translateY(22px)'}
    ],{duration:175,easing:'cubic-bezier(.52,0,.7,.6)',fill:'forwards'}).finished.then(()=>sheet.close(),()=>sheet.close());
  };
  sheet.addEventListener('cancel',close);
  sheet.querySelector('form[method="dialog"]')?.addEventListener('submit',close);
}
function dialogFor(title,body){
  const sheet=document.createElement('dialog');
  sheet.className='exercise-sheet training-sheet';
  sheet.setAttribute('aria-label',title);
  sheet.innerHTML=`<div class="sheet-top"><strong>${escapeHtml(title)}</strong><form method="dialog"><button class="quiet">Zatvori</button></form></div><div class="sheet-content">${body}</div>`;
  sheet.addEventListener('close',()=>sheet.remove(),{once:true});
  document.body.append(sheet);
  wireSheetMotion(sheet);
  sheet.showModal();
  return sheet;
}
const catalogSections=[...new Set(catalogAdditions.map(entry=>entry.section))];
const catalogGroups={db:'Bučice',body:'Bez utega',loop:'Duga loop traka',mini:'Mini loop traka',handle:'Traka s ručkama',band:'Elastična traka',bar:'Resistance bar'};
const catalogKey=value=>value.toLocaleLowerCase('hr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d');
function rankRelatedExercises(source,matches){
  const family=exerciseMovementFamily(source);
  const equipment=exerciseEquipment(source);
  const preferences=data.exercisePreferences??{};
  function score(id){
    const sameMovement=family&&exerciseMovementFamily(id)===family;
    const favorite=preferences[id]==='favorite';
    const less=preferences[id]==='less';
    return (sameMovement?16:0)+(exerciseEquipment(id)===equipment?4:0)+(favorite?2:0)-(less?2:0);
  }
  return matches.sort((a,b)=>score(b)-score(a));
}
function chooseExercise(title,select,exclude){
  const replacing=exclude!==undefined;
  let related=replacing;
  const muscles=[...new Set(muscleNames)].sort((a,b)=>a.localeCompare(b,'hr'));
  const sheet=dialogFor(title,`${replacing?`<p class="muted">Umjesto vježbe <strong>${escapeHtml(moves[exclude][0])}</strong></p><div class="group" role="group" aria-label="Prikaz zamjena"><button type="button" class="quiet" data-swap-related aria-pressed="true">Srodne vježbe</button><button type="button" class="quiet" data-swap-catalog aria-pressed="false">Cijeli katalog</button></div>`:''}<div class="picker-tools"><label>Pretraži katalog<input type="search" placeholder="Npr. veslanje ili row"></label><div class="catalog-filters"><label>Mišićna skupina<select name="muscle"><option value="">Sve skupine</option>${muscles.map(name=>`<option>${name}</option>`).join('')}</select></label><label>Oprema<select name="gear"><option value="">Sva oprema</option>${Object.entries(catalogGroups).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label><label>Skupina vježbi<select name="section"><option value="">Sve vježbe</option>${catalogSections.map(section=>`<option>${section}</option>`).join('')}</select></label></div>${select?'':'<label class="check"><input type="checkbox" name="owned"> Samo moja oprema</label>'}</div><p class="catalog-count muted" role="status"></p><div class="catalog-options"></div><button type="button" class="quiet catalog-more">Prikaži još vježbi</button>`);
  const search=sheet.querySelector('input[type=search]'),muscle=sheet.querySelector('[name=muscle]'),gear=sheet.querySelector('[name=gear]');
  const section=sheet.querySelector('[name=section]');
  const owned=sheet.querySelector('[name=owned]'),options=sheet.querySelector('.catalog-options');
  const more=sheet.querySelector('.catalog-more'),status=sheet.querySelector('.catalog-count');
  let limit=30;
  const paint=()=>{
    const query=catalogKey(search.value.trim());
    muscle.closest('label').hidden=related;
    const targetMuscle=related?muscleNames[exclude]:muscle.value;
    const matches=moves.flatMap(([name,kit],id)=>{
      if(section.value&&extraExercises[id-9]?.section!==section.value)return [];
      if(id===exclude||gear.value&&exerciseEquipment(id)!==gear.value)return [];
      if(targetMuscle&&muscleNames[id]!==targetMuscle)return [];
      if((select||owned?.checked)&&!availableMove(id))return [];
      const terms=catalogKey([name,kit,muscleNames[id],extraExercises[id-9]?.section??'',...exerciseAliases(id)].join(' '));
      return query.split(/\s+/).every(word=>terms.includes(word))?[id]:[];
    });
    if(related)rankRelatedExercises(exclude,matches);
    else if(gear.value)matches.sort((a,b)=>(exerciseRank(a)??Infinity)-(exerciseRank(b)??Infinity));
    status.textContent=matches.length?`Prikazano ${Math.min(limit,matches.length)} od ${matches.length}`:related?'Nema srodnih vježbi za taj odabir. Možeš pretražiti cijeli katalog.':'Nema vježbi koje odgovaraju odabiru.';
    options.innerHTML=matches.slice(0,limit).map(id=>{
      const [name,kit]=moves[id],locked=!availableMove(id);
      return `<button class="catalog-option quiet" data-id="${id}">${exerciseImage(id,'alt="" loading="lazy"')}<span><strong>${escapeHtml(name)}</strong><small>${escapeHtml(muscleNames[id]+' · '+kit)}${locked?' · Izvan opreme ili zapisa':''}</small></span><b aria-hidden="true">${select?'+':'›'}</b></button>`;
    }).join('');
    more.hidden=matches.length<=limit;
  };
  const reset=()=>{limit=30;paint();};
  search.oninput=muscle.onchange=gear.onchange=section.onchange=reset;
  if(owned)owned.onchange=reset;
  if(replacing){
    const similar=sheet.querySelector('[data-swap-related]');
    const catalog=sheet.querySelector('[data-swap-catalog]');
    const switchList=showRelated=>{
      related=showRelated;
      similar.setAttribute('aria-pressed',String(related));
      catalog.setAttribute('aria-pressed',String(!related));
      reset();
    };
    similar.onclick=()=>switchList(true);
    catalog.onclick=()=>switchList(false);
  }
  more.onclick=()=>{limit+=30;paint();};
  options.onclick=event=>{
    const button=event.target.closest('[data-id]');
    if(!button)return;
    const id=Number(button.dataset.id);
    if(select){
      if(!availableMove(id))return;
      sheet.close();select(defaultExercise(id));
    }else showExercise(defaultExercise(id),true);
  };
  paint();
}
function stepButton(field,direction){
  const label=(direction>0?'Povećaj ':'Smanji ')+(field==='weight'?'težinu':'ponavljanja');
  return `<button class="quiet" type="button" data-step="${field}" data-direction="${direction}" aria-label="${label}">${direction>0?'+':'−'}</button>`;
}
function fieldMarkup(name,label,attributes,quick){
  if(!quick)return `<label>${label}<input name="${name}" ${attributes}></label>`;
  return `<div class="set-field"><label for="quick-${name}">${label}</label><div class="stepper">${stepButton(name,-1)}<input id="quick-${name}" name="${name}" ${attributes}>${stepButton(name,1)}</div></div>`;
}
function setFields(id,set,quick=false){
  const reps=fieldMarkup('reps',setQuantityLabel(id),`type="number" inputmode="numeric" min="1" max="${quick?999:100}" required value="${quick&&set.toFailure?'':set.reps}"`,quick);
  return reps+(moves[id][4]?fieldMarkup('weight',weightText(id),`type="number" inputmode="decimal" step="any" min="0.5" max="${Math.max(exerciseMaxKg(id),data.profile.fixedPairKg??5)}" required value="${set.weight}"`,quick):'');
}
function exerciseStage(move,meta,helpId,active=false){
  const [name]=moves[move.id];
  return `<section class="exercise-stage">${exerciseHasPhoto(move.id)?exerciseImage(move.id,'alt="" class="exercise-stage-photo" fetchpriority="high"'):'<div class="exercise-stage-fallback"></div>'}${active?`<button class="stage-exercise-menu quiet" type="button" data-active-group="${move.group}" aria-label="Opcije vježbe: ${escapeHtml(name)}" aria-haspopup="dialog"><span aria-hidden="true">···</span></button>`:''}<div class="exercise-stage-copy"><div><p>${escapeHtml(meta)}</p><h2 tabindex="-1">${escapeHtml(name)}</h2></div><button class="quiet" id="${helpId}" type="button">Upute</button></div></section>`;
}
function setEquipmentOptions(phase){
  const fixed=data.profile.fixedPairKg??5;
  return `<label>Bučice<select name="equipment"><option value="adjustable">Podesive</option>${fixed>0||phase.equipment==='fixed'?`<option value="fixed" ${phase.equipment==='fixed'?'selected':''}>Fiksne · ${formatNumber(fixed)} kg</option>`:''}</select></label>`;
}
function phasePrescriptionFields(id,phase,main,canFail){
  return `<div data-phase class="phase-prescription"><div class="inputs">${setFields(id,phase)}</div>
    ${moves[id][4]?setEquipmentOptions(phase):''}
    ${canFail?`<label class="check"><input name="toFailure" type="checkbox" ${phase.toFailure?'checked':''}> Do tehničkog otkaza</label>`:''}
    <details class="session-options"><summary>Tempo, RIR i uputa</summary>
      <label>Ciljani RIR<input name="targetRir" type="number" min="0" max="10" inputmode="numeric" value="${phase.targetRir??''}"></label>
      <label>Tempo<input name="phaseTempo" maxlength="60" value="${escapeHtml(phase.tempo??'')}"></label>
      <label>Uputa trenera<input name="phaseTip" maxlength="180" value="${escapeHtml(phase.coachTip??'')}"></label>
      ${main?`<label>Odmor nakon serije (s)<input name="phaseRest" type="number" min="0" max="300" value="${phase.rest??''}"></label>`:
        `<label>Procjena vremena za promjenu opreme (s)<input name="setupSeconds" type="number" min="0" max="180" value="${phase.setupSeconds??''}"></label>`}
    </details>${!main?'<button class="quiet" type="button" data-remove-phase>Ukloni fazu</button>':''}</div>`;
}
function readPhasePrescription(row){
  const number=name=>{
    const value=row.querySelector(`[name="${name}"]`)?.value;
    return value?Number(value):undefined;
  };
  return {weight:number('weight')??0,reps:number('reps'),equipment:row.querySelector('[name=equipment]')?.value,
    toFailure:row.querySelector('[name=toFailure]')?.checked||undefined,targetRir:number('targetRir'),
    rest:number('phaseRest'),setupSeconds:number('setupSeconds'),tempo:row.querySelector('[name=phaseTempo]').value,
    coachTip:row.querySelector('[name=phaseTip]').value};
}
function bindEquipmentSwitch(root){
  for(const picker of root.querySelectorAll('[name=equipment]')){
    const field=picker.closest('[data-phase], .active-stage-fields')?.querySelector('[name=weight]');
    if(!field)continue;
    const update=()=>{
      field.readOnly=picker.value==='fixed';
      if(field.readOnly)field.value=data.profile.fixedPairKg??5;
    };
    picker.addEventListener('change',update);
    update();
  }
}
function editPlannedExercise(move,apply,preview=false){
  let sets=plannedSets(move).map(set=>({...set}));
  const weighted=Boolean(moves[move.id][4]);
  const timed=timedExercise(move.id);
  const rest=`<label>Pauza nakon serije (s)<input name="rest" type="number" inputmode="numeric" min="0" max="300" value="${move.rest??defaultRest}" required></label>`;
  const modes=`<div class="inputs plan-methods"><label>Način<select name="style"><option value="">Standardno</option><option value="21s" ${move.style==='21s'?'selected':''}>21s</option>${moves[move.id][4]?`<option value="drop" ${move.style==='drop'?'selected':''}>Drop-set</option>`:''}</select></label><label>Superserija<select name="pairId"><option value="">Bez superserije</option>${['A','B','C','D','E','F'].map(pair=>`<option ${move.pairId===pair?'selected':''}>${pair}</option>`).join('')}</select></label></div>`;
  const tip=`<label>Fokus prve serije (opcionalno)<input name="coachTip" maxlength="180" value="${escapeHtml(move.coachTip??'')}"></label>`;
  const failure=`<label class="check"><input name="lastSetToFailure" type="checkbox" ${move.lastSetToFailure?'checked':''}> Zadnja serija do tehničkog otkaza</label>`;
  const sheet=dialogFor(moves[move.id][0],`${preview?exerciseStage(move,muscleNames[move.id],'previewHelp'):''}<form class="prescription-form">${preview?`<details class="session-options"><summary>Pauza nakon serije</summary>${rest}</details>`:''}<div class="prescription-sets"></div><div class="group"><button class="quiet" type="button" data-add-set>+ Serija</button></div>${preview?'':rest+modes+failure+tip}<div class="${preview?'preview-action':''}"><button class="primary">${preview?'Kreni s treningom':'Spremi izmjene'}</button></div></form>`);
  if(preview){
    sheet.classList.add('exercise-preview');
    sheet.querySelector('#previewHelp').onclick=()=>showExercise(move);
  }
  const form=sheet.querySelector('.prescription-form'),list=form.querySelector('.prescription-sets'),add=form.querySelector('[data-add-set]');
  if(preview)form.elements.rest.addEventListener('invalid',()=>{
    form.elements.rest.closest('details').open=true;
  });
  const error=document.createElement('p');
  error.className='danger';
  error.setAttribute('role','status');
  list.after(error);
  function read(){
    sets=[...list.children].map(card=>{
      const [base,...drops]=[...card.querySelectorAll('[data-phase]')].map(readPhasePrescription);
      return {...base,dropStages:drops.length?drops:undefined};
    });
  }
  function paint(){
    list.innerHTML=sets.map((set,i)=>`<section class="card plan-set-card ${set.dropStages?'drop-card':''}" data-plan-set="${i}"><header class="row"><strong>Serija ${i+1}${set.dropStages?' · DROP SET':''}</strong><button class="quiet" type="button" data-remove-set aria-label="Ukloni seriju ${i+1}" ${sets.length===1?'disabled':''}>×</button></header>
      ${set.dropStages?'<small>Faza 1 · početna težina</small>':''}
      ${phasePrescriptionFields(move.id,set,true,!timed&&!set.dropStages)}
      ${(set.dropStages??[]).map((phase,j)=>`<div class="drop-phase-edit"><small>Faza ${j+2}</small>${phasePrescriptionFields(move.id,phase,false,j===set.dropStages.length-1)}</div>`).join('')}
      ${weighted&&!timed?`<button class="quiet" type="button" data-add-phase ${(set.dropStages?.length??0)>=maxDropStages?'disabled':''}>${set.dropStages?'+ Lakša faza':'+ Drop set'}</button>`:''}
      </section>`).join('');
    bindEquipmentSwitch(list);
    add.disabled=sets.length>=maxSets;
  }
  add.onclick=()=>{
    if(!form.reportValidity())return;
    read();sets.push({reps:sets.at(-1).reps,weight:sets.at(-1).weight,equipment:sets.at(-1).equipment});paint();
  };
  list.onclick=event=>{
    const button=event.target.closest('[data-remove-set],[data-remove-phase],[data-add-phase]');
    if(!button)return;
    const card=button.closest('[data-plan-set]');
    const index=Number(card.dataset.planSet);
    read();
    const set=sets[index];
    if(button.hasAttribute('data-remove-set'))sets.splice(index,1);
    else if(button.hasAttribute('data-remove-phase')){
      const phase=[...card.querySelectorAll('[data-phase]')].indexOf(button.closest('[data-phase]'))-1;
      set.dropStages.splice(phase,1);
      if(!set.dropStages.length)delete set.dropStages;
    }else{
      const previous=set.dropStages?.at(-1)??set;
      if(previous.weight<=.5){error.textContent='Za dodavanje faze najprije povećaj prethodnu težinu.';return;}
      if(previous.toFailure){delete previous.toFailure;delete previous.targetRir;}
      const fixed=data.profile.fixedPairKg??5;
      const useFixed=fixed>0&&fixed<previous.weight&&!(set.dropStages?.length);
      const weight=useFixed?fixed:Math.max(.5,Math.min(previous.weight-.01,Math.round(previous.weight*.75*100)/100));
      (set.dropStages??=[]).push({weight:Number(weight.toFixed(2)),reps:previous.reps,equipment:useFixed?'fixed':'adjustable'});
    }
    error.textContent='';
    paint();
  };
  form.onsubmit=event=>{
    event.preventDefault();
    read();
    const style=preview?move.style:form.elements.style.value||undefined;
    try{
      sets=cleanSetPlan(sets,sets.length,{max:exerciseMaxKg(move.id),fixed:data.profile.fixedPairKg??5,weighted,timed,style});
    }catch(cause){error.textContent=cause.message;return;}
    sheet.close();
    apply({...move,reps:sets[0].reps,weight:sets[0].weight,rounds:sets.length,rest:Number(form.elements.rest.value),setPlan:sets,...(!preview?{coachTip:form.elements.coachTip.value.trim()||undefined,style,pairId:form.elements.pairId.value||undefined,lastSetToFailure:form.elements.lastSetToFailure.checked&&style!=='21s'}:{})});
  };
  paint();
}
function bindPlanEditor(plan,update,start){
  loadExerciseDetails(plan,start);
  view.querySelector('#browseMoves').onclick=()=>chooseExercise('Katalog vježbi');
  const addButton=view.querySelector('#addPlanMove');
  if(data.active&&!data.active.ended){
    addButton.textContent='+ Dodaj u aktivni trening';
    addButton.disabled=sessionGroups(data.active).length>=12;
    addButton.onclick=()=>chooseSessionAddition(data.active);
  }else addButton.onclick=()=>chooseExercise('Dodaj vježbu',move=>update([...plan,move]));
  view.querySelector('#resetPlan')?.addEventListener('click',()=>{delete data.planDraft;save();render();});
  view.querySelectorAll('[data-plan-edit]').forEach(button=>button.onclick=()=>{
    const index=Number(button.dataset.planEdit);
    const move=plan[index];
    const updateAt=replacement=>update(plan.map((item,i)=>i===index?replacement:item));
    const sheet=dialogFor(moves[move.id][0],`<div class="editor-actions"><button class="quiet" data-edit>Uredi serije i pauzu</button><button class="quiet" data-defer>Premjesti na kraj bloka</button><button class="quiet" data-replace>Zamijeni vježbu</button><button class="quiet" data-up ${index===0?'disabled':''}>Pomakni ranije</button><button class="quiet" data-down ${index===plan.length-1?'disabled':''}>Pomakni kasnije</button><button class="quiet" data-remove>Ukloni vježbu</button></div>`);
    const actions={
      defer:()=>update([...plan.filter((_,i)=>i!==index),move]),
      edit:()=>editPlannedExercise(move,updateAt),
      replace:()=>chooseExercise('Zamijeni vježbu',updateAt,move.id),
      up:()=>reorder(-1),
      down:()=>reorder(1),
      remove:()=>update(plan.filter((_,i)=>i!==index))
    };
    function reorder(direction){
      const next=[...plan],target=index+direction;
      [next[index],next[target]]=[next[target],next[index]];
      update(next);
    }
    for(const [name,action] of Object.entries(actions))sheet.querySelector('[data-'+name+']').onclick=()=>{sheet.close();action();};
  });
}
function sessionGroups(session){
  // Older active sessions did not store an exercise position.
  session.queue.forEach((set,i)=>{
    if(set.group==null)set.group=i===0?0:(session.queue.slice(0,i).find(x=>x.id===set.id)?.group??i);
  });
  return [...new Set(session.queue.map(x=>x.group))];
}
function addActiveMove(session,move,atEnd=false){
  if(data.active!==session)return;
  const groups=sessionGroups(session);
  if(groups.length>=12)return;
  const group=Math.max(-1,...groups)+1;
  const stretch=session.routineProgress?.stretch;
  if(stretch){stretch.startedAt=null;stretch.closed=false;}
  if(session.strengthEnded){
    session.strengthBreakMs=(session.strengthBreakMs??0)+Math.max(0,Date.now()-session.strengthEnded);
    delete session.strengthEnded;
  }
  for(const key of ['undo','draft','ended'])delete session[key];
  if(!atEnd){closeRestMeasurement(session);closeSetupMeasurement(session);stopRestAudio();session.until=0;}
  session.queue.splice(atEnd?session.queue.length:session.index,0,...makeQueue([move],false).map(set=>({...set,group})));
  save();showCurrentWorkout();
}
function chooseSessionAddition(session){
  chooseExercise('Dodaj vježbu u ovaj trening',move=>{
    if(!session.queue[session.index]){addActiveMove(session,move);return;}
    const sheet=dialogFor(moves[move.id][0],'<button class="primary" data-now>Odradi sada</button><button class="quiet" data-later>Na kraj radnog bloka</button>');
    sheet.querySelector('[data-now]').onclick=()=>{sheet.close();addActiveMove(session,move);};
    sheet.querySelector('[data-later]').onclick=()=>{sheet.close();addActiveMove(session,move,true);};
  });
}
function completedSets(session){
  // Skipped queue entries never get a corresponding entry in the workout log.
  const completed=session.queue.slice(0,session.index).filter(set=>!set.skipped);
  return session.sets.map((set,index)=>({set,queued:completed[index]}));
}
function editCompletedSets(session,entries){
  if(!entries.length)return;
  const name=moves[entries[0].set.id][0];
  const sheet=dialogFor(name,`<form class="completed-set-form">${entries.map(({set,queued},index)=>{
    const number=queued?.round??index+1;
    return `<fieldset class="card"><legend>${set.phases?'Drop set · ':''}Serija ${number}</legend>${actualSetPhases(set).map((phase,i)=>
      `<div data-actual-phase>${set.phases?`<strong>Faza ${i+1}</strong>`:''}<div class="inputs">${setFields(set.id,phase)}</div><label>RIR<input name="actualRir" type="number" min="0" max="10" value="${phase.rir??''}"></label>
      <label>Osjećaj<select name="actualEffort">${['Umjereno','Lagano','Teško'].map(effort=>`<option ${phase.effort===effort?'selected':''}>${effort}</option>`).join('')}</select></label></div>`).join('')}</fieldset>`;
  }).join('')}<button class="primary" type="submit">Spremi izmjene</button></form>`);
  const form=sheet.querySelector('.completed-set-form');
  const fields=[...form.querySelectorAll('fieldset')];
  for(const field of form.querySelectorAll('[name="weight"]')){field.min=0;field.max=100;}
  for(const field of form.querySelectorAll('[name="reps"]'))field.max=999;
  form.onsubmit=event=>{
    event.preventDefault();
    if(data.active!==session||entries.some(({set})=>!session.sets.includes(set))){sheet.close();return;}
    fields.forEach((field,index)=>{
      const {set,queued}=entries[index];
      const actual=actualSetPhases(set);
      [...field.querySelectorAll('[data-actual-phase]')].forEach((row,i)=>{
        const weight=row.querySelector('[name="weight"]')?.valueAsNumber??0;
        const reps=row.querySelector('[name="reps"]').valueAsNumber;
        const rir=row.querySelector('[name="actualRir"]').value;
        const effort=row.querySelector('[name="actualEffort"]').value;
        Object.assign(actual[i],{reps,weight,rir:rir===''?null:Number(rir),effort});
        if(actual[i].equipment==='fixed'&&weight!==(data.profile.fixedPairKg??5))delete actual[i].equipment;
      });
      const {reps,weight,rir,effort}=actual[0];
      if(set.phases)Object.assign(set,{reps,weight,rir,effort});
      else if(queued&&session.queue[session.undo?.index]===queued){
        Object.assign(session.undo.fields,{reps:String(reps),weight:String(weight),rir:rir??'',effort});
      }
    });
    const overviewOpen=view.querySelector('.session-overview')?.open;
    save();render();sheet.close();
    const overview=view.querySelector('.session-overview');
    if(overview&&overviewOpen)overview.open=true;
  };
}
function renderSessionList(session){
  const groups=sessionGroups(session);
  return `<details class="session-overview"><summary>Redoslijed treninga <span>${groups.length}</span></summary><button class="quiet" id="addActiveMove" ${groups.length>=12?'disabled':''}>+ Vježba</button>${groups.map(group=>{
    const entries=session.queue.map((set,index)=>({...set,index})).filter(set=>set.group===group);
    const entry=entries[0],complete=entries.filter(x=>x.index<session.index&&!x.skipped).length;
    const pending=entries.some(x=>x.index>=session.index);
    const current=entries.some(x=>x.index===session.index);
    return `<div class="session-exercise ${current?'is-current':''}">${exerciseImage(entry.id,'alt=""')}<div><strong>${moves[entry.id][0]}</strong><small>${complete}/${entries.length} odrađeno${current?' · Sljedeća':pending?'':' · Završena'}</small></div>${pending||complete?`<button class="quiet" data-active-group="${group}" aria-label="Uredi ${moves[entry.id][0]}">${pending?'···':'Uredi'}</button>`:''}</div>`;
  }).join('')}</details>`;
}
function bindSessionList(session){
  view.querySelector('#addActiveMove').onclick=()=>chooseSessionAddition(session);
  view.querySelectorAll('[data-active-group]').forEach(button=>button.onclick=()=>{
    const group=Number(button.dataset.activeGroup);
    const index=session.queue.findIndex((set,i)=>i>=session.index&&set.group===group);
    const completed=completedSets(session).filter(({queued})=>queued?.group===group);
    if(index<0){editCompletedSets(session,completed);return;}
    const entry=session.queue[index];
    if(entry.phaseResults?.length){
      dialogFor('Drop set u tijeku','<p>Dovrši preostale faze ili odaberi „Završi drop set ovdje” za spremanje odrađenih faza.</p>');
      return;
    }
    const sheet=dialogFor(moves[entry.id][0],`<div class="editor-actions"><button class="quiet" data-replace>Zamijeni srodnom vježbom</button><button class="quiet remove-exercise" data-remove>Ukloni vježbu iz treninga</button>${completed.length?'<button class="quiet" data-edit-completed>Uredi odrađene serije</button>':''}<button class="quiet" data-defer>Premjesti na kraj bloka</button></div>`);
    sheet.querySelector('[data-edit-completed]')?.addEventListener('click',()=>{sheet.close();editCompletedSets(session,completed);});
    sheet.querySelector('[data-defer]').onclick=()=>{
      const tail=session.queue.slice(session.index);
      const later=tail.filter(set=>set.group===group);
      later.forEach(set=>{set.pairId=null;set.pair=false;});
      session.queue.splice(session.index,tail.length,...tail.filter(set=>set.group!==group),...later);
      delete session.draft;delete session.undo;sheet.close();save();render();
    };
    sheet.querySelector('[data-replace]').onclick=()=>{
      sheet.close();chooseExercise('Zamijeni vježbu',move=>{
        if(data.active!==session||!session.queue.slice(session.index).includes(entry))return;
        changeRemainingExercise(session,group,move);
        save();render();
      },entry.id);
    };
    sheet.querySelector('[data-remove]').onclick=()=>{
      sheet.close();
      const confirm=dialogFor('Ukloniti vježbu?',`<p>Uklonit će se preostale serije za ${escapeHtml(moves[entry.id][0])}. Odrađene serije ostaju u dnevniku.</p><div class="editor-actions"><button class="quiet" data-cancel>Odustani</button><button class="quiet remove-exercise" data-confirm>Ukloni vježbu</button></div>`);
      confirm.querySelector('[data-cancel]').onclick=()=>confirm.close();
      confirm.querySelector('[data-confirm]').onclick=()=>{
        confirm.close();
        if(data.active!==session||!session.queue.slice(session.index).includes(entry))return;
        changeRemainingExercise(session,group);
        save();render();
      };
    };
  });
}
function changeRemainingExercise(session,group,move){
  const past=session.queue.slice(0,session.index);
  const pending=session.queue.slice(session.index);
  const count=pending.filter(set=>set.group===group).length;
  if(!count)return;
  delete session.draft;
  delete session.undo;
  if(move){
    const newGroup=past.some(set=>set.group===group)?Math.max(...sessionGroups(session))+1:group;
    session.queue=past.concat(pending.map(set=>set.group!==group?set:{
      id:move.id,group:newGroup,pairSlot:set.pairSlot??group,pairId:set.pairId,pair:set.pair,
      round:set.round,rounds:count,rest:set.rest,reps:move.reps,weight:move.weight,tempo:move.tempo
    }));
  }else{
    session.queue=past.concat(pending.filter(set=>set.group!==group));
    if(!session.queue[session.index]){
      closeRestMeasurement(session);stopRestAudio();session.until=0;
    }
  }
}
function finishedSeconds(session){
  return session.started?Math.max(1,Math.round((session.ended-session.started)/1000)):null;
}
function saveFinishedSession(session){
  const seconds=finishedSeconds(session);
  const strengthSeconds=session.strengthStarted&&session.strengthEnded?Math.max(1,Math.round((session.strengthEnded-session.strengthStarted-(session.strengthBreakMs??0))/1000)):seconds;
  closeSetupMeasurement(session);closeRestMeasurement(session);
  const entry={durationFeedback:session.durationFeedback,restSeconds:Math.round((session.measuredRestMs??0)/1000),setupSeconds:Math.round((session.measuredSetupMs??0)/1000),timingVersion:session.timingVersion,title:session.title,plannedCount:session.plannedCount,plannedMinutes:session.plannedMinutes,baseSeconds:session.baseSeconds,splitId:session.sets.length?session.splitId:null,sets:session.sets,note:session.note??'',date:new Date(session.ended).toISOString(),seconds,templateId:session.sets.length?session.templateId:undefined,routineLog:routineHistory(session),energy:session.sets.length?energyEstimate(strengthSeconds,'strength'):null};
  data.history.unshift(entry);
  data.active=null;
  manualSelection=false;
  save();
  return entry;
}
function undoLastSet(session){
  const undo=session.undo;
  if(!undo||session.sets.length!==undo.length||session.index!==undo.index+1&&!session.ended)return;
  stopRestAudio();
  session.sets.pop();
  session.queue[undo.index]=undo.original;
  for(const set of session.queue){if(set.skippedOnFinish){delete set.skipped;delete set.skippedOnFinish;}}
  session.index=undo.index;
  session.until=0;
  delete session.ended;
  delete session.strengthEnded;
  delete session.undo;
  session.draft={index:undo.index,id:undo.original.id,fields:undo.fields};
  save();
  showCurrentWorkout();
}
function undoControl(session){
  return session.undo?'<button type="button" class="quiet undo-set">Poništi zadnju seriju</button>':'';
}
function bindUndo(session){
  view.querySelector('.undo-set')?.addEventListener('click',()=>undoLastSet(session));
}
function renderFinish(session){
  const seconds=finishedSeconds(session);
  const stats=strengthStats(session.sets);
  const exercises=[...new Set(session.sets.map(set=>set.id))];
  document.body.classList.add('has-training-action','show-finish');
  view.innerHTML=`<section class="finish-hero"><div class="finish-top"><span class="eyebrow">Trening završen</span><button id="laterSession" class="quiet" type="button">Natrag na plan</button></div>
  <h1>${escapeHtml(session.title)}</h1>
  ${session.sets.some(set=>set.tipDone)?`<p class="technique-result">✓ Ostvareni ciljevi tehnike: ${session.sets.filter(set=>set.tipDone).length}</p>`:''}
  <div class="finish-metrics">${metric(seconds?clock(seconds):'—','Trajanje')}${metric(stats.count,'Serije')}${metric(stats.reps,'Ponavljanja')}</div></section>
  <section class="finish-list"><h2>Odrađene vježbe</h2>${exercises.map(id=>{
    const sets=session.sets.filter(set=>set.id===id);
    const totals=sets.map(loggedSetSummary);
    return `<div class="finish-exercise">${exerciseImage(id,'alt="" width="48" height="48"')}<div><strong>${moves[id][0]}</strong><small>${totals.join(' · ')}</small></div><button class="quiet" type="button" data-edit-finished="${id}" aria-label="Uredi ${moves[id][0]}">Uredi</button></div>`;
  }).join('')}</section>
  <div class="finish-actions">${sessionGroups(session).length<12?'<button class="quiet" type="button" id="extendSession">Imam još 10 min</button><button id="continueAdding" class="quiet">+ Nastavi s još jednom vježbom</button>':''}${undoControl(session)}</div>
  ${session.routineProgress?renderRoutineHistory(routineHistory(session)):renderRoutine('stretch',selectedStretches(session.sets,session.routines?.stretch))}
  ${seconds&&session.plannedMinutes&&seconds<session.plannedMinutes*45?`<label>Trening je trajao kraće od plana. Kako to?<select id="durationFeedback">${[['','Odaberi po želji'],['short','Plan mi je bio prekratak'],['hurried','Danas sam žurio']].map(([value,label])=>`<option value="${value}" ${session.durationFeedback===value?'selected':''}>${label}</option>`).join('')}</select></label>`:''}
  <details class="finish-note" ${session.note?'open':''}><summary>Bilješka za idući trening</summary><textarea id="note" aria-label="Bilješka za idući trening" placeholder="Kako si se osjećao?">${escapeHtml(session.note??'')}</textarea></details>
  <div class="training-action"><button class="primary" id="saveSession" type="button">Spremi trening <span aria-hidden="true">✓</span></button></div>`;
  bindUndo(session);
  view.querySelector('#extendSession')?.addEventListener('click',()=>offerExtension(session));
  view.querySelector('#continueAdding')?.addEventListener('click',()=>chooseSessionAddition(session));
  view.querySelectorAll('[data-edit-finished]').forEach(button=>button.onclick=()=>{
    const id=Number(button.dataset.editFinished);
    editCompletedSets(session,completedSets(session).filter(({set})=>set.id===id));
  });
  if(!session.routineProgress)wireRoutinePlayer(view);
  view.querySelector('#durationFeedback')?.addEventListener('change',event=>{session.durationFeedback=event.target.value;save();});
  view.querySelector('#laterSession').onclick=()=>openTab('plan');
  view.querySelector('#note').oninput=event=>{session.note=event.currentTarget.value;save();};
  view.querySelector('#saveSession').onclick=()=>openRecap(saveFinishedSession(session),'strength','plan');
}
function currentSetPhase(set){
  const stage=set.dropStages?.[(set.phaseResults?.length??0)-1];
  return stage?{...set,...stage,tempo:stage.tempo??set.tempo,coachTip:stage.coachTip, targetRir:stage.targetRir,equipment:stage.equipment,toFailure:stage.toFailure}:set;
}
function phaseSummary(id,phase){
  return `${phase.weight?formatNumber(phase.weight)+' kg × ':''}${phase.reps} ${setUnit(id)}`;
}
function dropHandoff(set,following){
  return set.dropStages?.[set.phaseResults?.length??0]??
    (!set.dropStages&&following?.drop&&following.group===set.group?following:null);
}
function loggedSetSummary(set){
  const phases=actualSetPhases(set).map(phase=>phaseSummary(set.id,phase)+(phase.target==='technical-failure'?' · do otkaza':''));
  if(set.kind==='drop-set')return 'Drop set · '+phases.join(' → ')+(set.complete===false?' · djelomično':'');
  if(set.drop)return 'Dodatna faza · '+phases[0];
  return phases[0];
}
function activeSetFields(id,phase,showEquipment=false){
  return `<div class="active-stage-fields">
    <div class="set-steppers ${moves[id][4]?'':'single-value'}">${setFields(id,phase,true)}</div>
    ${showEquipment?setEquipmentOptions(phase):''}
  </div>`;
}
function phaseCard(set,active,result){
  const stages=[set,...set.dropStages];
  const phaseResults=result?.phases??set.phaseResults??[];
  const phaseIndex=active?phaseResults.length:-1;
  const phase=currentSetPhase(set);
  const upcoming=active?dropHandoff(set):null;
  return `<div class="drop-phase-card ${phaseIndex>0?'phase-enter':''}"><div class="row"><strong class="method-tag">DROP SET</strong><small>${active?'Faza '+(phaseIndex+1)+' / '+stages.length:stages.length+' faza'}</small></div>
    <div class="drop-progress" role="progressbar" aria-label="Odrađene faze" aria-valuemin="0" aria-valuemax="${stages.length}" aria-valuenow="${phaseResults.length}"><i style="--drop-progress:${phaseResults.length/stages.length*100}%;--drop-before:${Math.max(0,phaseResults.length-1)/stages.length*100}%"></i></div>
    ${active?`<div class="drop-active-phase">
      <h3 tabindex="-1">${phaseIndex===0?'Početna faza':'Lakša faza'}</h3>
      ${activeSetFields(set.id,phase,true)}
    </div>`:''}
    ${upcoming?`<div class="drop-next-phase">
      <span aria-hidden="true">→</span>
      <div><small>Slijedi bez pauze</small><strong>${upcoming.toFailure?formatNumber(upcoming.weight)+' kg · do tehničkog otkaza':phaseSummary(set.id,upcoming)}</strong>
      ${upcoming.equipment==='fixed'?'<small>Fiksne bučice</small>':''}</div>
    </div>`:''}
    <ol>${stages.map((planned,i)=>{
      if(i===phaseIndex||(upcoming&&i===phaseIndex+1))return '';
      const actual=phaseResults[i];
      return `<li class="${actual?'is-done':''}"><span>${actual?'✓':i+1}</span><div><strong>${phaseSummary(set.id,actual??planned)}</strong><small>${actual?'Odrađena':result?'Preskočena':'Planirana'}${(actual?.equipment??planned.equipment)==='fixed'?' · fiksne bučice':''}</small></div>${planned.toFailure?'<b class="method-tag">DO OTKAZA</b>':''}</li>`;
    }).join('')}</ol></div>`;
}
function sessionSetRows(session,group,editing){
  const completed=new Map(completedSets(session).map(({queued,set})=>[queued,set]));
  const entries=session.queue.map((set,index)=>({set,index})).filter(item=>item.set.group===group);
  return `<ol class="session-sets" aria-label="Serije ove vježbe">${entries.map(({set,index},position)=>{
    const state=index<session.index?(set.skipped?'skipped':'done'):index===session.index&&editing?'current':'pending';
    const status={done:'Odrađena',skipped:'Preskočena',current:'Aktivna',pending:'Predviđena'}[state];
    const actual=completed.get(set),values=actual??set;
    if(set.dropStages)return `<li class="drop-card session-drop-row"><div class="row"><strong>Serija ${position+1}</strong>${state==='done'?`<button class="quiet" type="button" data-edit-set="${index}">Uredi</button>`:''}</div>${phaseCard(set,state==='current',actual)}</li>`;
    const content=state==='current'?activeSetFields(set.id,set,Boolean(moves[set.id][4]&&set.equipment)):`<div><small>${setQuantityLabel(set.id)}</small><strong>${set.toFailure&&state==='pending'?'Do otkaza':values.reps}</strong></div>${moves[set.id][4]?`<div><small>${weightText(set.id)}</small><strong>${formatNumber(values.weight)}</strong></div>`:''}`;
    return `<li class="session-set-row is-${state}${state==='done'&&session.undo?.index===index&&Date.now()-session.undo.at<300?' just-completed':''}" aria-label="Serija ${position+1}: ${status}" ${state==='current'?'aria-current="step"':''}><span class="session-set-number" aria-hidden="true">${state==='done'?'✓':position+1}</span><div class="session-set-values ${moves[set.id][4]?'':'single-value'}">${set.drop?'<b class="method-tag">DROP SET · LAKŠA FAZA</b>':''}${set.toFailure?'<b class="method-tag">DO OTKAZA</b>':''}${content}</div>${state==='done'?`<button class="quiet edit-completed-set" type="button" data-edit-set="${index}" aria-label="Uredi odrađenu seriju ${position+1}">Uredi</button>`:''}</li>`;
  }).join('')}</ol>`;
}
function requestFinish(session,routineType){
  const partial=session.queue[session.index];
  const hasPartial=Boolean(partial?.phaseResults?.length);
  const remaining=session.queue.length-session.index-Number(hasPartial);
  const hasRoutineLog=Object.keys(routineHistory(session)).length>0;
  const message=session.sets.length||hasPartial?`Odrađene serije i označeni koraci ostaju u sažetku. Preostale serije: ${remaining}.`
    :hasRoutineLog?'Označeni koraci zagrijavanja ostaju u sažetku.':'Još nema odrađenih serija ni označenih koraka za spremanje.';
  const offerStretch=!routineType&&(session.sets.length||hasPartial)&&session.routineProgress&&routineIndexes('stretch',selectedStretches(session.sets,session.routines?.stretch)).length;
  const sheet=dialogFor('Završi trening',`<p>${message}</p><div class="editor-actions"><button class="primary" id="confirmFinish">Završi sada</button>${offerStretch?'<button class="quiet" id="finishWithStretch">Prijeđi na istezanje</button>':''}<button class="quiet" id="continueWorkout">Nastavi trening</button></div>`);
  const finish=withStretch=>{
    sheet.close();
    stopRestAudio();
    if(hasPartial){session.sets.push(collapseDropResult(partial,partial.phaseResults,false));session.index++;}
    if(routineType){
      session.routineProgress[routineType].closed=true;
      session.routineProgress[routineType].startedAt=null;
    }
    if(!withStretch&&session.routineProgress&&routineType!=='stretch'){
      const stretch=activeRoutine(session,'stretch');
      if(stretch)stretch.progress.closed=true;
    }
    for(const remaining of session.queue.slice(session.index)){remaining.skipped=true;remaining.skippedOnFinish=true;}
    session.index=session.queue.length;
    session.until=0;
    save();render();window.scrollTo(0,0);
  };
  sheet.querySelector('#continueWorkout').onclick=()=>sheet.close();
  sheet.querySelector('#confirmFinish').onclick=()=>finish(false);
  sheet.querySelector('#finishWithStretch')?.addEventListener('click',()=>finish(true));
}
function minimizeActiveWorkout(){
  sessionMinimized=true;
  openTab('plan');
  document.querySelector('#workoutClock').focus({preventScroll:true});
}
function bindSessionControls(session,move,form){
  view.querySelector('#exerciseHelp').onclick=()=>showExercise(move);
  document.querySelector('#finish').onclick=()=>requestFinish(session);
  document.querySelector('#minimizeWorkout').onclick=()=>{
    if(form)storeSetDraft(session,move,form);
    minimizeActiveWorkout();
  };
  bindSessionList(session);
  bindUndo(session);
  view.querySelectorAll('[data-edit-set]').forEach(button=>button.onclick=()=>{
    const queued=session.queue[Number(button.dataset.editSet)];
    editCompletedSets(session,completedSets(session).filter(entry=>entry.queued===queued));
  });
}
function storeSetDraft(session,move,form){
  session.draft={index:session.index,id:move.id,fields:Object.fromEntries(new FormData(form))};
  flushLocalState();
}
function setTarget(set){
  return `${set.toFailure?'Do tehničkog otkaza':set.reps+' '+setUnit(set.id)}${exerciseUsesSides(set.id)?' po strani':''}${set.weight?' × '+formatNumber(set.weight)+' '+weightText(set.id):''}`;
}
function renderActive(){
  const session=data.active;
  sessionGroups(session);
  const warmup=activeRoutine(session,'warmup');
  if(warmup){renderTrackedRoutine(session,'warmup',warmup);return;}
  const next=session.queue[session.index];
  if(!next){
    if(session.strengthStarted&&!session.strengthEnded){session.strengthEnded=Date.now();save();}
    const stretch=session.sets.length?activeRoutine(session,'stretch'):null;
    if(stretch){renderTrackedRoutine(session,'stretch',stretch);return;}
    if(!session.sets.length&&!Object.keys(routineHistory(session)).length){data.active=null;save();render();return;}
    session.ended=Date.now();session.until=0;save();openTab('finish');return;
  }
  if(session.routineProgress&&!session.strengthStarted){session.strengthStarted=Date.now();save();}
  checkWorkoutRest(false);
  document.body.classList.add('show-session','has-training-action');
  if(session.until){
    const nextRound=session.queue.slice(0,session.index+1).filter(set=>set.group===next.group).length;
    view.innerHTML=`<div class="session-content">${supersetBanner(session,next)}${exerciseStage(next,session.title,'exerciseHelp',true)}
    <section class="session-rest ${session.distanceView?'distance-view':''}"><div class="rest-ring"><p>Odmor</p><div id="timer" role="timer"></div></div><div class="session-rest-next"><small>${Date.now()-(session.undo?.at??0)<1500?'<b class="logged-mark">✓ Serija spremljena</b> · ':''}Slijedi · serija ${nextRound}</small><strong>${escapeHtml(moves[next.id][0])}</strong><small>${setTarget(next)}</small></div><button class="quiet" id="lessRest" type="button">−15 s</button><button class="quiet" id="moreRest" type="button">+15 s</button><button class="quiet" id="distanceView" aria-pressed="${!!session.distanceView}">Veliki prikaz</button><div class="session-rest-fill" aria-hidden="true"></div></section>
    ${undoControl(session)}${sessionSetRows(session,next.group,false)}${renderSessionList(session)}</div>
    <div class="training-action"><button class="primary" id="skip" type="button">Kreni ranije</button></div>`;
    const dial=view.querySelector('.session-rest'),target=view.querySelector('#timer');
    let total=Math.max(1000,session.restLength??session.until-Date.now());
    const tick=()=>{
      const remaining=Math.max(0,session.until-Date.now());
      target.textContent=clock(Math.ceil(remaining/1000));
      dial.classList.toggle('is-countdown',remaining>0&&remaining<=5000);
      dial.style.setProperty('--rest-fill',Math.min(100,remaining/total*100)+'%');
    };
    view.querySelector('#distanceView').onclick=event=>{
      session.distanceView=!session.distanceView;
      dial.classList.toggle('distance-view',session.distanceView);
      event.currentTarget.setAttribute('aria-pressed',String(session.distanceView));save();
    };
    view.querySelector('#skip').onclick=()=>{closeRestMeasurement(session);stopRestAudio();session.until=0;save();render();window.scrollTo(0,0);};
    view.querySelector('#moreRest').onclick=()=>{stopRestAudio();startAudio();session.until+=15000;total+=15000;session.restLength=total;save();tick();};
    view.querySelector('#lessRest').onclick=()=>{
      stopRestAudio();
      session.until=Math.max(Date.now(),session.until-15000);
      total=Math.max(1000,total-15000);
      session.restLength=total;
      save();checkWorkoutRest();tick();
    };
    if(Date.now()-(session.undo?.at??0)<300)dial.classList.add('just-logged');
    bindSessionControls(session,next);timer=setInterval(tick,200);tick();return;
  }
  const group=session.queue.filter(set=>set.group===next.group);
  const lastSets=data.history.find(entry=>entry.sets?.some(set=>set.id===next.id))?.sets.filter(set=>set.id===next.id);
  const phase=currentSetPhase(next);
  const upcoming=dropHandoff(next,session.queue[session.index+1]);
  const setAction=upcoming?`Prijeđi na ${formatNumber(upcoming.weight)} kg`:next.dropStages||next.drop?'Završi drop set':'Završi seriju';
  const partial=Boolean(next.phaseResults?.length);
  // Ako je zadnji trening imao manje serija (prekid), usporedi s najboljom serijom te vježbe iz njega.
  const previous=lastSets?.[group.indexOf(next)]??lastSets?.reduce((a,b)=>(b.weight||0)*100+b.reps>(a.weight||0)*100+a.reps?b:a);
  const tip=phase.coachTip??(data.profile.hintMode==='minimal'?null:(data.profile.hintMode==='guided'&&group.indexOf(next)===0?moves[next.id][2].split('. ')[0]:null));
  const note=data.exerciseNotes?.[next.id]??'';
  view.innerHTML=`<div class="session-content strength-session">${supersetBanner(session,next)}${exerciseStage(next,session.title,'exerciseHelp',true)}
  <p class="session-set-meta">Serija ${group.indexOf(next)+1}/${group.length}${phase.tempo?' · '+(/^\d+(-\d+){2,3}$/.test(phase.tempo)?'Tempo ':'')+escapeHtml(phase.tempo):''}${next.drop?' · Lakša serija':next.style==='21s'?' · 7 donjih + 7 gornjih + 7 punih':''}</p>
  ${phase.toFailure?`<p class="last-set"><strong>DO OTKAZA</strong> · Stani čim više ne možeš održavati pravilnu tehniku. Cilj je ${phase.reps} pon., a upisuješ stvarni broj.</p>`:phase.targetRir!==undefined?`<p class="last-set">Ciljani RIR · ${phase.targetRir}</p>`:''}
  ${previous?`<p class="last-set">Prošli put · ${setTarget(previous)}<br><strong>Današnji cilj · ${setTarget(phase)}</strong></p>`:''}
  <form id="set">${tip?`<aside class="coach-tip"><strong>Fokus serije</strong><p>${escapeHtml(tip)}</p><label><input type="checkbox" name="tipDone" ${session.draft?.index===session.index&&session.draft.fields?.tipDone?'checked':''}> Uspio sam zadržati tehniku</label></aside>`:''}${sessionSetRows(session,next.group,true)}<details class="session-options" ${note?'open':''}><summary>Moja bilješka uz vježbu</summary><label>Postavka klupe, hvat ili podsjetnik<input name="exerciseNote" maxlength="180" value="${escapeHtml(note)}"></label></details><details class="session-options" ${next.dropStages||phase.toFailure?'open':''}><summary>Pauza i osjećaj serije</summary><div class="inputs"><label>Pauza (s)<input name="rest" type="number" inputmode="numeric" min="0" max="300" value="${next.actualRest??next.rest}" required></label><label>Osjećaj<select name="effort"><option>Umjereno</option><option>Lagano</option><option>Teško</option></select></label></div><label>Ponavljanja u rezervi (opcionalno)<input name="rir" type="number" inputmode="numeric" min="0" max="10" placeholder="Npr. 2"></label></details></form>
  ${undoControl(session)}${partial?'<button class="quiet" id="endDrop">Završi drop set ovdje</button>':''}
  <details class="session-options strength-set-options" ${session.setupBegan?'open':''}><summary>Opcije serije</summary>
    <div class="group set-actions"><button class="quiet" id="addSet" ${group.length>=maxSets||partial?'disabled':''}>+ Serija</button>
    ${partial?'':'<button class="quiet" id="removeSet">Ukloni ovu seriju</button><button class="quiet" id="skipSet">Preskoči</button>'}
    <button class="quiet" id="timeSetup" aria-pressed="${!!session.setupBegan}">${session.setupBegan?'Oprema spremna':'Mjeri promjenu opreme'}</button></div>
  </details>${renderSessionList(session)}</div>
  <div class="training-action"><button class="primary" type="submit" form="set">${setAction} <span aria-hidden="true">${upcoming?'→':'✓'}</span></button></div>`;
  const form=view.querySelector('#set');
  const draft=session.draft?.index===session.index&&session.draft.id===next.id?session.draft.fields:null;
  if(draft){
    for(const [field,value] of Object.entries(draft)){if(form.elements[field]&&field!=='tipDone')form.elements[field].value=value;}
  }
  bindEquipmentSwitch(form);
  form.querySelectorAll('[data-step]').forEach(button=>button.onclick=()=>{
    const name=button.dataset.step;
    const field=form.elements[name];
    if(field.readOnly)return;
    const direction=Number(button.dataset.direction);
    const step=name==='weight'?data.profile.weightStep??1:1;
    const value=Number(field.value||field.min)+direction*step;
    field.value=Math.round(Math.max(Number(field.min),Math.min(Number(field.max),value))*100)/100;
    storeSetDraft(session,next,form);
  });
  form.addEventListener('input',event=>{
    if(event.target.name==='exerciseNote'){
      data.exerciseNotes??={};
      data.exerciseNotes[next.id]=event.target.value;
    }
    storeSetDraft(session,next,form);
  });
  form.addEventListener('invalid',event=>{
    const details=event.target.closest('details');
    if(details)details.open=true;
  },true);
  function renumber(){
    const remaining=session.queue.filter(set=>set.group===next.group);
    remaining.forEach((set,index)=>{set.round=index+1;set.rounds=remaining.length;});
  }
  function finishSet(results,record,fields,complete=true){
    session.undo={index:session.index,length:session.sets.length+1,original:{...next},fields,at:Date.now()};
    closeSetupMeasurement(session);
    delete session.draft;
    session.sets.push(results?collapseDropResult(next,results,complete):record);
    session.index++;
    const following=session.queue[session.index];
    const paired=following?.round===next.round&&following.group!==next.group&&(next.pairId?following.pairId===next.pairId:next.pair&&following.pair&&following.group>next.group);
    if(following&&following.group!==next.group&&data.profile.announceNext&&data.profile.sound&&'speechSynthesis' in window){
      const announcement=new SpeechSynthesisUtterance('Slijedi '+moves[following.id][0]+'. '+setTarget(following));
      announcement.lang='hr-HR';
      window.speechSynthesis.speak(announcement);
    }
    const rest=Number(fields.rest??next.rest);
    if(following&&rest&&!dropHandoff(next,following)?.drop&&(!paired||next.dropStages)){
      session.restLength=rest*1000;
      session.restBegan=Date.now();
      session.until=session.restBegan+session.restLength;
    }
    save();render();window.scrollTo(0,0);
  };
  form.onsubmit=event=>{
    event.preventDefault();
    if(!form.isConnected)return;
    const fields=Object.fromEntries(new FormData(form));
    const equipment=fields.equipment??phase.equipment;
    const max=equipment==='fixed'?data.profile.fixedPairKg??5:exerciseMaxKg(next.id);
    const previousPhase=next.phaseResults?.at(-1);
    const message=Number(fields.weight)>max?'Težina prelazi dostupno opterećenje za odabrane bučice.':
      previousPhase&&Number(fields.weight)>=previousPhase.weight?'Odaberi opterećenje manje od odrađene prethodne faze.':'';
    if(message){
      const error=form.elements.weight;
      error.setCustomValidity(message);error.reportValidity();error.setCustomValidity('');return;
    }
    const record={id:next.id,round:next.round,phase:(next.phaseResults?.length??0)+1,
      reps:Number(fields.reps),weight:Number(fields.weight??0),equipment,effort:fields.effort,
      tempo:phase.tempo,style:next.style,drop:next.drop,rir:fields.rir===''?null:Number(fields.rir),
      coachTip:tip,tipDone:tip?Boolean(fields.tipDone):undefined,
      target:phase.toFailure?'technical-failure':undefined,
      planned:setPlanSnapshot(phase)};
    if(next.dropStages){
      const results=[...(next.phaseResults??[]),record];
      if(results.length<=next.dropStages.length){
        next.phaseResults=results;
        next.actualRest=Number(fields.rest);
        closeSetupMeasurement(session);
        delete session.draft;delete session.undo;
        if(data.profile.lastSecondVibration!==false)navigator.vibrate?.(18);
        save();render();
        const heading=view.querySelector('.drop-phase-card.phase-enter h3');
        heading?.focus({preventScroll:true});
        heading?.scrollIntoView({block:'nearest'});
        return;
      }
      finishSet(results,null,fields);
    }else{
      startAudio();
      finishSet(null,{...record,phase:undefined,kind:next.drop?'drop-stage':phase.toFailure?'technical-failure':'standard'},fields);
    }
  };
  view.querySelector('#endDrop')?.addEventListener('click',()=>finishSet(next.phaseResults,null,{rest:form.elements.rest.value},false));
  view.querySelector('#timeSetup').onclick=()=>{
    if(session.setupBegan)closeSetupMeasurement(session);
    else session.setupBegan=Date.now();
    storeSetDraft(session,next,form);render();
    const options=view.querySelector('.strength-set-options');
    options.open=true;
    options.querySelector('#timeSetup').focus({preventScroll:true});
  };
  view.querySelector('#addSet').onclick=()=>{
    if(!form.reportValidity())return;
    delete session.undo;
    const last=session.queue.findLastIndex(set=>set.group===next.group);
    const partner=session.queue[last+1];
    const addAfter=next.pair&&partner?.pair&&partner.group>next.group&&partner.round===group.length?last+1:last;
    const fields=new FormData(form);
    const reps=Number(fields.get('reps'))||next.reps;
    const weight=Number(fields.get('weight')??0);
    session.queue.splice(addAfter+1,0,{...next,reps,weight,equipment:fields.get('equipment')??next.equipment,pair:false,toFailure:false,drop:false,dropStages:undefined,phaseResults:undefined,coachTip:undefined,style:next.style==='drop'?undefined:next.style});renumber();save();render();
  };
  view.querySelector('#removeSet')?.addEventListener('click',()=>{delete session.undo;delete session.draft;session.queue.splice(session.index,1);save();render();});
  view.querySelector('#skipSet')?.addEventListener('click',()=>{delete session.undo;delete session.draft;next.skipped=true;session.index++;save();render();});
  bindSessionControls(session,next,form);
}
