'use strict';
// Tijelo 2.0: Rezultati (indeks snage, najbolja dizanja, kompozicija) i Oporavak (anatomska karta).
// Struktura po uzoru na vodeće fitness appove, vizualni jezik GYMFIT-a. Učitava se nakon pro.js.
(()=>{
  const P=window.gymfitPro;if(!P)return;
  const {smooth,dailySeries,slopePerWeek,chartSvg,node,esc,countUp}=P;
  const DAY=864e5;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const fmt1=n=>n.toLocaleString('hr-HR',{minimumFractionDigits:1,maximumFractionDigits:1});
  const fmt0=n=>Math.round(n).toLocaleString('hr-HR');
  const real=()=>data.history.filter(s=>s.sets?.length);
  let bodyView='results';

  // ---------- Anatomska figura (pola tijela, zrcaljeno) ----------
  const SIL='M100 58C93 58 89 62 89 68L88 84C80 88 70 88 60 89C46 91 36 100 34 116C32 130 34 140 36 150C34 166 34 180 34 190C28 208 22 232 18 256C14 266 12 278 14 288C18 292 22 290 24 284L28 262C36 240 44 216 50 196C52 184 56 170 58 156L60 146C62 170 62 196 64 214C60 228 56 246 54 266C52 296 54 324 60 348C58 372 58 398 64 424L66 440C62 446 58 452 66 454L84 454C88 452 88 446 86 438L86 420C90 398 90 376 86 352C90 320 94 290 96 268L100 264Z';
  const FRONT={
    Trapez:['M93 72C88 80 78 85 66 88L84 91C90 87 94 81 95 75Z'],
    Ramena:['M61 91C49 91 40 99 38 114C38 126 42 134 46 140C50 128 56 116 66 104C70 98 68 92 61 91Z'],
    Prsa:['M70 100C80 95 92 95 98 97L98 136C88 142 74 140 64 134C58 128 58 118 62 110C64 106 66 102 70 100Z'],
    Biceps:['M45 143C40 155 38 170 40 186C44 190 50 188 52 182C56 168 58 153 56 141C52 137 48 139 45 143Z'],
    Podlaktice:['M38 195C32 211 26 231 24 254C28 258 32 258 34 254C40 236 46 216 50 197C46 191 40 191 38 195Z'],
    Core:['M87 145H97V164H87Z','M87 168H97V188H87Z','M87 192H97V212H87Z','M87 216H97V236C93 240 89 238 87 232Z','M65 144C70 150 78 151 83 153V214C78 222 71 226 67 222C67 200 67 172 65 144Z'],
    'Pregibači kuka':['M69 229C77 233 85 239 91 252L86 261C80 252 72 245 68 237Z'],
    Kvadricepsi:['M62 238C56 262 56 300 62 333C66 339 70 337 71 331C71 300 71 264 67 242Z','M73 245C81 259 86 290 84 326C80 336 74 336 73 326C73 296 73 266 73 245Z','M86 301C92 311 92 328 86 340C80 340 78 330 80 318C82 310 84 304 86 301Z'],
    Aduktori:['M90 258C96 266 98 280 96 300C92 296 88 288 86 276C86 268 88 262 90 258Z'],
    Listovi:['M64 361C60 381 62 404 68 424C72 426 74 424 74 418C72 398 72 378 70 361Z','M84 363C90 379 90 400 86 418C82 418 80 412 80 404C80 388 80 374 84 363Z']
  };
  const BACK={
    Trapez:['M100 70C94 75 85 83 70 88C80 93 88 101 94 117L100 142Z'],
    Ramena:['M61 91C49 91 40 99 38 114C38 126 42 134 46 140C50 126 58 110 68 100Z'],
    Leđa:['M70 101C80 105 90 121 97 147V200C88 204 76 204 66 198C66 176 64 150 62 128C62 116 64 107 70 101Z','M90 205H98V224C94 224 91 220 90 214Z'],
    Triceps:['M45 143C40 155 38 168 40 184C46 188 52 184 54 176C58 160 58 148 56 140C52 137 48 139 45 143Z'],
    Podlaktice:['M38 195C32 211 26 231 24 254C28 258 32 258 34 254C40 236 46 216 50 197C46 191 40 191 38 195Z'],
    Gluteusi:['M64 225C72 219 90 221 98 227V262C90 270 74 270 64 262C58 252 58 235 64 225Z'],
    'Stražnja loža':['M62 273C68 277 74 278 76 277C76 301 76 326 74 346C70 346 66 340 64 330C60 310 58 291 62 273Z','M79 277C83 277 86 275 88 273C90 298 88 322 84 344C82 348 79 348 79 344C79 322 79 300 79 277Z'],
    Listovi:['M64 359C58 373 60 393 66 405C70 401 72 391 72 379V361Z','M76 361C84 361 90 373 88 393C86 403 80 405 78 399C76 389 76 373 76 361Z']
  };
  function figure(zones,levels,side){
    const mirror=d=>`<path d="${d}" transform="translate(200 0) scale(-1 1)"/>`;
    return `<svg class="bp-figure" data-side="${side}" viewBox="0 0 200 462" aria-hidden="true">
      <defs><linearGradient id="bpSil-${side}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#454a5f"/><stop offset="1" stop-color="#2e3242"/></linearGradient>
      <radialGradient id="bpHot-${side}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ff8798"/><stop offset="1" stop-color="#e5304a"/></radialGradient></defs>
      <ellipse cx="100" cy="38" rx="21" ry="27" fill="url(#bpSil-${side})"/>
      <path d="${SIL}" fill="url(#bpSil-${side})"/><path d="${SIL}" fill="url(#bpSil-${side})" transform="translate(200 0) scale(-1 1)"/>
      ${Object.entries(zones).map(([name,paths],i)=>{const st=levels.get(name)?.state??'idle';
        return `<g class="bp-muscle" data-state="${st}" data-muscle="${esc(name)}" style="--i:${i}">${paths.map(d=>`<path d="${d}"/>${mirror(d)}`).join('')}</g>`;}).join('')}
    </svg>`;
  }

  // ---------- Oporavak ----------
  function fatigueMap(){
    const now=Date.now(),map=new Map();
    for(const s of real()){
      const h=(now-new Date(s.date))/36e5;if(h>120)break;
      for(const set of s.sets){if(set.drop)continue;const m=muscleNames[set.id];if(!m)continue;map.set(m,(map.get(m)??0)+Math.exp(-h/40));}
    }
    return map; // ≈ "svježe serije"
  }
  function lastTrained(){
    const now=Date.now(),map=new Map();
    for(const s of real()){const h=(now-new Date(s.date))/36e5;for(const set of s.sets){const m=muscleNames[set.id];if(m&&!map.has(m))map.set(m,h);}}
    return map;
  }
  // 4 stanja (po uzoru na Fitbod/Arvo): umorno, oporavlja se, spremno, zanemareno (nije treniran 10+ dana)
  const IDLE_H=240;
  function stateOf(r,lastH){
    if(lastH==null||lastH>IDLE_H)return 'idle';
    return r<.4?'bad':r<.85?'mid':'good';
  }
  const STATE_LABEL={bad:'Umorno',mid:'Oporavlja se',good:'Spremno',idle:'Zanemareno'};
  const recoveryOf=f=>Math.max(0,Math.min(1,1-f/7));
  function hoursToFresh(f){ // kad oporavak dođe na 85 %
    if(f<=1.05)return 0;return Math.ceil(40*Math.log(f/1.05));
  }

  // Stanje oporavka za zadane skupine (koristi ga i hologram na Treningu)
  function recoveryInfo(all){
    const fat=fatigueMap(),lastH=lastTrained();
    return new Map(all.map(m=>{const f=fat.get(m)??0,r=recoveryOf(f);return [m,{r,h:hoursToFresh(f),last:lastH.get(m),state:stateOf(r,lastH.get(m))}];}));
  }
  window.gymfitRecovery={info:recoveryInfo,label:STATE_LABEL};

  // Odgovor na "što danas mogu trenirati": skupina je spremna kad nijedan njezin glavni mišić nije umoran ni u oporavku
  function readyFor(info,days){
    const G=[['gornji dio',['Prsa','Leđa','Ramena']],['noge',['Kvadricepsi','Stražnja loža','Gluteusi']],['trup',['Core']]];
    const wait=ms=>Math.max(0,...ms.map(m=>{const x=info.get(m);return x&&(x.state==='bad'||x.state==='mid')?Math.max(1,x.h):0;}));
    const ok=G.filter(g=>!wait(g[1])),no=G.filter(g=>wait(g[1])).map(g=>[g[0],wait(g[1])]);
    const join=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' i '+a.at(-1);
    const cap=t=>t[0].toUpperCase()+t.slice(1);
    const inH=h=>h<24?`spreman za ${h} h`:h<36?'spreman sutra':`spreman za ${Math.round(h/24)} dana`;
    const title=ok.length===G.length?'Cijelo tijelo':ok.length?cap(join(ok.map(g=>g[0]))):'Odmor ili kardio';
    const since=days==null?'':days===0?'Trenirao si danas. ':days===1?'Zadnji trening bio je jučer. ':`Zadnji trening prije ${days} dana. `;
    return {title,text:since+(no.length?no.map(([n,h])=>cap(n)+' '+(n==='noge'?inH(h).replace('spreman','spremne'):inH(h))).join(' · ')+'.':'Sve glavne skupine su odmorne.')};
  }

  function recoveryPanel(){
    const all=[...new Set([...Object.keys(FRONT),...Object.keys(BACK)])];
    const info=recoveryInfo(all);
    const last=real()[0];
    const days=last?Math.floor((Date.now()-new Date(last.date))/DAY):null;
    const order={bad:0,mid:1,good:2,idle:3};
    const rows=all.map(m=>({m,...info.get(m)})).sort((a,b)=>order[a.state]-order[b.state]||a.r-b.r);
    const counts=Object.fromEntries(Object.keys(order).map(k=>[k,rows.filter(x=>x.state===k).length]));
    const label=x=>x.state==='idle'?(x.last==null?'Nije treniran':`${Math.floor(x.last/24)} d bez treninga`):x.state==='good'?'Spremno':x.h?'za '+(x.h>=24?Math.round(x.h/24)+' d':x.h+' h'):'Uskoro';
    const ready=readyFor(info,days);
    const panel=node(`<section class="bp-recovery">
      <div class="bp-ready"><small class="eyebrow">Danas možeš</small><h2>${ready.title}</h2><p>${ready.text}</p></div>
      <div class="bp-stage" data-face="front">
        <div class="mm" role="img" aria-label="Karta oporavka mišića sprijeda i straga. Dodirni mišić za detalje."></div>
        <div class="bp-flip">${figure(FRONT,info,'front')}${figure(BACK,info,'back')}</div>
        <button type="button" class="bp-turn" aria-label="Okreni figuru"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 4 0 0 0 16 2.5"/><path d="M21 12a9 4 0 0 0-16-2.5"/><path d="m17 16 2-1.5-1-2.5"/><path d="m7 8-2 1.5 1 2.5"/></svg><span>Straga</span></button>
        <div class="m3d-tip" hidden></div>
        <div class="mm-views" role="group" aria-label="Prikaz tijela"><button type="button" data-view="front" aria-pressed="false">Sprijeda</button><button type="button" data-view="both" aria-pressed="true">Oboje</button><button type="button" data-view="back" aria-pressed="false">Straga</button></div>
      </div>
      <div class="bp-legend">${['bad','mid','good','idle'].map(k=>`<button type="button" data-state="${k}" aria-pressed="false" ${counts[k]?'':'disabled'}><i></i><b>${counts[k]}</b><span>${STATE_LABEL[k]}</span></button>`).join('')}</div>
      <div class="bp-rec-list">${rows.map((x,i)=>`<button type="button" class="bp-rec-row" data-state="${x.state}" data-muscle="${esc(x.m)}" style="--r:${(x.state==='idle'?0:x.r*100).toFixed(0)}%;--i:${i}"><b>${esc(x.m)}</b><span class="bp-rec-bar"><i></i></span><em><strong>${x.state==='idle'?'—':Math.round(x.r*100)+' %'}</strong>${label(x)}</em></button>`).join('')}</div>
      <small class="pro-foot">Oporavak iz broja radnih serija po mišiću u zadnjih 5 dana (pun oporavak 48–72 h). Sivo: mišić nije treniran 10+ dana.</small>
    </section>`);
    const stage=panel.querySelector('.bp-stage');
    const tip=panel.querySelector('.m3d-tip');
    const showTip=m=>{if(!m){tip.hidden=true;return;}const x=info.get(m);if(!x){tip.hidden=true;return;}
      tip.hidden=false;tip.dataset.state=x.state;tip.innerHTML=`<b>${esc(m)}</b><span>${STATE_LABEL[x.state]}${x.state==='idle'?'':' · '+Math.round(x.r*100)+' %'}</span>${x.state==='good'?'':`<small>${label(x)}</small>`}`;};
    const pickRow=m=>panel.querySelectorAll('.bp-rec-row').forEach(x=>x.classList.toggle('is-picked',x.dataset.muscle===m));
    panel.querySelector('.bp-turn').onclick=()=>{
      const back=stage.dataset.face==='front';stage.dataset.face=back?'back':'front';
      panel.querySelector('.bp-turn span').textContent=back?'Sprijeda':'Straga';
    };
    let map=null;
    const markView=v=>panel.querySelectorAll('.mm-views button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));
    window.gymfitMap?.mount(stage.querySelector('.mm'),{states:info,onPick:m=>{filter(null);showTip(m);pickRow(m);}})
      .then(v=>{map=v;stage.classList.add('has-map');}).catch(()=>{}); // bez slike ostaje SVG figura
    panel.querySelectorAll('.mm-views button').forEach(b=>b.onclick=()=>{map?.setView(b.dataset.view);markView(b.dataset.view);});
    // Legenda je filter: istakne skupine tog stanja na tijelu i u popisu
    const legend=[...panel.querySelectorAll('.bp-legend button')];
    const filter=k=>{
      legend.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.state===k)));
      panel.querySelectorAll('.bp-rec-row').forEach(r=>{r.hidden=!!k&&r.dataset.state!==k;});
    };
    legend.forEach(b=>b.onclick=()=>{
      const k=b.getAttribute('aria-pressed')==='true'?null:b.dataset.state;
      filter(k);showTip(null);pickRow(null);map?.focus(k?rows.filter(x=>x.state===k).map(x=>x.m):[]);
    });
    panel.querySelectorAll('.bp-rec-row').forEach(b=>b.onclick=()=>{
      const m=b.dataset.muscle;
      if(map){markView(map.pick(m));showTip(m);}
      else{
        if(!FRONT[m]&&BACK[m]&&stage.dataset.face==='front')panel.querySelector('.bp-turn').click();
        if(!BACK[m]&&FRONT[m]&&stage.dataset.face==='back')panel.querySelector('.bp-turn').click();
        panel.querySelectorAll('.bp-muscle').forEach(g=>g.classList.toggle('is-picked',g.dataset.muscle===m));
      }
      pickRow(m);
      stage.scrollIntoView({behavior:reduce.matches?'auto':'smooth',block:'center'});
    });
    return panel;
  }

  // ---------- Indeks snage ----------
  const REF={Prsa:.75,Ramena:.45,Triceps:.35,Leđa:.7,Biceps:.4,Trapez:.7,Podlaktice:.35,Kvadricepsi:.8,Gluteusi:1,'Stražnja loža':.8,Listovi:.8,Aduktori:.6};
  const GROUPS=[['Potisni mišići','push',['Prsa','Ramena','Triceps']],['Vučni mišići','pull',['Leđa','Biceps','Trapez','Podlaktice']],['Noge','legs',['Kvadricepsi','Gluteusi','Stražnja loža','Listovi','Aduktori']]];
  function bodyweightAt(t){const s=smooth(dailySeries('kg'));let b=null;for(const p of s)if(p.t<=t)b=p;return (b??s.at(-1))?.s??85;}
  function e1rm(set){
    if(timedExercise(set.id)||!(set.weight>0)||!(set.reps>0))return 0;
    const load=exerciseLoad(set.id);
    let w=set.weight*(load==='pair'?2:1);
    if(load!=='pair'&&exerciseUsesSides(set.id))w*=2; // jednoručno → usporedivo s obostranim
    return w*(1+Math.min(set.reps,20)/30);
  }
  function scores(until=Date.now(),windowDays=42){
    const from=until-windowDays*DAY,bw=bodyweightAt(until);
    const best=new Map(); // id → najbolji e1RM
    for(const s of real()){const t=new Date(s.date).getTime();if(t>until||t<from)continue;for(const set of s.sets){const v=e1rm(set);if(v>(best.get(set.id)??0))best.set(set.id,v);}}
    const per=new Map();
    for(const [id,v] of best){const m=muscleNames[id],ref=REF[m];if(!ref)continue;const sc=Math.min(100,v/(bw*ref)*100);(per.get(m)??per.set(m,[]).get(m)).push(sc);}
    const out={};
    for(const [label,key,muscles] of GROUPS){
      const list=muscles.flatMap(m=>per.get(m)??[]).sort((a,b)=>b-a).slice(0,4);
      out[key]=list.length?Math.round(list.reduce((a,b)=>a+b,0)/list.length):null;
    }
    const vals=Object.values(out).filter(v=>v!=null);
    out.overall=vals.length?Math.round(vals.reduce((a,b)=>a+b,0)/vals.length):null;
    return out;
  }
  const trendIcon=up=>`<svg viewBox="0 0 16 10" aria-hidden="true"><path d="${up?'M1 9l5-5 3 3 6-6M11 1h4v4':'M1 1l5 5 3-3 6 6M11 9h4V5'}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function chip(delta,goodWhenUp=true,eps=.5){
    if(delta==null||Math.abs(delta)<eps)return '<span class="bp-chip flat"><svg viewBox="0 0 16 10"><path d="M2 5h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>';
    const up=delta>0,good=up===goodWhenUp;
    return `<span class="bp-chip ${good?'good':'bad'}" title="${delta>0?'+':''}${fmt1(delta)}">${trendIcon(up)}</span>`;
  }
  function meter(score){
    const n=10,full=Math.floor((score??0)/10),part=((score??0)%10)/10;
    return `<div class="bp-meter" role="img" aria-label="Indeks snage ${score??0} od 100">${Array.from({length:n},(_,i)=>`<i style="--i:${i}"><b style="height:${i<full?100:i===full?Math.round(part*100):0}%"></b></i>`).join('')}</div>`;
  }
  function strengthSection(){
    const now=scores(),before=scores(Date.now()-28*DAY);
    const sec=node(`<section class="bp-section">
      <div class="bp-head"><h2>Ukupna snaga</h2><button type="button" class="bp-info" aria-label="Kako se računa">i</button></div>
      <div class="bp-overall"><strong data-countup="${now.overall??0}">0</strong>${meter(now.overall)}</div>
      ${GROUPS.map(([label,key,muscles])=>`<button type="button" class="bp-card" data-group="${key}">
        <div><span class="bp-card-title">${label} ${chip(now[key]!=null&&before[key]!=null?now[key]-before[key]:null,true,1)}</span>
        <span class="bp-card-value"><strong data-countup="${now[key]??0}">0</strong><small>INDEKS</small></span></div><span class="bp-chev" aria-hidden="true">›</span></button>`).join('')}
    </section>`);
    sec.querySelector('.bp-info').onclick=()=>dialogFor('Indeks snage','<p>Za svaku vježbu uzimamo najbolju seriju u zadnjih 6 tjedana i iz kilaže i ponavljanja računamo procijenjeni maksimum za 1 ponavljanje (Epley). To se dijeli s tvojom težinom s vage i uspoređuje s referencom za tu mišićnu skupinu: 100 je razina vrlo jakog rekreativca.</p><p class="muted">Kućne bučice do 14 kg ograničavaju indeks na nogama i prsima, pa je napredak ondje sporiji. Strelica uspoređuje s prije 4 tjedna.</p>');
    sec.querySelectorAll('[data-group]').forEach(b=>b.onclick=()=>groupSheet(b.dataset.group));
    return sec;
  }
  function groupSheet(key){
    const [label,,muscles]=GROUPS.find(g=>g[1]===key);
    // povijest indeksa skupine po tjednima
    const pts=[];for(let w=16;w>=0;w--){const t=Date.now()-w*7*DAY;const v=scores(t)[key];if(v!=null)pts.push({t,v,s:v});}
    const ids=[...new Set(real().flatMap(s=>s.sets.map(x=>x.id)))].filter(id=>muscles.includes(muscleNames[id]));
    const rows=ids.map(id=>{let best=null;for(const s of real())for(const x of s.sets)if(x.id===id&&e1rm(x)>(best?e1rm(best):0))best={...x,date:s.date};return best;}).filter(Boolean).sort((a,b)=>e1rm(b)-e1rm(a));
    dialogFor(label,`<div class="bp-sheet">${pts.length>1?chartSvg(pts,{unit:'indeks'}):''}
      <h3>Najbolje serije</h3>${rows.map(x=>`<div class="bp-best"><b>${esc(moves[x.id][0])}</b><span>${fmt1(x.weight)} kg × ${x.reps} · <em>e1RM ${fmt0(e1rm(x))} kg</em></span></div>`).join('')||'<p class="muted">Još nema serija s utegom.</p>'}</div>`);
  }

  // ---------- Najbolja dizanja ----------
  let benchId=null;
  function benchmarkSection(){
    const freq=new Map();for(const s of real())for(const x of s.sets)if(e1rm(x))freq.set(x.id,(freq.get(x.id)??0)+1);
    const ids=[...freq].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([id])=>id);
    if(!ids.length)return null;
    if(!ids.includes(benchId))benchId=ids[0];
    const series=real().slice().reverse().map(s=>{const v=Math.max(0,...s.sets.filter(x=>x.id===benchId).map(e1rm));return v?{t:new Date(s.date).getTime(),v,s:v}:null;}).filter(Boolean);
    const best=Math.max(...series.map(p=>p.v));
    const top=real().flatMap(s=>s.sets.filter(x=>x.id===benchId)).sort((a,b)=>e1rm(b)-e1rm(a))[0];
    const sec=node(`<section class="bp-section">
      <div class="bp-head"><h2>Najbolja dizanja</h2></div>
      <div class="bp-pills">${ids.map(id=>`<button type="button" data-lift="${id}" aria-pressed="${id===benchId}">${esc(moves[id][0])}</button>`).join('')}</div>
      <div class="bp-lift">
        <div class="bp-lift-top"><strong data-countup="${Math.round(best)}">0</strong><span>kg procijenjeni maksimum<br><em>${fmt1(top.weight)} kg × ${top.reps} ${exerciseLoad(benchId)==='pair'?'po bučici':''}</em></span></div>
        ${series.length>1?chartSvg(series,{unit:'kg'}):'<p class="muted">Treba barem dva treninga s ovom vježbom.</p>'}
      </div>
    </section>`);
    sec.querySelectorAll('[data-lift]').forEach(b=>b.onclick=()=>{benchId=Number(b.dataset.lift);const fresh=benchmarkSection();sec.replaceWith(fresh);countUp(fresh);});
    return sec;
  }

  // ---------- Kompozicija ----------
  const HEIGHT=()=>Number(data.profile?.heightM)||1.83;
  function compositionSection(){
    const fat=smooth(dailySeries('fat')),kg=smooth(dailySeries('kg'));
    if(!kg.length)return null;
    const fatRaw=dailySeries('fat');
    const lean=smooth(dailySeries('kg').map(p=>{const f=fatRaw.filter(x=>Math.abs(x.t-p.t)<DAY)[0];return f?{...p,v:p.v*(1-f.v/100)}:null;}).filter(Boolean));
    const bmi=kg.map(p=>({...p,v:p.v/HEIGHT()**2,s:p.s/HEIGHT()**2}));
    const bmr=lean.map(p=>({...p,v:370+21.6*p.v,s:370+21.6*p.s}));
    const lastDate=new Date(kg.at(-1).t).toLocaleDateString('hr-HR',{day:'numeric',month:'short'});
    const delta=(s,days=28)=>{if(s.length<2)return null;const ago=s.filter(p=>p.t<=Date.now()-days*DAY).at(-1);return ago?s.at(-1).s-ago.s:null;};
    const items=[
      ['fat','Tjelesna masnoća',fat,'%',1,false,.2],
      ['bmi','Indeks tjelesne mase',bmi,'BMI',1,false,.1],
      ['lean','Nemasna masa',lean,'kg',1,true,.2],
      ['kg','Težina',kg,'kg',1,false,.3],
      ['bmr','Bazalni metabolizam',bmr,'kcal',0,true,10]
    ].filter(x=>x[2].length);
    const sec=node(`<section class="bp-section">
      <div class="bp-head"><h2>Kompozicija tijela</h2><small>${lastDate}</small></div>
      ${items.map(([k,label,s,unit,dec,goodUp,eps])=>`<button type="button" class="bp-card" data-comp="${k}">
        <div><span class="bp-card-title">${label} ${chip(delta(s),goodUp,eps)}</span>
        <span class="bp-card-value"><strong data-countup="${s.at(-1).s.toFixed(dec)}" data-decimals="${dec}">0</strong><small>${unit}</small></span></div>
        <svg class="bp-spark" viewBox="0 0 80 28" aria-hidden="true">${spark(s.filter(p=>p.t>=Date.now()-90*DAY))}</svg><span class="bp-chev" aria-hidden="true">›</span></button>`).join('')}
    </section>`);
    sec.querySelectorAll('[data-comp]').forEach(b=>b.onclick=()=>{
      const [k,label,s,unit,,goodUp]=items.find(x=>x[0]===b.dataset.comp);
      const d=delta(s),d90=delta(s,90);
      dialogFor(label,`<div class="bp-sheet"><div class="bp-sheet-big"><strong>${(k==='bmr'?fmt0:fmt1)(s.at(-1).s)}</strong><small>${unit}</small></div>
        <div class="pro-factors"><div class="pro-factor"><small>28 dana</small><span>${d==null?'—':(d>0?'+':'')+fmt1(d)}</span></div><div class="pro-factor"><small>90 dana</small><span>${d90==null?'—':(d90>0?'+':'')+fmt1(d90)}</span></div></div>
        ${chartSvg(s.filter(p=>p.t>=Date.now()-365*DAY),{goal:k==='fat'?Number(data.personalTargets?.fat)||17:null,unit})}
        <p class="muted">${k==='bmi'?'Visina '+fmt1(HEIGHT()*100)+' cm. BMI ne razlikuje mišiće od masti, zato prati i nemasnu masu.':k==='bmr'?'Procjena Katch-McArdle iz nemasne mase.':'Izglađeni trend s Withings vage; točkice su pojedinačna mjerenja.'}</p></div>`);
    });
    return sec;
  }
  function spark(s){
    if(s.length<2)return '';
    const lo=Math.min(...s.map(p=>p.s)),hi=Math.max(...s.map(p=>p.s)),t0=s[0].t,t1=s.at(-1).t;
    const X=t=>2+76*(t-t0)/Math.max(1,t1-t0),Y=v=>24-20*(v-lo)/((hi-lo)||1);
    return `<path d="${s.map((p,i)=>(i?'L':'M')+X(p.t).toFixed(1)+' '+Y(p.s).toFixed(1)).join(' ')}" pathLength="1"/>`;
  }

  // ---------- Sastavljanje taba ----------
  function mount(){
    if(tab!=='progress'||view.querySelector('.bp-root'))return;
    const old=[...view.children];
    const root=node(`<div class="bp-root">
      <div class="bp-seg" role="tablist"><span class="bp-seg-thumb" aria-hidden="true"></span>
        <button type="button" role="tab" data-v="results" aria-selected="${bodyView==='results'}">Rezultati</button>
        <button type="button" role="tab" data-v="recovery" aria-selected="${bodyView==='recovery'}">Oporavak</button></div>
      <div class="bp-panel"></div></div>`);
    root.dataset.v=bodyView;
    const panel=root.querySelector('.bp-panel');
    const more=document.createElement('details');more.className='bp-more';more.innerHTML='<summary>Detaljna statistika</summary>';
    const keep=old.filter(e=>/pro-body|pro-activity|pro-energy/.test(e.className));
    old.filter(e=>!keep.includes(e)).forEach(e=>more.append(e));
    function show(v){
      bodyView=v;root.dataset.v=v;
      root.querySelectorAll('[data-v]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.v===v)));
      panel.replaceChildren();
      if(v==='results'){
        for(const s of [strengthSection(),benchmarkSection()])if(s)panel.append(s);
        const comp=compositionSection();if(comp)panel.append(comp);
        keep.forEach(e=>panel.append(e));
        panel.append(more);
      }else panel.append(recoveryPanel());
      countUp(panel);
      if(!reduce.matches)[...panel.children].slice(0,6).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:450,delay:i*60,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'}));
    }
    root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(b.dataset.v!==bodyView){show(b.dataset.v);window.scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'});}});
    view.replaceChildren(root);
    show(bodyView);
  }
  const base=render;
  render=function(...a){const r=base.apply(this,a);try{mount();}catch(e){console.warn('body-pro',e);}return r;};
  try{mount();}catch(e){console.warn('body-pro',e);}
})();
