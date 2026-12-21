'use strict';
// GYMFIT razine: XP, rang, niz tjedana, prstenovi tjedna, značke i osobni rekordi.
// Sve se računa iz data.history (bez novih upisa); data.game pamti samo što je već viđeno, da se otključavanje proslavi jednom.
// Učitava se nakon pro.js i body-pro.js, koristi window.gymfitPro helpere.
(()=>{
  const P=window.gymfitPro;if(!P)return;
  const {node,esc,countUp,confetti}=P;
  const DAY=864e5;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const nf=new Intl.NumberFormat('hr-HR');

  // ---------- Ikone (jedan stil: 24 px mreža, 1,8 px potez, zaobljeni krajevi) ----------
  const ICON={
    dumbbell:'<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    flame:'<path d="M12 3c.6 3.2 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2.3 1.2-3.7 2.4-4.7.2 1.6.9 2.6 2 3.1C11 9 11.2 5.6 12 3z"/>',
    trophy:'<path d="M8 4h8v4.5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 12.5V16M8.5 20h7M9.5 16h5l.5 4h-6z"/>',
    medal:'<path d="M8 3h3l1.5 5M16 3h-3l-1 3"/><circle cx="12" cy="14.5" r="5.5"/><path d="M12 12v5"/>',
    bolt:'<path d="M13 3 5.5 13.5H12L11 21l7.5-10.5H12z"/>',
    crown:'<path d="M4 8l3.5 4L12 6l4.5 6L20 8l-1.5 10h-13z"/><path d="M6 21h12"/>',
    target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6" fill="currentColor"/>',
    calendar:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16M9 14.5l2 2 4-4"/>',
    layers:'<path d="m12 4 8.5 4.5L12 13 3.5 8.5z"/><path d="m3.5 12.5 8.5 4.5 8.5-4.5M3.5 16.5 12 21l8.5-4.5"/>',
    weight:'<path d="M8 9a4 4 0 1 1 8 0"/><path d="M6.2 9h11.6l2 11H4.2z"/><path d="M10 14h4"/>',
    star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z"/>',
    mountain:'<path d="m3 19 6.5-11 4 6.5 2-3L21 19z"/><path d="m8 10.5 1.5 1.5 1.5-1.5"/>',
    steps:'<path d="M8.5 3.5c1.9 0 3 1.7 3 4.3 0 2.2-1 3.7-1.4 5.2H6.3c-.6-1.6-1.3-3-1.3-5 0-2.6 1.5-4.5 3.5-4.5zM6.4 15.5h3.7l-.2 1.7a1.8 1.8 0 0 1-3.6-.1z"/><path d="M15.5 7.5c1.9 0 3.5 1.9 3.5 4.5 0 2-.7 3.4-1.3 5h-3.8c-.4-1.5-1.4-3-1.4-5.2 0-2.6 1.1-4.3 3-4.3zM13.9 19.5h3.7l-.1 1a1.8 1.8 0 0 1-3.6.1z"/>',
    lock:'<rect x="5.5" y="10.5" width="13" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    sunrise:'<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M5.6 9.6l1.8 1.8M18.4 9.6l-1.8 1.8M8 21h8"/>',
    timer:'<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.5l2.5 1.5M10 3h4"/>',
    chevron:'<path d="m9 6 6 6-6 6"/>',
    chart:'<path d="M4 19h16"/><path d="m5 15 4.5-5 3.5 3 6-7"/><circle cx="19" cy="6" r="1.4"/>'
  };
  const icon=(n,cls='')=>`<svg class="gx-ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]??ICON.star}</svg>`;

  // ---------- Izračuni ----------
  const real=()=>data.history.filter(s=>s.sets?.length);
  const weeklyGoal=()=>Number(data.personalTargets?.weekly)||4;
  const weekKey=t=>{const d=dateKey(new Date(t));const dow=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7;return shiftDate(d,-dow);};
  const isTimed=id=>{try{return timedExercise(id);}catch{return false;}};
  const volOf=s=>{try{const v=strengthStats(s.sets).volume;if(Number.isFinite(v))return v;}catch{}return s.sets.reduce((a,x)=>a+(isTimed(x.id)?0:(Number(x.weight)||0)*(Number(x.reps)||0)),0);};
  const e1=x=>(Number(x.weight)||0)*(1+(Number(x.reps)||0)/30);
  const nameOf=id=>{try{return moves[id]?.[0]??'Vježba';}catch{return 'Vježba';}};

  function compute(){
    const sessions=real().slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    const best=new Map(),prs=[];let xp=0,sets=0,vol=0;
    const perWeek=new Map();
    for(const s of sessions){
      const v=volOf(s);vol+=v;sets+=s.sets.length;
      let sessionPr=0;
      const top=new Map();
      for(const x of s.sets){if(isTimed(x.id)||!(Number(x.weight)>0))continue;const val=e1(x);if(val>(top.get(x.id)?.val??0))top.set(x.id,{val,x});}
      for(const [id,{val,x}] of top){
        const prev=best.get(id);
        if(prev!=null&&val>prev*1.005){sessionPr++;prs.push({id,date:s.date,weight:x.weight,reps:x.reps,gain:val-prev});}
        if(prev==null||val>prev)best.set(id,val);
      }
      xp+=100+s.sets.length*10+Math.round(v/100)+sessionPr*50;
      const wk=weekKey(s.date);perWeek.set(wk,(perWeek.get(wk)??0)+1);
    }
    const goal=weeklyGoal();
    let goalWeeks=0;for(const n of perWeek.values())if(n>=goal){goalWeeks++;xp+=250;}
    // niz: uzastopni tjedni na cilju; tekući tjedan ne prekida niz dok traje
    const thisWk=weekKey(Date.now());
    let streak=0,wk=shiftDate(thisWk,-7);
    if((perWeek.get(thisWk)??0)>=goal)streak=1;
    while((perWeek.get(wk)??0)>=goal){streak++;wk=shiftDate(wk,-7);}
    let bestStreak=0,run=0;
    const allWeeks=[...perWeek.keys()].sort();
    if(allWeeks.length){for(let w=allWeeks[0];w<=thisWk;w=shiftDate(w,7)){if((perWeek.get(w)??0)>=goal){run++;bestStreak=Math.max(bestStreak,run);}else run=0;}}
    const lvl=levelFor(xp);
    return {sessions,xp,sets,vol,prs,perWeek,goal,goalWeeks,streak,bestStreak,thisWeek:perWeek.get(thisWk)??0,...lvl};
  }
  const need=L=>Math.round(400*Math.pow(L,1.6)); // ukupni XP za dosegnuti razinu L+1
  function levelFor(xp){let L=1;while(xp>=need(L))L++;const from=L>1?need(L-1):0,to=need(L);return {level:L,from,to,pct:Math.min(1,(xp-from)/(to-from))};}
  const RANKS=[[1,'Početnik'],[3,'Redovni'],[6,'Ratnik'],[10,'Atleta'],[15,'Elita'],[20,'Legenda']];
  const rankOf=L=>RANKS.filter(r=>L>=r[0]).at(-1)[1];

  const BADGES=[
    {id:'first',name:'Prvi korak',desc:'Prvi trening u appu',icon:'star',v:g=>g.sessions.length,goal:1},
    {id:'s10',name:'Navika',desc:'10 treninga',icon:'dumbbell',v:g=>g.sessions.length,goal:10},
    {id:'s25',name:'Ritam',desc:'25 treninga',icon:'dumbbell',v:g=>g.sessions.length,goal:25},
    {id:'s50',name:'Pola stotke',desc:'50 treninga',icon:'medal',v:g=>g.sessions.length,goal:50},
    {id:'s100',name:'Stotka',desc:'100 treninga',icon:'crown',v:g=>g.sessions.length,goal:100},
    {id:'week',name:'Puni tjedan',desc:'Tjedni cilj treninga ispunjen',icon:'calendar',v:g=>g.goalWeeks,goal:1},
    {id:'streak4',name:'Vatra',desc:'4 tjedna zaredom na cilju',icon:'flame',v:g=>g.bestStreak,goal:4},
    {id:'streak12',name:'Neugasivo',desc:'12 tjedana zaredom na cilju',icon:'flame',v:g=>g.bestStreak,goal:12},
    {id:'early',name:'Jutarnji',desc:'Trening prije 9 h',icon:'sunrise',v:g=>g.sessions.filter(s=>{const start=Date.parse(s.date)-(s.seconds||0)*1000;return Number(new Intl.DateTimeFormat('hr-HR',{hour:'numeric',hour12:false,timeZone:'Europe/Zagreb'}).format(new Date(start)))<9;}).length,goal:1},
    {id:'long',name:'Izdržljivost',desc:'Trening od 60+ minuta',icon:'timer',v:g=>g.sessions.filter(s=>(s.seconds||0)>=3600).length,goal:1},
    {id:'pr5',name:'Lovac na rekorde',desc:'5 osobnih rekorda',icon:'trophy',v:g=>g.prs.length,goal:5},
    {id:'pr25',name:'Rekorder',desc:'25 osobnih rekorda',icon:'trophy',v:g=>g.prs.length,goal:25},
    {id:'sets500',name:'500 serija',desc:'500 odrađenih serija',icon:'layers',v:g=>g.sets,goal:500},
    {id:'vol50',name:'50 tona',desc:'50 t ukupno podignuto',icon:'weight',v:g=>Math.round(g.vol/1000),goal:50},
    {id:'vol250',name:'Planina',desc:'250 t ukupno podignuto',icon:'mountain',v:g=>Math.round(g.vol/1000),goal:250}
  ];
  const badgeState=g=>BADGES.map(b=>{const v=b.v(g);return {...b,value:v,done:v>=b.goal,pct:Math.min(1,v/b.goal)};});

  // ---------- Komponente ----------
  function emblem(level){
    return `<div class="gx-emblem" aria-hidden="true"><svg viewBox="0 0 64 72"><defs><linearGradient id="gxEm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff6b81"/><stop offset="1" stop-color="#b3122f"/></linearGradient></defs>
      <path d="M32 3 59 18v36L32 69 5 54V18z" fill="url(#gxEm)"/><path d="M32 9 54 21.5v29L32 63 10 50.5v-29z" fill="#0c0e14" opacity=".35"/>
      <path d="M32 3 59 18v36L32 69 5 54V18z" fill="none" stroke="#ffffff55" stroke-width="1.2"/></svg><b data-count="${level}">${level}</b></div>`;
  }
  function rings(g){
    const steps=(data.healthDays??[]).find(d=>d.date===dateKey())?.steps??(data.healthDays??[]).find(d=>d.date===shiftDate(dateKey(),-1))?.steps??0;
    const stepGoal=Number(data.personalTargets?.steps)||8500;
    const wkStart=weekKey(Date.now());
    const wkSets=g.sessions.filter(s=>weekKey(s.date)===wkStart).reduce((a,s)=>a+s.sets.length,0);
    const R=[{r:34,v:g.thisWeek/g.goal,c:'#ff4d66',label:'Treninzi',val:`${g.thisWeek}/${g.goal}`},
             {r:25,v:wkSets/64,c:'#ffb547',label:'Serije tjedna',val:`${wkSets}/64`},
             {r:16,v:steps/stepGoal,c:'#3ddc97',label:'Koraci',val:nf.format(steps)}];
    const arcs=R.map(x=>{const C=2*Math.PI*x.r,p=Math.min(1,x.v);return `<circle r="${x.r}" cx="40" cy="40" class="gx-ring-bg" style="stroke:${x.c}"/><circle r="${x.r}" cx="40" cy="40" class="gx-ring" style="stroke:${x.c};--c:${C};--o:${C*(1-p)}" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}"/>`;}).join('');
    return `<div class="gx-rings"><svg viewBox="0 0 80 80" aria-hidden="true"><g transform="rotate(-90 40 40)">${arcs}</g></svg>
      <ul>${R.map(x=>`<li><i style="background:${x.c}"></i><span>${x.label}</span><b>${x.val}</b></li>`).join('')}</ul></div>`;
  }
  function levelCard(){
    if(tab!=='plan'||view.querySelector('.gx-level'))return;
    if(data.active&&!data.active.ended&&!sessionMinimized)return;
    const anchor=view.querySelector('.pro-today')??view.querySelector('.gf-week');if(!anchor)return;
    const g=compute();
    const toNext=g.to-g.xp;
    const card=node(`<section class="gx-level" role="button" tabindex="0" aria-label="Razina ${g.level}, ${rankOf(g.level)}. Otvori značke">
      <div class="gx-head">${emblem(g.level)}
        <div class="gx-title"><small>Razina ${g.level}</small><strong>${rankOf(g.level)}</strong>
          <div class="gx-xp"><i style="--p:${g.pct}"></i></div>
          <span class="gx-xp-text"><b data-count="${g.xp}">${nf.format(g.xp)}</b> XP · još ${nf.format(toNext)} do razine ${g.level+1}</span></div>
        <div class="gx-streak ${g.streak?'on':''}" title="Tjedana zaredom na cilju">${icon('flame')}<b>${g.streak}</b><small>tj. niz</small></div>
      </div>
      ${rings(g)}
      <div class="gx-badges-mini">${badgeState(g).filter(b=>b.done).slice(-5).map(b=>`<span class="gx-chip done" title="${esc(b.name)}">${icon(b.icon)}</span>`).join('')}
        <span class="gx-more">${badgeState(g).filter(b=>b.done).length}/${BADGES.length} znački ${icon('chevron')}</span></div>
    </section>`);
    anchor.after(card);
    const open=()=>badgeSheet(g);
    card.onclick=open;card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open();}};
    countUp(card);
  }
  function badgeGrid(g){
    return `<div class="gx-grid">${badgeState(g).map((b,i)=>`<div class="gx-badge ${b.done?'done':''}" style="--p:${b.pct};--i:${i}">
      <div class="gx-badge-ic">${icon(b.done?b.icon:'lock')}<svg class="gx-badge-ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20"/><circle cx="22" cy="22" r="20" class="p" pathLength="1"/></svg></div>
      <b>${esc(b.name)}</b><small>${b.done?esc(b.desc):`${nf.format(Math.min(b.value,b.goal))} / ${nf.format(b.goal)}`}</small></div>`).join('')}</div>`;
  }
  function prList(g,n=6){
    const list=g.prs.slice(-n).reverse();
    if(!list.length)return '<p class="muted">Još nema rekorda. Prvi dolazi čim nadmašiš najbolju seriju na nekoj vježbi.</p>';
    return `<ul class="gx-prs">${list.map(p=>`<li>${icon('trophy')}<span><b>${esc(nameOf(p.id))}</b><small>${new Date(p.date).toLocaleDateString('hr-HR',{day:'numeric',month:'numeric'})} · ${p.weight} kg × ${p.reps}</small></span><em>+${(p.gain).toLocaleString('hr-HR',{maximumFractionDigits:1})} kg</em></li>`).join('')}</ul>`;
  }
  function badgeSheet(g){
    const sheet=dialogFor('Razina i značke',`<div class="gx-sheet">
      <div class="gx-sheet-head">${emblem(g.level)}<div><small>Razina ${g.level} · ${rankOf(g.level)}</small><strong>${nf.format(g.xp)} XP</strong><div class="gx-xp"><i style="--p:${g.pct}"></i></div></div></div>
      <h3>Značke</h3>${badgeGrid(g)}
      <h3>Zadnji osobni rekordi</h3>${prList(g)}
      <details class="gx-how"><summary>Kako se skuplja XP</summary><p>100 XP po treningu, 10 po seriji, 1 po 100 kg podignutog, 50 za svaki osobni rekord i 250 za svaki tjedan na cilju (${g.goal} treninga). Rekord je serija s većim procijenjenim maksimumom nego ikad prije na toj vježbi.</p></details></div>`);
    sheet.classList.add('gx-dialog');
  }
  function badgesCard(){
    if(tab!=='targets'||view.querySelector('.gx-targets'))return;
    const anchor=view.querySelector('.pro-streak');if(!anchor)return;
    const g=compute();
    const card=node(`<section class="gx-targets"><div class="gx-sec-head"><div><small>ZNAČKE · ${badgeState(g).filter(b=>b.done).length}/${BADGES.length}</small><strong>Razina ${g.level} · ${rankOf(g.level)}</strong></div>${emblem(g.level)}</div>${badgeGrid(g)}<h3>Osobni rekordi</h3>${prList(g,5)}</section>`);
    anchor.after(card);
  }

  // ---------- Proslava otključavanja (jednom) ----------
  function toast(html){
    const t=node(`<div class="gx-toast" role="status">${html}</div>`);document.body.appendChild(t);
    setTimeout(()=>t.classList.add('out'),3600);setTimeout(()=>t.remove(),4200);
  }
  function celebrateUnlocks(){
    if(data.active&&!data.active.ended)return;
    const g=compute();const done=badgeState(g).filter(b=>b.done).map(b=>b.id);
    const seen=data.game?.seen;
    if(!seen){data.game={seen:done,level:g.level};try{save();}catch{}return;} // prvi put: bez poplave proslava
    const fresh=done.filter(id=>!seen.includes(id));
    const up=g.level>(data.game.level??g.level);
    if(!fresh.length&&!up)return;
    data.game={seen:[...new Set([...seen,...done])],level:g.level};try{save();}catch{}
    if(up)toast(`${emblem(g.level)}<span><small>Nova razina</small><b>${rankOf(g.level)} · razina ${g.level}</b></span>`);
    fresh.forEach((id,i)=>{const b=BADGES.find(x=>x.id===id);setTimeout(()=>toast(`<span class="gx-toast-ic">${icon(b.icon)}</span><span><small>Nova značka</small><b>${esc(b.name)}</b></span>`),(up?1200:0)+i*1300);});
    if(!reduce.matches)try{confetti();}catch{}
  }

  // ---------- Grafovi: dodir prikazuje vrijednost ----------
  function wireScrub(root){
    root.querySelectorAll('svg.pro-chart[data-pts]:not([data-scrub])').forEach(svg=>{
      svg.dataset.scrub='1';
      let pts;try{pts=JSON.parse(svg.dataset.pts);}catch{return;}
      if(!pts.length)return;
      const vb=svg.viewBox.baseVal;
      const ns='http://www.w3.org/2000/svg';
      const g=document.createElementNS(ns,'g');g.setAttribute('class','gx-scrub');
      g.innerHTML=`<line y1="4" y2="${vb.height-18}"/><circle r="4.5"/><g class="tip"><rect rx="7" height="30" width="86"/><text class="v" y="13"/><text class="d" y="25"/></g>`;
      svg.appendChild(g);
      const show=e=>{
        const r=svg.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*vb.width;
        let best=pts[0];for(const p of pts)if(Math.abs(p[0]-x)<Math.abs(best[0]-x))best=p;
        g.classList.add('on');
        g.querySelector('line').setAttribute('x1',best[0]);g.querySelector('line').setAttribute('x2',best[0]);
        const c=g.querySelector('circle');c.setAttribute('cx',best[0]);c.setAttribute('cy',best[1]);
        const tip=g.querySelector('.tip');const tx=Math.min(vb.width-90,Math.max(2,best[0]-43));const ty=best[1]>44?best[1]-40:best[1]+10;
        tip.setAttribute('transform',`translate(${tx} ${ty})`);
        tip.querySelector('.v').textContent=best[2];tip.querySelector('.v').setAttribute('x',8);
        tip.querySelector('.d').textContent=best[3];tip.querySelector('.d').setAttribute('x',8);
      };
      svg.addEventListener('pointerdown',e=>{show(e);svg.setPointerCapture?.(e.pointerId);});
      svg.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)show(e);});
      const hide=()=>g.classList.remove('on');
      svg.addEventListener('pointerup',()=>setTimeout(hide,1400));svg.addEventListener('pointerleave',hide);
      svg.style.touchAction='pan-y';
    });
  }

  function recapXp(){
    const hero=view.querySelector('.recap-hero');if(!hero||hero.querySelector('.gx-recap'))return;
    const g=compute();const last=g.sessions.at(-1);if(!last||Date.now()-Date.parse(last.date)>6*3600e3)return;
    const prs=g.prs.filter(p=>p.date===last.date).length;
    const xp=100+last.sets.length*10+Math.round(volOf(last)/100)+prs*50;
    hero.appendChild(node(`<div class="gx-recap">${emblem(g.level)}<div><b>+<span data-count="${xp}">${xp}</span> XP</b><small>${rankOf(g.level)} · razina ${g.level}${prs?` · ${prs} ${prs===1?'rekord':'rekorda'}`:''}</small><div class="gx-xp"><i style="--p:${g.pct}"></i></div></div></div>`));
    countUp(hero);
  }
  function run(){recapXp();levelCard();badgesCard();wireScrub(view);document.querySelectorAll('dialog[open]').forEach(wireScrub);celebrateUnlocks();}
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{run();}catch(e){console.warn('level',e);}return r;};
  new MutationObserver(()=>{try{document.querySelectorAll('dialog[open]').forEach(wireScrub);}catch{}}).observe(document.body,{childList:true});
  try{run();}catch(e){console.warn('level',e);}
  window.gymfitLevel={compute,icon,badgeState};
})();
