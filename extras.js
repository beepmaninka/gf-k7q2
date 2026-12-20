'use strict';
const cardioNames={walk:'Hodanje',bike:'Bicikl',hiit:'HIIT'};
let cardioTimer,watchId,previousPoint;
function availableMove(id){
  return !exerciseUnavailable(id);
}
function routineIndexes(type,selected){
  const moves=workoutRoutines[type].moves;
  if(selected?.steps)return selected.steps.map(step=>step.id);
  if(selected===undefined)return type==='warmup'?[0,1,2,3]:moves.map((_,i)=>i);
  return Array.isArray(selected)?[...new Set(selected.filter(i=>Number.isInteger(i)&&i>=0&&i<moves.length))]:[];
}
function usesAutoStretch(selected){
  // Earlier versions saved these four defaults even when the user made no selection.
  return selected===undefined||Array.isArray(selected)&&selected.length===4&&[0,1,2,3].every(id=>selected.includes(id));
}
function selectedStretches(exercises,requested){
  if(requested?.steps)return requested;
  const targets=new Set();
  for(const exercise of exercises){
    for(const id of stretchesByMuscle[muscleNames[exercise.id]]??[])targets.add(id);
  }
  if(usesAutoStretch(requested))return [...targets];
  const allowed=routineIndexes('stretch',requested);
  if(!allowed.length)return [];
  const matched=allowed.filter(id=>targets.has(id));
  return matched.length?matched:[...targets];
}
function routineFramePaths(type,id){
  const media=workoutRoutines[type].moves[id][4];
  if(media)return media;
  const path=type+'-'+id;
  const frames=[path,path+'-alternate'];
  if(type==='stretch'||type==='warmup'&&id>=2&&id<=3)frames.reverse();
  return frames;
}
function routineRow(type,id,selectable=false,step){
  const [name,defaultDuration,guide,equipment,,defaults]=workoutRoutines[type].moves[id];
  const unit=step?.reps?' pon.':' s';
  const duration=step?(step.reps??step.seconds)+unit+(defaultDuration.includes('po strani')?' po strani':''):defaults?.reps?defaults.reps+' pon.':defaultDuration;
  const cover=type==='stretch'&&id>=4?'cover-stretch-'+id:workoutRoutines[type].moves[id][4]?.[0]??type+'-'+id;
  const title=selectable?`<label class="check"><input type="checkbox" name="warmup" value="${id}"> ${name}</label>`:`<strong>${name}</strong>`;
  return `<li><img src="photos/${cover}.webp" loading="lazy" decoding="async" width="66" height="66" alt=""><div class="routine-copy"><div>${title}<span>${duration}</span></div>${equipment?`<small>${equipment}</small>`:''}<p>${guide}</p><button class="quiet routine-preview" type="button" data-preview-routine="${type}" data-move="${id}" aria-label="Prikaži pokret · ${escapeHtml(name)}">Prikaži pokret</button></div></li>`;
}
function renderRoutine(type,selected){
  const routine=workoutRoutines[type],indexes=routineIndexes(type,selected);
  if(!indexes.length)return '';
  return `<details class="workout-routine"><summary>${routine.title} <span>${indexes.length}${routineCycles(selected)>1?' · '+routineCycles(selected)+' ciklusa':''}</span></summary><ol>${indexes.map((id,i)=>routineRow(type,id,false,selected?.steps?.[i])).join('')}</ol><button class="quiet" type="button" data-play-routine="${type}" data-items="${indexes.join(',')}"${selected?.steps?` data-prescription="${escapeHtml(JSON.stringify(selected))}"`: ''}>Pokreni ${type==='warmup'?'zagrijavanje':'istezanje'}</button></details>`;
}
function openWarmupCatalog(){
  const rows=workoutRoutines.warmup.moves.map((_,id)=>routineRow('warmup',id,true)).join('');
  const sheet=dialogFor('Vježbe zagrijavanja',`<section class="workout-routine"><p>Odaberi vježbe za zagrijavanje.</p><ol>${rows}</ol><button class="primary" type="button" data-play-routine="warmup" data-items="" disabled>Pokreni zagrijavanje</button></section>`);
  const play=sheet.querySelector('[data-play-routine]');
  sheet.addEventListener('change',()=>{
    const choices=[...sheet.querySelectorAll('input[name=warmup]:checked')].map(input=>input.value);
    play.dataset.items=choices.join(',');
    play.disabled=!choices.length;
  });
  wireRoutinePlayer(sheet);
}
function validatePlan(plan,allowUnavailable=false){

  if(typeof plan?.title!=='string'||!plan.title.trim()||plan.title.length>80||!Array.isArray(plan.exercises)||!plan.exercises.length||plan.exercises.length>12)throw Error('Upiši naslov i dodaj 1–12 vježbi.');
  const routines=plan.routines?Object.fromEntries(Object.keys(workoutRoutines).filter(type=>type!=='stretch'||!usesAutoStretch(plan.routines.stretch)).map(type=>{
    const phase=plan.routines[type];
    return [type,phase&&!Array.isArray(phase)?validateRoutinePhase(type,phase):routineIndexes(type,phase)];
  })):undefined;
  const pairCounts=new Map();
  return {title:plan.title.trim(),routines,exercises:plan.exercises.map(x=>{
    const {id,weight,reps,rounds,rest,tempo}=x;
    if(!Number.isInteger(id)||!moves[id]||!allowUnavailable&&!availableMove(id))throw Error('Vježba nije u katalogu ili traži opremu koju nemaš.');
    const max=allowUnavailable?100:exerciseMaxKg(id);
    if(!Number.isFinite(weight)||(moves[id][4]===0?weight!==0:weight<.5||weight>(x.setPlan?.[0]?.equipment==='fixed'?(allowUnavailable?100:data.profile.fixedPairKg??5):max)))throw Error('Provjeri kilažu za '+moves[id][0]+'.');
    if(!Number.isInteger(reps)||reps<1||reps>100||!Number.isInteger(rounds)||rounds<1||rounds>maxSets||!Number.isInteger(rest)||rest<0||rest>300)throw Error('Raspon je 1–100 ponavljanja, 1–12 serija i 0–300 s pauze.');
    const style=x.style==='21s'||x.style==='drop'&&weight>0?x.style:undefined;
    const pairId=['A','B','C','D','E','F'].includes(x.pairId)?x.pairId:undefined;
    if(pairId){
      const count=(pairCounts.get(pairId)??0)+1;
      if(count>2)throw Error('Poveži dvije vježbe po superseriji '+pairId+'.');
      pairCounts.set(pairId,count);
    }
    const declaredFixed=Array.isArray(x.setPlan)?x.setPlan.flatMap(set=>[set,...(Array.isArray(set?.dropStages)?set.dropStages:[])]).find(phase=>phase?.equipment==='fixed')?.weight:undefined;
    const setPlan=cleanSetPlan(x.setPlan,rounds,{max,fixed:allowUnavailable?declaredFixed:data.profile.fixedPairKg??5,weighted:weight>0,timed:timedExercise(id),style});
    const lastSetToFailure=x.lastSetToFailure===true&&style!=='21s';
    return {id,weight,reps,rounds,rest,lastSetToFailure,coachTip:typeof x.coachTip==='string'?x.coachTip.trim().slice(0,180):undefined,tempo:typeof tempo==='string'?tempo.slice(0,60):'2 s spuštanje',style,pairId,setPlan};
  })};
}
function coachPrompt(){
  const p=data.profile;
  const catalog=moves.map(([name],i)=>availableMove(i)?i+' = '+name:null).filter(Boolean).join(', ');
  const preferences=coachExercisePreferences();
  const feedback=preferences.length?' Daj prednost vježbama označenima favorite kad odgovaraju cilju i opremi, a vježbe označene less predlaži rjeđe uz prikladnu zamjenu. Odabiri: '+JSON.stringify(preferences)+'.':'';
  return 'Sastavi mi personaliziranu sesiju za aplikaciju GYMFIT. Vrati samo valjani JSON oblika {"title":"Naslov","exercises":[{"id":0,"weight":5,"reps":10,"rounds":3,"rest":75,"tempo":"2 s spuštanje"}]}. Koristi samo ID-eve iz kataloga: '+catalog+'. Oprema: '+(p.dumbbells?'bučice do '+p.max+' kg po bučici, ':'')+(p.bench?'klupa, ':'')+describeTrainingEquipment(p)+'. Opcionalna polja: style (drop ili 21s), pairId (isto slovo A–F za dvije vježbe) i lastSetToFailure (true samo po potrebi; uz drop vrijedi za lakšu seriju, uz 21s ga izostavi). Za vježbe bez utega i elastičnu traku upiši weight 0. Goal: '+p.goal+'. Ciljaj na približno '+data.minutes+' minuta ukupno. Uračunaj rad, obje strane tijela, stvarne pauze u superserijama, zagrijavanje i završno istezanje. Za odabrane vježbe dodaj coachTip s jednim konkretnim ciljem tehnike u prvoj seriji. Preferencije: '+p.notes+'.'+feedback+' '+recentContext();
}
function recentContext(){
  const strength=data.history.slice(0,4).map(s=>({trening:s.title,datum:s.date,serije:s.sets.map(x=>({vježba:moves[x.id][0],[timedExercise(x.id)?'sekunde':'ponavljanja']:x.reps,kg:x.weight,osjećaj:x.effort})),bilješka:s.note}));
  return 'Nedavni zapisi: '+JSON.stringify({snaga:strength,kardio:(data.cardioHistory??[]).slice(0,4),mjerenja:(data.measurements??[]).slice(0,4)});
}
function renderBuilder(){
  const panel=document.createElement('details');
  panel.className='card';
  panel.innerHTML=`<summary>Uvezi AI plan</summary><div class="stack"><button id="coach" class="quiet">Kopiraj upute za ChatGPT / Claude</button><label>Plan iz chata<textarea id="planJson" placeholder="Zalijepi JSON plana"></textarea></label><button id="import" class="quiet">Uvezi plan</button></div><p id="builderStatus" aria-live="polite"></p>`;
  view.append(panel);
  const status=panel.querySelector('#builderStatus');
  const showError=error=>{status.className='danger';status.textContent=error.message;};
  const load=plan=>{data.custom=validatePlan(plan);manualSelection=true;save();render();window.scrollTo(0,0);};
  panel.querySelector('#coach').onclick=async()=>{
    try{await navigator.clipboard.writeText(coachPrompt());status.textContent='Upute su kopirane.';}
    catch{panel.querySelector('#planJson').value=coachPrompt();panel.querySelector('#planJson').select();}
  };
  panel.querySelector('#import').onclick=()=>{try{load(JSON.parse(panel.querySelector('#planJson').value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')));}catch(error){showError(error instanceof SyntaxError?Error('Zalijepi cijeli JSON plana iz razgovora.'):error);}};
}
function openCustomBuilder(current){
  const sheet=dialogFor('Složi svoj trening',`<form id="builder"><label>Naziv treninga<input name="title" required maxlength="80" value="${escapeHtml(current?.title??'Moj trening')}"></label><div id="exerciseRows"></div><button class="quiet" type="button" id="addMove">+ Dodaj vježbu iz kataloga</button>${Object.entries(workoutRoutines).map(([type,routine])=>{
    const automatic=type==='stretch'&&usesAutoStretch(current?.routines?.stretch);
    const selected=automatic?selectedStretches(current?.exercises??[]):routineIndexes(type,current?.routines?.[type]);
    const autoToggle=type==='stretch'?`<label class="check"><input type="checkbox" name="autoStretch" ${automatic?'checked':''}> Prema treniranim mišićima</label>`:'';
    const phase=current?.routines?.[type];
    const fields=routine.moves.map(([name,duration,,equipment,,defaults],id)=>{
      const step=phase?.steps?.find(step=>step.id===id);
      const checked=selected.includes(id);
      return `<div data-routine-option><label class="check"><input name="${type}" type="checkbox" ${automatic?'disabled':''} value="${id}" ${checked?'checked':''}> ${name} <small>${defaults?.reps?defaults.reps+' pon.':duration}${equipment?' · '+equipment:''}</small></label>
        <div class="group" data-routine-target ${checked?'':'hidden'}>
          ${type==='warmup'?`<label>Jedinica<select data-unit><option value="seconds">Sekunde</option><option value="reps" ${(step?step.reps:defaults?.reps)?'selected':''}>Ponavljanja</option></select></label>`:''}
          <label>Cilj${duration.includes('po strani')?' po strani':''}<input data-target type="number" inputmode="numeric" step="1" value="${step?.reps??step?.seconds??defaults?.reps??parseInt(duration,10)}" required></label>
        </div></div>`;
    }).join('');
    return `<details class="builder-routine"><summary>${routine.title}</summary>${autoToggle}<div data-routine-options="${type}" ${automatic?'hidden':''}>
      <label>Broj ciklusa<select data-cycles>${[1,2,3].map(n=>`<option value="${n}" ${n===routineCycles(phase)?'selected':''}>${n}</option>`).join('')}</select></label>${fields}</div></details>`;
  }).join('')}<p id="customError" class="danger" role="status"></p><button class="primary">Spremi trening</button></form>`);
  const form=sheet.querySelector('#builder'),rows=form.querySelector('#exerciseRows'),addMove=form.querySelector('#addMove');
  for(const section of form.querySelectorAll('[data-routine-options]')){
    const type=section.dataset.routineOptions;
    const auto=type==='stretch'&&form.elements.autoStretch;
    const refresh=()=>{
      section.hidden=Boolean(auto?.checked);
      for(const row of section.querySelectorAll('[data-routine-option]')){
        const checkbox=row.querySelector('input[type=checkbox]');
        const target=row.querySelector('[data-target]');
        const reps=row.querySelector('[data-unit]')?.value==='reps';
        checkbox.disabled=section.hidden;
        row.querySelector('[data-routine-target]').hidden=!checkbox.checked;
        target.disabled=section.hidden||!checkbox.checked;
        target.min=reps?1:5;
        target.max=reps?50:180;
      }
    };
    section.addEventListener('change',refresh);
    if(auto)auto.addEventListener('change',refresh);
    refresh();
  }
  function builderExercise(row){
      const fields=Object.fromEntries(Array.from(row.querySelectorAll('[name]'),node=>[node.name,['tempo','style','pairId','coachTip'].includes(node.name)?node.value:Number(node.value)]));
      fields.lastSetToFailure=Boolean(row.querySelector('[name=lastSetToFailure]').checked);
      const original=row.original;
      if(['weight','rounds','reps'].every(key=>original[key]===fields[key]))fields.setPlan=original.setPlan;
      return fields;
  }
  const add=move=>{
    const row=document.createElement('div');row.className='builder-row card';
    row.original=move;
    const usesWeight=Boolean(moves[move.id][4]);
    row.innerHTML=`<div class="row"><strong>${escapeHtml(moves[move.id][0])}</strong><button type="button" class="quiet" aria-label="Ukloni ${escapeHtml(moves[move.id][0])}">×</button></div>
      <input type="hidden" name="id" value="${move.id}">
      ${usesWeight?`<label>${weightText(move.id)}<input name="weight" type="number" inputmode="decimal" min="0.5" max="${Math.max(exerciseMaxKg(move.id),data.profile.fixedPairKg??5)}" step="any" required value="${move.weight}"></label>`:'<input type="hidden" name="weight" value="0">'}
      <label>${setQuantityLabel(move.id)}<input name="reps" type="number" inputmode="numeric" min="1" max="100" value="${move.reps}" required></label><label>Serije<input name="rounds" type="number" inputmode="numeric" min="1" max="12" value="${move.rounds}" required></label><label>Pauza (s)<input name="rest" type="number" inputmode="numeric" min="0" max="300" value="${move.rest??defaultRest}" required></label><label>Tempo<input name="tempo" maxlength="60" value="${escapeHtml(move.tempo??'2 s spuštanje')}"></label>
      <label>Fokus prve serije (opcionalno)<input name="coachTip" maxlength="180" value="${escapeHtml(move.coachTip??'')}"></label>
      <label>Način<select name="style"><option value="">Standardno</option><option value="21s" ${move.style==='21s'?'selected':''}>21s</option>${usesWeight?`<option value="drop" ${move.style==='drop'?'selected':''}>Drop-set</option>`:''}</select></label>
      <label class="check"><input name="lastSetToFailure" type="checkbox" ${move.lastSetToFailure?'checked':''}> Zadnja serija do tehničkog otkaza</label>
      <label>Superserija<select name="pairId"><option value="">Bez superserije</option>${['A','B','C','D','E','F'].map(pair=>`<option ${move.pairId===pair?'selected':''}>${pair}</option>`).join('')}</select></label>
      <button class="quiet" type="button" data-edit-prescription>Uredi pojedinačne serije</button>
      <div class="group builder-order"><button type="button" class="quiet" data-shift="-1" aria-label="Pomakni vježbu ranije">↑</button><button type="button" class="quiet" data-shift="1" aria-label="Pomakni vježbu kasnije">↓</button></div>`;
    row.querySelector('button').onclick=()=>{row.remove();addMove.disabled=false;};
    row.querySelector('[data-edit-prescription]').onclick=()=>{
      const configured=builderExercise(row);
      editPlannedExercise(configured,updated=>{
        row.original=updated;
        for(const name of ['weight','reps','rounds','rest','style','pairId','coachTip']){
          row.querySelector(`[name="${name}"]`).value=updated[name]??'';
        }
        row.querySelector('[name=lastSetToFailure]').checked=updated.lastSetToFailure;
      });
    };
    row.querySelectorAll('[data-shift]').forEach(button=>button.onclick=()=>{
      if(button.dataset.shift==='-1'&&row.previousElementSibling)row.previousElementSibling.before(row);
      if(button.dataset.shift==='1'&&row.nextElementSibling)row.nextElementSibling.after(row);
      button.focus();
    });
    rows.append(row);
    addMove.disabled=rows.children.length>=12;
  };
  for(const move of current?.exercises??[])add(move);
  addMove.onclick=()=>chooseExercise('Dodaj vježbu',add);
  form.onsubmit=event=>{
    event.preventDefault();
    const values=new FormData(form);
    const routines={};
    for(const section of form.querySelectorAll('[data-routine-options]:not([hidden])')){
      const type=section.dataset.routineOptions;
      const saved=current?.routines?.[type];
      const chosen=new Map();
      for(const row of section.querySelectorAll('[data-routine-option]')){
        const checkbox=row.querySelector('input[type=checkbox]');
        if(!checkbox.checked)continue;
        const id=Number(checkbox.value);
        const unit=row.querySelector('[data-unit]')?.value??'seconds';
        chosen.set(id,{id,[unit]:row.querySelector('[data-target]').valueAsNumber});
      }
      const order=[...new Set([...routineIndexes(type,saved),...chosen.keys()])];
      routines[type]={cycles:Number(section.querySelector('[data-cycles]').value),steps:order.filter(id=>chosen.has(id)).map(id=>chosen.get(id))};
    }
    const exercises=Array.from(rows.children,builderExercise);
    try{
      data.custom=saveTemplate(validatePlan({title:values.get('title'),exercises,routines}),current?.id);
      manualSelection=true;
      sheet.close();save();render();window.scrollTo(0,0);
    }catch(error){form.querySelector('#customError').textContent=error.message;}
  };
}
function renderMeasurements(){
  const section=document.createElement('section');section.className='card';
  const measurements=data.measurements??[];
  section.innerHTML=`<h2>Tjelesna kompozicija</h2><form id="bodyLog"><div class="inputs"><label>Težina (kg)<input name="kg" type="number" step="0.1" min="1" max="500" required></label><label>Masnoća (%)<input name="fat" type="number" step="0.1" min="1" max="75"></label></div><button class="quiet">Dodaj mjerenje</button></form>${measurements.slice(0,12).map(m=>`<div class="line row"><small>${new Date(m.date).toLocaleDateString('hr-HR',{timeZone:'Europe/Zagreb'})}${m.source?' · '+escapeHtml(m.source):''}</small><strong>${[m.kg&&formatNumber(m.kg)+' kg',m.fat&&formatNumber(m.fat)+' %',m.lean&&formatNumber(m.lean)+' kg nemasne mase'].filter(Boolean).join(' · ')}</strong></div>`).join('')}`;
  view.insertBefore(section,view.querySelector('.hero').nextSibling);
  section.querySelector('form').onsubmit=event=>{event.preventDefault();const form=new FormData(event.currentTarget);data.measurements=[{kg:Number(form.get('kg')),fat:Number(form.get('fat')),date:Date.now()},...measurements];save();render();};
}
function clock(seconds){return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
const hiitCue={deadline:0,seconds:null};
let hiitState,hiitDeadline;
function cardioTick(){
  const state=data.cardio;
  if(!state)return;
  const now=Date.now();
  let value=Math.max(0,Math.floor((now-state.started)/1000));
  let phase='';
  if(state.type==='hiit'){
    const cycle=state.work+state.rest;
    const round=Math.min(state.rounds,Math.floor(value/cycle)+1);
    const done=value>=(state.rounds-1)*cycle+state.work;
    const working=value%cycle<state.work;
    const within=value%cycle;
    const newPhase=done?'Gotovo':working?'Rad':'Odmor';
    const elapsedAtBoundary=(round-1)*cycle+(done||working?state.work:cycle);
    const deadline=state.started+elapsedAtBoundary*1000;
    let tickDelay=0;
    if(hiitState===state&&hiitDeadline!==deadline){
      checkTimerCue(hiitCue,hiitDeadline,{now,finish:()=>{signal();tickDelay=.36;}});
    }
    hiitState=state;
    hiitDeadline=deadline;
    checkTimerCue(hiitCue,deadline,{now,tick:()=>countRestTone(tickDelay)});
    phase=newPhase+' · Krug '+round+'/'+state.rounds;
    value=done?0:working?state.work-within:cycle-within;
  }
  const counter=document.querySelector('#cardioClock');
  if(counter){
    counter.textContent=clock(value);
    document.querySelector('#cardioPhase').textContent=phase||cardioNames[state.type];
    document.querySelector('#distance').textContent=state.type==='hiit'?'':(state.distance/1000).toFixed(2)+' km';
  }
}
function cardioStop(){
  const state=data.cardio;
  clearInterval(cardioTimer);cardioTimer=null;
  if(watchId!=null)navigator.geolocation.clearWatch(watchId);
  watchId=null;previousPoint=null;
  data.cardioHistory??=[];
  const elapsed=Math.max(0,Math.round((Date.now()-state.started)/1000));
  const duration=state.type==='hiit'?Math.min(elapsed,(state.rounds-1)*(state.work+state.rest)+state.work):elapsed;
  const entry={type:state.type,seconds:duration,distance:state.distance,date:Date.now(),energy:energyEstimate(duration,state.type)};
  data.cardioHistory.unshift(entry);
  data.cardio=null;save();openRecap(entry,state.type,'cardio');
}
function enableGps(){
  const status=document.querySelector('#gpsStatus');
  if(!navigator.geolocation){status.textContent='GPS nije dostupan.';return;}
  if(watchId!=null)return;
  watchId=navigator.geolocation.watchPosition(({coords,timestamp})=>{
    if(coords.accuracy>40||!data.cardio)return;
    const point=[coords.latitude,coords.longitude,timestamp];
    if(previousPoint){
      const rad=Math.PI/180;
      const a=Math.sin((point[0]-previousPoint[0])*rad/2)**2+Math.cos(point[0]*rad)*Math.cos(previousPoint[0]*rad)*Math.sin((point[1]-previousPoint[1])*rad/2)**2;
      const distance=12742000*Math.asin(Math.sqrt(Math.min(1,a)));
      if(distance<5)return;
      if(distance/Math.max(1,(timestamp-previousPoint[2])/1000)<25){data.cardio.distance+=distance;save();}
    }
    previousPoint=point;if(status.isConnected)status.textContent='GPS prati udaljenost.';
  },()=>{navigator.geolocation.clearWatch(watchId);watchId=null;previousPoint=null;if(status.isConnected)status.textContent='GPS signal ili dopuštenje nije dostupno.';},{enableHighAccuracy:true,maximumAge:1000});
}
function renderCardio(){
  const state=data.cardio;
  if(state){
    view.innerHTML=`<section class="rest interval"><div class="eyebrow" id="cardioPhase"></div><div class="timer" id="cardioClock"></div><p class="metric" id="distance"></p>${state.type!=='hiit'?'<button class="quiet" id="gps">Uključi GPS</button><p class="muted" id="gpsStatus">Za praćenje udaljenosti ostavi aplikaciju otvorenu.</p>':''}<button class="primary" id="stopCardio">Završi i spremi</button></section>`;
    document.querySelector('#stopCardio').onclick=cardioStop;
    const gps=document.querySelector('#gps');if(gps)gps.onclick=enableGps;
    cardioTimer??=setInterval(cardioTick,200);cardioTick();return;
  }
  view.innerHTML=`<section class="hero"><div class="eyebrow">Aktivnosti</div><h1>Kardio.</h1><p>Vrijeme i opcionalna GPS udaljenost za hodanje i bicikl. HIIT zvučno odbrojava zadnjih pet sekundi rada i odmora.</p></section><div class="group"><button class="choice" data-cardio="walk">Kreni hodati</button><button class="choice" data-cardio="bike">Kreni voziti bicikl</button></div><form class="card" id="hiit"><h2>HIIT timer</h2><div class="inputs"><label>Rad (s)<input name="work" type="number" value="30" min="5" max="300" required></label><label>Odmor (s)<input name="rest" type="number" value="30" min="5" max="300" required></label><label>Krugovi<input name="rounds" type="number" value="8" min="1" max="40" required></label></div><button class="primary">Pokreni intervale</button></form>${(data.cardioHistory??[]).slice(0,12).map((x,i)=>`<div class="line row"><div><strong>${cardioNames[x.type]}</strong><br><small>${clock(x.seconds)}${x.distance?' · '+(x.distance/1000).toFixed(2)+' km':''}</small></div><button class="quiet" data-cardio-recap="${i}">Otvori sažetak</button></div>`).join('')}`;
  view.querySelectorAll('[data-cardio-recap]').forEach(button=>button.onclick=()=>{const entry=data.cardioHistory[Number(button.dataset.cardioRecap)];openRecap(entry,entry.type,'cardio');});
  const start=(type,settings={})=>{startAudio();data.cardio={type,started:Date.now(),distance:0,...settings};save();render();};
  view.querySelectorAll('[data-cardio]').forEach(button=>button.onclick=()=>start(button.dataset.cardio));
  view.querySelector('#hiit').onsubmit=event=>{event.preventDefault();start('hiit',Object.fromEntries(Array.from(new FormData(event.currentTarget),([key,value])=>[key,Number(value)])));};
}
function chart(points,label,unit){
  if(!points.length)return '<p class="muted">Prvi zapis pojavit će se nakon unosa.</p>';
  const values=points.map(x=>x.value);
  const lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;
  const dates=points.map(x=>new Date(x.date).getTime());
  const duration=dates.at(-1)-dates[0];
  const xy=values.map((value,i)=>[points.length===1?255:44+((duration?(dates[i]-dates[0])/duration:i/(points.length-1))*440),hi===lo?67:103-72*(value-lo)/span]);
  const fmt=n=>Number(n).toLocaleString('hr-HR',{maximumFractionDigits:1});
  const day=date=>new Date(date).toLocaleDateString('hr-HR',{day:'numeric',month:'numeric',timeZone:'Europe/Zagreb'});
  return `<div class="chart-head row"><strong class="metric">${fmt(values.at(-1))} <small>${unit}</small></strong>${values.length>1?`<small>${values.at(-1)-values[0]>0?'+':''}${fmt(values.at(-1)-values[0])} ${unit} u prikazanom razdoblju</small>`:''}</div><svg class="trend" viewBox="0 0 510 143" role="img" aria-label="${label}, od ${fmt(values[0])} do ${fmt(values.at(-1))} ${unit}"><path d="M44 31H484 M44 67H484 M44 103H484" stroke="var(--line)" fill="none"/><text x="4" y="35">${fmt(hi)}</text>${hi!==lo?`<text x="4" y="107">${fmt(lo)}</text>`:''}<polyline points="${xy.map(x=>x.join(',')).join(' ')}" fill="none" stroke="var(--accent-soft)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${xy.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===xy.length-1?5:3}" fill="var(--accent-soft)"><title>${day(points[i].date)} · ${fmt(values[i])} ${unit}</title></circle>`).join('')}<text x="44" y="133">${day(points[0].date)}</text>${points.length>1?`<text x="484" y="133" text-anchor="end">${day(points.at(-1).date)}</text>`:''}</svg>`;
}
let progressDays=28;
function renderProgress(){
  const days=progressDays,now=Date.now(),dayMs=86400000;
  const recent=date=>new Date(date).getTime()>=now-days*dayMs;
  const strength=data.history.filter(x=>recent(x.date));
  const cardio=(data.cardioHistory??[]).filter(x=>recent(x.date));
  const measures=(data.measurements??[]).filter(x=>recent(x.date)).slice().reverse();
  const prior=Array.from({length:4},(_,i)=>{
    const end=now-(3-i)*7*dayMs;
    const inPeriod=date=>new Date(date).getTime()<=end&&new Date(date).getTime()>end-7*dayMs;
    return [data.history.filter(x=>inPeriod(x.date)).length,(data.cardioHistory??[]).filter(x=>inPeriod(x.date)).length];
  });
  const top=Math.max(1,...prior.map(([a,b])=>a+b));
  const ids=moves.map(([name],id)=>({name,id})).filter(x=>strength.some(s=>s.sets.some(y=>y.id===x.id)));
  view.innerHTML=`<section class="hero"><div class="eyebrow">Zadnjih ${days} dana</div><h1>Tijelo.</h1><label>Razdoblje mjerenja i aktivnosti<select id="progressDays">${[7,28,90,365].map(n=>'<option value="'+n+'" '+(n===days?'selected':'')+'>'+n+' dana</option>').join('')}</select></label></section>
  <div class="metrics"><div class="card"><div class="metric">${strength.length}</div><small>Treninzi snage</small></div><div class="card"><div class="metric">${strength.reduce((n,x)=>n+x.sets.length,0)}</div><small>Odrađene serije</small></div><div class="card"><div class="metric">${Math.round(cardio.reduce((n,x)=>n+x.seconds,0)/60)}</div><small>Minuta kardija</small></div></div>
  <article class="card"><div class="row"><h2>Kontinuitet · 4 tjedna</h2><small>Snaga · Kardio</small></div><div class="weekBars">${prior.map(([a,b],i)=>`<div class="week" role="img" aria-label="${i+1}. razdoblje, ${a} snaga i ${b} kardio"><strong>${a+b}</strong><div class="bars"><i style="height:${100*a/top}%"></i><i style="height:${100*b/top}%"></i></div><small>${i===3?'Zadnjih 7 d':(4-i)*7+'–'+(3-i)*7+' d'}</small></div>`).join('')}</div></article>
  <article class="card"><h2>Izvedba po vježbi</h2>${ids.length?`<label>Vježba<select id="progressMove">${ids.map(x=>`<option value="${x.id}">${x.name}</option>`).join('')}</select></label><div id="moveTrend"></div>`:'<p class="muted">Odradi i spremi sesiju za pregled izvedbe.</p>'}</article>
  <div class="measureGrid"><article class="card"><h2>Težina</h2>${chart(measures.filter(m=>m.kg>0).map(m=>({date:m.date,value:m.kg})),'Težina','kg')}</article><article class="card"><h2>Tjelesna masnoća</h2>${chart(measures.filter(m=>m.fat>0).map(m=>({date:m.date,value:m.fat})),'Tjelesna masnoća','%')}</article></div>`;
  view.querySelector('#progressDays').onchange=event=>{progressDays=Number(event.target.value);render();};
  const musclePanel=document.createElement('article');
  musclePanel.className='card';
  const recentSets=strength.flatMap(entry=>entry.sets);
  musclePanel.innerHTML='<h2>Rad po mišićnoj skupini</h2>'+sessionMuscles(recentSets).map(([name,count])=>{
    const exercises=[...new Set(recentSets.filter(set=>muscleNames[set.id]===name).map(set=>moves[set.id][0]))];
    return `<details><summary>${escapeHtml(name)} · ${count} ser.</summary><p>${exercises.map(escapeHtml).join(' · ')}</p></details>`;
  }).join('');
  if(recentSets.length)view.append(musclePanel);

  const cutoff=shiftDate(dateKey(),-6),counts=new Map();
  for(const session of strength.filter(x=>dateKey(x.date)>=cutoff)){
    for(const set of session.sets){
      const muscle=muscleNames[set.id];
      if(muscle)counts.set(muscle,(counts.get(muscle)??0)+1);
    }
  }
  renderMuscleMap(strength,counts);
  const lean=measures.filter(m=>m.lean>0);
  if(lean.length)view.querySelector('.measureGrid').insertAdjacentHTML('beforeend',`<article class="card"><h2>Nemasna masa</h2>${chart(lean.map(m=>({date:m.date,value:m.lean})),'Nemasna masa','kg')}</article>`);
  view.querySelector('.hero').after(view.querySelector('.measureGrid'));
  const select=document.querySelector('#progressMove');if(!select)return;
  const update=()=>{
    const id=Number(select.value);
    const series=strength.slice().reverse().flatMap(session=>{
      const sets=session.sets.filter(x=>x.id===id);
      if(!sets.length)return [];
      const kg=Math.max(...sets.map(x=>x.weight));
      return [{date:session.date,kg,reps:Math.max(...sets.filter(x=>x.weight===kg).map(x=>x.reps))}];
    });
    const last=series.at(-1);
    document.querySelector('#moveTrend').innerHTML=`<p class="muted">Zadnja najbolja serija · <strong>${last.reps} ${setUnit(id)}${last.kg?' pri '+last.kg+' kg':''}</strong></p>${chart(series.map(x=>({date:x.date,value:x.reps})),setQuantityLabel(id)+' pri najvećoj kilaži sesije',setUnit(id))}${last.kg?`<h2>Najveća kilaža u sesiji</h2>${chart(series.map(x=>({date:x.date,value:x.kg})),'Kilaža','kg')}`:''}`;
  };
  select.onchange=update;update();
}
