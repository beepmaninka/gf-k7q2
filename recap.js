'use strict';
let recapEntry;
function energyEstimate(seconds,type){
  if(!Number.isFinite(seconds)||seconds<1)return null;
  const measurement=data.measurements?.find(x=>Number.isFinite(x.kg)&&x.kg>0);
  const kg=measurement?.kg??82;
  const met={strength:3.5,walk:3.8,bike:4.3,hiit:6}[type];
  return {kcal:Math.round((met-1)*3.5*kg/200*(seconds/60)),kg,measured:!!measurement};
}
function strengthStats(sets){
  const counted=sets.filter(set=>!timedExercise(set.id));
  const sums=counted.reduce((totals,set)=>{
    const sides=exerciseUsesSides(set.id)?2:1;
    const dumbbellCount=exerciseLoad(set.id)==='pair'?2:1;
    for(const phase of actualSetPhases(set)){
      totals.reps+=phase.reps*sides;
      totals.volume+=phase.reps*phase.weight*dumbbellCount*sides;
    }
    return totals;
  },{reps:0,volume:0});
  return {count:sets.filter(set=>!set.drop).length,...sums};
}
function sessionMuscles(sets){
  const counts=new Map();
  for(const set of sets){
    const name=muscleNames[set.id];
    if(name&&!set.drop)counts.set(name,(counts.get(name)??0)+1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]);
}
function strengthComparison(session){
  const earlier=data.history.slice(data.history.indexOf(session)+1);
  const signature=s=>[...new Set(s.sets.map(x=>x.id))].sort().join(',');
  const prior=earlier.find(x=>x.title===session.title&&signature(x)===signature(session));
  const records=[];
  for(const id of new Set(session.sets.map(x=>x.id))){
    const previous=earlier.flatMap(s=>s.sets).filter(x=>x.id===id);
    if(!previous.length)continue;
    const current=session.sets.filter(x=>x.id===id);
    const maxWeight=Math.max(...current.map(x=>x.weight));
    const previousWeight=Math.max(...previous.map(x=>x.weight));
    if(maxWeight>previousWeight){
      records.push([moves[id][0],formatNumber(maxWeight)+' kg · najveća kilaža']);
      continue;
    }
    const best=current.reduce((best,set)=>{
      const comparable=previous.filter(x=>x.weight===set.weight);
      if(!comparable.length)return best;
      const gain=set.reps-Math.max(...comparable.map(x=>x.reps));
      return gain>(best?.gain??0)?{...set,gain}:best;
    },null);
    if(best)records.push([moves[id][0],best.reps+' '+setUnit(id)+' '+(best.weight?'pri '+formatNumber(best.weight)+' kg ':'')+'· +'+best.gain+' '+setUnit(id)]);
  }
  return {prior,records};
}
function nextWorkoutInsight(entry){
  const prior=data.history.slice(data.history.indexOf(entry)+1);
  const candidates=[...new Set(entry.sets.map(set=>set.id))].flatMap(id=>{
    const earlier=prior.find(session=>session.sets.some(set=>set.id===id))?.sets.filter(set=>set.id===id);
    if(!earlier?.length)return [];
    return entry.sets.filter(set=>set.id===id).flatMap(set=>{
      const comparable=earlier.filter(old=>old.weight===set.weight);
      const gain=comparable.length?set.reps-Math.max(...comparable.map(old=>old.reps)):0;
      return gain>0?[{...set,gain}]:[];
    });
  }).sort((a,b)=>b.gain-a.gain);
  const best=candidates[0];
  if(!best)return '<p class="muted">Za sljedeću usporedbu ponovi barem jednu vježbu s istim opterećenjem.</p>';
  const label=moves[best.id][0];
  const context=best.weight?' pri '+formatNumber(best.weight)+' '+weightText(best.id):' bez utega';
  if(timedExercise(best.id))return `<p><strong>${escapeHtml(label)} · +${best.gain} s${context}</strong></p><p class="muted">Ponovi trajanje uz jednako stabilan položaj.</p>`;
  const next=best.rir>=2||best.rir==null&&best.effort==='Lagano'
    ?'Ako je forma ostala stabilna, idući put ciljaj još jedno ponavljanje pri istom opterećenju.'
    :'Idući put ponovi opterećenje i zabilježi koliko ti je ponavljanja ostalo u rezervi.';
  return `<p><strong>${escapeHtml(label)} · +${best.gain} pon.${context}</strong></p><p class="muted">${next}</p>`;
}
function formatNumber(n){return n.toLocaleString('hr-HR',{maximumFractionDigits:2});}
function metric(value,label){return `<div class="recap-metric"><strong>${value}</strong><small>${label}</small></div>`;}
function compareBar(label,value,previous,unit=''){
  const max=Math.max(1,value,previous);
  const diff=Number((value-previous).toFixed(2));
  return `<div class="compare-line"><div class="row"><strong>${label}</strong><small>${diff>0?'+':''}${formatNumber(diff)}${unit}</small></div><div class="compare-bar"><i style="width:${100*value/max}%"></i><span>Ova sesija · ${formatNumber(value)}${unit}</span></div><div class="compare-bar previous"><i style="width:${100*previous/max}%"></i><span>Prethodno · ${formatNumber(previous)}${unit}</span></div></div>`;
}
function openRecap(entry,type,back='history'){
  recapEntry={entry,type,back};tab='recap';render();window.scrollTo(0,0);
}
function renderRecap(){
  const {entry,type,back}=recapEntry;
  const strength=type==='strength';
  const energy=entry.energy;
  const title=strength?entry.title:cardioNames[type];
  const stats=strength?strengthStats(entry.sets):null;
  const {prior,records}=strength?strengthComparison(entry):{
    prior:(data.cardioHistory??[]).slice(data.cardioHistory.indexOf(entry)+1).find(s=>s.type===type),records:[]
  };
  let comparison='';
  if(prior&&strength){
    const previous=strengthStats(prior.sets);
    comparison=compareBar('Serije',stats.count,previous.count)+compareBar('Ponavljanja',stats.reps,previous.reps);
    if(stats.volume||previous.volume)comparison+=compareBar('Volumen s bučicama',stats.volume,previous.volume,' kg');
  }else if(prior){
    comparison=compareBar('Trajanje',Math.round(entry.seconds/6)/10,Math.round(prior.seconds/6)/10,' min');
    if(entry.distance>0&&prior.distance>0)comparison+=compareBar('GPS udaljenost',Math.round(entry.distance/10)/100,Math.round(prior.distance/10)/100,' km');
  }
  const date=value=>new Date(value).toLocaleDateString('hr-HR',{timeZone:'Europe/Zagreb'});
  view.innerHTML=`<section class="hero recap-hero"><div class="eyebrow">Sažetak treninga · ${date(entry.date)}</div><h1>${escapeHtml(title)}<span>.</span></h1><div class="recap-grid">${metric(Number.isFinite(entry.seconds)?clock(entry.seconds):'—','Trajanje')}${strength&&entry.plannedMinutes?metric(entry.plannedMinutes+' min','Planirano'):''}${metric(energy?'≈ '+formatNumber(energy.kcal):'—','Aktivne kcal')}${strength?metric(stats.count,'Serije')+metric(stats.reps,'Ponavljanja'):entry.distance>0?metric(formatNumber(entry.distance/1000),'Kilometara'):''}</div></section>
  ${energy?`<p class="muted recap-note">Procjena aktivnih kalorija prema vrsti aktivnosti, trajanju i ${energy.measured?'zadnjem unosu težine':'početnoj težini'} od ${formatNumber(energy.kg)} kg.</p>`:'<p class="muted recap-note">Procjena kalorija nije zabilježena za ovu sesiju.</p>'}
  <article class="card"><h2>Usporedba sa zadnjom sesijom</h2>${prior?`<small>${date(prior.date)} · ${strength?'Isti naziv i iste odrađene vježbe':'Ista aktivnost'}</small>${comparison}`:'<p class="muted">Ovo je početna vrijednost za ovu kombinaciju vježbi ili vrstu aktivnosti.</p>'}</article>
  ${strength&&entry.sets.some(set=>set.tipDone)?`<article class="card"><h2>Ostvareni ciljevi tehnike</h2>${entry.sets.filter(set=>set.tipDone).map(set=>`<p><strong>${escapeHtml(moves[set.id][0])}</strong><br>${escapeHtml(set.coachTip??'')}</p>`).join('')}</article>`:''}
  ${strength&&entry.timingVersion===1?`<article class="card"><h2>Raspodjela vremena</h2><p>Pauze na tajmeru · ${clock(entry.restSeconds??0)}</p><p>Mjerene promjene opreme · ${clock(entry.setupSeconds??0)}</p><p>Vježbanje i ostali prijelazi · ${clock(Math.max(0,(entry.seconds??0)-(entry.restSeconds??0)-(entry.setupSeconds??0)))}</p></article>`:''}
  ${strength?renderRoutineHistory(entry.routineLog):''}
  ${strength&&entry.sets.length?`<article class="card"><h2>Trenirane mišićne skupine</h2><p class="muted">Radne serije prema glavnom mišiću svake vježbe.</p>${sessionMuscles(entry.sets).map(([name,count])=>`<div class="line row"><strong>${escapeHtml(name)}</strong><small>${count} ser.</small></div>`).join('')}</article>`:''}
  ${strength&&entry.sets.length?`<article class="card next-workout-insight"><h2>Za idući trening</h2>${nextWorkoutInsight(entry)}</article>`:''}
  ${records.length?`<article class="card"><div class="eyebrow">Osobni rekordi</div>${records.map(([name,result])=>`<div class="line"><strong>${name}</strong><br><small>${result}</small></div>`).join('')}</article>`:''}
  ${strength?`<article class="card"><h2>Odrađene vježbe</h2>${[...new Set(entry.sets.map(x=>x.id))].map(id=>{const sets=entry.sets.filter(x=>x.id===id);return `<div class="line"><strong>${moves[id][0]}</strong><br><small>${sets.map(loggedSetSummary).join(' · ')}${exerciseUsesSides(id)?' po strani':''}</small>${sets.some(set=>set.phases||set.kind==='technical-failure')?`<details class="session-options"><summary>Rezultati po fazama</summary><ol>${sets.filter(set=>set.phases||set.kind==='technical-failure').map(set=>`<li><strong>Serija ${set.round??sets.indexOf(set)+1}</strong><ul>${actualSetPhases(set).map(phase=>`<li>${phaseSummary(id,phase)} · ${escapeHtml(phase.effort??'')}${phase.rir!=null?' · RIR '+phase.rir:''}${phase.target==='technical-failure'?' · do otkaza':''}</li>`).join('')}</ul></li>`).join('')}</ol></details>`:''}</div>`;}).join('')}${entry.note?`<p>${escapeHtml(entry.note)}</p>`:''}</article>`:''}
  <p><button id="closeRecap" class="primary">${back==='cardio'?'Natrag na kardio':back==='plan'?'Natrag na plan':'Otvori dnevnik'}</button></p>`;
  document.querySelector('#closeRecap').onclick=()=>{tab=back;render();window.scrollTo(0,0);};
}
