'use strict';
// Samostalna verzija: podaci na uređaju, sync preko Google Drivea (sync.js), offline preko service workera.
(()=>{
  // Jednokratni uvoz iz datoteke (gymfit-uvoz.json ili obični gymfit-backup)
  function applyImport(obj){
    const backup=obj.backup??obj;
    const added=restoreWorkoutBackup(backup);
    const profile=obj.profile;
    if(profile){
      Object.assign(data.profile,{singleMax:profile.singleDumbbellKg,max:profile.pairDumbbellKg,fixedPairKg:profile.fixedPairKg,bandsKg:profile.bandsKg});
      for(const k of ['goal','notes','bench','dumbbells','decathlonBandKit','preferredIntensity','advancedTechniques'])if(profile[k]!==undefined)data.profile[k]=profile[k];
      data.minutes=profile.targetMinutes??data.minutes;
      data.personalTargets={...data.personalTargets,weekly:profile.weeklySessions??4,fat:profile.targetBodyFat??17};
      data.exercisePreferences={...data.exercisePreferences,...Object.fromEntries((profile.preferredExercises??[]).map(id=>[id,'favorite']))};
    }
    if(obj.coach){obj.coach.source??='ChatGPT';data.coachProgram=obj.coach;data.lastScheduledCoachProgram=obj.coach.updated;}
    data.seedImported=true;save();render();return added;
  }
  function seedBanner(){
    if(data.seedImported||data.history.length||tab!=='plan'||data.active||document.querySelector('.seed-banner'))return;
    const card=document.createElement('section');
    card.className='card seed-banner';
    card.innerHTML='<div class="eyebrow">Dobrodošao natrag</div><h2>Prenesi podatke iz starog Gymfita</h2><p class="muted">Ako si datoteku gymfit-uvoz.json stavio u GYMFIT folder na Driveu, uvoz ide sam čim spojiš Drive. Inače je odaberi ovdje.</p><label class="primary seed-pick">Odaberi datoteku<input type="file" accept="application/json,.json" hidden></label><p role="status"></p>';
    const inp=card.querySelector('input'),st=card.querySelector('p[role=status]');
    inp.onchange=async()=>{
      const f=inp.files?.[0];if(!f)return;
      try{const n=applyImport(JSON.parse(await f.text()));st.textContent='Uvezeno stavki: '+n+'.';}
      catch(e){st.textContent='Datoteku nije moguće uvesti: '+e.message;}
    };
    view.prepend(card);
  }
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{seedBanner();}catch{}return r;};
  window.gymfitImport=applyImport;
  renderBuilder=function(){};
  seedBanner();
  if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{const up=()=>reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up();});setInterval(up,30*60*1000);}).catch(()=>{});
})();
