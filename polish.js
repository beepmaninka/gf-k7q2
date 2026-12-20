'use strict';
// Redizajn sloj: tjedni pregled na početnoj, statistika u Dnevniku, sažeti prazni prikazi u Tijelu.
(()=>{
  const fmt=new Intl.NumberFormat('hr-HR');
  const dayNames=['PON','UTO','SRI','ČET','PET','SUB','NED'];
  const monthName=new Intl.DateTimeFormat('hr-HR',{month:'long',year:'numeric'});
  const keyOf=d=>dateKey(new Date(d));
  const volume=s=>{try{return strengthStats(s.sets).volume||0;}catch{return s.sets.reduce((a,x)=>a+(Number(x.weight)||0)*(timedExercise(x.id)?0:(Number(x.reps)||0)),0);}};
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};

  function weekDays(){
    const now=new Date();now.setHours(12,0,0,0);
    const mon=new Date(now);mon.setDate(now.getDate()-((now.getDay()+6)%7));
    return Array.from({length:7},(_,i)=>{const d=new Date(mon);d.setDate(mon.getDate()+i);return d;});
  }
  function planWeek(){
    const hero=view.querySelector('.landing');
    if(!hero||view.querySelector('.gf-week'))return;
    const done=new Set(data.history.filter(s=>s.sets.length).map(s=>keyOf(s.date)));
    const planned=data.templateDates??{};
    const today=dateKey();
    const days=weekDays();
    const count=days.filter(d=>done.has(dateKey(d))).length;
    const goal=data.personalTargets?.weekly??4;
    const box=el('button','gf-week');box.type='button';box.setAttribute('aria-label','Ovaj tjedan: '+count+' od '+goal+' treninga. Otvori ciljeve.');
    const head=el('div','gf-week-head');
    const t=el('span','gf-week-title','Ovaj tjedan');
    const c=el('strong','gf-week-count');c.append(String(count),el('small',null,' / '+goal));
    head.append(t,c);
    const bar=el('div','gf-week-bar');const fill=el('i');fill.style.width=Math.min(100,count/goal*100)+'%';bar.append(fill);
    const strip=el('div','gf-week-days');
    days.forEach((d,i)=>{
      const k=dateKey(d);
      const cell=el('span','gf-day'+(done.has(k)?' is-done':planned[k]?' is-planned':'')+(k===today?' is-today':''));
      cell.append(el('small',null,dayNames[i]),el('b',null,String(d.getDate())));
      strip.append(cell);
    });
    box.append(head,bar,strip);
    box.onclick=()=>openTab('targets');
    hero.after(box);
  }
  function historyStats(){
    const hero=view.querySelector('.hero');
    if(!hero||!data.history.length||view.querySelector('.gf-stats'))return;
    const real=data.history.filter(s=>s.sets.length);
    const now=new Date();
    const month=real.filter(s=>{const d=new Date(s.date);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();});
    const sets=real.reduce((a,s)=>a+s.sets.length,0);
    const vol=real.reduce((a,s)=>a+volume(s),0);
    const mins=real.filter(s=>s.seconds>0&&s.seconds<4*3600);
    const avg=mins.length?Math.round(mins.reduce((a,s)=>a+s.seconds,0)/mins.length/60):0;
    const stats=[[real.length,'treninga ukupno'],[month.length,'ovaj mjesec'],[fmt.format(sets),'serija'],[fmt.format(Math.round(vol/100)/10)+' t','podignuto'],[avg+' min','prosječno']];
    const wrap=el('div','gf-stats');
    for(const [v,l] of stats){const s=el('div','gf-stat');s.append(el('strong',null,String(v)),el('small',null,l));wrap.append(s);}
    hero.after(wrap);
    // meta + mjesečni naslovi na karticama treninga
    let lastMonth='';
    view.querySelectorAll('article.card').forEach((card,i)=>{
      const s=data.history[i];if(!s)return;
      const m=monthName.format(new Date(s.date));
      if(m!==lastMonth){lastMonth=m;card.before(el('h3','gf-month',m));}
      if(card.querySelector('.gf-meta'))return;
      const bits=[];
      if(s.seconds>0&&s.seconds<4*3600)bits.push(Math.round(s.seconds/60)+' min');
      bits.push(s.sets.length+' serija');
      const v=volume(s);if(v)bits.push(fmt.format(Math.round(v))+' kg');
      const meta=el('div','gf-meta');bits.forEach(b=>meta.append(el('span',null,b)));
      card.querySelector('.row')?.after(meta);
    });
  }
  function progressEmpty(){
    const empties=[...view.querySelectorAll('.card')].filter(c=>/Prvi zapis pojavit/.test(c.textContent)&&c.textContent.length<120);
    if(empties.length<2||view.querySelector('.gf-measure-cta'))return;
    empties.forEach(c=>c.hidden=true);
    const cta=el('section','card gf-measure-cta');
    cta.append(el('div','eyebrow','Tjelesna kompozicija'),el('h2',null,'Dodaj prvo vaganje'),el('p','muted','Težina i postotak masnoće pokreću grafove napretka i trenerove preporuke za kalorije.'));
    const b=el('button','quiet','Upiši mjerenje');b.type='button';
    b.onclick=()=>{openTab('history');setTimeout(()=>view.querySelector('#bodyLog input')?.focus(),50);};
    cta.append(b);
    empties[0].before(cta);
  }
  function enhance(){
    try{
      document.body.dataset.tab=tab;
      if(data.active&&!data.active.ended&&!sessionMinimized)return;
      if(tab==='plan')planWeek();
      if(tab==='history')historyStats();
      if(tab==='progress')progressEmpty();
    }catch(e){console.warn('polish',e);}
  }
  const base=render;
  render=function(...a){const r=base.apply(this,a);enhance();return r;};
  enhance();
})();
