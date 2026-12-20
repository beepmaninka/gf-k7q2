'use strict';
const moves = [
  ['Pregib bučicama', 'Bučice', 'Drži laktove uz tijelo i podigni utege bez zamaha. Spusti ih kontrolirano do ispruženih ruku.', 'dumbbell biceps curl proper form', 8],
  ['Potisak s ravne klupe', 'Bučice + klupa', 'Postavi stopala čvrsto na pod. Spuštaj bučice uz prsa uz stabilne lopatice pa ih potisni prema gore.', 'dumbbell flat bench press proper form', 12],
  ['Jednoručno veslanje', 'Bučice + klupa', 'Osloni slobodnu ruku na klupu. Povuci lakat prema kuku bez rotacije trupa. Odradi obje strane.', 'one arm dumbbell row bench proper form', 12],
  ['Goblet čučanj', 'Bučice', 'Drži jednu bučicu uz prsa. Spuštaj se između kukova, s koljenima u smjeru stopala.', 'dumbbell goblet squat proper form', 12],
  ['Rumunjsko mrtvo dizanje', 'Bučice', 'Uz blago savijena koljena guraj kukove unatrag, drži utege blizu nogu pa se uspravi stiskom gluteusa.', 'dumbbell romanian deadlift proper form', 12],
  ['Sjedeći potisak iznad glave', 'Bučice + klupa', 'Kreni s bučicama u visini ramena. Zadrži rebra mirno dok potiskuješ utege iznad glave.', 'seated dumbbell shoulder press proper form', 8],
  ['Triceps ekstenzija iznad glave', 'Bučice', 'Objema rukama drži jednu bučicu. Savij laktove dok se bučica spušta iza glave, pa ih ispruži uz stabilan trup.', 'standing dumbbell overhead triceps extension proper form', 8],
  ['Dead bug', 'Bez opreme', 'Lezi na leđa. Polako udalji suprotnu ruku i nogu dok donji dio leđa zadržavaš uz pod. Izmijeni strane.', 'dead bug exercise proper form', 0],
  ['Bočno podizanje bučica', 'Bučice', 'Meko savij laktove. Podigni bučice bočno približno do visine ramena, bez zamaha, pa ih polako spusti.', 'dumbbell lateral raise proper form', 5]
].concat(extraExercises.map(exercise=>exercise.move));
const videoIds=['5V6NULcBRgk','5Y3VZsLb1Ys','dFzUjzfih7k','BUgTAdlVnBk','68DCrZYEtus','osEKVtXBLlU','7h3lG2WnLXg','bxn9FBrt4-A','ILO8iNvFy3Q'];
const splits = [['Ruke',[0,6,12,15]], ['Prsa + leđa',[1,2,9,20]], ['Noge + core',[3,4,7,17,22]], ['Ramena',[5,8,19,26]], ['Cijelo tijelo',[3,10,2,7]]];
const defaults = {history:[], profile:{goal:'Atletski izgled, skroman mišićni rast i manje trbušne masnoće',max:14,singleMax:18,bench:true,dumbbells:true,decathlonBandKit:true,bands:'Trake 10, 15, 30 i 40 kg, resistance bar, par bučica od 5 kg',notes:'4 treninga tjedno. Volim superserije i 21s pregibe. Obostrani RDL mi više odgovara od jednonožnog.',sound:true},active:null,selection:0,minutes:45};
let data = defaults;
try { const saved=JSON.parse(localStorage.getItem('ritam.v1')); if(saved) data={...defaults,...saved,profile:{...defaults.profile,...saved.profile}}; } catch {}
templateLibrary();
const view=document.querySelector('#view');
let tab='plan',manualSelection=false,scheduleOpen=false,audio, timer, wakeLock, wakePending;
let sessionMinimized=Boolean(data.active?.started&&!data.active.ended&&dateKey(data.active.started)!==dateKey());
async function updateWake(){
  if(!navigator.wakeLock||document.hidden)return;
  const running=(data.active&&!data.active.ended)||data.cardio;
  if(!running){await wakeLock?.release().catch(()=>{});return;}
  if(wakePending||(wakeLock&&!wakeLock.released))return;
  wakePending=true;
  try{wakeLock=await navigator.wakeLock.request('screen');}catch{}finally{wakePending=false;}
}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lastNativeWorkout;
function updateNativeWorkout(){
  const bridge=window.webkit?.messageHandlers?.gymfitWorkout;
  if(!bridge)return;
  const session=data.active;
  let payload={ended:true};
  if(session&&!session.ended){
    const set=session.queue[session.index];
    const warm=session.routineProgress?.warmup;
    const warmSteps=warm?routineSteps('warmup',session.routines?.warmup):[];
    const warming=warm&&!warm.closed&&warm.cursor<warmSteps.length*warm.cycles;
    const routine=warming?'warmup':!set?'stretch':null;
    const progress=routine&&session.routineProgress?.[routine];
    const steps=progress?routineSteps(routine,sessionRoutineItems(session,routine)):[];
    const step=steps.length?steps[progress.cursor%steps.length]:null;
    const exercise=step?workoutRoutines[routine].moves[step.id][0]:set?moves[set.id][0]:session.title;
    payload={session:String(session.started),exercise,target:step?(step.reps?step.reps+' pon.':step.target+' s'):set?setTarget(set):'',
      phase:routine?(warming?'Zagrijavanje':'Istezanje'):session.until?'Odmor':'Serija '+set.round,
      until:step?.target&&progress.startedAt?progress.startedAt+step.target*1000:session.until||null};
  }
  const key=JSON.stringify(payload);
  if(lastNativeWorkout!==key){bridge.postMessage(payload);lastNativeWorkout=key;}
}
function flushLocalState(){
  queueMicrotask(updateNativeWorkout);
  try{data.savedAt=Date.now();localStorage.setItem('ritam.v1',JSON.stringify(data));}
  catch{document.querySelector('header').setAttribute('data-storage-error','');}
}
function save(){flushLocalState();queueCoachSync();window.gymfitCloud?.queue();}
const restAudio=document.querySelector('#restAudio');
function selectCueAudioSession(){
  try{
    const session=navigator.audioSession;
    if(session){
      const desired=data.profile.silentModeCues?'playback':data.profile.transientCues!==false?'transient':'ambient';
      session.type=desired;
      if(session.type===desired)return true;
      session.type='ambient';
      return session.type==='ambient';
    }
  }catch{}
  return false;
}
const appleMobile=/iPhone|iPad|iPod/.test(navigator.userAgent)||
  navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const supportsCueMixing=selectCueAudioSession();
