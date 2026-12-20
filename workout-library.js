'use strict';

function templateLibrary(){
  if(!Array.isArray(data.templates)){
    data.templates=data.savedCustom?[{...data.savedCustom,id:'saved-plan'}]:[];
    if(data.custom&&data.savedCustom&&data.custom.title===data.savedCustom.title){
      data.custom.id='saved-plan';
    }
  }
  return data.templates;
}
function saveTemplate(plan,id){
  const library=templateLibrary();
  const entry={...plan,id:id??(globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random())};
  const index=library.findIndex(item=>item.id===entry.id);
  if(index===-1)library.push(entry);
  else library[index]=entry;
  return entry;
}
function useTemplate(template,start=false){
  if(data.active&&!data.active.ended&&start){showCurrentWorkout();return;}
  const exercises=template.exercises.filter(move=>availableMove(move.id)).map(clampExerciseWeights);
  if(!exercises.length){
    dialogFor('Plan nije dostupan','<p>Vježbe u predlošku traže opremu koja nije uključena u profilu.</p>');
    return;
  }
  data.custom={...template,exercises};
  manualSelection=true;
  save();
  openTab('plan');
  if(start)view.querySelector('#start')?.click();
}
function showTemplateLibrary(){
  const library=templateLibrary();
  const sheet=dialogFor('Moji treninzi',`
    <button class="primary" id="newTemplate">+ Novi plan</button>
    <div class="template-library">${library.map((item,i)=>`<article class="card"><h3>${escapeHtml(item.title)}</h3>
    <p class="muted">${item.exercises.length} vježbi</p>
    <div class="group"><button class="quiet" data-load-template="${i}">Otvori</button><button class="quiet" data-edit-template="${i}">Uredi</button><button class="quiet" data-copy-template="${i}">Dupliciraj</button><button class="quiet" data-delete-template="${i}">Ukloni</button></div>
    </article>`).join('')||'<p class="muted">Ovdje se prikazuju spremljeni planovi.</p>'}</div>`);
  sheet.querySelector('#newTemplate').onclick=()=>{sheet.close();openCustomBuilder(null);};
  for(const [attribute,action] of [
    ['loadTemplate',item=>useTemplate(item)],
    ['editTemplate',item=>openCustomBuilder(item)],
    ['copyTemplate',item=>openCustomBuilder({...item,id:undefined,title:(item.title.slice(0,70)+' · kopija')})],
    ['deleteTemplate',item=>{
      const confirm=dialogFor('Ukloni plan?',`<p>${escapeHtml(item.title)}</p><button class="quiet" id="deleteTemplateConfirmed">Ukloni plan</button>`);
      confirm.querySelector('#deleteTemplateConfirmed').onclick=()=>{
        data.templates=data.templates.filter(plan=>plan.id!==item.id);
        for(const day of Object.keys(data.templateDates??{})){
          if(data.templateDates[day]===item.id)delete data.templateDates[day];
        }
        if(data.custom?.id===item.id)data.custom=null;
        confirm.close();save();render();showTemplateLibrary();
      };
    }]
  ]){
    const selector='[data-'+attribute.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase())+']';
    sheet.querySelectorAll(selector).forEach(button=>button.onclick=()=>{
      const template=library[Number(button.dataset[attribute])];
      sheet.close();action(template);
    });
  }
}
function restoreSetResult(set){
  if(!Number.isInteger(set?.reps)||set.reps<1||set.reps>999||!Number.isFinite(set.weight)||set.weight<0||set.weight>100)
    throw Error('Kopija sadrži nevažeću seriju.');
  const result={
    reps:set.reps,weight:set.weight,drop:set.drop===true||undefined,
    style:['drop','21s'].includes(set.style)?set.style:undefined,
    kind:['standard','drop-set','drop-stage','technical-failure'].includes(set.kind)?set.kind:undefined,
    target:set.target==='technical-failure'?set.target:undefined,
    round:Number.isInteger(set.round)?set.round:undefined,phase:Number.isInteger(set.phase)?set.phase:undefined,
    equipment:['fixed','adjustable'].includes(set.equipment)?set.equipment:undefined,
    tempo:typeof set.tempo==='string'?set.tempo.slice(0,80):undefined,
    coachTip:typeof set.coachTip==='string'?set.coachTip.slice(0,180):undefined,
    tipDone:set.tipDone===true||undefined,effort:['Umjereno','Lagano','Teško'].includes(set.effort)?set.effort:'Umjereno',
    rir:Number.isInteger(set.rir)&&set.rir>=0&&set.rir<=10?set.rir:null
  };
  if(set.planned&&typeof set.planned==='object'){
    const source=set.planned;
    const drops=Array.isArray(source.dropStages)?source.dropStages:undefined;
    const fixed=[source,...(drops??[])].find(value=>value?.equipment==='fixed')?.weight;
    try{
      result.planned=cleanSetPlan([source],1,{max:100,fixed,weighted:source.weight>0,timed:false})[0];
      if(Number.isInteger(source.setupSeconds)&&source.setupSeconds>=0&&source.setupSeconds<=180)result.planned.setupSeconds=source.setupSeconds;
    }catch{/* Preserve the recorded result even when a backup contains an invalid target. */}
  }
  return result;
}
function repeatWorkout(entry){
  const groups=new Map();
  for(const set of entry.sets){
    if(!availableMove(set.id))continue;
    if(!groups.has(set.id))groups.set(set.id,[]);
    const previous=groups.get(set.id).at(-1);
    const target=set.planned??{reps:Math.min(set.reps,100),weight:set.weight,toFailure:set.target==='technical-failure'||undefined};
    if(set.drop&&previous&&target.weight<previous.weight)(previous.dropStages??=[]).push(target);
    else groups.get(set.id).push({...target});
  }
  const exercises=[...groups].slice(0,12).map(([id,sets])=>{
    const setPlan=sets.slice(0,maxSets);
    return {...defaultExercise(id),weight:setPlan[0].weight,reps:setPlan[0].reps,rounds:setPlan.length,setPlan};
  });
  useTemplate({title:entry.title,exercises});
}

