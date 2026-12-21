// Hologram na Treningu: tijelo u kartici dana, svijetle samo mišići koje današnji plan radi, u boji njihovog oporavka.
(()=>{
  const LOWER=['Kvadricepsi','Stražnja loža','Gluteusi','Listovi','Aduktori','Pregibači kuka'];
  const BACK=['Leđa','Triceps','Gluteusi','Stražnja loža','Trapez'];
  function hero(){
    const box=view.querySelector('.show-plan .landing, .landing');
    if(!box||box.querySelector('.hx-fig')||!window.gymfitMap||!window.gymfitRecovery)return;
    const counts=new Map();
    for(const id of window.gymfitPro.todayPlanIds()){const m=muscleNames[id];if(m)counts.set(m,(counts.get(m)??0)+1);}
    const muscles=[...counts].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
    if(!muscles.length)return;
    const info=window.gymfitRecovery.info(muscles);
    const low=muscles.filter(m=>LOWER.includes(m)).length>=muscles.length/2;
    const back=muscles.filter(m=>BACK.includes(m)).length>muscles.length/2;
    const fig=document.createElement('div');
    fig.className='hx-fig';fig.dataset.side=back?'back':'front';fig.dataset.part=low?'low':'up';fig.setAttribute('aria-hidden','true');
    fig.innerHTML='<div class="mm"></div>';
    box.prepend(fig);
    window.gymfitMap.mount(fig.firstElementChild,{states:info,only:true}).then(()=>{fig.classList.add('is-on');box.classList.add('has-holo');}).catch(()=>fig.remove());
    const chips=document.createElement('ul');chips.className='hx-chips';
    for(const m of muscles.slice(0,4)){const li=document.createElement('li'),s=info.get(m).state;li.dataset.state=s;li.textContent=m;li.title=window.gymfitRecovery.label[s];chips.append(li);}
    box.querySelector('.plan-title').after(chips);
  }
  // Sažetak: svijetle mišići koje je trening pogodio (crveno = sada umorni)
  function recap(){
    const box=view.querySelector('.recap-hero');if(!box||box.querySelector('.hx-recap')||!window.gymfitMap)return;
    const card=[...view.querySelectorAll('article.card')].find(c=>c.querySelector('h2')?.textContent==='Trenirane mišićne skupine');
    const muscles=card?[...card.querySelectorAll('.line strong')].map(x=>x.textContent):[];
    if(!muscles.length)return;
    const fig=document.createElement('div');fig.className='hx-recap';fig.setAttribute('aria-hidden','true');fig.innerHTML='<div class="mm"></div>';
    box.querySelector('h1').after(fig);
    window.gymfitMap.mount(fig.firstElementChild,{states:new Map(muscles.map(m=>[m,{state:'bad'}])),only:true}).then(()=>fig.classList.add('is-on')).catch(()=>fig.remove());
  }
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{hero();recap();}catch(e){console.warn('holo',e);}return r;};
  try{hero();}catch(e){console.warn('holo',e);}
})();
