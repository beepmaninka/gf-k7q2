'use strict';

const bodyFront={
  Ramena:'M26 39Q19 42 17 54L23 65L32 52Z',
  Prsa:'M32 43L48 47V62L36 64L28 53Z',
  Biceps:'M18 57L24 67L19 88L11 87Z',
  Podlaktice:'M11 88L19 89L14 113L6 117L7 103Z',
  Core:'M38 65L48 64V98L39 96L34 78Z',
  'Pregibači kuka':'M39 97L48 100L49 111L37 107Z',
  Kvadricepsi:'M31 104L37 108L45 119L40 141L30 154L24 145Z',
  Aduktori:'M47 113L49 124L42 145L36 151L41 133Z',
  Listovi:'M25 151L34 157L31 178L26 190L21 186Z'
};
const bodyBack={
  Ramena:'M26 39Q19 42 17 54L22 62L32 51Z',
  Trapez:'M45 35L49 33V65L39 58L32 44Z',
  Leđa:'M31 54L40 62L49 68V98L39 96L33 81Z',
  Triceps:'M17 58L24 66L20 86L11 87Z',
  Podlaktice:'M11 88L19 89L14 113L6 117L7 103Z',
  Gluteusi:'M39 97L49 101V118L38 121L29 112Z',
  'Stražnja loža':'M30 115L39 123L48 121L42 146L34 153L25 145Z',
  Listovi:'M24 151L34 158L33 173L26 190L20 186Z'
};
const bodySilhouette='M50 5C35 5 36 23 42 29L40 34L27 37Q18 39 15 50L8 85L4 105L4 117L11 119L18 101L23 88L26 78L32 71L36 89L30 103L23 128L22 146L22 153L18 182L18 195L14 200Q13 205 23 205L29 200L33 178L38 155L46 137L50 120L54 137L62 155L67 178L71 200L77 205Q87 205 86 200L82 195L82 182L78 153L78 146L77 128L70 103L64 89L68 71L74 78L77 88L82 101L89 119L96 117L96 105L92 85L85 50Q82 39 73 37L60 34L58 29C64 23 65 5 50 5Z';
function muscleFigure(zones,counts){
  const max=Math.max(1,...counts.values());
  return `<svg class="muscle-figure" viewBox="0 0 100 210" aria-hidden="true"><path class="figure-base" d="${bodySilhouette}"/>${Object.entries(zones).map(([name,path])=>{
    const level=(counts.get(name)??0)/max;
    return `<g data-muscle="${name}" class="${level?'has-load':''}" style="--load:${level.toFixed(2)}"><path d="${path}"/><path d="${path}" transform="translate(100) scale(-1 1)"/></g>`;
  }).join('')}</svg>`;
}
function renderMuscleMap(sessions,counts){
  const panel=document.createElement('article');panel.className='card muscle-load';
  const zones=Object.keys({...bodyFront,...bodyBack});
  panel.innerHTML=`<div class="row"><h2>Karta mišića</h2><small>Zadnjih 7 dana</small></div>
    <p class="muted">Boja prikazuje broj radnih serija za glavni mišić vježbe.</p>
    <div class="body-figures"><figure>${muscleFigure(bodyFront,counts)}<figcaption>Sprijeda</figcaption></figure><figure>${muscleFigure(bodyBack,counts)}<figcaption>Straga</figcaption></figure></div>
    <div class="group muscle-toggles">${[...new Set([...zones,...counts.keys()])].map(name=>`<button class="quiet" type="button" data-muscle="${name}" aria-pressed="false">${name} <span>${counts.get(name)??0}</span></button>`).join('')}</div>
    <div class="muscle-detail" role="status"></div>`;
  view.querySelector('.measureGrid').before(panel);
  const detail=panel.querySelector('.muscle-detail');
  const select=name=>{
    panel.querySelectorAll('[data-muscle]').forEach(node=>{
      const active=node.dataset.muscle===name;
      node.classList.toggle('is-selected',active);
      if(node.tagName==='BUTTON')node.setAttribute('aria-pressed',String(active));
    });
    const ids=[...new Set(sessions.flatMap(session=>session.sets.filter(set=>muscleNames[set.id]===name).map(set=>set.id)))];
    const recent=sessions.slice().reverse().flatMap(session=>{
      const sets=session.sets.filter(set=>muscleNames[set.id]===name).length;
      return sets?[{date:session.date,value:sets}]:[];
    });
    detail.innerHTML=`<h3>${name} · ${counts.get(name)??0} serija u 7 dana</h3>${recent.length?chart(recent,'Serije po treningu','ser.'):'<p class="muted">Za ovu skupinu još nema zabilježenih serija.</p>'}${ids.length?`<div class="group">${ids.map(id=>`<button class="quiet" type="button" data-muscle-move="${id}">${escapeHtml(moves[id][0])}</button>`).join('')}</div>`:''}`;
    detail.querySelectorAll('[data-muscle-move]').forEach(button=>button.onclick=()=>showExercise(defaultExercise(Number(button.dataset.muscleMove)),true));
  };
  panel.onclick=event=>{const control=event.target.closest('[data-muscle]');if(control)select(control.dataset.muscle);};
  select([...counts].sort((a,b)=>b[1]-a[1])[0]?.[0]??'Prsa');
}
function movementDemo(guide,name){
  return `<section class="movement-demo" data-demo-step="0" aria-label="Demonstracija u dva položaja">
    <div class="motion-frames"><img src="${guide[0]}" alt="Početni položaj · ${escapeHtml(name)}"><img src="${guide[1]}" alt="Završni položaj · ${escapeHtml(name)}" aria-hidden="true"></div>
    <div class="group"><button class="quiet" type="button" data-demo-toggle>Prikaži pokret</button><button class="quiet" type="button" data-demo-next>Promijeni položaj</button><span class="muted" data-demo-label>Početni položaj</span></div></section>`;
}
function wireMovementDemo(container){
  const demo=container.querySelector('.movement-demo');
  if(!demo)return;
  const toggle=demo.querySelector('[data-demo-toggle]');
  const label=demo.querySelector('[data-demo-label]');
  const images=demo.querySelectorAll('.motion-frames img');
  let timer;
  const advance=()=>{
    const end=demo.dataset.demoStep==='0';
    demo.dataset.demoStep=end?'1':'0';
    label.textContent=end?'Završni položaj':'Početni položaj';
    images.forEach((img,i)=>img.setAttribute('aria-hidden',String(i!==Number(end))));
  };
  const stop=()=>{
    clearInterval(timer);timer=null;
    toggle.textContent='Prikaži pokret';
  };
  const play=()=>{
    advance();
    timer=setInterval(()=>{if(demo.isConnected)advance();else stop();},1000);
    toggle.textContent='Zaustavi prikaz';
  };
  demo.querySelector('[data-demo-next]').onclick=advance;
  toggle.onclick=()=>timer?stop():play();
  if(container.localName==='dialog')container.addEventListener('close',stop,{once:true});
  return {play,stop};
}
function routineMovement(type,id){
  const [name]=workoutRoutines[type].moves[id];
  const frames=routineFramePaths(type,id).map(frame=>'photos/'+frame+'.webp');
  return movementDemo(frames,name);
}
function wireRoutinePlayer(container){
  container.querySelectorAll('[data-preview-routine]').forEach(button=>button.onclick=()=>{
    const type=button.dataset.previewRoutine,id=Number(button.dataset.move);
    const [name,duration,guide,,,defaults]=workoutRoutines[type].moves[id];
    const sheet=dialogFor(name,`${routineMovement(type,id)}<p>${defaults?.reps?defaults.reps+' pon.':duration} · ${guide}</p>`);
    wireMovementDemo(sheet).play();
  });
  container.querySelectorAll('[data-play-routine]').forEach(button=>button.onclick=()=>{
    const type=button.dataset.playRoutine;
    const selection=button.dataset.prescription?JSON.parse(button.dataset.prescription):button.dataset.items.split(',').map(Number);
    const steps=routineSteps(type,selection);
    const cycles=routineCycles(selection);
    const sheet=dialogFor(workoutRoutines[type].title,'<div id="routineFrame"></div>');
    const frame=sheet.querySelector('#routineFrame');
    let current=0,interval,stopDemo;
    const cue={deadline:0,seconds:null};
    const show=()=>{
      clearInterval(interval);
      stopDemo?.();
      if(current>=steps.length*cycles){
        frame.innerHTML='<h2>Gotovo</h2><button class="primary" type="button">Zatvori</button>';
        frame.querySelector('button').onclick=()=>sheet.close();
        return;
      }
      const index=current%steps.length;
      const step=steps[index];
      const [name,,guide]=workoutRoutines[type].moves[step.id];
      const side=step.side?' · Strana '+step.side+' od 2':'';
      const target=step.reps?step.reps+' pon.':clock(step.target);
      frame.innerHTML=`<p class="eyebrow">Korak ${index+1} / ${steps.length}${side}${cycles>1?' · Ciklus '+(Math.floor(current/steps.length)+1)+' / '+cycles:''}</p><h2>${name}</h2>${routineMovement(type,step.id)}<p>${guide}</p><div class="row routine-clock"><strong id="routineTime">${target}</strong></div><div class="group">${step.reps?'':'<button class="quiet" id="routineStart">Pokreni</button>'}<button class="quiet" id="routineNext">${step.reps?'Gotovo':'Sljedeća'}</button></div>`;
      stopDemo=wireMovementDemo(frame).stop;
      const timer=frame.querySelector('#routineTime');
      const start=frame.querySelector('#routineStart');
      if(start)start.onclick=()=>{
        startAudio();start.disabled=true;
        const deadline=Date.now()+1000*step.target;
        interval=setInterval(()=>{
          const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
          checkTimerCue(cue,deadline);
          if(!remaining){current++;show();return;}
          timer.textContent=clock(remaining);
        },150);
      };
      frame.querySelector('#routineNext').onclick=()=>{current++;show();};
    };
    sheet.addEventListener('close',()=>{clearInterval(interval);stopDemo?.();},{once:true});
    show();
  });
}

