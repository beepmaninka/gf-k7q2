'use strict';
// Drive sync preko tvoje Google Apps Script skripte.
// Povlači: zdravlje (Withings preko skripte), plan (Claude trener), jednokratni uvoz starih podataka.
// Šalje: dnevnik treninga, profil i katalog vježbi (da trener zna id-eve).
(()=>{
  const KEY='gymfit.sync';
  const conf=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null');}catch{return null;}};
  const setConf=c=>{try{c?localStorage.setItem(KEY,JSON.stringify(c)):localStorage.removeItem(KEY);}catch{}};
  let state={busy:false,last:null,error:''};

  function parseLink(text){
    const u=new URL(text.trim());
    if(!/^script\.google(usercontent)?\.com$/.test(u.hostname))throw Error('To nije adresa Google skripte.');
    const token=u.searchParams.get('token');
    if(!token)throw Error('Link mora završavati s ?token=…');
    u.search='';return {url:u.toString(),token};
  }

  async function get(c){
    const r=await fetch(c.url+'?parts=health,plan,seed&token='+encodeURIComponent(c.token),{redirect:'follow'});
    const j=await r.json();
    if(!j.ok)throw Error(j.error==='token'?'Token nije ispravan.':'Skripta je vratila grešku.');
    return j;
  }
  async function post(c,part,payload){
    const r=await fetch(c.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({token:c.token,part,data:payload})});
    const j=await r.json();if(!j.ok)throw Error('Spremanje na Drive nije uspjelo.');
  }

  function applyHealth(h){
    if(!h)return 0;
    data.measurements??=[];
    const byDay=new Map();
    for(const w of h.weight??[]){const d=String(w.date).slice(0,10);if(w.value>20)byDay.set(d,{...(byDay.get(d)??{}),kg:Math.round(w.value*100)/100});}
    for(const f of h.bodyFat??[]){const d=String(f.date).slice(0,10);let v=f.value;if(v>0&&v<1)v*=100;if(v>0&&v<75)byDay.set(d,{...(byDay.get(d)??{}),fat:Math.round(v*100)/100});}
    const keep=data.measurements.filter(m=>m.source!=='Apple Health'&&m.source!=='Withings');
    const fresh=[...byDay].filter(([,m])=>m.kg).map(([d,m])=>({date:Date.parse(d+'T12:00:00Z'),kg:m.kg,fat:m.fat??0,source:h.withingsAt?'Withings':'Apple Health'}));
    data.measurements=[...keep,...fresh].sort((a,b)=>new Date(b.date)-new Date(a.date));
    const days=new Map();
    for(const s of h.steps??[]){const d=String(s.date).slice(0,10);days.set(d,{...(days.get(d)??{date:d}),steps:Math.round(s.value)});}
    for(const s of h.restingHR??[]){const d=String(s.date).slice(0,10);days.set(d,{...(days.get(d)??{date:d}),rhr:Math.round(s.value)});}
    for(const s of h.activeEnergy??[]){const d=String(s.date).slice(0,10);days.set(d,{...(days.get(d)??{date:d}),kcal:Math.round(s.value)});}
    for(const s of h.totalEnergy??[]){const d=String(s.date).slice(0,10);days.set(d,{...(days.get(d)??{date:d}),total:Math.round(s.value)});}
    for(const s of h.distance??[]){const d=String(s.date).slice(0,10);days.set(d,{...(days.get(d)??{date:d}),m:Math.round(s.value)});}
    data.healthWorkouts=(h.workouts??[]).filter(w=>w&&w.date).sort((a,b)=>a.date<b.date?1:-1).slice(0,80);
    data.healthDays=[...days.values()].sort((a,b)=>a.date<b.date?1:-1).slice(0,60);
    return fresh.length;
  }

  function applyPlan(p){
    if(!p?.sessions?.length)return false;
    const program={...p};
    program.updated=p.updated??p.updatedAt??new Date().toISOString();
    if(data.coachProgram?.updated===program.updated)return false;
    program.sessions=program.sessions.filter(s=>s.date&&Array.isArray(s.exercises)&&s.exercises.every(x=>moves[x.id]));
    if(!program.sessions.length)return false;
    for(const s of program.sessions)validatePlan(s,true);
    program.source='Claude';
    data.lastScheduledCoachProgram=null;
    return scheduleCoachProgram(program);
  }

  function diaryPayload(){
    const c=coachContext();
    return {app:'GYMFIT',format:1,
      upute:'Dnevnik iz aplikacije GYMFIT. Plan spremi u gymfit-plan.json (oblik: '+planShape()+').',
      tjedan:coachWeekDates(),profil:c.profile,preferencije:c.preferencije,
      treninzi:data.history.slice(0,30).map(s=>({datum:dateKey(new Date(s.date)),trening:s.title,minuta:Math.round((s.seconds??0)/60),bilješka:s.note||undefined,
        serije:s.sets.map(x=>({id:x.id,vježba:moves[x.id]?.[0],kg:x.weight,pon:x.reps,osjećaj:x.effort,rir:x.rir}))})),
      kardio:(data.cardioHistory??[]).slice(0,20).map(k=>({datum:dateKey(new Date(k.date)),vrsta:k.type,minuta:Math.round(k.seconds/60),km:k.distance?Math.round(k.distance/10)/100:undefined})),
      mjerenja:(data.measurements??[]).slice(0,30).map(m=>({datum:dateKey(new Date(m.date)),kg:m.kg,masnoća:m.fat||undefined,izvor:m.source})),
      ciljKoraka:data.personalTargets?.steps??8500,
      trenutniPlan:data.coachProgram?{izrađen:data.coachProgram.updated,treninzi:data.coachProgram.sessions.map(s=>({datum:s.date,naziv:s.title}))}:null,
      katalog:c.catalog,zagrijavanje:'id 0–16',istezanje:'id 0–13'};
  }
  function planShape(){
    return '{"feedback":"2–3 rečenice","sessions":[{"date":"YYYY-MM-DD","title":"Naziv","exercises":[{"id":1,"weight":14,"reps":10,"rounds":3,"rest":90,"tempo":"2-0-1","coachTip":"kratko"}],"routines":{"warmup":{"cycles":1,"steps":[{"id":0,"seconds":60}]},"stretch":{"cycles":1,"steps":[{"id":1,"seconds":25}]}}}]}';
  }

  let pushTimer=null;
  function queuePush(){
    const c=conf();if(!c)return;
    clearTimeout(pushTimer);
    pushTimer=setTimeout(()=>post(c,'diary',diaryPayload()).then(()=>{state.last=new Date();badge();}).catch(e=>{state.error=e.message;badge();}),4000);
  }

  async function pull(){
    const c=conf();if(!c||state.busy)return;
    state.busy=true;state.error='';badge();
    try{
      const j=await get(c);
      let changed=false;
      if(j.seed?.data&&!data.seedImported&&!data.history.length){window.gymfitImport(j.seed.data);changed=true;}
      if(j.health?.data&&applyHealth(j.health.data)>=0)changed=true;
      if(j.plan?.data&&applyPlan(j.plan.data))changed=true;
      if(j.health?.updated)data.healthSyncedAt=j.health.updated;
      state.last=new Date();
      if(changed){save();render();}
      queuePush();
    }catch(e){state.error=e.message||'Sync nije uspio.';}
    finally{state.busy=false;badge();}
  }

  function badge(){
    const el=document.querySelector('.sync-badge');if(!el)return;
    const c=conf();
    el.dataset.state=!c?'off':state.busy?'busy':state.error?'error':'ok';
    el.textContent=!c?'Drive':state.busy?'Sync…':state.error?'Sync ✕':'Sync ✓';
    el.title=state.error||(state.last?'Zadnji sync '+state.last.toLocaleTimeString('hr-HR'):'');
  }
  function mountBadge(){
    const header=document.querySelector('header');
    if(!header||header.querySelector('.sync-badge'))return;
    const b=document.createElement('button');b.type='button';b.className='sync-badge';
    b.onclick=()=>conf()?pull():openSetup();
    header.querySelector('a')?.after(b);badge();
  }

  function openSetup(){
    const sheet=dialogFor('Poveži Google Drive',`<p class="muted">Zalijepi link svoje GYMFIT skripte (završava s ?token=…). Spremi se samo na ovom uređaju.</p>
      <label>Link skripte<input id="syncLink" type="url" autocomplete="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec?token=…"></label>
      <p id="syncErr" class="danger" role="status"></p><div class="group"><button id="syncSave" class="primary" type="button">Spoji</button>${conf()?'<button id="syncOff" class="quiet" type="button">Odspoji</button>':''}</div>`);
    sheet.querySelector('#syncSave').onclick=async()=>{
      const err=sheet.querySelector('#syncErr');
      try{const c=parseLink(sheet.querySelector('#syncLink').value);err.textContent='Provjeravam…';await get(c);setConf(c);sheet.closest('dialog')?.close?.();sheet.closest('dialog')?.remove?.();await pull();}
      catch(e){err.textContent=e.message==='Failed to fetch'?'Skripta nije dostupna. Provjeri da je objavljena za "Anyone".':e.message;}
    };
    sheet.querySelector('#syncOff')?.addEventListener('click',()=>{setConf(null);sheet.closest('dialog')?.close?.();badge();});
  }

  function healthCard(){
    if(tab!=='progress'||document.querySelector('.health-sync'))return;
    const days=(data.healthDays??[]).slice(0,7);
    const card=document.createElement('section');card.className='card health-sync';
    const last=(data.measurements??[]).find(m=>m.source==='Apple Health'||m.source==='Withings');
    card.innerHTML=`<div class="eyebrow">Withings</div><h2>Zadnjih 7 dana</h2>${!conf()?'<p class="muted">Spoji Google Drive (gumb Drive gore desno) da se mjerenja, koraci i puls povlače sami.</p>':
      !days.length&&!last?'<p class="muted">Još nema podataka s Withingsa. Sync ide svakih 6 sati.</p>':''}`+
      (last?`<p><strong>${formatNumber(last.kg)} kg</strong>${last.fat?' · '+formatNumber(last.fat)+' % masnoće':''} <small class="muted">· ${new Date(last.date).toLocaleDateString('hr-HR')}</small></p>`:'')+
      days.map(d=>`<div class="line"><strong>${new Date(d.date+'T12:00:00').toLocaleDateString('hr-HR',{weekday:'short',day:'numeric',month:'numeric'})}</strong> · ${d.steps!=null?d.steps.toLocaleString('hr-HR')+' koraka':'—'}${d.rhr?' · puls u mirovanju '+d.rhr:''}${d.kcal?' · '+d.kcal+' kcal':''}</div>`).join('')+
      (data.healthSyncedAt?`<small class="muted">Zadnji sync ${new Date(data.healthSyncedAt).toLocaleString('hr-HR',{dateStyle:'short',timeStyle:'short'})}</small>`:'');
    view.append(card);
  }

  window.gymfitCloud={queue:queuePush,push:queuePush,pull,openSetup};
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{mountBadge();healthCard();}catch{}return r;};
  mountBadge();
  pull();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pull();});
})();
