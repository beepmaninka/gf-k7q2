'use strict';
function estimatedWorkoutSeconds(plan,pair,routines){
  if(!plan.length)return 0;
  const queue=makeQueue(plan,pair);
  let seconds=0;
  queue.forEach((set,index)=>{
    const lowering=Number(set.tempo?.match(/(\d+)\s*s\s*spušt/i)?.[1]??2);
    const sides=exerciseUsesSides(set.id)?2:1;
    seconds+=set.reps*sides*(timedExercise(set.id)?1:Math.min(lowering,6)+1);
    for(const phase of set.dropStages??[]){
      const stageTempo=Number(phase.tempo?.match(/(\d+)\s*s\s*spušt/i)?.[1]??lowering);
      seconds+=phase.reps*sides*(Math.min(stageTempo,6)+1)+(phase.setupSeconds??(phase.equipment==='fixed'?5:20));
    }
    const next=queue[index+1];
    if(!next)return;
    const paired=set.pairId&&next.pairId===set.pairId&&next.group!==set.group&&next.round===set.round;
    seconds+=paired&&!set.dropStages?8:set.rest;
    if(next.group!==set.group&&!paired)seconds+=12;
  });
  const stretches=selectedStretches(plan,routines?.stretch);
  for(const [type,selection] of [['warmup',routines?.warmup],['stretch',stretches]]){
    const cycleSeconds=routineSteps(type,selection).reduce((sum,step)=>sum+(step.target??step.reps*3)+4,0);
    seconds+=cycleSeconds*routineCycles(selection);
  }
  return seconds;
}
function workoutMinutes(plan,pair,routines){
  const samples=data.history.filter(entry=>entry.durationFeedback!=='hurried'&&entry.baseSeconds>0&&entry.seconds>0&&entry.plannedCount===entry.sets?.length)
    .slice(0,7).map(entry=>entry.seconds/entry.baseSeconds).filter(ratio=>ratio>=0.5&&ratio<=1.8).sort((a,b)=>a-b);
  const pace=samples.length>=3?samples[Math.floor(samples.length/2)]:1;
  return Math.round(estimatedWorkoutSeconds(plan,pair,routines)*pace/60);
}
function fillWorkoutTime(plan,target,pair,routines){
  if(!plan.length)return plan;
  const result=plan.slice();
  const muscles=[...new Set(plan.map(move=>muscleNames[move.id]))];
  const used=new Set(plan.map(move=>move.id));
  const pool=moves.map((_,id)=>id).filter(id=>muscles.includes(muscleNames[id])&&!used.has(id)&&availableMove(id)&&data.exercisePreferences?.[id]!=='less');
  pool.sort((a,b)=>Number(data.exercisePreferences?.[b]==='favorite')-Number(data.exercisePreferences?.[a]==='favorite')||(exerciseRank(a)??999)-(exerciseRank(b)??999)||a-b);
  while(result.length<8&&pool.length&&workoutMinutes(result,pair,routines)<target-2){
    const load=name=>result.filter(move=>muscleNames[move.id]===name).reduce((n,move)=>n+move.rounds,0);
    pool.sort((a,b)=>load(muscleNames[a])-load(muscleNames[b]));
    const move=defaultExercise(pool.shift());
    const candidates=[2,3,4].map(rounds=>[...result,{...move,rounds}]);
    candidates.sort((a,b)=>Math.abs(target-workoutMinutes(a,pair,routines))-Math.abs(target-workoutMinutes(b,pair,routines)));
    if(Math.abs(target-workoutMinutes(candidates[0],pair,routines))>=Math.abs(target-workoutMinutes(result,pair,routines)))break;
    result.push(candidates[0].at(-1));
  }
  return result;
}

function offerExtension(session){
  const used=new Set(session.queue.map(set=>set.id));
  const muscles=new Set(session.sets.map(set=>muscleNames[set.id]));
  const candidates=moves.map((_,id)=>id).filter(id=>!used.has(id)&&muscles.has(muscleNames[id])&&availableMove(id)&&data.exercisePreferences?.[id]!=='less');
  if(!candidates.length){chooseSessionAddition(session);return;}
  const options=candidates.map(id=>{
    const move=defaultExercise(id);
    const perSet=move.reps*(exerciseUsesSides(id)?2:1)*(timedExercise(id)?1:3);
    move.rounds=Math.max(2,Math.min(5,Math.round((600+move.rest)/(perSet+move.rest))));
    return {move,seconds:perSet*move.rounds+move.rest*(move.rounds-1)};
  }).sort((a,b)=>Math.abs(a.seconds-600)-Math.abs(b.seconds-600));
  const sheet=dialogFor('Imam još 10 min',options.slice(0,3).map(({move,seconds},i)=>
    `<button class="quiet extension-choice" data-extension="${i}"><strong>${escapeHtml(moves[move.id][0])}</strong><small>${muscleNames[move.id]} · ${move.rounds} × ${move.reps} · oko ${Math.round(seconds/60)} min</small></button>`).join(''));
  for(const button of sheet.querySelectorAll('[data-extension]'))button.onclick=()=>{
    sheet.close();addActiveMove(session,options[Number(button.dataset.extension)].move);
  };
}

function showExerciseLog(){
  const ids=[...new Set(data.history.flatMap(entry=>(entry.sets??[]).map(set=>set.id)))].filter(id=>moves[id]).sort((a,b)=>moves[a][0].localeCompare(moves[b][0],'hr'));
  const sheet=dialogFor('Povijest vježbe',ids.length?`<label>Vježba<select>${ids.map(id=>`<option value="${id}">${escapeHtml(moves[id][0])}</option>`).join('')}</select></label><div class="exercise-log"></div>`:'<p>Ovdje će se pojaviti serije nakon prvog spremljenog treninga.</p>');
  if(!ids.length)return;
  const select=sheet.querySelector('select');
  const paint=()=>{
    const id=Number(select.value);
    sheet.querySelector('.exercise-log').innerHTML=data.history.flatMap(entry=>{
      const sets=entry.sets?.filter(set=>set.id===id);
      if(!sets?.length)return [];
      return [`<article class="line"><strong>${dayTitle.format(new Date(entry.date))} · ${escapeHtml(entry.title)}</strong><p>${sets.map(set=>setTarget(set)+(set.drop?' · drop set':'')).join('<br>')}</p></article>`];
    }).join('');
  };
  select.onchange=paint;paint();
}

function recoveryPlan(plan){
  return plan.map(move=>{
    const rounds=Math.max(1,move.rounds-1);
    return {...move,rounds,setPlan:move.setPlan?.slice(0,rounds),style:undefined,lastSetToFailure:false,
      cue:'Lakši dan · jedna radna serija manje gdje je moguće.'};
  });
}