const canUseCueMedia=supportsCueMixing||!appleMobile;
let restAudioUntil=0,restAudioFailed=0;
function stopRestAudio(){
  restAudioUntil=0;
  restAudio.pause();
}
function startRestAudio(until,seconds){
  if(!canUseCueMedia)return false;
  if(restAudioUntil===until)return true;
  if(restAudioFailed===until)return false;
  try{
    restAudio.currentTime=Math.max(0,5-(until-Date.now())/1000);
    restAudioUntil=until;
    restAudio.play().catch(()=>{
      if(restAudioUntil!==until)return;
      restAudioFailed=until;
      stopRestAudio();
      // A rejected media request did not play this tick. Retry with Web Audio
      // if the same second is still current.
      if(restCue.deadline===until&&restCue.seconds===seconds)restCue.seconds=null;
    });
    return true;
  }catch{restAudioUntil=0;restAudioFailed=until;return false;}
}
function prepareRestAudio(){
  const track=data.profile.finishSound===false?'rest-beeps.mp3':'rest-countdown.mp3';
  if(restAudio.getAttribute('src')!==track){
    stopRestAudio();
    restAudio.setAttribute('src',track);
  }
}
function playFinishCue(){
  if(!data.profile.sound)return;
  if(signal()||!canUseCueMedia)return;
  prepareRestAudio();
  try{
    restAudio.currentTime=5;
    restAudio.play().catch(signal);
  }catch{signal();}
}
function resumeCueContext(){
  try{
    selectCueAudioSession();
    const Context=window.AudioContext||window.webkitAudioContext;
    audio??=new Context();
    return audio.state!=='running'?audio.resume().catch(()=>{}):undefined;
  }catch{}
}
async function startAudio(){
  if(!data.profile.sound)return;
  const resumed=resumeCueContext();
  if(canUseCueMedia){
    try{
      prepareRestAudio();
      if(!restAudioUntil){
        restAudio.currentTime=5.8;
        restAudio.play().catch(()=>{});
      }
    }catch{}
  }
  await resumed;
}
function playTone(frequency,offset=0,duration=.16){
  if(!data.profile.sound||!audio||audio.state!=='running')return false;
  try{
    const from=audio.currentTime+offset;
    const tone=audio.createOscillator(),gain=audio.createGain();
    tone.type='triangle';
    tone.frequency.value=frequency;
    gain.gain.setValueAtTime(.65,from);
    gain.gain.exponentialRampToValueAtTime(.001,from+duration-.01);
    tone.connect(gain);gain.connect(audio.destination);
    tone.start(from);tone.stop(from+duration);
    return true;
  }catch{return false;}
}
function signal(){
  if(!playTone(880))return false;
  playTone(1320,.16);
  return true;
}
function countRestTone(offset=0){return playTone(1100,offset,.2);}
function checkTimerCue(cue,deadline,{now=Date.now(),tick=()=>countRestTone(),finish=playFinishCue,retryTick=false}={}){
  const remaining=deadline-now;
  const seconds=Math.max(0,Math.ceil(remaining/1000));
  if(seconds===1&&cue.vibrationDeadline!==deadline&&data.profile.lastSecondVibration!==false){
    cue.vibrationDeadline=deadline;
    navigator.vibrate?.(140);
  }
  if(seconds>5||!data.profile.sound||cue.deadline===deadline&&cue.seconds===seconds)return;
  cue.deadline=deadline;
  cue.seconds=seconds;
  if(seconds){
    if(data.profile.countdownSound!==false&&tick(seconds)===false&&retryTick)cue.seconds=null;
  }else if(remaining>-1000&&data.profile.finishSound!==false)finish();
}
function updateSound(){const button=document.querySelector('#sound');button.setAttribute('aria-label',data.profile.sound?'Isključi zvuk':'Uključi zvuk');button.setAttribute('aria-pressed',data.profile.sound);}
document.querySelector('#sound').onclick=()=>{
  data.profile.sound=!data.profile.sound;
  if(data.profile.sound){
    restAudioFailed=0;
    const remaining=(data.active?.until??0)-Date.now();
    startAudio().then(()=>{
      if(remaining>0&&remaining<=5000){
        restCue.seconds=0;
        checkWorkoutRest();
      }else if(data.profile.finishSound!==false)playFinishCue();
      else if(data.profile.countdownSound!==false)countRestTone();
    });
  }else stopRestAudio();
  save();updateSound();
};
function recommendedExerciseIds(selection){
  const base=splits[selection][1].filter(availableMove);
  const preferences=data.exercisePreferences??{};
  if(!Object.keys(preferences).length)return base;
  const used=new Set(base);
  const plan=[...base];
  const slots=base.map((id,index)=>({id,index})).sort((a,b)=>
    Number(preferences[b.id]==='less')-Number(preferences[a.id]==='less'));
  for(const {id,index} of slots){
    if(preferences[id]==='favorite')continue;
    const lessOften=preferences[id]==='less';
    const candidates=moves.flatMap((_,candidate)=>
      !used.has(candidate)&&muscleNames[candidate]===muscleNames[id]&&
      (preferences[candidate]==='favorite'||lessOften&&!preferences[candidate])&&availableMove(candidate)
        ?[candidate]:[]);
    candidates.sort((a,b)=>
      Number(preferences[b]==='favorite')-Number(preferences[a]==='favorite')||
      Number(exerciseEquipment(b)===exerciseEquipment(id))-Number(exerciseEquipment(a)===exerciseEquipment(id)));
    const replacement=candidates[0];
    if(replacement===undefined)continue;
    used.add(replacement);
    plan[index]=replacement;
  }
  return plan;
}
function pairSetupCompatible(a,b){
  if(!a||!b||[a,b].some(move=>move.style==='drop'||move.setPlan?.some(set=>set.dropStages)))return false;
  const fixed=data.profile.fixedPairKg??5;
  return !a.weight||!b.weight||a.weight===b.weight||a.weight===fixed||b.weight===fixed;
}
function arrangeSuperset(plan){
  if(plan.length<3||pairSetupCompatible(plan[0],plan[1]))return;
  const partner=plan.findIndex((move,i)=>i>1&&muscleNames[move.id]===muscleNames[plan[1].id]&&pairSetupCompatible(plan[0],move));
  if(partner>=0)[plan[1],plan[partner]]=[plan[partner],plan[1]];
}
function trainingPlan(selection=data.selection){
  const base=recommendedExerciseIds(selection).map(id=>{
    const last=data.history.flatMap(session=>(session.sets??[]).filter(set=>set.id===id)).slice(0,3);
    const weight=Math.min(last[0]?.weight??moves[id][4],exerciseMaxKg(id));
    const difficulty=last.filter(set=>(set.rir==null?set.effort==='Teško':set.rir<=1)).length;
    const progressed=last.length>=2&&last.every(set=>set.reps>=10&&(set.rir==null?set.effort!=='Teško':set.rir>=2)&&set.weight===weight);
    const topped=progressed&&last.every(set=>set.reps>=12)&&weight>0;
    const step=data.profile.weightStep??1;
    const nextWeight=topped&&weight+step<=exerciseMaxKg(id)?Math.round((weight+step)*100)/100:weight;
    const capped=topped&&nextWeight===weight;
    const cue=difficulty>=2?'Manje ponavljanja nakon zahtjevnih serija.':nextWeight>weight
      ?'Povećanje za '+formatNumber(step)+' kg nakon uspješnih serija.'
      :capped?'Na granici dostupne težine. Probaj sporije spuštanje.'
      :progressed?'Zadrži težinu i probaj više ponavljanja.':'';
    return {id,weight:nextWeight,reps:extraExercises[id-9]?.reps??(difficulty>=2?8:progressed&&nextWeight===weight?12:10),tempo:capped?'3 s spuštanje':'2 s spuštanje',rounds:3,cue,coachTip:difficulty>=2||capped?moves[id][2].split('. ')[0].replace(/\.$/,'')+'.':undefined};
  });
  if([0,1].includes(selection)&&data.supersets)arrangeSuperset(base);
  const paired=[0,1].includes(selection)&&data.supersets&&pairSetupCompatible(base[0],base[1]);
  for(const move of [...base].reverse()){
    if(workoutMinutes(base,paired)<=data.minutes+2)break;
    move.rounds=2;
  }
  return fillWorkoutTime(base,data.minutes,paired);
}
function clampExerciseWeights(move){
  const clamp=set=>set.dropStages||set.equipment==='fixed'?set:{...set,weight:Math.min(set.weight,exerciseMaxKg(move.id))};
  return {...clamp(move),setPlan:move.setPlan?.map(clamp)};
}
function render(){
  queueMicrotask(updateNativeWorkout);
  scheduleOpen=view.querySelector('.plan-schedule')?.open??scheduleOpen;
  clearInterval(timer);document.querySelector('#workoutClock').hidden=!data.active||Boolean(data.active.ended);updateWorkoutClock();document.body.classList.remove('has-training-action','show-plan','show-finish','show-session');updateSound();updateWake();document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-current',b.dataset.tab===(tab==='recap'?(recapEntry.back==='plan'?'plan':'history'):tab==='finish'?'plan':tab)?'page':'false'));
  if(tab!=='plan'||data.active&&!data.active.ended&&!sessionMinimized)expandDock();
  if(tab==='recap'){renderRecap();return;}
  if(tab==='cardio'){renderCardio();return;}
  if(tab==='progress'){renderProgress();return;}
  if(tab==='history'){renderHistory();return;}
  if(tab==='profile'){renderProfile();return;}
  if(tab==='targets'){renderTargets();return;}
  if(tab==='finish'&&data.active?.ended){renderFinish(data.active);return;}
  if(data.active&&!data.active.ended&&!sessionMinimized){renderActive();return;}
  const canResume=Boolean(data.active&&!data.active.ended);
  const week=currentWeek();
  const choice=planForCalendarDay(week,manualSelection);
  const custom=choice.custom;
  const selection=choice.selection;
  const sourcePlan=custom?.exercises??(selection==null?[]:trainingPlan(selection));
  const easyDay=data.easyDay===week.today;
  const basePlan=easyDay?recoveryPlan(sourcePlan):sourcePlan;
  const draftKey=JSON.stringify([custom??selection??week.today,data.minutes,...(easyDay?[true]:[])]);
  const edited=data.planDraft?.key===draftKey;
  const plan=(edited?data.planDraft.plan:basePlan).filter(x=>availableMove(x.id)).map(clampExerciseWeights);
  const pairEligible=!custom&&[0,1].includes(selection)&&plan.length>=2&&plan.slice(0,2).every((item,i)=>
    item.id===splits[selection][1][i]||
    item.id===basePlan[i]?.id&&muscleNames[item.id]===muscleNames[splits[selection][1][i]]);
  const updatePlan=next=>{
    if(custom?.id&&next.length){
      data.custom=saveTemplate({...custom,exercises:next},custom.id);
      if(data.planDraft?.key===draftKey)delete data.planDraft;
    }else data.planDraft={key:draftKey,plan:next};
    save();render();
  };
  const title=custom?.title??(selection==null?'Slobodan dan':splits[selection][0]);
  const focus=new Set(plan.map(item=>muscleNames[item.id])).size;
  const count=(n,forms)=>n+' '+forms[n===1?0:n>=2&&n<=4?1:2];
  const pairedPreview=Boolean(pairEligible&&data.supersets&&pairSetupCompatible(plan[0],plan[1]));
  const duration=workoutMinutes(plan,pairedPreview,custom?.routines);
  const extended=custom&&duration<data.minutes-3&&!canResume?fillWorkoutTime(plan,data.minutes,pairedPreview,custom.routines):plan;
  const dateLabel=manualSelection?'':dayTitle.format(new Date(week.today))+' · ';
  const subtitle=dateLabel+(plan.length?[count(plan.length,['vježba','vježbe','vježbi']),count(focus,['mišićna skupina','mišićne skupine','mišićnih skupina']), 'oko '+duration+' min'].join(' · '):'Za danas nema preostalog treninga u rasporedu.');
  document.body.classList.add('show-plan');
  view.innerHTML=`<section class="hero landing workout-heading"><div class="plan-title"><div><h1>${escapeHtml(title)}</h1><p>${subtitle}</p></div><button class="quiet plan-switch" id="switchPlan">Promijeni <span aria-hidden="true">↔</span></button></div>
  ${plan.length?`<details class="prep-panel"><summary>Priprema opreme</summary>${plan.map(move=>`<div class="line"><strong>${escapeHtml(moves[move.id][0])}</strong> · ${escapeHtml(moves[move.id][1])}${move.weight?' · '+formatNumber(move.weight)+' '+weightText(move.id):''}</div>`).join('')}</details>`:''}
  <div class="plan-controls">${plan.length?'<button class="quiet" id="easyDay" aria-pressed="'+easyDay+'">Lakše danas</button>':''}${custom?'':`<details class="duration-picker"><summary>${data.minutes} min</summary><div class="duration" aria-label="Odaberi trajanje">${[25,30,45,60].map(m=>`<button class="quiet" data-minutes="${m}" aria-pressed="${m===data.minutes}">${m} min</button>`).join('')}</div></details>`}<button class="quiet plan-equipment" id="planEquipment">Kućna oprema <span aria-hidden="true">›</span></button><button class="quiet plan-equipment" id="openCardio">Kardio <span aria-hidden="true">›</span></button></div></section>
  ${data.active?.ended?`<button class="quiet pending-session" id="pendingSession"><span><strong>${escapeHtml(data.active.title)}</strong><small>Trening čeka spremanje</small></span><span aria-hidden="true">›</span></button>`:''}
  ${extended.length>plan.length?`<button id="extendPlan" class="quiet custom-plan-button">Dopuni trening na oko ${workoutMinutes(extended,pairedPreview,custom.routines)} min</button>`:''}
  <button id="templateLibrary" class="quiet custom-plan-button" type="button">Moji treninzi</button>
  <button id="customPlan" class="quiet custom-plan-button" type="button">${custom?'Uredi svoj trening':'+ Složi svoj trening'}</button>
  ${workoutList(plan,edited,custom?.routines,pairedPreview)}${renderRoutine('stretch',selectedStretches(plan,custom?.routines?.stretch))}${pairEligible?`<label class="check plan-pair"><input type="checkbox" id="pairFirst" ${data.supersets?'checked':''}> Predloži superseriju bez preslagivanja bučica</label>${data.supersets&&!pairedPreview?'<small>Prve dvije vježbe odradit ćeš zasebno zbog promjene težine.</small>':''}`:''}<details class="plan-schedule" ${scheduleOpen?'open':''}><summary>Tjedni raspored</summary></details>${plan.length||canResume?`<div class="training-action"><button id="start" class="primary">${canResume?'Nastavi trening':'Kreni s treningom'} <span aria-hidden="true">›</span></button></div>`:''}`;
  if(plan.length||canResume)document.body.classList.add('has-training-action');
  else expandDock();
  view.querySelector('#extendPlan')?.addEventListener('click',()=>updatePlan(extended));
  view.querySelector('#easyDay')?.addEventListener('click',()=>{data.easyDay=easyDay?null:week.today;save();render();});
  bindPlanEditor(plan,updatePlan,requestStart);
  wireRoutinePlayer(view);
  view.querySelector('#browseWarmups').onclick=openWarmupCatalog;
  view.querySelector('#pairFirst')?.addEventListener('change',event=>{data.supersets=event.currentTarget.checked;save();render();});
  view.querySelector('#pendingSession')?.addEventListener('click',()=>openTab('finish'));
  document.querySelector('#switchPlan').onclick=()=>{
    const sheet=dialogFor('Promijeni trening',`<div class="editor-actions">${splits.map(([label],i)=>`<button class="quiet" data-split="${i}" aria-pressed="${!custom&&i===selection}">${label}</button>`).join('')}<button class="quiet" id="savedCustomPlan">Moji treninzi</button></div>`);
    sheet.querySelectorAll('[data-split]').forEach(button=>button.onclick=()=>{
      sheet.close();data.custom=null;manualSelection=true;data.selection=Number(button.dataset.split);save();render();
    });
    sheet.querySelector('#savedCustomPlan').onclick=()=>{sheet.close();showTemplateLibrary();};
  };
  document.querySelector('#templateLibrary').onclick=showTemplateLibrary;
  document.querySelector('#customPlan').onclick=()=>openCustomBuilder(custom?{...custom,exercises:plan}:null);
  document.querySelector('#openCardio').onclick=()=>openTab('cardio');
  document.querySelector('#planEquipment').onclick=()=>{tab='profile';render();window.scrollTo(0,0);};
  document.querySelectorAll('[data-minutes]').forEach(b=>b.onclick=()=>{data.minutes=Number(b.dataset.minutes);save();render();});
  const shortcuts=document.createElement('div');shortcuts.className='plan-shortcuts';shortcuts.setAttribute('role','group');shortcuts.setAttribute('aria-label','Prikazi treninga');
  shortcuts.innerHTML='<button class="quiet" data-week>Tjedan</button><button class="quiet" data-catalog>Katalog</button>';
  view.querySelector('.plan-controls').append(shortcuts);
  shortcuts.querySelector('[data-week]').onclick=()=>{
    const schedule=view.querySelector('.plan-schedule');schedule.open=true;schedule.querySelector('summary').focus();schedule.scrollIntoView({block:'start'});
  };
  shortcuts.querySelector('[data-catalog]').onclick=()=>chooseExercise('Katalog vježbi');
  renderWeek(view.querySelector('.plan-schedule'),week);
  renderCoach();
  renderBuilder();
  function startSession(index,prepared){
    startAudio();
    const ordered=[prepared??plan[index],...plan.filter((_,i)=>i!==index)];
    const paired=index===0&&pairEligible&&data.supersets===true&&pairSetupCompatible(ordered[0],ordered[1]);
    const queue=makeQueue(ordered,paired);
    data.active={title,queue,timingVersion:1,plannedCount:queue.length,plannedMinutes:duration,baseSeconds:estimatedWorkoutSeconds(ordered,paired,custom?.routines),sets:[],index:0,until:0,splitId:custom?null:selection,started:Date.now(),routineProgress:{},routines:custom?.routines,templateId:custom?.id};
    save();showCurrentWorkout();
  }
  function requestStart(index=0,prepared){
    const pending=data.active;
    if(pending&&!pending.ended){showCurrentWorkout();return;}
    if(!pending?.ended){startSession(index,prepared);return;}
    const sheet=dialogFor('Prethodni trening',`<p>${escapeHtml(pending.title)} čeka spremanje.</p><div class="editor-actions"><button id="saveThenStart" class="primary">Spremi prethodni i kreni</button><button id="reviewPending" class="quiet">Pregledaj sažetak</button></div>`);
    sheet.querySelector('#saveThenStart').onclick=()=>{sheet.close();saveFinishedSession(pending);startSession(index,prepared);};
    sheet.querySelector('#reviewPending').onclick=()=>{sheet.close();openTab('finish');};
  }
  view.querySelector('#start')?.addEventListener('click',()=>requestStart());

}
function renderHistory(){
  view.innerHTML=`<section class="hero"><div class="eyebrow">Povijest</div><h1>Dnevnik.</h1></section>${data.coachSync?'<div class="group"><button type="button" class="quiet" id="syncDiary">Sinkroniziraj dnevnik</button><small id="diarySyncStatus" role="status"></small></div>':''}${data.history.length?'<button class="quiet" id="report">Kopiraj izvještaj za Clauda</button><p id="copyStatus" aria-live="polite"></p>':'<p>Ovdje će biti rezultati nakon prve sesije.</p>'}${data.history.map((session,index)=>`<article class="card"><div class="row"><h2>${escapeHtml(session.title)}</h2><small>${new Date(session.date).toLocaleDateString('hr-HR',{timeZone:'Europe/Zagreb'})}</small></div>${session.sets.length?`<p class="muted">${sessionMuscles(session.sets).map(([name,count])=>escapeHtml(name)+' · '+count+' ser.').join(' / ')}</p>`:''}<details><summary>${session.sets.length} serija</summary>${session.sets.map(x=>`<div class="line">${moves[x.id][0]} · ${x.reps} pon.${x.weight?' · '+x.weight+' kg':''} · ${x.effort}</div>`).join('')}<p>${escapeHtml(session.note)}</p></details>${renderRoutineHistory(session.routineLog)}<button class="quiet" data-strength-recap="${index}">Otvori sažetak</button> ${session.sets.length?`<button class="quiet" type="button" data-repeat="${index}">Ponovi</button>`:''}</article>`).join('')}`;
  const log=document.createElement('button');log.className='quiet';log.textContent='Povijest po vježbi';log.onclick=showExerciseLog;view.querySelector('.hero').after(log);
  const sync=view.querySelector('#syncDiary');
  if(sync)sync.onclick=async()=>{
    sync.disabled=true;
    let message='Dnevnik je sinkroniziran.';
    try{message+=' '+bodyMeasurementSyncMessage(await syncCoach());}catch(error){message=error.message;}
    const status=view.querySelector('#diarySyncStatus');
    if(status)status.textContent=message;
    sync.disabled=false;
  };
  renderMeasurements();
  renderNutrition();
  renderWorkoutStorage();
  view.querySelectorAll("[data-repeat]").forEach(button=>button.onclick=()=>repeatWorkout(data.history[Number(button.dataset.repeat)]));
  view.querySelectorAll("[data-strength-recap]").forEach(button=>button.onclick=()=>openRecap(data.history[Number(button.dataset.strengthRecap)],"strength"));
  const button=document.querySelector('#report');if(button)button.onclick=async()=>{
    const p=data.profile;
    const report=coachPrompt()+'\n\nPrilagodi mi sljedeći kućni trening prema ovim rezultatima i daj kratak savjet za prehranu i oporavak.\nCilj: '+p.goal+'\nOprema: '+(p.dumbbells?'bučice do '+p.max+' kg po ruci, ':'')+(p.bench?'podesiva klupa, ':'')+p.bands+'\nPreferencije: '+p.notes+'\n\n'+data.history.slice(0,4).map(s=>s.title+' · '+new Date(s.date).toLocaleDateString('hr-HR',{timeZone:'Europe/Zagreb'})+'\n'+s.sets.map(x=>moves[x.id][0]+': '+x.reps+' pon., '+x.weight+' kg, '+x.effort).join('\n')+'\n'+s.note).join('\n\n');
    const status=document.querySelector('#copyStatus');
    try{await navigator.clipboard.writeText(report);status.textContent='Kopirano. Zalijepi izvještaj u svoj razgovor o treningu.';}
    catch{const textarea=document.createElement('textarea');textarea.value=report;status.replaceChildren(textarea);textarea.select();}
  };
}
function renderProfile(){
  const p=data.profile;
  view.innerHTML=`<section class="hero"><div class="eyebrow">Postavke treninga</div><h1>Tvoj profil.</h1><p class="muted">Profil i dnevnik spremaju se na ovom uređaju. Redovito izvezi sigurnosnu kopiju u Dnevniku.</p></section><form id="profile"><label>Cilj<textarea name="goal">${escapeHtml(p.goal)}</textarea></label><div class="card"><h2>Oprema</h2><label class="check"><input name="dumbbells" type="checkbox" ${p.dumbbells?'checked':''}> Bučice</label><label>Jedna bučica · maksimalno kg<input name="singleMax" type="number" step="any" min="0.5" max="100" required value="${p.singleMax??18}"></label><label>Dvije bučice · maksimalno kg po bučici<input type="number" min="1" max="100" step="any" name="max" value="${p.max}" required></label><label>Težina dodatnog fiksnog para (0 ako ga nemaš)<input name="fixedPairKg" type="number" step="0.25" min="0" max="100" required value="${p.fixedPairKg??5}"></label><label>Korak kilaže za + i − (kg)<input type="number" name="weightStep" min="0.25" max="10" step="0.25" value="${p.weightStep??1}" required></label><label class="check"><input name="bench" type="checkbox" ${p.bench?'checked':''}> Podesiva klupa</label><label>Trake i ostala oprema<input name="bands" value="${escapeHtml(p.bands)}"></label><label class="check"><input name="decathlonBandKit" type="checkbox" ${p.decathlonBandKit?'checked':''}> ${escapeHtml(decathlonBandKit)}</label><details><summary>Oprema za prošireni katalog</summary><p class="muted">Označi koju dodatnu opremu imaš kako bi se odgovarajuće vježbe mogle dodati u trening.</p>${Object.entries(equipmentOptions).map(([key,label])=>`<label class="check"><input type="checkbox" name="catalogEquipment" value="${key}" ${(p.catalogEquipment?.includes(key)??(key==='bar'&&/resistance bar/i.test(p.bands)))?'checked':''}> ${label}</label>`).join('')}</details></div><label>Preferencije i ograničenja<textarea name="notes">${escapeHtml(p.notes)}</textarea></label><button class="primary" ${data.active?'disabled':''}>Spremi profil</button>${data.active?'<p>Dovrši trenutnu sesiju za izmjenu opreme.</p>':''}<p id="profileStatus" aria-live="polite"></p></form>`;
  const settings=data.profileSnapshot;
  if(settings){
    const summary=document.createElement('details');
    summary.className='card';
    summary.innerHTML='<summary>Sinkronizirani profil treninga</summary>'+[
      ['Oprema',settings.singleDumbbellKg+' kg pojedinačno · 2 × '+settings.pairDumbbellKg+' kg · fiksne 2 × '+settings.fixedPairKg+' kg'],
      ['Trake',settings.bandsKg.join(', ')+' kg'],['Intenzitet',settings.preferredIntensity],
      ['Progresija',settings.progressionRules?.join(' · ')],['Vrste treninga',settings.trainingTypes?.join(' · ')],
      ['Napredne tehnike',settings.advancedTechniques?.join(' · ')]
    ].filter(([,value])=>value).map(([label,value])=>`<p><strong>${label}</strong> · ${escapeHtml(value)}</p>`).join('');
    view.append(summary);
  }
  const sounds=document.createElement('section');sounds.className='card';
  sounds.innerHTML=`<h2>Signali tajmera</h2>${'speechSynthesis' in window? `<label class="check"><input name="announceNext" type="checkbox" ${p.announceNext?'checked':''}> Glasovno najavi sljedeću vježbu</label>`:''}
    <label class="check"><input type="checkbox" name="countdownSound" ${p.countdownSound!==false?'checked':''}> Pet završnih bipova</label>
    <label class="check"><input type="checkbox" name="finishSound" ${p.finishSound!==false?'checked':''}> Završni signal</label>
    ${appleMobile&&supportsCueMixing?`<label class="check"><input type="checkbox" name="transientCues" ${p.transientCues!==false?'checked':''}> Istakni signal uz glazbu</label>
    <label class="check"><input type="checkbox" name="silentModeCues" ${p.silentModeCues?'checked':''}> Zvuk i u tihom načinu</label>
    <small>Zvuk u tihom načinu može prekinuti reprodukciju glazbe.</small>`:''}
    ${typeof navigator.vibrate==='function'?`<label class="check"><input type="checkbox" name="lastSecondVibration" ${p.lastSecondVibration!==false?'checked':''}> Vibracija na zadnjoj sekundi</label>`:appleMobile?'<p class="muted">iPhone ne podržava automatsku vibraciju u web-aplikaciji.</p>':''}
    <button type="button" class="quiet" id="testCue">Testiraj odbrojavanje</button><small id="cueTestStatus" role="status"></small>`;
  view.append(sounds);
  const coaching=document.createElement('section');coaching.className='card';
  coaching.innerHTML='<h2>Vođenje treninga</h2><label>Trenerske upute<select><option value="minimal">Samo nužno</option><option value="planned">Savjeti iz plana</option><option value="guided">Vođeni trening</option></select></label>';
  const hints=coaching.querySelector('select');hints.value=p.hintMode??'planned';
  hints.onchange=()=>{p.hintMode=hints.value;save();};view.append(coaching);
  sounds.querySelector('#testCue').onclick=async event=>{
    const button=event.currentTarget;
    const status=sounds.querySelector('#cueTestStatus');
    button.disabled=true;
    data.profile.sound=true;
    await startAudio();
    save();updateSound();
    const deadline=Date.now()+5000;
    const cue={deadline:0,seconds:null};
    const paint=()=>{
      const now=Date.now();
      if(sounds.isConnected){
        checkTimerCue(cue,deadline,{now,tick:seconds=>{
          if(restAudioUntil!==deadline&&!countRestTone())startRestAudio(deadline,seconds);
        },finish:()=>{if(restAudioUntil!==deadline)playFinishCue();}});
        const remaining=Math.ceil((deadline-now)/1000);
        if(remaining>0){status.textContent=String(remaining);return;}
        status.textContent='Test je gotov.';
      }else if(restAudioUntil===deadline)stopRestAudio();
      if(restAudioUntil===deadline)restAudioUntil=0;
      clearInterval(testTimer);
      button.disabled=false;
    };
    const testTimer=setInterval(paint,100);
    paint();
  };
  sounds.onchange=event=>{
    const field=event.target; p[field.name]=field.checked;
    if(field.name==='announceNext'||field.name==='lastSecondVibration'){save();return;}
    stopRestAudio();restAudioFailed=0;restCue.seconds=0;
    startAudio();save();checkWorkoutRest();
  };
  renderWorkoutStorage();
  document.querySelector('#profile').onsubmit=event=>{event.preventDefault();if(data.active)return;const form=new FormData(event.currentTarget);Object.assign(p,{singleMax:Number(form.get('singleMax')),fixedPairKg:Number(form.get('fixedPairKg')),goal:form.get('goal'),notes:form.get('notes'),bands:form.get('bands'),max:Number(form.get('max')),weightStep:Number(form.get('weightStep')),bench:form.has('bench'),dumbbells:form.has('dumbbells'),decathlonBandKit:form.has('decathlonBandKit'),catalogEquipment:form.getAll('catalogEquipment')});if(data.custom){try{validatePlan(data.custom);}catch{data.custom=null;}}save();document.querySelector('#profileStatus').textContent='Profil spremljen.';};
}
const dock=document.querySelector('.app-dock');
let lastScroll=0,lastScrollLimit=0,dockTravel=0,scrollFrame=0;
function expandDock(){
  document.body.classList.remove('dock-compact');
  dockTravel=0;
}
function updateDockOnScroll(){
  scrollFrame=0;
  const page=document.scrollingElement;
  const limit=Math.max(0,page.scrollHeight-page.clientHeight);
  const position=Math.max(0,Math.min(limit,window.scrollY));
  const change=position-lastScroll;
  const wasAtEnd=lastScrollLimit>0&&lastScroll>=lastScrollLimit-2;
  const limitChanged=limit!==lastScrollLimit;
  lastScroll=position;
  lastScrollLimit=limit;
  if(dockGesture?.holding)return;
  if(!document.body.matches('.show-plan.has-training-action')||position<40){
    expandDock();
    return;
  }
  // WebKit's elastic overscroll and changing browser toolbar can move the
  // viewport at the bottom without a reversal of the user's swipe.
  if(wasAtEnd&&limitChanged&&document.body.classList.contains('dock-compact')){
    dockTravel=0;
    return;
  }
  if(!change)return;
  dockTravel=Math.sign(change)===Math.sign(dockTravel)?dockTravel+change:change;
  if(dockTravel>28||change>0&&position>=limit-2){
    document.body.classList.add('dock-compact');
    dockTravel=0;
  }else if(dockTravel< -22){
    expandDock();
  }
}
window.addEventListener('scroll',()=>{
  if(!scrollFrame)scrollFrame=requestAnimationFrame(updateDockOnScroll);
},{passive:true});
const topGlow=document.body;
const reduceGlowMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let topPullStart=null;
function updateTopGlow(pull=0){
  const reveal=Math.min(170,Math.max(0,pull));
  const scroll=Math.max(0,window.scrollY);
  topGlow.style.setProperty('--top-glow-pull',reveal+'px');
  topGlow.style.setProperty('--top-glow-strength',reveal/170);
  topGlow.style.setProperty('--top-glow-visibility',Math.max(0,1-scroll/160));
  topGlow.classList.toggle('is-revealing-top',reveal>0);
}
window.addEventListener('scroll',()=>{
  if(topPullStart===null)updateTopGlow();
},{passive:true});
window.addEventListener('touchstart',event=>{
  if(reduceGlowMotion.matches||window.scrollY>2||event.touches.length!==1||
    event.target.closest('dialog,.app-dock,button,input,select,textarea,a'))return;
  topPullStart=event.touches[0].clientY;
},{passive:true});
window.addEventListener('touchmove',event=>{
  if(topPullStart===null||event.touches.length!==1)return;
  updateTopGlow(window.scrollY<=2?(event.touches[0].clientY-topPullStart)*.65:0);
},{passive:true});
for(const event of ['touchend','touchcancel']){
  window.addEventListener(event,()=>{
    if(topPullStart===null)return;
    topPullStart=null;
    updateTopGlow();
  },{passive:true});
}
function openTab(next){
  const changed=tab!==next;
  if(changed)expandDock();
  tab=next;
  render();
  window.scrollTo(0,0);
  if(changed&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    view.animate([{opacity:.45,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:220,easing:'cubic-bezier(.2,.75,.25,1)'});
  }
}
function showCurrentWorkout(){
  sessionMinimized=false;
  tab='plan';
  render();
  window.scrollTo(0,0);
  const screen=view.querySelector('.session-content');
  if(!screen)return;
  screen.querySelector('h2').focus({preventScroll:true});
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const timing={duration:340,easing:'cubic-bezier(.2,.75,.25,1)'};
  screen.animate([{opacity:.45,translate:'0 85dvh'},{opacity:1,translate:'0 0'}],timing);
  view.querySelector('.training-action').animate([{opacity:0,translate:'0 70px'},{opacity:1,translate:'0 0'}],timing);
}
const dockTabs=[...dock.querySelectorAll('[data-tab]')];
const dockHoldDelay=280;
let dockGesture=null, suppressDockClick=false;
function previewDockAt(gesture,x){
  const index=(dockTabs.length-1)*Math.min(1,Math.max(0,(x-gesture.start)/gesture.span));
  dock.style.setProperty('--dock-preview-index',index);
  const button=dockTabs[Math.round(index)];
  if(button!==gesture.preview){
    gesture.preview?.removeAttribute('data-dock-preview');
    button.setAttribute('data-dock-preview','');
    gesture.preview=button;
  }
  return button;
}
function startDockGesture(gesture,x){
  clearTimeout(gesture.timer);
  const first=dockTabs[0].getBoundingClientRect();
  const last=dockTabs.at(-1).getBoundingClientRect();
  gesture.start=(first.left+first.right)/2;
  gesture.span=(last.left+last.right)/2-gesture.start;
  if(gesture.span<=0){clearDockGesture();return;}
  gesture.holding=true;
  dock.setPointerCapture(gesture.id);
  previewDockAt(gesture,x);
  dock.classList.add('is-sliding');
}
function clearDockGesture(){
  if(!dockGesture)return;
  const gesture=dockGesture;
  dockGesture=null;
  clearTimeout(gesture.timer);
  if(dock.hasPointerCapture(gesture.id))dock.releasePointerCapture(gesture.id);
  dock.classList.remove('is-sliding');
  dock.style.removeProperty('--dock-preview-index');
  gesture.preview?.removeAttribute('data-dock-preview');
}
dock.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  suppressDockClick=false;
  if(document.body.classList.contains('dock-compact')||!event.target.closest('[data-tab]'))return;
  const gesture={id:event.pointerId,x:event.clientX,y:event.clientY,holding:false};
  dockGesture=gesture;
  gesture.timer=setTimeout(()=>{
    if(dockGesture===gesture)startDockGesture(gesture,gesture.x);
  },dockHoldDelay);
});
dock.addEventListener('pointermove',event=>{
  const gesture=dockGesture;
  if(gesture?.id!==event.pointerId)return;
  if(gesture.holding){previewDockAt(gesture,event.clientX);return;}
  const horizontal=Math.abs(event.clientX-gesture.x);
  const vertical=Math.abs(event.clientY-gesture.y);
  if(horizontal>=7&&horizontal>vertical){
    startDockGesture(gesture,event.clientX);
  }else if(vertical>=10){
    suppressDockClick=true;
    clearDockGesture();
  }
});
dock.addEventListener('pointerleave',()=>{
  if(dockGesture&&!dockGesture.holding)clearDockGesture();
});
dock.addEventListener('pointercancel',event=>{
  if(dockGesture?.id===event.pointerId)clearDockGesture();
});
dock.addEventListener('lostpointercapture',event=>{
  if(event.target===dock&&dockGesture?.id===event.pointerId)clearDockGesture();
});
dock.addEventListener('pointerup',event=>{
  if(dockGesture?.id!==event.pointerId)return;
  const next=dockGesture.holding?previewDockAt(dockGesture,event.clientX).dataset.tab:null;
  clearDockGesture();
  if(!next)return;
  suppressDockClick=true;
  openTab(next);
});
dock.addEventListener('click',event=>{
  if(!suppressDockClick||event.detail===0)return;
  suppressDockClick=false;
  event.preventDefault();
  event.stopImmediatePropagation();
},true);
dock.addEventListener('contextmenu',event=>event.preventDefault());
dockTabs.forEach(button=>button.onclick=()=>{
  if(button.dataset.tab==='plan'&&document.body.classList.contains('dock-compact')){
    expandDock();
    return;
  }
  openTab(button.dataset.tab);
});
document.querySelector('#openProfile').onclick=()=>openTab('profile');
document.querySelector('header a').onclick=event=>{event.preventDefault();manualSelection=false;openTab('plan');};
document.querySelector('#workoutClock').onclick=()=>{startAudio();showCurrentWorkout();};
let lastCalendarDay=dateKey();
function refreshCalendarDate(){
  const today=dateKey();
  if(today===lastCalendarDay)return;
  lastCalendarDay=today;
  manualSelection=false;
  if(data.active?.started&&!data.active.ended&&dateKey(data.active.started)!==today)sessionMinimized=true;
  if((tab==='plan'||tab==='targets')&&!document.querySelector('dialog[open]'))render();
}
function restoreForegroundAudio(){
  if(document.hidden)return;
  refreshCalendarDate();
  if(data.profile.sound&&(data.active?.until||audio)){
    lastRestAudioResume=-Infinity;
    resumeRestAudioContext();
  }
  checkWorkoutRest();
}
function pauseForegroundCountdown(){
  if(restAudioUntil)restCue.seconds=null;
  stopRestAudio();
  restAudioFailed=0;
}
window.addEventListener('pageshow',restoreForegroundAudio);
window.addEventListener('pagehide',pauseForegroundCountdown);
window.addEventListener('focus',restoreForegroundAudio);
document.addEventListener('visibilitychange',()=>{
  updateWake();updateWorkoutClock();
  if(document.hidden){pauseForegroundCountdown();return;}
  restoreForegroundAudio();
  refreshConnectedDiary();
});
document.addEventListener('pointerdown',()=>{
  if(document.hidden||!data.profile.sound||!data.active?.until||audio?.state==='running')return;
  // A tap gives iOS a fresh user gesture if it kept audio locked on return.
  restAudioFailed=0;
  lastRestAudioResume=-Infinity;
  resumeRestAudioContext();
  checkWorkoutRest();
},{capture:true,passive:true});
setInterval(()=>{updateWorkoutClock();checkWorkoutRest();checkTrackedRoutineCue();},200);
const networkNotice=document.createElement('p');
networkNotice.className='network-notice';networkNotice.setAttribute('role','status');
document.querySelector('header').after(networkNotice);
function updateNetworkNotice(){
  networkNotice.hidden=navigator.onLine;
  networkNotice.textContent='Izvan mreže · trening se sprema na uređaj, sinkronizacija slijedi nakon povratka veze.';
}
window.addEventListener('offline',updateNetworkNotice);
window.addEventListener('online',()=>{updateNetworkNotice();refreshConnectedDiary();});
updateNetworkNotice();

async function openToday(){
  render();
  refreshConnectedDiary();
}
openToday();
