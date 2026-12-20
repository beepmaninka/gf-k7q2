'use strict';
const muscleNames=['Biceps','Prsa','Leđa','Kvadricepsi','Stražnja loža','Ramena','Triceps','Core','Ramena'].concat(extraExercises.map(exercise=>exercise.muscle));
function workoutList(plan,edited,routines,pair=false){
  function row(i,label=''){
    const x=plan[i];
    const [name,gear]=moves[x.id];
    const sets=plannedSets(x),uniform=sets.every(set=>set.reps===sets[0].reps&&set.weight===sets[0].weight);
    const advanced=sets.some(set=>set.dropStages)?' · DROP SET':'';
    const failure=sets.some(set=>set.toFailure||set.dropStages?.at(-1)?.toFailure)?' · DO OTKAZA':'';
    const weight=x.weight?' · '+formatNumber(x.weight)+' '+weightText(x.id):'';
    return `<article class="exercise-entry"><button class="exercise-row" type="button" data-exercise="${i}">${exerciseImage(x.id,`alt="" width="68" height="82" decoding="async" loading="${i<5?'eager':'lazy'}"`,true)}<span class="exercise-copy"><strong>${label?`<span class="superset-position">${label}</span> `: ''}${name}</strong><span>${uniform?x.rounds+' × '+x.reps+(timedExercise(x.id)?' s':'')+weight:x.rounds+' serija · pojedinačno postavljene'}</span><small>${muscleNames[x.id]} <span aria-hidden="true">·</span> ${gear}${advanced}${failure}${x.style&&!advanced?' · '+(x.style==='drop'?'DROP SET':'21s'):''}${x.lastSetToFailure&&x.style!=='21s'?' · Zadnja do tehničkog otkaza':''}</small>${x.coachTip?`<small class="plan-progression">Fokus prve serije · ${escapeHtml(x.coachTip)}</small>`:''}${x.cue?`<small class="plan-progression">${escapeHtml(x.cue)}</small>`:''}</span></button><button class="quiet exercise-menu" type="button" data-plan-edit="${i}" aria-label="Uredi ${name}">···</button></article>`;
  }
  const queue=makeQueue(plan,pair);
  const drawn=new Set(),blocks=[];
  for(const set of queue){
    if(drawn.has(set.group))continue;
    const block=supersetInfo(queue,set);
    if(!block){drawn.add(set.group);blocks.push(row(set.group));continue;}
    const rows=block.groups.map((group,index)=>{
      drawn.add(group);
      return row(group,block.id+(index+1));
    });
    blocks.push(`<section class="superset-block" aria-label="Superserija ${block.id}"><header><strong>Superserija ${block.id}</strong><span>${roundCountLabel(block.rounds.length)}</span></header><div class="superset-members">${rows.join('')}</div></section>`);
  }
  return `<section class="exercise-list" aria-label="Vježbe u sesiji">
  ${plan.length?renderRoutine('warmup',routines?.warmup):'<p>Dodaj vježbu iz kataloga ili odaberi drugu sesiju.</p>'}
  ${blocks.join('')}
  <div class="plan-list-actions"><button class="quiet" id="addPlanMove" ${plan.length>=12?'disabled':''}>+ Dodaj vježbu</button><button class="quiet" id="browseMoves">Katalog vježbi</button><button class="quiet" type="button" id="browseWarmups">Vježbe zagrijavanja</button>${edited?'<button class="quiet" id="resetPlan">Vrati predloženi plan</button>':''}</div></section>`;
}
function loadExerciseDetails(plan,start){
  view.querySelectorAll('[data-exercise]').forEach(button=>button.onclick=()=>{
    const index=Number(button.dataset.exercise);
    editPlannedExercise(plan[index],move=>start(index,move),true);
  });
}
function bindExercisePreference(sheet,id){
  const section=sheet.querySelector('.exercise-preference');
  const buttons=section.querySelectorAll('[data-preference]');
  const labels={favorite:'Sviđa mi se',less:'Predlaži rjeđe'};
  const initial=data.exercisePreferences?.[id];
  const paint=()=>{
    const preference=data.exercisePreferences?.[id];
    section.querySelector('summary span').textContent=labels[preference]??'';
    for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.preference===(preference??'')));
  };
  for(const button of buttons)button.onclick=()=>{
    data.exercisePreferences??={};
    const preference=button.dataset.preference;
    if(!preference||data.exercisePreferences[id]===preference)delete data.exercisePreferences[id];
    else data.exercisePreferences[id]=preference;
    save();paint();
  };
  const refreshPlan=()=>{
    if(data.exercisePreferences?.[id]===initial||tab!=='plan'||data.active||data.custom)return;
    const parent=[...document.querySelectorAll('dialog[open]')].at(-1);
    if(parent)parent.addEventListener('close',refreshPlan,{once:true});
    else render();
  };
  sheet.addEventListener('close',refreshPlan,{once:true});
  paint();
}
function showExercise(x,browse=false,start){
  const [name,gear]=moves[x.id];
  const alias=exerciseAliases(x.id).find(label=>label!==name);
  const rank=exerciseRank(x.id);
  const unavailable=browse?exerciseUnavailable(x.id):'';
  const detailsMeta=browse&&(alias||rank)?`<p class="muted">${alias?escapeHtml(alias):''}${alias&&rank?' · ':''}${rank?'Rang u tablici: '+rank:''}</p>`:'';
  const entry=extraExercises[x.id-9];
  const photo=exerciseImage(x.id,`class="sheet-photo" alt="${escapeHtml(name)}"`);
  const authored=entry?.mediaSlug;
  const regular=photographedMovementIds.has(x.id)||entry?.motion;
  const band=bandMovementIds.has(x.id);
  const external=openExerciseMedia[x.id]?.end;
  const prefix=authored?entry.mediaSlug:band?'band-'+x.id:x.id+'-guide';
  const frames=authored||band||regular
    ?['start','end'].map(phase=>'photos/'+prefix+'-'+phase+'.webp')
    :external?['photos/'+x.id+'.webp','photos/'+x.id+'-end.webp']:null;
  const hold=entry?.isometric||photographedHoldIds.has(x.id);
  const credit=!authored&&!regular&&!band&&external
    ?'<a class="guide-source" href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener noreferrer">Fotografije izvedbe iz baze Free Exercise DB</a>':'';
  const videoLink=`<a href="${exerciseVideo(x.id)}" target="_blank" rel="noopener noreferrer">${videoIds[x.id]?'Video izvedbe':'Pronađi video izvedbe na YouTubeu'} ↗</a>`;
  let illustration;
  if(hold){
    illustration=photo+'<p class="muted">Položaj izdržaja</p>';
  }else if(frames){
    illustration=movementDemo(frames,name)+credit;
  }else{
    illustration=photo+`<p class="muted">Dostupne su pisane upute za izvedbu.<br>${videoLink}</p>`;
  }
  const guide=`<section class="exercise-guide"><h3>Tehnika izvođenja</h3><ol class="exercise-instructions">${detailedExerciseGuide(x.id).map(([label,description])=>`<li><strong>${label}</strong><p>${escapeHtml(description)}</p></li>`).join('')}</ol></section>`;
  const recent=data.history.filter(s=>s.sets.some(y=>y.id===x.id)).slice(0,3);
  const sheet=document.createElement('dialog');
  sheet.className='exercise-sheet';
  sheet.setAttribute('aria-labelledby','exercise-title');
  sheet.innerHTML=`<div class="sheet-top"><div class="eyebrow">${muscleNames[x.id]} · ${gear}</div><form method="dialog"><button class="quiet" aria-label="Zatvori detalje">Zatvori</button></form></div><div class="sheet-content"><h2 id="exercise-title">${name}</h2>${detailsMeta}${unavailable?`<p class="catalog-availability">${escapeHtml(unavailable)}</p>`:''}${illustration}${start?'<button class="primary" id="startFromExercise">Kreni od ove vježbe</button>':''}${browse?'':`<div class="sheet-stats"><span><strong>${x.rounds}</strong><small>Serije</small></span><span><strong>${x.setPlan?.some(set=>set.reps!==x.reps)?'Razl.':x.reps}</strong><small>${setQuantityLabel(x.id)}</small></span><span><strong>${x.setPlan?.some(set=>set.weight!==x.weight)?'Razl.':x.weight?formatNumber(x.weight):'—'}</strong><small>${x.weight?weightText(x.id):'Bez utega'}</small></span></div>${x.setPlan?`<details><summary>Pogledaj sve serije</summary><ol>${x.setPlan.map(set=>`<li>${set.reps} ${setUnit(x.id)}${set.weight?' · '+formatNumber(set.weight)+' '+weightText(x.id):''}</li>`).join('')}</ol></details>`:''}`}${guide}${hold||frames?`<p>${videoLink}</p>`:''}${x.tempo&&!browse?`<p><small>${escapeHtml(x.tempo)}</small></p>`:''}<details><summary>Zadnje sesije za ovu vježbu</summary>${recent.length?recent.map(s=>`<div class="line"><small>${dayTitle.format(new Date(dateKey(s.date)))}</small><p>${s.sets.filter(y=>y.id===x.id).map(y=>y.reps+' '+setUnit(x.id)+(y.weight?' × '+formatNumber(y.weight)+' kg':'')).join(' · ')}</p></div>`).join(''):'<p>Još nema zapisa za ovu vježbu.</p>'}</details></div>`;
  sheet.addEventListener('close',()=>sheet.remove(),{once:true});
  sheet.querySelector('.sheet-content').insertAdjacentHTML('beforeend',`<details class="exercise-preference">
    <summary>U budućim planovima <span></span></summary>
    <div class="group" role="group" aria-label="Preferencija za ovu vježbu">
      <button class="quiet" type="button" data-preference="favorite">Sviđa mi se</button>
      <button class="quiet" type="button" data-preference="less">Predlaži rjeđe</button>
      <button class="quiet" type="button" data-preference="">Bez preferencije</button>
    </div>
  </details>`);
  bindExercisePreference(sheet,x.id);
  document.body.append(sheet);
  sheet.querySelector('#startFromExercise')?.addEventListener('click',()=>{sheet.close();start();});
  wireMovementDemo(sheet);
  wireSheetMotion(sheet);
  sheet.showModal();
}
