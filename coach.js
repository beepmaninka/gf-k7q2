'use strict';
// Claude trener: slaže tjedni program iz profila, kataloga i nedavnih treninga.
// Zamjenjuje ChatGPT sinkronizaciju (/api/coach) iz izvornog appa.
let coachBusy=false;
const bodyMeasurementSources=['Withings','Apple Health'];
function bodyMeasurementSyncMessage(){return '';}
function syncCoach(){return Promise.resolve({});}
function queueCoachSync(){}
function refreshConnectedDiary(){}
function coachExercisePreferences(){
  return moves.flatMap(([name],id)=>{
    const preference=data.exercisePreferences?.[id];
    return preference==='favorite'||preference==='less'?[{id,name,preference}]:[];
  });
}
function scheduleCoachProgram(program){
  if(!program?.updated||data.lastScheduledCoachProgram===program.updated)return false;
  const dated=(program.sessions??[]).filter(session=>session.date);
  if(!dated.length)return false;
  const plans=dated.map(session=>({day:session.date,plan:validatePlan(session,true)}));
  data.templateDates??={};
  for(const [day,id] of Object.entries(data.templateDates)){
    if(day>=dateKey()&&id==='coach-'+day)delete data.templateDates[day];
  }
  for(const {day,plan} of plans){
    const id='coach-'+day;
    saveTemplate(plan,id);
    data.templateDates[day]=id;
  }
  data.coachProgram=program;
  data.lastScheduledCoachProgram=program.updated;save();return true;
}
function coachWeekDates(){
  const today=new Date();today.setHours(12,0,0,0);
  return Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()+i);return dateKey(d);});
}
function coachContext(){
  const p=data.profile;
  const catalog=moves.flatMap(([name,gear],id)=>availableMove(id)?[id+' '+name+' ('+(muscleNames[id]??gear)+(timedExercise(id)?', sekunde':'')+')']:[]).join('; ');
  const history=data.history.slice(0,8).map(s=>({datum:dateKey(new Date(s.date)),trening:s.title,minuta:Math.round((s.seconds??0)/60),
    serije:s.sets.map(x=>[x.id,moves[x.id]?.[0],x.weight+' kg',x.reps,x.effort??'',x.rir??''].join(' | ')),bilješka:s.note||undefined}));
  return {catalog,history,profile:{cilj:p.goal,napomene:p.notes,intenzitet:p.preferredIntensity,tehnike:p.advancedTechniques,
    oprema:describeTrainingEquipment(p),parBučicaKg:p.max,jednaBučicaKg:p.singleMax,klupa:p.bench,
    minuta:data.minutes??45,tjedno:data.personalTargets?.weekly??4,ciljMasnoće:data.personalTargets?.fat},
    preferencije:coachExercisePreferences(),mjerenja:(data.measurements??[]).slice(0,6)};
}
function coachRequest(extra){
  const c=coachContext(),dates=coachWeekDates();
  return `Ti si osobni trener za kućni trening u aplikaciji GYMFIT. Odgovaraj na hrvatskom.
Sastavi program za sljedećih 7 dana (${dates[0]} do ${dates[6]}) s točno ${c.profile.tjedno} treninga snage, svaki oko ${c.profile.minuta} minuta uključujući zagrijavanje i istezanje. Rasporedi dane oporavka između treninga.
Profil: ${JSON.stringify(c.profile)}
Preferencije vježbi: ${JSON.stringify(c.preferencije)}
Zadnji treninzi (id | vježba | kg | ponavljanja | osjećaj | RIR): ${JSON.stringify(c.history)}
Mjerenja: ${JSON.stringify(c.mjerenja)}
Katalog (koristi SAMO ove id-eve): ${c.catalog}
Zagrijavanje id-evi 0–16, istezanje id-evi 0–13.
Pravila: progresija na temelju zadnjih rezultata (ako je RIR bio visok i sve serije odrađene, dodaj ponavljanje ili mali korak težine; ako je bilo teško, zadrži). Poštuj napomene o ozljedama i bolovima bez iznimke. Težine ne smiju prelaziti dostupnu opremu. Za vježbe bez utega i trake weight je 0. Za vremenske vježbe reps su sekunde.
${extra?'Dodatna želja: '+extra+'\n':''}Vrati SAMO valjani JSON: {"feedback":"2–3 rečenice o fokusu tjedna i progresiji","sessions":[{"date":"YYYY-MM-DD","title":"Naziv","exercises":[{"id":1,"weight":14,"reps":10,"rounds":3,"rest":90,"tempo":"2-0-1","coachTip":"kratki tehnički cilj"}],"routines":{"warmup":{"cycles":1,"steps":[{"id":0,"seconds":60}]},"stretch":{"cycles":1,"steps":[{"id":1,"seconds":25}]}}}]}`;
}
function renderCoach(){
  const panel=document.createElement('section');
  panel.className='card coach-panel';
  const program=data.coachProgram;
  panel.innerHTML=`<div class="coach-head"><div><div class="eyebrow">Claude trener</div><h2>Tvoj tjedni plan</h2></div><span class="coach-mark" aria-hidden="true">AI</span></div>
  <div id="coachInbox"></div>
  <p class="muted coach-intro">Otvori svoj GYMFIT trener projekt u Claudeu i napiši npr. „složi sljedeći tjedan“. Trener vidi tvoje treninge i mjerenja s Drivea, a plan se ovdje pojavi sam.</p>
  <div class="group"><button id="coachSync" class="primary" type="button">Povuci novi plan</button></div>
  <details class="coach-manual"><summary>Ručno (bez Drivea)</summary>
  <label class="coach-extra">Želja za ovaj tjedan (opcionalno)<input id="coachExtra" maxlength="200" placeholder="npr. više ramena, kraći treninzi"></label>
  <div class="group"><button id="coachCopy" class="quiet" type="button">Kopiraj podatke za trenera</button></div>
  <label class="coach-extra">Plan od trenera<textarea id="coachPaste" rows="4" placeholder="Zalijepi JSON plana iz Claudea"></textarea></label>
  <div class="group"><button id="coachImport" class="quiet" type="button">Uvezi plan</button></div></details>
  <p id="gymfitCoachStatus" aria-live="polite"></p>`;
  view.append(panel);
  const status=panel.querySelector('#gymfitCoachStatus');
  const inbox=panel.querySelector('#coachInbox');
  if(program){
    if(program.feedback){const p=document.createElement('p');p.className='coach-feedback';p.textContent=program.feedback;inbox.append(p);}
    const list=document.createElement('div');list.className='coach-sessions';
    for(const session of program.sessions){
      const button=document.createElement('button');
      button.type='button';button.className='coach-session';
      const day=document.createElement('small');day.textContent=session.date?dayTitle.format(new Date(session.date)):'Plan';
      const title=document.createElement('strong');title.textContent=session.title;
      const meta=document.createElement('span');meta.textContent=session.exercises.length+' vježbi';
      button.append(day,title,meta);
      button.onclick=()=>{try{data.custom=validatePlan(session);manualSelection=true;save();render();document.querySelector('.landing')?.scrollIntoView();}catch(error){status.textContent=error.message;}};
      list.append(button);
    }
    inbox.append(list);
    const src=document.createElement('small');src.className='muted';
    src.textContent=(program.source==='Claude'?'Složio Claude':'Preneseno iz starog appa')+' · '+new Date(program.updated).toLocaleDateString('hr-HR');
    inbox.append(src);
  }
  panel.querySelector('#coachSync').onclick=async()=>{status.textContent='Provjeravam Drive…';if(!window.gymfitCloud?.pull)return;if(!localStorage.getItem('gymfit.sync')){status.textContent='';window.gymfitCloud.openSetup();return;}const before=data.coachProgram?.updated;await window.gymfitCloud.pull();if(status.isConnected)status.textContent=data.coachProgram?.updated!==before?'Novi plan je stigao.':'Nema novog plana. Zamoli trenera u Claudeu da ga spremi u Drive.';};
  panel.querySelector('#coachCopy').onclick=async()=>{
    const text=coachRequest(panel.querySelector('#coachExtra').value.trim()).replace('Vrati SAMO valjani JSON:','Prvo mi ukratko predloži plan da ga možemo prilagoditi. Kad napišem „pošalji u Gymfit“, vrati konačni plan kao JSON u jednom code bloku, točno ovog oblika:');
    try{await navigator.clipboard.writeText(text);status.textContent='Kopirano. Zalijepi u Claude trener projekt.';}
    catch{const t=panel.querySelector('#coachPaste');t.value=text;t.select();status.textContent='Označeno ispod, kopiraj ručno pa obriši polje.';}
  };
  panel.querySelector('#coachImport').onclick=()=>{
    try{
      const raw=panel.querySelector('#coachPaste').value,m=raw.match(/\{[\s\S]*\}/);
      if(!m)throw Error('Zalijepi cijeli JSON koji ti je trener dao.');
      let program;try{program=JSON.parse(m[0]);}catch{throw Error('JSON nije cijel. Kopiraj cijeli code blok iz Claudea.');}
      if(!Array.isArray(program?.sessions)||!program.sessions.length)throw Error('U planu nema treninga.');
      program.sessions=program.sessions.filter(s=>s.date&&Array.isArray(s.exercises)&&s.exercises.every(x=>moves[x.id]));
      if(!program.sessions.length)throw Error('Treninzi koriste vježbe koje nisu u katalogu.');
      for(const s of program.sessions)validatePlan(s,true);
      program.updated=new Date().toISOString();program.source='Claude';
      data.lastScheduledCoachProgram=null;scheduleCoachProgram(program);render();
    }catch(error){status.textContent=error.message;}
  };
}