function downloadWorkoutBackup(){
  const payload={format:'gymfit-backup',version:1,
    exerciseNotes:data.exerciseNotes??{},personalTargets:data.personalTargets,overdrive:data.overdrive,
    history:data.history,cardioHistory:data.cardioHistory??[],exercisePreferences:data.exercisePreferences??{},
    templates:templateLibrary(),templateDates:data.templateDates??{},
    currentPlan:data.custom?{...data.custom,exercises:data.planDraft?.key===JSON.stringify([data.custom,data.minutes])?data.planDraft.plan:data.custom.exercises}:null};
  const text=JSON.stringify(payload,null,2);
  return (async()=>{
    const downloads=await window.claude?.use?.('downloads');
    if(downloads){await downloads.save({filename:'gymfit-'+dateKey()+'.json',data:new Blob([text],{type:'application/json'})});return 'Kopija je spremljena.';}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download='gymfit-'+dateKey()+'.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);return 'Kopija je preuzeta.';
  })();
}
function restoreRoutineLog(raw){
  const log={};
  for(const type of Object.keys(workoutRoutines)){
    const phase=raw?.[type];
    if(!phase||!Number.isInteger(phase.cycles)||phase.cycles<1||phase.cycles>3||
      !Number.isInteger(phase.stepsPerCycle)||phase.stepsPerCycle<1||!Array.isArray(phase.entries))continue;
    const steps=routineSteps(type,workoutRoutines[type].moves.map((_,id)=>id));
    if(phase.stepsPerCycle>steps.length)continue;
    const entries=[];
    const seen=new Set();
    for(const entry of phase.entries){
      const step=entry&&steps.find(item=>item.id===entry.id&&item.side===entry.side);
      if(!step||!Number.isInteger(entry.cycle)||entry.cycle<1||entry.cycle>phase.cycles||
        !Number.isInteger(entry.seconds)||entry.seconds<0)continue;
      const key=[entry.id,entry.side,entry.cycle].join(':');
      if(seen.has(key))continue;
      const measured=entry.reps!==undefined;
      const target=entry.target??step.target;
      if(measured){
        if(type!=='warmup'||!Number.isInteger(entry.reps)||entry.reps<1||entry.reps>50||
          !Number.isInteger(entry.actualReps)||entry.actualReps<1||entry.actualReps>100)continue;
      }else if(!Number.isInteger(target)||target<5||target>180||entry.seconds>target)continue;
      seen.add(key);
      entries.push({id:step.id,side:step.side,cycle:entry.cycle,seconds:entry.seconds,
        ...(measured?{reps:entry.reps,actualReps:entry.actualReps}:{target})});
    }
    if(entries.length)log[type]={cycles:phase.cycles,stepsPerCycle:phase.stepsPerCycle,entries};
  }
  return log;
}
function restoreWorkoutBackup(payload){
  if(payload?.format!=='gymfit-backup'||payload.version!==1||!Array.isArray(payload.history)||!Array.isArray(payload.templates)||!Array.isArray(payload.cardioHistory))throw Error('Ova datoteka nije podržana GYMFIT kopija.');
  const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
  const templateIds=new Map();
  const templates=payload.templates.map(item=>({oldId:item.id,plan:validatePlan(item,true)}));
  if(payload.currentPlan&&!payload.templates.some(template=>template.id&&template.id===payload.currentPlan.id)){
    templates.push({oldId:payload.currentPlan.id,plan:validatePlan(payload.currentPlan,true)});
  }
  const energy=item=>{
    const value=item.energy;
    return Number.isFinite(value?.kcal)&&value.kcal>=0&&Number.isFinite(value.kg)&&value.kg>0
      ?{kcal:value.kcal,kg:value.kg,measured:value.measured===true}:undefined;
  };
  const history=payload.history.map(item=>{
    const time=date(item.date);
    const routineLog=restoreRoutineLog(item.routineLog);
    if(!time||typeof item.title!=='string'||!Array.isArray(item.sets)||!item.sets.length&&!Object.keys(routineLog).length)throw Error('Provjeri zapise treninga u kopiji.');
    const sets=item.sets.map(set=>{
      if(!Number.isInteger(set?.id)||!moves[set.id])throw Error('Kopija sadrži nevažeću seriju.');
      const result={id:set.id,...restoreSetResult(set)};
      if(Array.isArray(set.phases)&&set.phases.length>0&&set.phases.length<=maxDropStages+1){
        result.phases=set.phases.map(restoreSetResult);
        result.complete=set.complete!==false;
      }
      return result;
    });
    return {date:time,title:item.title.slice(0,80),sets,routineLog,note:typeof item.note==='string'?item.note.slice(0,4000):'',
      ...Object.fromEntries(['plannedMinutes','baseSeconds','plannedCount','restSeconds','setupSeconds'].filter(key=>Number.isFinite(item[key])&&item[key]>=0).map(key=>[key,item[key]])),
      timingVersion:item.timingVersion===1?1:undefined,durationFeedback:['short','hurried'].includes(item.durationFeedback)?item.durationFeedback:undefined,
      templateId:item.templateId,splitId:Number.isInteger(item.splitId)&&splits[item.splitId]?item.splitId:null,
      seconds:Number.isFinite(item.seconds)&&item.seconds>0?item.seconds:null,energy:energy(item)};
  });
  const cardio=payload.cardioHistory.map(item=>{
    const time=date(item.date);
    if(!time||!Object.hasOwn(cardioNames,item.type)||!Number.isFinite(item.seconds)||item.seconds<0)throw Error('Provjeri kardio zapise u kopiji.');
    return {date:time,type:item.type,seconds:item.seconds,distance:Number.isFinite(item.distance)&&item.distance>=0?item.distance:0,energy:energy(item)};
  });
  let added=0;
  for(const {oldId,plan} of templates){
    const existing=templateLibrary().find(item=>JSON.stringify(validatePlan(item,true))===JSON.stringify(plan));
    const id=(existing??saveTemplate(plan)).id;
    if(oldId)templateIds.set(oldId,id);
    if(!existing)added++;
  }
  data.templateDates??={};
  for(const [day,oldId] of Object.entries(payload.templateDates??{})){
    if(/^\d{4}-\d{2}-\d{2}$/.test(day)&&templateIds.has(oldId)&&!data.templateDates[day])data.templateDates[day]=templateIds.get(oldId);
  }
  const strengthKeys=new Set(data.history.map(item=>item.date+'|'+item.title));
  for(const item of history){
    const key=item.date+'|'+item.title;
    if(strengthKeys.has(key))continue;
    item.templateId=templateIds.get(item.templateId);
    data.history.push(item);strengthKeys.add(key);added++;
  }
  data.cardioHistory??=[];
  const cardioKeys=new Set(data.cardioHistory.map(item=>new Date(item.date).toISOString()+'|'+item.type));
  for(const item of cardio){
    const key=item.date+'|'+item.type;
    if(cardioKeys.has(key))continue;
    data.cardioHistory.push(item);cardioKeys.add(key);added++;
  }
  for(const [id,preference] of Object.entries(payload.exercisePreferences??{})){
    if(!/^\d+$/.test(id)||!moves[Number(id)]||!['favorite','less'].includes(preference))continue;
    data.exercisePreferences??={};
    data.exercisePreferences[Number(id)]??=preference;
  }
  for(const [id,note] of Object.entries(payload.exerciseNotes??{})){
    if(!/^\d+$/.test(id)||!moves[Number(id)]||typeof note!=='string')continue;
    data.exerciseNotes??={};
    data.exerciseNotes[id]??=note.slice(0,180);
  }
  const goals=payload.personalTargets;
  if(!data.personalTargets&&Number.isInteger(goals?.weekly)&&goals.weekly>=1&&goals.weekly<=7&&Number.isFinite(goals.fat)&&goals.fat>=1&&goals.fat<=74){
    data.personalTargets={weekly:goals.weekly,fat:goals.fat};
  }
  const block=payload.overdrive;
  if(!data.overdrive&&typeof block?.start==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(block.start)&&date(block.start)?.startsWith(block.start)&&Number.isInteger(block.weekly)&&block.weekly>=1&&block.weekly<=7){
    data.overdrive={start:block.start,weekly:block.weekly};
  }
  data.history.sort((a,b)=>new Date(b.date)-new Date(a.date));
  data.cardioHistory.sort((a,b)=>new Date(b.date)-new Date(a.date));
  save();
  return added;
}
function renderWorkoutStorage(){
  const panel=document.createElement('section');
  panel.className='card workout-storage';
  panel.innerHTML=`<h2>Sigurnosna kopija</h2><p class="muted">Izvezi dnevnik snage, kardio, raspored vlastitih planova i predloške u JSON.</p><button class="quiet" type="button" id="exportWorkout">Izvezi podatke</button><details><summary>Uvezi sigurnosnu kopiju</summary><label>JSON datoteka<input id="backupImport" type="file" accept=".json,application/json"></label><p id="backupStatus" role="status"></p></details><p id="offlineStatus" role="status"></p>`;
  view.append(panel);
  panel.querySelector('#exportWorkout').onclick=async()=>{const st=panel.querySelector('#offlineStatus');try{st.textContent=await downloadWorkoutBackup();}catch(e){st.textContent='Izvoz nije uspio.';}};
  panel.querySelector('#backupImport').onchange=async event=>{
    const [file]=event.target.files;
    if(!file)return;
    try{
      if(file.size>5_000_000)throw Error('Kopija je prevelika.');
      const added=restoreWorkoutBackup(JSON.parse(await file.text()));
      render();
      const result=view.querySelector('#backupStatus');
      result.closest('details').open=true;
      result.textContent=added?'Dodano stavki: '+added+'.':'Nema novih stavki za uvoz.';
    }catch(error){panel.querySelector('#backupStatus').textContent=error.message;}
  };
  const status=panel.querySelector('#offlineStatus');
  status.textContent='Podaci se spremaju na ovom uređaju. Izvezi kopiju povremeno, za svaki slučaj.';
}
