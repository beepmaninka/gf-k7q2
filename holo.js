// Hologram kroz trening. Na Treningu: tijelo u kartici dana, svijetle samo mišići koje današnji plan radi, u boji njihovog oporavka.
(()=>{
  const LOWER=['Kvadricepsi','Stražnja loža','Gluteusi','Listovi','Aduktori','Pregibači kuka'];
  const BACK=['Leđa','Triceps','Gluteusi','Stražnja loža','Trapez'];
  let cached=null;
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
    // Ista figura se vraća pri svakom iscrtavanju ekrana, da se slojevi ne računaju ispočetka
    const key=JSON.stringify([back,low,...muscles.map(m=>[m,info.get(m).state])]);
    if(cached?.key!==key){
      const fig=document.createElement('div');
      fig.className='hx-fig';fig.dataset.side=back?'back':'front';fig.dataset.part=low?'low':'up';fig.setAttribute('aria-hidden','true');
      fig.innerHTML='<div class="mm"></div>';
      const mine=cached={key,fig,ready:false};
      window.gymfitMap.mount(fig.firstElementChild,{states:info,only:true}).then(()=>{mine.ready=true;fig.classList.add('is-on');fig.closest('.landing')?.classList.add('has-holo');}).catch(()=>{fig.remove();if(cached===mine)cached=null;});
    }
    box.prepend(cached.fig);box.classList.toggle('has-holo',cached.ready);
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
  // Aktivni trening: mišić vježbe puni se svjetlom sa svakom odrađenom serijom
  let live=null; // {node,map,key}
  function session(){
    const s=data.active,content=document.body.classList.contains('show-session')&&view.querySelector('.session-content');
    if(!s||s.ended||!content||!window.gymfitMap)return;
    const rest=content.querySelector('.session-rest'),onSet=content.querySelector('form#set');
    if(!onSet&&!(rest&&!content.querySelector('.tracked-routine')&&s.index>0))return;
    const item=onSet?s.queue[s.index]:s.queue[s.index-1]??s.queue[s.index];
    const muscle=muscleNames[item?.id];if(!muscle)return;
    const count=new Map();
    s.queue.forEach((x,i)=>{const m=muscleNames[x.id];if(!m||x.skipped)return;const c=count.get(m)??{done:0,all:0};c.all++;if(i<s.index)c.done++;count.set(m,c);});
    const c=count.get(muscle);if(!c)return;
    const levels=new Map([...count].map(([m,v])=>[m,{level:v.done/v.all}]));
    if(!live){
      const el=document.createElement('section');el.className='hx-live';
      el.innerHTML='<div class="hx-live-fig" aria-hidden="true"><div class="mm"></div></div><div class="hx-live-text"><strong></strong><div class="hx-live-bar" aria-hidden="true"></div><small></small></div>';
      live={node:el,map:null,key:''};
    }
    const el=live.node,key=JSON.stringify([...levels].map(([m,v])=>[m,v.level]));
    el.classList.toggle('is-big',!onSet);
    el.querySelector('strong').textContent=muscle;
    el.querySelector('small').textContent=c.done===c.all?'Gotovo za danas':`${c.done} od ${c.all} ${c.all===1?'serije':'serija'} danas`;
    el.querySelector('.hx-live-bar').innerHTML=Array.from({length:c.all},(_,i)=>`<i class="${i<c.done?'on':''}${i===c.done-1&&!onSet?' new':''}"></i>`).join('');
    const aim=()=>{const p=live.map.center(muscle);el.style.setProperty('--x',p.x);el.style.setProperty('--y',p.y);};
    if(!live.map){
      if(!live.wait)live.wait=window.gymfitMap.mount(el.querySelector('.mm'),{states:levels,only:true}).then(m=>{live.map=m;live.key=key;el.classList.add('is-on');aim();}).catch(()=>{live=null;el.remove();});
    }else{
      if(live.key!==key){live.map.update(levels);live.key=key;}
      aim();
      if(!onSet&&live.flash!==key){live.flash=key;const f=el.querySelector('.hx-live-fig');f.classList.remove('flash');void f.offsetWidth;f.classList.add('flash');}
    }
    if(onSet){const meta=content.querySelector('.session-set-meta');meta?.after(el);}
    else rest.after(el);
  }
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{hero();recap();session();}catch(e){console.warn('holo',e);}return r;};
  try{hero();session();}catch(e){console.warn('holo',e);}
})();