function routineSteps(type,selected){
  return routineIndexes(type,selected).flatMap((id,index)=>{
    const [,duration,,,,defaults]=workoutRoutines[type].moves[id];
    const sides=duration.includes('po strani')?[1,2]:[0];
    const goal=selected?.steps?.[index]??defaults;
    return sides.map(side=>goal?.reps?{id,side,reps:goal.reps}:{id,side,target:goal?.seconds??parseInt(duration,10)});
  });
}
function sessionRoutineItems(session,type){
  if(type!=='stretch')return session.routines?.[type];
  const progress=session.routineProgress?.stretch;
  if(progress?.items)return progress.items;
  // A partially completed routine from the old app used its stored selection or the four original stretches.
  if(progress)return session.routines?.stretch??[0,1,2,3];
  return selectedStretches(session.sets,session.routines?.stretch);
}
function refreshStretchProgress(session,progress){
  const selected=selectedStretches(session.sets,session.routines?.stretch);
  const previous=sessionRoutineItems(session,'stretch');
  // Keep the order of work already in progress when an extra exercise adds a muscle group.
  const items=previous.filter(id=>selected.includes(id)).concat(selected.filter(id=>!previous.includes(id)));
  if(previous.length!==items.length||previous.some((id,i)=>items[i]!==id)){
    const oldSteps=routineSteps('stretch',previous);
    const cycle=oldSteps.length?Math.min(progress.cycles-1,Math.floor(progress.cursor/oldSteps.length)):0;
    const offset=progress.cursor-cycle*oldSteps.length;
    const nextSteps=routineSteps('stretch',items);
    const completed=oldSteps.slice(0,offset).filter(step=>items.includes(step.id)).length;
    progress.cursor=cycle*nextSteps.length+completed;
    if(!items.includes(oldSteps[offset]?.id))progress.startedAt=null;
  }
  progress.items=items;
}
function activeRoutine(session,type){
  if(!session.routineProgress)return null;
  const selected=sessionRoutineItems(session,type);
  const progress=session.routineProgress[type]??={
    cycles:routineCycles(selected),cursor:0,startedAt:null,closed:false,entries:[],...(type==='stretch'?{items:selected}:{})
  };
  if(type==='stretch'&&!selected?.steps&&!progress.closed)refreshStretchProgress(session,progress);
  const steps=routineSteps(type,sessionRoutineItems(session,type));
  if(!steps.length||progress.closed||progress.cursor>=steps.length*progress.cycles)return null;
  return {progress,steps};
}
const trackedRoutineCue={deadline:0,seconds:null};
function checkTrackedRoutineCue(){
  const session=data.active;
  if(!session?.routineProgress||session.ended)return;
  for(const [type,progress] of Object.entries(session.routineProgress)){
    if(progress.closed||progress.startedAt==null)continue;
    const steps=routineSteps(type,sessionRoutineItems(session,type));
    const step=steps[progress.cursor%steps.length];
    if(step?.target)checkTimerCue(trackedRoutineCue,progress.startedAt+step.target*1000);
  }
}
function advanceRoutineStep(progress,steps,done,now=Date.now(),actualReps){
  const step=steps[progress.cursor%steps.length];
  if(done&&progress.startedAt!==null){
    const elapsed=Math.max(0,Math.round((now-progress.startedAt)/1000));
    const seconds=step.reps?elapsed:Math.min(step.target,elapsed);
    progress.entries.push({...step,cycle:Math.floor(progress.cursor/steps.length)+1,seconds,...(step.reps?{actualReps}:{})});
  }
  progress.cursor++;
  progress.startedAt=null;
}
function renderTrackedRoutine(session,type,{progress,steps}){
  const cycle=Math.floor(progress.cursor/steps.length)+1;
  const stepIndex=progress.cursor%steps.length;
  const step=steps[stepIndex];
  const routine=workoutRoutines[type];
  const [name,,guide]=routine.moves[step.id];
  const side=step.side?' · Strana '+step.side+' od 2':'';
  const running=progress.startedAt!==null;
  const canChooseCycles=progress.cursor===0&&!running;
  document.body.classList.add('show-session','has-training-action');
  view.innerHTML=`<div class="session-content tracked-routine">
    <p class="eyebrow">${routine.title} · ${escapeHtml(session.title)}</p>
    <h2 tabindex="-1">${name}</h2>
    ${routineMovement(type,step.id)}
    <p>${guide}</p>
    ${canChooseCycles?`<label class="routine-cycles">Broj ciklusa<select id="trackedCycles">${[1,2,3].map(n=>`<option value="${n}" ${n===progress.cycles?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
    <div class="session-rest"><div class="rest-ring"><p>${step.reps?'Cilj':'Preostalo'}</p><div id="timer" role="timer"></div></div>
    <div class="session-rest-next"><strong>Ciklus ${cycle}/${progress.cycles}</strong><small>Korak ${stepIndex+1}/${steps.length}${side}</small><small>Označeno: ${progress.entries.length}</small></div></div>
    ${running&&step.reps?`<label>Odrađena ponavljanja<input id="routineReps" type="number" inputmode="numeric" min="1" max="100" step="1" required></label>`:''}
    ${type==='stretch'&&sessionGroups(session).length<12?'<button class="quiet" type="button" id="extendSession">Imam još 10 min</button><button class="quiet" type="button" id="resumeStrength">+ Dodaj vježbu snage</button>':''}
    <div class="group"><button class="quiet" type="button" id="skipRoutineStep">Preskoči korak</button><button class="quiet" type="button" id="skipRoutinePhase">${type==='warmup'?'Prijeđi na vježbe':'Prijeđi na sažetak'}</button></div>
    </div><div class="training-action"><button class="primary" type="button" id="trackedRoutineAction">${running?'Označi odrađeno':'Pokreni korak'}</button></div>`;
  wireMovementDemo(view);
  const paint=()=>{
    if(step.reps){view.querySelector('#timer').textContent=step.reps+' pon.';return 0;}
    const remaining=running?Math.max(0,Math.ceil((progress.startedAt+step.target*1000-Date.now())/1000)):step.target;
    view.querySelector('#timer').textContent=clock(remaining);
    view.querySelector('.rest-ring').style.setProperty('--rest-fill',(remaining/step.target*100)+'%');
    return remaining;
  };
  if(paint()&&running)timer=setInterval(()=>{
    if(!paint())clearInterval(timer);
  },200);
  const next=()=>{save();render();window.scrollTo(0,0);};
  view.querySelector('#trackedCycles')?.addEventListener('change',event=>{
    progress.cycles=Number(event.target.value);
    next();
  });
  view.querySelector('#trackedRoutineAction').onclick=()=>{
    if(running){
      const input=view.querySelector('#routineReps');
      if(input&&!input.reportValidity())return;
      advanceRoutineStep(progress,steps,true,Date.now(),input?.valueAsNumber);
    }
    else{startAudio();progress.startedAt=Date.now();}
    next();
  };
  view.querySelector('#extendSession')?.addEventListener('click',()=>offerExtension(session));
  view.querySelector('#resumeStrength')?.addEventListener('click',()=>chooseSessionAddition(session));
  view.querySelector('#skipRoutineStep').onclick=()=>{advanceRoutineStep(progress,steps,false);next();};
  view.querySelector('#skipRoutinePhase').onclick=()=>{progress.closed=true;progress.startedAt=null;next();};
  document.querySelector('#finish').onclick=()=>requestFinish(session,type);
  document.querySelector('#minimizeWorkout').onclick=minimizeActiveWorkout;
}
function routineHistory(session){
  return Object.fromEntries(Object.entries(session.routineProgress??{}).flatMap(([type,progress])=>
    progress.entries.length?[[type,{cycles:progress.cycles,stepsPerCycle:routineSteps(type,sessionRoutineItems(session,type)).length,entries:progress.entries}]]:[]
  ));
}
function renderRoutineHistory(log){
  if(!log)return '';
  return Object.keys(workoutRoutines).map(type=>{
    const phase=log[type];
    if(!phase?.entries.length)return '';
    const counts=new Map();
    for(const entry of phase.entries)counts.set(entry.cycle,(counts.get(entry.cycle)??0)+1);
    const completed=[...counts.values()].filter(count=>count===phase.stepsPerCycle).length;
    const time=clock(phase.entries.reduce((sum,entry)=>sum+entry.seconds,0));
    return `<details class="card routine-history"><summary><strong>${workoutRoutines[type].title}</strong> · ${time} · ${completed}/${phase.cycles} ciklusa</summary>
      <ol>${phase.entries.map(entry=>`<li>${workoutRoutines[type].moves[entry.id][0]}${entry.side?' · strana '+entry.side:''} · ciklus ${entry.cycle} · ${entry.actualReps!==undefined?entry.actualReps+' / '+entry.reps+' pon. · ':''}${clock(entry.seconds)}</li>`).join('')}</ol></details>`;
  }).join('');
}
