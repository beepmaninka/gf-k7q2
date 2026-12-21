'use strict';
// Dnevnik 2.0: segmenti Treninzi / Tijelo / Alati, kalendar mjeseca, filteri i kompaktne kartice po tjednu.
// Postojeći elementi (mjerenja, izvoz, povijest po vježbi) se ne pišu ispočetka nego premještaju u segmente, pa zadržavaju svoje funkcije.
(()=>{
  const P=window.gymfitPro;if(!P)return;
  const {node,esc,countUp}=P;
  const L=()=>window.gymfitLevel;
  const icon=(n,c)=>L()?.icon(n,c)??'';
  const nf=new Intl.NumberFormat('hr-HR');
  const DAYS=['pon','uto','sri','čet','pet','sub','ned'];
  const MONTHS=['siječanj','veljača','ožujak','travanj','svibanj','lipanj','srpanj','kolovoz','rujan','listopad','studeni','prosinac'];
  let seg='treninzi',filter='sve',month=null,flash=null;

  const isTimed=id=>{try{return timedExercise(id);}catch{return false;}};
  const volOf=s=>{try{const v=strengthStats(s.sets).volume;if(Number.isFinite(v))return v;}catch{}return s.sets.reduce((a,x)=>a+(isTimed(x.id)?0:(Number(x.weight)||0)*(Number(x.reps)||0)),0);};
  const dk=t=>dateKey(new Date(t));
  const weekStart=d=>{const dow=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7;return shiftDate(d,-dow);};
  const kind=s=>{const t=(s.title||'').toLowerCase();
    if(/upper|ruke|prsa|ramena|leđa|biceps|triceps|gornj/.test(t))return 'gornji';
    if(/lower|noge|glute|listovi|čučanj|donj/.test(t))return 'donji';
    return 'ostalo';};
  const FILTERS=[['sve','Sve'],['gornji','Gornji dio'],['donji','Donji dio'],['ostalo','Ostalo']];
  const fmtT=kg=>kg>=1000?(kg/1000).toLocaleString('hr-HR',{maximumFractionDigits:1})+' t':nf.format(Math.round(kg))+' kg';
  const short=d=>new Date(d+'T12:00:00Z').toLocaleDateString('hr-HR',{day:'numeric',month:'short',timeZone:'UTC'}).replace('.','');

  function sessionsAll(){return data.history.map((s,i)=>({s,i})).filter(x=>x.s.sets?.length);}
  function prsByDate(){
    const m=new Map();try{for(const p of L()?.compute().prs??[])m.set(p.date,(m.get(p.date)??0)+1);}catch{}
    return m;
  }

  // ---------- Treninzi ----------
  function calendar(all){
    const [y,mo]=month.split('-').map(Number);
    const first=`${month}-01`;const dowFirst=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7;
    const daysIn=new Date(Date.UTC(y,mo,0)).getUTCDate();
    const per=new Map();for(const {s} of all){const d=dk(s.date);per.set(d,(per.get(d)??0)+s.sets.length);}
    const today=dateKey();
    const cells=[];for(let i=0;i<dowFirst;i++)cells.push('<i class="dy-cell empty"></i>');
    for(let d=1;d<=daysIn;d++){
      const key=`${month}-${String(d).padStart(2,'0')}`;const n=per.get(key)??0;
      const lvl=n?Math.min(3,1+Math.floor(n/8)):0;
      cells.push(`<button type="button" class="dy-cell ${n?'has l'+lvl:''} ${key===today?'today':''}" data-day="${key}" ${n?'':'tabindex="-1"'} aria-label="${d}. ${n?n+' serija':'bez treninga'}"><span>${d}</span></button>`);
    }
    const inMonth=all.filter(({s})=>dk(s.date).startsWith(month));
    const vol=inMonth.reduce((a,{s})=>a+volOf(s),0),sets=inMonth.reduce((a,{s})=>a+s.sets.length,0);
    const mins=Math.round(inMonth.reduce((a,{s})=>a+(s.seconds||0),0)/60);
    const prev=shiftMonth(month,-1),next=shiftMonth(month,1);
    const hasPrev=all.some(({s})=>dk(s.date)<`${month}-01`),hasNext=next<=today.slice(0,7);
    return `<section class="dy-cal">
      <div class="dy-cal-head"><button type="button" class="dy-nav" data-m="${prev}" ${hasPrev?'':'disabled'} aria-label="Prethodni mjesec">‹</button>
        <strong>${MONTHS[mo-1]} ${y}.</strong><button type="button" class="dy-nav" data-m="${next}" ${hasNext?'':'disabled'} aria-label="Sljedeći mjesec">›</button></div>
      <div class="dy-stats"><div><b data-count="${inMonth.length}">${inMonth.length}</b><small>treninga</small></div><div><b data-count="${sets}">${sets}</b><small>serija</small></div><div><b>${fmtT(vol)}</b><small>podignuto</small></div><div><b>${mins>=60?Math.floor(mins/60)+' h '+(mins%60)+' min':mins+' min'}</b><small>vremena</small></div></div>
      <div class="dy-dow">${DAYS.map(d=>`<span>${d}</span>`).join('')}</div>
      <div class="dy-grid">${cells.join('')}</div></section>`;
  }
  function shiftMonth(m,n){const [y,mo]=m.split('-').map(Number);const d=new Date(Date.UTC(y,mo-1+n,1));return d.toISOString().slice(0,7);}

  function list(all){
    const prs=prsByDate();const goal=Number(data.personalTargets?.weekly)||4;
    const shown=all.filter(({s})=>filter==='sve'||kind(s)===filter);
    if(!shown.length)return '<p class="dy-empty">Nema treninga za ovaj filter.</p>';
    const weeks=new Map();
    for(const x of shown){const w=weekStart(dk(x.s.date));if(!weeks.has(w))weeks.set(w,[]);weeks.get(w).push(x);}
    const allPerWeek=new Map();for(const {s} of all){const w=weekStart(dk(s.date));allPerWeek.set(w,(allPerWeek.get(w)??0)+1);}
    return [...weeks.entries()].map(([w,items])=>{
      const n=allPerWeek.get(w)??0,hit=n>=goal;
      const vol=items.reduce((a,{s})=>a+volOf(s),0);
      return `<section class="dy-week"><header><strong>${short(w)} – ${short(shiftDate(w,6))}</strong>
        <span class="dy-wk-chip ${hit?'hit':''}">${hit?icon('check'):''}${n}/${goal}</span><small>${fmtT(vol)}</small></header>
        ${items.map(({s,i})=>row(s,i,prs.get(s.date)??0)).join('')}</section>`;
    }).join('');
  }
  function row(s,i,pr){
    const d=dk(s.date);const dow=(new Date(d+'T12:00:00Z').getUTCDay()+6)%7;
    const mus=(()=>{try{return sessionMuscles(s.sets).slice(0,3).map(([n])=>n);}catch{return [];}})();
    const k=kind(s);
    return `<article class="dy-row k-${k} ${flash===d?'flash':''}" data-i="${i}" data-date="${d}" tabindex="0" role="button" aria-label="${esc(s.title)}, ${d}. Otvori sažetak">
      <div class="dy-date"><small>${DAYS[dow]}</small><b>${Number(d.slice(8))}</b></div>
      <div class="dy-main"><strong>${esc(s.title)}</strong>
        <div class="dy-meta"><span>${icon('timer')}${Math.round((s.seconds||0)/60)} min</span><span>${icon('layers')}${s.sets.length}</span><span>${icon('weight')}${fmtT(volOf(s))}</span>${pr?`<span class="pr">${icon('trophy')}${pr}</span>`:''}</div>
        ${mus.length?`<div class="dy-tags">${mus.map(m=>`<i>${esc(m)}</i>`).join('')}</div>`:''}</div>
      <button type="button" class="dy-repeat" data-repeat-i="${i}" aria-label="Ponovi trening">↻</button>
    </article>`;
  }

  // ---------- Montaža ----------
  function mount(){
    if(tab!=='history'||view.querySelector('.dy-root'))return;
    const hero=view.querySelector('.hero');if(!hero)return;
    const all=sessionsAll();
    if(!month){month=(all[0]?dk(all[0].s.date):dateKey()).slice(0,7);}
    // postojeći dijelovi
    const kids=[...view.children];
    const byText=(sel,re)=>kids.find(e=>e.matches(sel)&&re.test(e.textContent));
    const measure=byText('section.card',/Tjelesna kompozicija/);
    const nutrition=byText('section.card',/kalorijskog unosa|Prehrana/);
    const storage=kids.find(e=>e.classList.contains('workout-storage'));
    const logBtn=byText('button',/Povijest po vježbi/);
    const report=view.querySelector('#report'),status=view.querySelector('#copyStatus');
    const syncGroup=view.querySelector('#syncDiary')?.closest('.group');
    const version=view.querySelector('.pro-version');
    const root=node(`<div class="dy-root">
      <div class="dy-seg" role="tablist">${[['treninzi','Treninzi'],['tijelo','Tijelo'],['alati','Alati']].map(([k,l])=>`<button type="button" role="tab" data-seg="${k}" aria-selected="${seg===k}">${l}</button>`).join('')}<i class="dy-thumb"></i></div>
      <div class="dy-pane" data-pane="treninzi"></div><div class="dy-pane" data-pane="tijelo"></div><div class="dy-pane" data-pane="alati"></div></div>`);
    // sakrij stari popis
    kids.forEach(e=>{if(e!==hero&&e!==version)e.classList.add('dy-hidden');});
    hero.classList.add('dy-hero');
    hero.after(root);
    const tr=root.querySelector('[data-pane="treninzi"]');
    tr.innerHTML=all.length?`${calendar(all)}<div class="dy-filters">${FILTERS.map(([k,l])=>`<button type="button" data-f="${k}" aria-pressed="${filter===k}">${l}</button>`).join('')}</div><div class="dy-list">${list(all)}</div>`
      :'<p class="dy-empty">Ovdje će biti treninzi nakon prve sesije.</p>';
    const tj=root.querySelector('[data-pane="tijelo"]');
    [measure,nutrition].filter(Boolean).forEach(e=>{e.classList.remove('dy-hidden');tj.appendChild(e);});
    if(measure)collapseMeasurements(measure);
    if(!tj.children.length)tj.innerHTML='<p class="dy-empty">Nema mjerenja.</p>';
    const al=root.querySelector('[data-pane="alati"]');
    const tools=node(`<section class="dy-tools"></section>`);
    const addTool=(el,ic,title,desc)=>{if(!el)return;el.classList.remove('dy-hidden');const w=node(`<div class="dy-tool"><span class="dy-tool-ic">${icon(ic)}</span><div><b>${title}</b><small>${desc}</small></div></div>`);el.classList.add('dy-tool-btn');w.appendChild(el);tools.appendChild(w);};
    addTool(logBtn,'chart','Povijest po vježbi','Sve serije jedne vježbe kroz vrijeme');
    if(report){addTool(report,'bolt','Izvještaj za trenera','Kopira zadnja 4 treninga za Clauda');if(status){status.classList.remove('dy-hidden');tools.appendChild(status);}}
    if(syncGroup){syncGroup.classList.remove('dy-hidden');tools.appendChild(syncGroup);}
    al.appendChild(tools);
    if(storage){storage.classList.remove('dy-hidden');al.appendChild(storage);}
    if(version)root.after(version);
    wire(root,all);
    setSeg(root,seg,false);
    countUp(root);
  }
  function collapseMeasurements(card){
    const rows=[...card.querySelectorAll('.row, li, .line')].filter(r=>/\d{2}\.\s?\d{2}\.\s?\d{4}|kg/.test(r.textContent)&&!r.querySelector('input'));
    if(rows.length<=5)return;
    rows.slice(5).forEach(r=>r.classList.add('dy-more-row'));
    card.classList.add('dy-collapsed');
    const b=node(`<button type="button" class="quiet dy-showall">Prikaži sva mjerenja (${rows.length})</button>`);
    rows.at(-1).after(b);
    b.onclick=()=>{card.classList.toggle('dy-collapsed');b.textContent=card.classList.contains('dy-collapsed')?`Prikaži sva mjerenja (${rows.length})`:'Prikaži manje';};
  }
  function setSeg(root,k,anim=true){
    seg=k;
    root.querySelectorAll('.dy-seg button').forEach((b,i)=>{const on=b.dataset.seg===k;b.setAttribute('aria-selected',on);if(on)root.style.setProperty('--seg',i);});
    root.querySelectorAll('.dy-pane').forEach(p=>{const on=p.dataset.pane===k;p.hidden=!on;if(on&&anim)p.animate?.([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});});
  }
  function wire(root,all){
    root.querySelectorAll('.dy-seg button').forEach(b=>b.onclick=()=>setSeg(root,b.dataset.seg));
    const pane=root.querySelector('[data-pane="treninzi"]');
    pane.addEventListener('click',e=>{
      const nav=e.target.closest('.dy-nav');if(nav&&!nav.disabled){month=nav.dataset.m;rerender(root,all);return;}
      const f=e.target.closest('[data-f]');if(f){filter=f.dataset.f;rerender(root,all,true);return;}
      const day=e.target.closest('.dy-cell.has');if(day){filter='sve';flash=day.dataset.day;rerender(root,all,true);
        const r=root.querySelector(`.dy-row[data-date="${flash}"]`);r?.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>{flash=null;},1800);return;}
      const rep=e.target.closest('[data-repeat-i]');if(rep){e.stopPropagation();repeatWorkout(data.history[Number(rep.dataset.repeatI)]);return;}
      const r=e.target.closest('.dy-row');if(r)openRecap(data.history[Number(r.dataset.i)],'strength','history');
    });
    pane.addEventListener('keydown',e=>{const r=e.target.closest?.('.dy-row');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openRecap(data.history[Number(r.dataset.i)],'strength','history');}});
  }
  function rerender(root,all,listOnly=false){
    const pane=root.querySelector('[data-pane="treninzi"]');
    if(!listOnly){const c=pane.querySelector('.dy-cal');c.outerHTML=calendar(all);countUp(pane);}
    pane.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===filter));
    pane.querySelector('.dy-list').innerHTML=list(all);
  }

  const base=render;
  render=function(...a){const r=base.apply(this,a);try{mount();}catch(e){console.warn('diary',e);}return r;};
  try{mount();}catch(e){console.warn('diary',e);}
})();
