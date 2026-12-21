'use strict';
// GYMFIT Pro sloj: spremnost za danas, put do cilja masnoće (Withings), aktivnost, kontinuitet i animacije.
// Sve se računa lokalno iz data.history, data.measurements i data.healthDays (Withings preko Drive synca).
(()=>{
  const DAY=864e5;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const fmt1=n=>n.toLocaleString('hr-HR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const fmt0=n=>Math.round(n).toLocaleString('hr-HR');
  const signed=(n,f=fmt1)=>{const t=f(Math.abs(n));return (/^0([,.]0+)?$/.test(t)?'±':n>0?'+':'−')+t;};
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const node=html=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
  const fatGoal=()=>Number(data.personalTargets?.fat)||17;
  const weeklyGoal=()=>Number(data.personalTargets?.weekly)||4;
  const real=()=>data.history.filter(s=>s.sets?.length);

  // ---------- Podaci: izglađeni niz mjerenja ----------
  function dailySeries(field){
    const byDay=new Map();
    for(const m of data.measurements??[]){
      const v=Number(m[field]);if(!(v>0))continue;
      const k=dateKey(m.date);if(!byDay.has(k))byDay.set(k,v); // measurements su sortirani od najnovijeg, prvo mjerenje dana = zadnje
    }
    return [...byDay].map(([d,v])=>({t:Date.parse(d+'T12:00:00Z'),d,v})).sort((a,b)=>a.t-b.t);
  }
  // Eksponencijalno izglađivanje po vremenu (poluživot ~7 dana), da dnevne oscilacije vode ne vuku trend.
  function smooth(series,halfLife=7){
    let prev=null;
    return series.map(p=>{
      if(!prev){prev={...p,s:p.v};return prev;}
      const a=1-Math.pow(.5,(p.t-prev.t)/DAY/halfLife);
      prev={...p,s:prev.s+a*(p.v-prev.s)};return prev;
    });
  }
  function slopePerWeek(points){ // linearna regresija na izglađenim vrijednostima
    if(points.length<4)return null;
    const t0=points[0].t,xs=points.map(p=>(p.t-t0)/DAY),ys=points.map(p=>p.s);
    const mx=xs.reduce((a,b)=>a+b)/xs.length,my=ys.reduce((a,b)=>a+b)/ys.length;
    let num=0,den=0;xs.forEach((x,i)=>{num+=(x-mx)*(ys[i]-my);den+=(x-mx)**2;});
    return den?num/den*7:null;
  }
  const valueAt=(series,t)=>{let best=null;for(const p of series)if(p.t<=t)best=p;return best;};

  // ---------- Spremnost za danas ----------
  function todayPlanIds(){
    try{
      const week=currentWeek(),choice=planForCalendarDay(week,manualSelection);
      const list=choice.custom?.exercises??(choice.selection==null?[]:trainingPlan(choice.selection));
      return list.map(x=>x.id);
    }catch{return [];}
  }
  function readiness(){
    const now=Date.now(),factors=[];
    let score=72;
    const sessions=real();
    const last=sessions[0];
    const daysSince=last?Math.floor((now-new Date(last.date))/DAY):null;
    if(daysSince===0){score-=14;factors.push(['Odmor','Već si trenirao danas','bad']);}
    else if(daysSince===1){score+=2;factors.push(['Odmor','1 dan od zadnjeg treninga','mid']);}
    else if(daysSince!=null&&daysSince<=4){score+=10;factors.push(['Odmor',daysSince+' dana odmora','good']);}
    else if(daysSince!=null){score+=4;factors.push(['Odmor',daysSince+' dana pauze, vrijeme je','mid']);}

    // oporavak mišića koje današnji plan gađa
    const ids=todayPlanIds();
    const target=new Set(ids.map(id=>muscleNames[id]).filter(Boolean));
    let load=0;const sore=new Map();
    for(const s of sessions){
      const h=(now-new Date(s.date))/36e5;if(h>72)break;
      const w=h<24?1:h<48?.6:.25;
      for(const set of s.sets){const m=muscleNames[set.id];if(!set.drop&&target.has(m)){load+=w;sore.set(m,(sore.get(m)??0)+w);}}
    }
    if(target.size){
      const pen=Math.min(26,Math.round(load*2.2));
      score-=pen;
      const worst=[...sore].sort((a,b)=>b[1]-a[1])[0];
      factors.push(['Mišići',pen>=12&&worst?worst[0]+' još nisu odmorni':pen>4?'Djelomično oporavljeni':'Svježi za današnji plan',pen>=12?'bad':pen>4?'mid':'good']);
    }

    // puls s vage prema osobnom prosjeku 28 dana
    const hd=(data.healthDays??[]).filter(d=>d.rhr>30);
    const recent=hd.find(d=>Date.parse(d.date)>=now-3*DAY);
    const base=hd.filter(d=>Date.parse(d.date)<now-3*DAY&&Date.parse(d.date)>=now-31*DAY).map(d=>d.rhr).sort((a,b)=>a-b);
    if(recent&&base.length>=4){
      const med=base[Math.floor(base.length/2)],diff=recent.rhr-med;
      score-=Math.max(-8,Math.min(16,Math.round(diff*2.5)));
      factors.push(['Puls',recent.rhr+' bpm ('+(diff>0?'+':'')+diff+' od prosjeka)',diff>=5?'bad':diff>=3?'mid':'good']);
    }

    // jučerašnji koraci
    const y=dateKey(now-DAY),yd=(data.healthDays??[]).find(d=>d.date===y);
    if(yd?.steps!=null){
      if(yd.steps>16000){score-=5;factors.push(['Koraci jučer',fmt0(yd.steps)+', puno hodanja','mid']);}
      else factors.push(['Koraci jučer',fmt0(yd.steps)+' / '+fmt0(STEP_GOAL()),yd.steps>=STEP_GOAL()?'good':yd.steps>=STEP_GOAL()*.7?'mid':'bad']);
    }

    // tjedni cilj: koliko treninga još treba i koliko dana je ostalo
    const week=currentWeek();
    const monday=shiftDate(week.today,-((new Date(week.today+'T12:00:00Z').getUTCDay()+6)%7));
    const doneWeek=new Set(sessions.filter(s=>dateKey(s.date)>=monday).map(s=>dateKey(s.date))).size;
    const left=Math.max(0,weeklyGoal()-doneWeek);
    const daysLeft=7-((new Date(week.today+'T12:00:00Z').getUTCDay()+6)%7);
    score=Math.max(15,Math.min(98,Math.round(score)));
    let verdict,tone;
    if(score>=75){verdict='Spreman za puni trening';tone='good';}
    else if(score>=55){verdict='Normalan trening, slušaj tijelo';tone='mid';}
    else{verdict='Danas lakše: manje serija, ista tehnika';tone='bad';}
    const urgency=left&&left>=daysLeft?'Za cilj od '+weeklyGoal()+' tjedno ne smiješ preskočiti nijedan dan.':
      left?'Još '+left+' '+(left===1?'trening':'treninga')+' do tjednog cilja, '+daysLeft+' '+(daysLeft===1?'dan':'dana')+' na raspolaganju.':'Tjedni cilj je ispunjen. Sve dalje je bonus.';
    return {score,verdict,tone,factors,urgency,hasPlan:ids.length>0};
  }
  function ring(value,max,cls=''){
    const r=42,c=2*Math.PI*r,p=Math.max(0,Math.min(1,value/max));
    return `<svg class="pro-ring ${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="pro-ring-track"/><circle cx="50" cy="50" r="${r}" class="pro-ring-fill" stroke-dasharray="${c}" stroke-dashoffset="${c}" data-offset="${c*(1-p)}" transform="rotate(-90 50 50)"/></svg>`;
  }
  function coachToday(){
    const today=dateKey();
    const s=data.coachProgram?.sessions?.find(x=>x.date===today);
    if(!s)return '';
    const tip=s.exercises?.find(x=>x.coachTip)?.coachTip;
    return `<div class="pro-coach-note"><span class="pro-chip">Trener</span><p><strong>${esc(s.title||'Današnji trening')}</strong>${tip?' · '+esc(tip):''}</p></div>`;
  }
  function todayCard(){
    if(tab!=='plan'||view.querySelector('.pro-today'))return;
    if(data.active&&!data.active.ended&&!sessionMinimized)return;
    const anchor=view.querySelector('.gf-week')??view.querySelector('.landing');if(!anchor)return;
    const r=readiness();
    const card=node(`<section class="card pro-today" data-tone="${r.tone}">
      <div class="pro-today-top">
        <div class="pro-ring-wrap">${ring(r.score,100,'tone-'+r.tone)}<div class="pro-ring-label"><strong data-countup="${r.score}">0</strong><small>spremnost</small></div></div>
        <div class="pro-today-text"><div class="eyebrow">Danas</div><h2>${esc(r.verdict)}</h2><p class="muted">${esc(r.urgency)}</p></div>
      </div>
      <div class="pro-factors">${r.factors.map(([k,v,t])=>`<div class="pro-factor" data-tone="${t}"><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div>
      ${coachToday()}
      ${r.tone==='bad'&&r.hasPlan&&data.easyDay!==dateKey()?'<button class="quiet pro-easy" type="button">Prebaci na lakši trening</button>':''}
      <small class="pro-foot">Procjena iz oporavka mišića, odmora, pulsa i koraka s Withingsa.</small>
    </section>`);
    card.querySelector('.pro-easy')?.addEventListener('click',()=>{data.easyDay=dateKey();save();render();});
    anchor.after(card);
  }

  // ---------- Tijelo: put do cilja ----------
  function chartSvg(series,{goal,unit,w=320,h=130}){
    if(series.length<2)return '<p class="muted">Premalo mjerenja za graf.</p>';
    const vals=series.flatMap(p=>[p.v,p.s]).concat(goal!=null?[goal]:[]);
    let lo=Math.min(...vals),hi=Math.max(...vals);const pad=(hi-lo)*.12||1;lo-=pad;hi+=pad;
    const t0=series[0].t,t1=series.at(-1).t||t0+1;
    const X=t=>8+(w-16)*((t-t0)/Math.max(1,t1-t0)),Y=v=>8+(h-26)*(1-(v-lo)/(hi-lo));
    const line=series.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+' '+Y(p.s).toFixed(1)).join(' ');
    const area=line+` L${X(t1).toFixed(1)} ${h-18} L${X(t0).toFixed(1)} ${h-18} Z`;
    const dots=series.map(p=>`<circle cx="${X(p.t).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="1.6"/>`).join('');
    const g=goal!=null?`<line x1="8" x2="${w-8}" y1="${Y(goal)}" y2="${Y(goal)}" class="pro-goal-line"/><text x="${w-10}" y="${Y(goal)-5}" text-anchor="end" class="pro-goal-text">cilj ${fmt1(goal)} ${unit}</text>`:'';
    const lab=t=>new Date(t).toLocaleDateString('hr-HR',{day:'numeric',month:'numeric'});
    const last=series.at(-1);
    const pts=series.map(p=>[+X(p.t).toFixed(1),+Y(p.s).toFixed(1),`${fmt1(p.s)} ${unit}`,new Date(p.t).toLocaleDateString('hr-HR',{day:'numeric',month:'numeric',year:'2-digit'})]);
    return `<svg class="pro-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Trend ${unit}" data-pts='${JSON.stringify(pts).replace(/'/g,'&#39;')}'>
      <defs><linearGradient id="proFade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
      ${g}<path d="${area}" class="pro-area"/><g class="pro-dots">${dots}</g><path d="${line}" class="pro-line" pathLength="1"/>
      <circle cx="${X(last.t)}" cy="${Y(last.s)}" r="4.5" class="pro-last"/>
      <text x="8" y="${h-3}" class="pro-axis">${lab(t0)}</text><text x="${w-8}" y="${h-3}" text-anchor="end" class="pro-axis">${lab(t1)}</text></svg>`;
  }
  let bodyMetric='fat',bodyRange=90;
  function bodyCard(){
    if(tab!=='progress'||view.querySelector('.pro-body'))return;
    const hero=view.querySelector('.hero');if(!hero)return;
    const fatS=smooth(dailySeries('fat')),kgS=smooth(dailySeries('kg'));
    if(!kgS.length)return;
    const goal=fatGoal(),now=Date.now();
    const leanS=smooth(dailySeries('kg').map(p=>{const f=valueAt(dailySeries('fat'),p.t);return f&&p.t-f.t<2*DAY?{...p,v:p.v*(1-f.v/100)}:null;}).filter(Boolean));
    const fatNow=fatS.at(-1),kgNow=kgS.at(-1);
    const since=now-bodyRange*DAY;
    const pick={fat:[fatS,'%',goal],kg:[kgS,'kg',null],lean:[leanS,'kg',null]}[bodyMetric];
    const shown=pick[0].filter(p=>p.t>=since);
    // trend i prognoza
    const window56=fatS.filter(p=>p.t>=now-56*DAY);
    const slope=slopePerWeek(window56);
    let eta='';
    if(fatNow&&slope!=null){
      const gap=fatNow.s-goal;
      if(gap<=0)eta=`<p class="pro-eta good"><strong>Cilj dostignut.</strong> Drži trend i prebaci fokus na snagu.</p>`;
      else if(slope<-.04){const weeks=gap/-slope,date=new Date(now+weeks*7*DAY);eta=`<p class="pro-eta good">Ovim tempom (${signed(slope,n=>n.toLocaleString('hr-HR',{maximumFractionDigits:2}))} pp/tj.) do ${fmt1(goal)} % oko <strong>${date.toLocaleDateString('hr-HR',{month:'long',year:'numeric'})}</strong>.</p>`;}
      else{const need=gap/16;eta=`<p class="pro-eta bad">Trend zadnjih 8 tjedana: ${signed(slope,n=>n.toLocaleString('hr-HR',{maximumFractionDigits:2}))} pp/tj. Za ${fmt1(goal)} % za 4 mjeseca treba oko <strong>−${need.toLocaleString('hr-HR',{maximumFractionDigits:2})} pp tjedno</strong>, uz blagi kalorijski deficit i 4 treninga.</p>`;}
    }
    // promjena mase masti i nemasne mase u 28 dana
    const ago=now-28*DAY;
    const fm=(kg,f)=>kg&&f?kg.s*f.s/100:null;
    const fmNow=fm(kgNow,fatNow),fmThen=fm(valueAt(kgS,ago),valueAt(fatS,ago));
    const lmNow=leanS.at(-1)?.s,lmThen=valueAt(leanS,ago)?.s;
    const deltas=[];
    if(fmNow!=null&&fmThen!=null)deltas.push(['Masno tkivo',signed(fmNow-fmThen)+' kg',fmNow-fmThen<=0?'good':'bad']);
    if(lmNow!=null&&lmThen!=null)deltas.push(['Nemasna masa',signed(lmNow-lmThen)+' kg',lmNow-lmThen>=-.2?'good':'bad']);
    const kgThen=valueAt(kgS,ago);if(kgThen)deltas.push(['Težina',signed(kgNow.s-kgThen.s)+' kg','mid']);
    // napredak prema cilju od najvišeg izmjerenog u 12 mjeseci
    const peak=Math.max(...fatS.filter(p=>p.t>=now-365*DAY).map(p=>p.s),fatNow?.s??0);
    const done=fatNow&&peak>goal?Math.max(0,Math.min(1,(peak-fatNow.s)/(peak-goal))):0;
    const card=node(`<section class="card pro-body">
      <div class="pro-body-head">
        <div><div class="eyebrow">Put do ${fmt1(goal)} %</div>
          <div class="pro-big"><strong data-countup="${fatNow?fatNow.s.toFixed(1):''}" data-decimals="1">${fatNow?fmt1(fatNow.s):'—'}</strong><span>% masnoće</span></div>
          <p class="muted">${fatNow?'Još '+fmt1(Math.max(0,fatNow.s-goal))+' pp do cilja · '+fmt1(kgNow.s)+' kg':'Withings još nije poslao masnoću.'}</p></div>
        <div class="pro-ring-wrap small" title="Koliko si prešao od najvišeg postotka u zadnjih 12 mjeseci do cilja">${ring(done,1,'tone-good')}<div class="pro-ring-label"><strong data-countup="${Math.round(done*100)}">0</strong><small>% puta</small></div></div>
      </div>
      ${eta}
      ${deltas.length?`<div class="pro-factors">${deltas.map(([k,v,t])=>`<div class="pro-factor" data-tone="${t}"><small>${k} · 28 d</small><span>${v}</span></div>`).join('')}</div>`:''}
      <div class="pro-seg" role="tablist" aria-label="Mjerenje">${[['fat','Masnoća'],['kg','Težina'],['lean','Nemasna']].map(([k,l])=>`<button type="button" role="tab" data-metric="${k}" aria-selected="${k===bodyMetric}">${l}</button>`).join('')}</div>
      ${chartSvg(shown,{goal:pick[2],unit:pick[1]})}
      <div class="pro-seg small" aria-label="Razdoblje">${[30,90,180,365].map(n=>`<button type="button" data-range="${n}" aria-selected="${n===bodyRange}">${n===365?'1 god':n+' d'}</button>`).join('')}</div>
      <small class="pro-foot">Linija je izglađeni trend (dnevne oscilacije vode su točkice). Izvor: Withings vaga.</small>
    </section>`);
    card.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{bodyMetric=b.dataset.metric;swap(card,bodyCard);});
    card.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{bodyRange=Number(b.dataset.range);swap(card,bodyCard);});
    hero.after(card);
  }
  function swap(card,build){
    const y=window.scrollY;card.remove();build();window.scrollTo(0,y);countUp(view);
  }
  function activityCard(){
    if(tab!=='progress'||view.querySelector('.pro-activity'))return;
    const days=(data.healthDays??[]).filter(d=>d.steps!=null);
    if(!days.length)return;
    const byDate=new Map(days.map(d=>[d.date,d]));
    const list=Array.from({length:14},(_,i)=>{const k=dateKey(Date.now()-(13-i)*DAY);return {k,steps:byDate.get(k)?.steps??null,kcal:byDate.get(k)?.kcal};});
    const avg=a=>{const v=a.filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null;};
    const last7=avg(list.slice(7).map(d=>d.steps));
    const prev28=avg(days.filter(d=>Date.parse(d.date)<Date.now()-7*DAY&&Date.parse(d.date)>=Date.now()-35*DAY).map(d=>d.steps));
    const goal=STEP_GOAL(),top=Math.max(goal*1.25,...list.map(d=>d.steps??0));
    const hit=list.slice(7).filter(d=>d.steps>=goal).length;
    const trained=new Set(real().map(s=>dateKey(s.date)));
    const card=node(`<section class="card pro-activity">
      <div class="row"><div><div class="eyebrow">Aktivnost · Withings</div><h2>${last7!=null?fmt0(last7):'—'} <small class="muted">koraka/dan</small></h2></div>${prev28?`<span class="pro-chip ${last7>=prev28?'good':'bad'}">${signed((last7-prev28)/prev28*100,fmt0)} % vs mjesec</span>`:''}</div>
      <div class="pro-bars" style="--goal:${(goal/top*100).toFixed(1)}"><span class="pro-bars-goal">cilj ${fmt0(goal)}</span>${list.map((d,i)=>`<div class="pro-bar${d.k===dateKey()?' is-today':''}${trained.has(d.k)?' is-trained':''}" title="${d.k}: ${d.steps!=null?fmt0(d.steps):'—'}"><i style="--h:${d.steps!=null?Math.max(3,d.steps/top*100):0}%;--d:${i*25}ms"></i><small>${new Date(d.k+'T12:00:00').toLocaleDateString('hr-HR',{weekday:'narrow'})}</small></div>`).join('')}</div>
      <small class="pro-foot"><span class="pro-dot"></span> dan s treningom snage · cilj dostignut ${hit} od zadnjih 7 dana</small>
    </section>`);
    (view.querySelector('.pro-body')??view.querySelector('.hero')).after(card);
  }
  function hideOldHealth(){
    if(tab!=='progress')return;
    const old=view.querySelector('.health-sync');
    if(old&&(data.healthDays??[]).length)old.hidden=true;
  }

  // ---------- Ciljevi: kontinuitet 12 tjedana ----------
  function consistencyCard(){
    if(tab!=='targets'||view.querySelector('.pro-streak'))return;
    const sessions=real();
    const perDay=new Map();
    for(const s of sessions){const k=dateKey(s.date);perDay.set(k,(perDay.get(k)??0)+s.sets.length);}
    const cardio=new Set((data.cardioHistory??[]).map(c=>dateKey(c.date)));
    const today=dateKey();
    const dow=(new Date(today+'T12:00:00Z').getUTCDay()+6)%7;
    const monday=shiftDate(today,-dow);
    const weeks=Array.from({length:12},(_,w)=>Array.from({length:7},(_,d)=>shiftDate(monday,(w-11)*7+d)));
    const goal=weeklyGoal();
    const hits=weeks.map(days=>days.filter(k=>perDay.has(k)).length);
    let streak=0;for(let i=10;i>=0;i--){if(hits[i]>=goal)streak++;else break;}
    if(hits[11]>=goal)streak++;
    const best=hits.reduce((a,h)=>{a.cur=h>=goal?a.cur+1:0;a.max=Math.max(a.max,a.cur);return a;},{cur:0,max:0}).max;
    const avg=hits.slice(0,11).reduce((a,b)=>a+b,0)/11;
    const level=n=>!n?0:n<10?1:n<18?2:3;
    const card=node(`<section class="card pro-streak">
      <div class="row"><div><div class="eyebrow">Kontinuitet · 12 tjedana</div><h2><span data-countup="${streak}">0</span> ${streak===1?'tjedan':'tjedana'} zaredom na cilju</h2></div></div>
      <div class="pro-heat" role="img" aria-label="Treninzi zadnjih 12 tjedana">
        ${weeks.map((days,w)=>`<div class="pro-heat-col${hits[w]>=goal?' hit':''}">${days.map((k,d)=>`<i data-l="${k>today?'f':perDay.has(k)?level(perDay.get(k)):cardio.has(k)?'c':0}" style="--d:${(w*7+d)*6}ms" title="${k}"></i>`).join('')}<small>${hits[w]}</small></div>`).join('')}
      </div>
      <div class="pro-factors"><div class="pro-factor"><small>Prosjek</small><span>${fmt1(avg)} / ${goal} tjedno</span></div><div class="pro-factor"><small>Najdulji niz</small><span>${best} tj.</span></div><div class="pro-factor" data-tone="${hits[11]>=goal?'good':'mid'}"><small>Ovaj tjedan</small><span>${hits[11]} / ${goal}</span></div></div>
    </section>`);
    const hero=view.querySelector('.hero')??view.firstElementChild;
    hero?hero.after(card):view.prepend(card);
  }

  // ---------- Rekordi: proslava ----------
  const celebrated=new Set();
  function celebrate(){
    if(tab!=='recap'||reduce.matches)return;
    const rec=[...view.querySelectorAll('.eyebrow')].find(e=>e.textContent==='Osobni rekordi');
    const key=recapEntry?.entry?.date??recapEntry?.date??'';
    const fresh=Date.now()-new Date(key||0)<6*36e5;
    if(!rec||!fresh||celebrated.has(key))return;
    celebrated.add(key);
    rec.closest('.card')?.classList.add('pro-record');
    confetti();
  }
  function confetti(){
    const c=document.createElement('canvas');c.className='pro-confetti';document.body.append(c);
    const dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight;c.width=W*dpr;c.height=H*dpr;
    const g=c.getContext('2d');g.scale(dpr,dpr);
    const colors=['#e5304a','#ff8798','#f4f5f8','#5fd6a4','#ffd166'];
    const parts=Array.from({length:90},()=>({x:W/2+(Math.random()-.5)*60,y:H*.35,vx:(Math.random()-.5)*9,vy:-Math.random()*9-4,r:Math.random()*6+3,a:Math.random()*6,va:(Math.random()-.5)*.3,c:colors[Math.random()*colors.length|0]}));
    const t0=performance.now();
    (function frame(t){
      const k=(t-t0)/1000;g.clearRect(0,0,W,H);
      for(const p of parts){p.vy+=.28;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;g.save();g.globalAlpha=Math.max(0,1-k/2.2);g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;g.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);g.restore();}
      if(k<2.2)requestAnimationFrame(frame);else c.remove();
    })(t0);
  }

  // ---------- Animacije ----------
  function countUp(root){
    root.querySelectorAll('[data-countup]').forEach(el=>{
      if(el.dataset.done)return;el.dataset.done='1';
      const to=parseFloat(el.dataset.countup);if(!Number.isFinite(to))return;
      const dec=Number(el.dataset.decimals||0);
      const out=v=>el.textContent=v.toLocaleString('hr-HR',{minimumFractionDigits:dec,maximumFractionDigits:dec});
      if(reduce.matches){out(to);return;}
      const from=dec?to*.9:0,t0=performance.now(),dur=900;
      (function step(t){const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);out(from+(to-from)*e);if(p<1)requestAnimationFrame(step);})(t0);
    });
    root.querySelectorAll('.pro-ring-fill[data-offset]').forEach(c=>{
      if(c.dataset.done)return;c.dataset.done='1';
      requestAnimationFrame(()=>requestAnimationFrame(()=>c.style.strokeDashoffset=c.dataset.offset));
    });
  }
  let lastTab=null,lastActive=null;
  function animateIn(root){
    countUp(root);
    if(reduce.matches)return;
    const cards=[...root.children].filter(e=>!e.hidden&&!e.dataset.proIn&&e.offsetParent!==null).slice(0,10);
    cards.forEach((e,i)=>{e.dataset.proIn='1';e.animate([{opacity:0,transform:'translateY(14px) scale(.985)'},{opacity:1,transform:'none'}],{duration:420,delay:40+i*45,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'});});
  }
  function enhance(){
    const inSession=data.active&&!data.active.ended&&!sessionMinimized&&tab==='plan';
    sessionEnhance();todayCard();bodyCard();activityCard();energyCard();hideOldHealth();consistencyCard();celebrate();versionTag();
    const key=tab+'|'+(inSession?'s':'');
    if(key!==lastTab&&!inSession)animateIn(view);else countUp(view);
    lastTab=key;lastActive=inSession;
  }

  // Jednokratni upis treninga koji nije stigao u app (20.12., Upper B iz stare ChatGPT verzije).
  (function backfill(){
    const KEY='backfill-2026-12-20-upperB';
    data.backfills=data.backfills||[];
    if(data.backfills.includes(KEY)||!data.history?.length)return;
    const day='2026-12-20';
    const exists=(data.history||[]).some(h=>dateKey(new Date(h.date))===day&&/Upper B/.test(h.title||''));
    if(!exists){
      const mk=(id,round,weight,reps,extra)=>({id,round,reps,weight,effort:'Umjereno',tempo:null,rir:null,coachTip:null,planned:null,kind:'standard',...extra});
      const sets=[
        ...[1,2,3,4].map(r=>mk(5,r,12,10)),
        ...[1,2,3].map(r=>mk(30,r,12,12)),
        mk(1,1,12,14),mk(1,2,14,11),mk(1,3,14,11),
        mk(12,1,10,14),mk(12,2,10,14),mk(12,3,10,14,{kind:'drop-set',drop:{weight:5,reps:6}}),
        mk(14,1,10,10),mk(14,2,8,12),
        mk(0,1,10,12),mk(0,2,8,12)];
      data.history.push({title:'Upper B – Ramena, leđa, prsa i ruke',date:'2026-12-20T17:00:00.000Z',seconds:4692,restSeconds:1500,setupSeconds:0,timingVersion:1,
        plannedCount:17,plannedMinutes:49,splitId:null,note:'Upisano naknadno (zabilježeno u staroj verziji). Čekić pregib 3. serija: drop 10 kg × 14 + 5 kg × 6.',sets,imported:KEY});
      data.history.sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
    }
    data.backfills.push(KEY);
    try{save();}catch(e){}
  })();

  // Oznaka verzije na dnu Dnevnika, da se vidi je li stigla zadnja objava.
  const APP_VERSION='21.12. · v21';
  function versionTag(){
    if(tab!=='history'||view.querySelector('.pro-version'))return;
    const p=document.createElement('p');p.className='pro-version';p.textContent='GYMFIT verzija '+APP_VERSION;view.appendChild(p);
  }

  // ---------- Dnevna potrošnja energije i aktivnosti ----------
  const STEP_GOAL=()=>Number(data.personalTargets?.steps)||8500;
  function bmrNow(){
    const kg=smooth(dailySeries('kg')).at(-1)?.s,fat=smooth(dailySeries('fat')).at(-1)?.s;
    if(!kg)return null;
    return 370+21.6*(fat?kg*(1-fat/100):kg*.78); // Katch-McArdle
  }
  function dayEnergy(d){
    const h=(data.healthDays??[]).find(x=>x.date===d)??{};
    const bmr=bmrNow();
    const active=h.kcal??null;
    const total=h.total??(bmr&&active!=null?bmr+active:null);
    return {d,h,active,total,base:total!=null&&active!=null?total-active:bmr};
  }
  function dayActivities(d){
    const out=[],h=(data.healthDays??[]).find(x=>x.date===d);
    if(h?.steps!=null)out.push(['Koraci',fmt0(h.steps)+(h.m?' · '+fmt1(h.m/1000)+' km':''),h.steps>=STEP_GOAL()?'good':'mid']);
    for(const s of real().filter(s=>dateKey(s.date)===d)){
      const e=typeof energyEstimate==='function'?energyEstimate(s.seconds,'strength'):null;
      out.push([s.title||'Trening snage',[s.seconds?Math.round(s.seconds/60)+' min':null,s.sets.length+' serija',e?'≈ '+e.kcal+' kcal':null].filter(Boolean).join(' · '),'good']);
    }
    for(const c of (data.cardioHistory??[]).filter(c=>dateKey(c.date)===d))out.push([typeof cardioNames!=='undefined'?cardioNames[c.type]??'Kardio':'Kardio',Math.round(c.seconds/60)+' min'+(c.distance?' · '+fmt1(c.distance/1000)+' km':''),'good']);
    for(const w of (data.healthWorkouts??[]).filter(w=>String(w.date).slice(0,10)===d))out.push([w.type,[w.minutes?w.minutes+' min':null,w.km?fmt1(w.km)+' km':null,w.kcal?w.kcal+' kcal':null,w.hr?'puls '+w.hr:null].filter(Boolean).join(' · '),'mid']);
    return out;
  }
  let energyDay=null;
  function energyCard(){
    if(tab!=='progress'||view.querySelector('.pro-energy'))return;
    if(!(data.healthDays??[]).length||!bmrNow())return;
    const days=Array.from({length:7},(_,i)=>dayEnergy(dateKey(Date.now()-(6-i)*DAY)));
    const sel=days.find(x=>x.d===energyDay)??days.findLast(x=>x.total!=null)??days.at(-1);
    const full=days.filter(x=>x.total!=null&&x.d!==dateKey());
    const avg=full.length?full.reduce((a,x)=>a+x.total,0)/full.length:null;
    const top=Math.max(...days.map(x=>x.total??0),2600);
    const acts=dayActivities(sel.d);
    const isToday=sel.d===dateKey();
    const label=new Date(sel.d+'T12:00:00').toLocaleDateString('hr-HR',{weekday:'long',day:'numeric',month:'numeric'});
    // trend vage → koliko bi otprilike trebao jesti
    const kgS=smooth(dailySeries('kg')),slope=slopePerWeek(kgS.filter(p=>p.t>=Date.now()-21*DAY));
    let eat='';
    if(avg&&slope!=null){
      const intake=avg+slope/7*7700; // procijenjeni unos iz potrošnje i promjene težine
      eat=`<p class="pro-eta ${slope<=-.15?'good':'bad'}">Vaga zadnja 3 tjedna ${slope.toLocaleString('hr-HR',{maximumFractionDigits:1,signDisplay:'always'})} kg/tj. To znači da jedeš otprilike <strong>${fmt0(Math.round(intake/50)*50)} kcal</strong> dnevno.${slope>-.15?` Prvi korak: oko <strong>${fmt0(Math.round((intake-500)/50)*50)} kcal</strong> (500 manje), pa za 2 tjedna pogledaj vagu.`:' Tempo je dobar, nastavi ovako.'}</p>`;
    }
    const card=node(`<section class="card pro-energy">
      <div class="row"><div><div class="eyebrow">Potrošnja energije</div><h2>${avg?fmt0(avg):'—'} <small class="muted">kcal/dan · prosjek 7 d</small></h2></div></div>
      <div class="pro-ebars">${days.map((x,i)=>{const b=x.base??0,a=x.active??0;return `<button type="button" class="pro-ebar${x.d===sel.d?' is-sel':''}" data-day="${x.d}" aria-label="${x.d}: ${x.total!=null?fmt0(x.total)+' kcal':'nema podataka'}">
        <span class="pro-ebar-stack" style="--d:${i*40}ms"><i class="a" style="height:${a/top*100}%"></i><i class="b" style="height:${b/top*100}%"></i></span>
        <small>${new Date(x.d+'T12:00:00').toLocaleDateString('hr-HR',{weekday:'narrow'})}</small></button>`;}).join('')}</div>
      <div class="pro-legend"><span><i class="b"></i>Bazalno</span><span><i class="a"></i>Aktivno</span></div>
      <div class="pro-eday"><div class="row"><strong>${label}</strong><span>${sel.total!=null?fmt0(sel.total)+' kcal':'—'}</span></div>
        <small class="muted">${sel.base?'Bazalno '+fmt0(sel.base):''}${sel.active!=null?' · aktivno '+fmt0(sel.active):''}${isToday?' · dan još traje, sync svakih 6 h':''}</small>
        ${acts.length?acts.map(([k,v,t])=>`<div class="pro-act" data-tone="${t}"><b>${esc(k)}</b><span>${esc(v)}</span></div>`).join(''):'<p class="muted">Nema zabilježenih aktivnosti.</p>'}
      </div>
      ${eat}
      <small class="pro-foot">${days.some(x=>x.h.total)?'Ukupna potrošnja s Withingsa.':'Bazalno procijenjeno iz nemasne mase, aktivno s Withingsa.'} Procjena, ne laboratorijsko mjerenje.</small>
    </section>`);
    card.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{energyDay=b.dataset.day;swapCard(card,energyCard,'.pro-energy');});
    (view.querySelector('.pro-activity')??view.querySelector('.pro-body')??view.querySelector('.hero')).after(card);
  }
  function swapCard(card,build,sel){
    const y=window.scrollY,prev=card.previousElementSibling;card.remove();build();
    const fresh=view.querySelector(sel);if(fresh&&prev&&fresh.previousElementSibling!==prev)prev.after(fresh);
    window.scrollTo(0,y);countUp(view);
  }

  // ---------- Aktivni trening ----------
  let lastGroup=null;const lastFill=new Map();
  function sessionProgress(){
    const s=data.active,content=view.querySelector('.session-content'),head=document.querySelector('main>header');
    if(!s||!content||!head)return;
    const sig=s.started+'|'+s.index+'|'+s.queue.length;
    const old=head.querySelector('.pro-session-bar');
    if(old&&old.dataset.sig===sig)return;
    old?.remove();
    const groups=[...new Set(s.queue.map(x=>x.group))];
    const cur=s.queue[s.index];
    const gi=cur?groups.indexOf(cur.group)+1:groups.length;
    const done=s.queue.slice(0,s.index).filter(x=>!x.skipped).length;
    const fills=groups.map(g=>{const sets=s.queue.filter(x=>x.group===g);return sets.filter(x=>s.queue.indexOf(x)<s.index).length/sets.length*100;});
    const bar=node(`<div class="pro-session-bar" role="progressbar" aria-label="Napredak treninga" aria-valuemin="0" aria-valuemax="${s.queue.length}" aria-valuenow="${s.index}">
      <div class="pro-session-meta"><span>Vježba <b>${gi}</b>/${groups.length}</span><span><b>${done}</b>/${s.queue.length} serija</span></div>
      <div class="pro-session-track">${groups.map((g,i)=>`<i style="flex:${s.queue.filter(x=>x.group===g).length}" class="${cur?.group===g?'is-current':''}"><em style="width:${fills[i]}%"></em></i>`).join('')}</div></div>`);
    bar.dataset.sig=sig;
    head.appendChild(bar);
    bar.querySelectorAll('em').forEach((e,i)=>{
      const key=s.started+'|'+groups[i],from=lastFill.get(key);
      if(!reduce.matches&&from!=null&&from!==fills[i])e.animate([{width:from+'%'},{width:fills[i]+'%'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'});
      lastFill.set(key,fills[i]);
    });
  }
  function previousFor(next){
    const sets=data.history.find(e=>e.sets?.some(x=>x.id===next.id))?.sets.filter(x=>x.id===next.id);
    if(!sets?.length)return null;
    const group=data.active.queue.filter(x=>x.group===next.group);
    return sets[group.indexOf(next)]??sets.reduce((a,b)=>(b.weight||0)*100+b.reps>(a.weight||0)*100+a.reps?b:a);
  }
  function beatLast(form,next){
    if(form.querySelector('.pro-beat')||next.dropStages||next.drop||next.toFailure||timedExercise(next.id))return;
    const prev=previousFor(next);if(!prev)return;
    const reps=form.elements.reps,weight=form.elements.weight;
    if(!reps)return;
    const w=Number(weight?.value??0),r=Number(reps.value);
    if(Number(prev.weight||0)!==w||!(prev.reps>=r))return;
    const goal=Number(prev.reps)+1;
    const chip=node(`<button type="button" class="pro-beat"><span>Prošli put ${prev.reps} pon. s istom težinom</span><b>Ciljaj ${goal} ›</b></button>`);
    chip.onclick=()=>{reps.value=Math.min(Number(reps.max)||99,goal);reps.dispatchEvent(new Event('input',{bubbles:true}));chip.classList.add('is-set');chip.querySelector('b').textContent='Cilj '+goal+' ✓';};
    (form.querySelector('.session-set-row.is-current')??form.querySelector('.session-sets'))?.after(chip);
  }
  function rirChips(form,next){
    if(form.querySelector('.pro-rir')||!form.elements.rir||timedExercise(next.id))return;
    const cur=form.elements.rir.value;
    const opts=[['0','0'],['1','1'],['2','2'],['3','3'],['4','4+']];
    const box=node(`<div class="pro-rir" role="group" aria-label="Ponavljanja u rezervi"><small>Koliko si još mogao?</small><div>${opts.map(([v,l])=>`<button type="button" data-rir="${v}" aria-pressed="${cur===v}">${l}</button>`).join('')}</div></div>`);
    box.querySelectorAll('[data-rir]').forEach(b=>b.onclick=()=>{
      const v=b.dataset.rir,on=form.elements.rir.value!==v;
      form.elements.rir.value=on?v:'';
      if(form.elements.effort)form.elements.effort.value=!on?'Umjereno':Number(v)<=1?'Teško':Number(v)>=4?'Lagano':'Umjereno';
      box.querySelectorAll('[data-rir]').forEach(x=>x.setAttribute('aria-pressed',String(on&&x===b)));
      form.elements.rir.dispatchEvent(new Event('input',{bubbles:true}));
    });
    const anchor=form.querySelector('.pro-beat')??form.querySelector('.session-set-row.is-current')??form.querySelector('.session-sets');
    anchor?.after(box);
  }
  function sessionEnhance(){
    if(!document.body.classList.contains('show-session')||!data.active||data.active.ended)return;
    sessionProgress();
    const next=data.active.queue[data.active.index];
    const form=view.querySelector('form#set');
    if(form&&next){beatLast(form,next);rirChips(form,next);}
    if(next&&!reduce.matches){
      const stage=view.querySelector('.session-content .exercise-stage');
      if(lastGroup!==null&&next.group!==lastGroup&&stage)stage.animate([{opacity:0,transform:'translateX(28px) scale(.98)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    lastGroup=next?.group??null;
  }

  // ---------- Sitnice: gumbi daju taktilni odziv na dodir ----------
  document.addEventListener('pointerdown',e=>{
    const b=e.target.closest('button,.primary,summary');if(!b||reduce.matches)return;
    b.classList.add('pro-press');
  },{passive:true});
  const release=()=>document.querySelectorAll('.pro-press').forEach(b=>b.classList.remove('pro-press'));
  ['pointerup','pointercancel','pointerleave'].forEach(t=>document.addEventListener(t,release,{passive:true}));

  // Pokušaj zaključati portret gdje preglednik to dopušta (Android/Chrome); iOS to odbija, tamo radi prekrivač u pro.css.
  const lockPortrait=()=>screen.orientation?.lock?.('portrait').catch(()=>{});
  lockPortrait();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')lockPortrait();});

  const base=render;
  render=function(...a){const r=base.apply(this,a);try{enhance();}catch(e){console.warn('pro',e);}return r;};
  window.gymfitPro={todayPlanIds,readiness,confetti,smooth,dailySeries,slopePerWeek,chartSvg,ring,countUp,node,esc,animateIn};
  try{enhance();}catch(e){console.warn('pro',e);}
})();
