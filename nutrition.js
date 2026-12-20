'use strict';
function parseWithings(csv,unit){
  const lines=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const separator=lines[0].includes(';')?';':',';
  const cells=line=>line.split(separator===';'?/;(?=(?:[^"]*"[^"]*")*[^"]*$)/:/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(s=>s.trim().replace(/^"|"$/g,''));
  const headings=cells(lines.shift()).map(s=>s.toLowerCase());
  const dateIndex=headings.findIndex(x=>/^(date|datum|timestamp)/.test(x));
  const weightIndex=headings.findIndex(x=>/^(weight|težina|poids|gewicht)\b/.test(x));
  const fatIndex=headings.findIndex(x=>/^(fat|masnoća|masse grasse|fett)/.test(x));
  if(dateIndex<0||weightIndex<0)throw Error('Odaberi Withings CSV s mjerenjima težine.');
  const massScale=/\blbs?\b/.test(headings[weightIndex])||unit==='lb'?.45359237:1;
  const fatPercent=fatIndex>=0&&/%|percent/.test(headings[fatIndex]);
  const number=value=>Number(value?.replace(',','.'));
  return lines.flatMap(line=>{
    const values=cells(line);
    const day=values[dateIndex]?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    const date=day?Date.parse(day+'T12:00:00Z'):Date.parse(values[dateIndex]);
    const kg=number(values[weightIndex])*massScale;
    if(!Number.isFinite(date)||kg<20||kg>500||!Number.isFinite(kg))return [];
    const fatRaw=number(values[fatIndex]);
    const fraction=fatPercent?fatRaw:fatRaw*massScale/kg*100;
    return [{date,kg:Math.round(kg*100)/100,fat:fraction>0&&fraction<75?Math.round(fraction*100)/100:0,source:'Withings'}];
  });
}
function nutritionTrend(measurements,today=dateKey()){
  const daily=new Map();
  for(const m of [...measurements].sort((a,b)=>new Date(a.date)-new Date(b.date))){
    const day=dateKey(m.date),previous=daily.get(day)??{};
    daily.set(day,{kg:m.kg||previous.kg,fat:m.fat||previous.fat});
  }
  const window=(start,end)=>[...daily].filter(([day])=>day>=shiftDate(today,start)&&day<=shiftDate(today,end)).map(([,m])=>m);
  const now=window(-6,0),past=window(-13,-7);
  const avg=(items,key)=>{const values=items.map(m=>m[key]).filter(x=>Number.isFinite(x)&&x>0);return values.length>=3?values.reduce((a,b)=>a+b,0)/values.length:null;};
  const latest=avg(now,'kg'),baseline=avg(past,'kg');
  const fat=avg(now,'fat'),oldFat=avg(past,'fat');
  if(latest==null||baseline==null)return {message:'Za preporuku trebaju barem tri dana s mjerenjima u svakom od zadnja dva sedmodnevna razdoblja.'};
  const delta=latest-baseline;
  const fatDelta=fat!=null&&oldFat!=null?fat-oldFat:null;
  let message;
  if(delta < -baseline*.005)message='Prosjek težine već pada brže od 0,5 % tjedno. Za cilj očuvanja snage nemoj povećavati deficit.';
  else if(delta <= -baseline*.002||fatDelta!=null&&fatDelta<=-.5)message='Trend već ide u smjeru tvog cilja. Zadrži sadašnji unos i usporedi idući tjedni prosjek.';
  else message='Ako ti je prioritet smanjiti masnoću, probaj 150–250 kcal dnevno ispod održavanja. Prati još dva tjedna i kako ti idu serije.';
  return {delta,fatDelta,message};
}
function renderNutrition(){
  const panel=document.createElement('section');panel.className='card';
  const trend=nutritionTrend(data.measurements??[]);
  const signed=n=>(n>=0?'+':'')+formatNumber(n);
  panel.innerHTML=`<div class="eyebrow">Prehrana i kompozicija</div><h2>Smjer kalorijskog unosa</h2>${trend.delta!=null?`<div class="group"><strong>${signed(trend.delta)} kg</strong>${trend.fatDelta!=null?`<strong>${signed(trend.fatDelta)} postotnih bodova masnoće</strong>`:''}</div><small>Zadnjih 7 dana prema prethodnih 7</small>`:''}<p>${trend.message}</p><small>Savjet koristi prosjeke. Masnoća s pametne vage je procjena, a kalorije održavanja ovise od stvarnog unosa i aktivnosti.</small><details><summary>Uvezi Withings mjerenja</summary><p>U Withings aplikaciji otvori Profil → Postavke → Export All Health Data. Iz arhive odaberi CSV s težinom.</p><form id="withingsImport"><label>Jedinica u izvozu<select name="unit"><option value="kg">Kilogrami (kg)</option><option value="lb">Funte (lb)</option></select></label><label>CSV s težinom<input name="file" type="file" accept=".csv,text/csv" required></label><button class="quiet">Uvezi mjerenja</button></form><p id="withingsStatus" aria-live="polite"></p></details>`;
  view.append(panel);
  panel.querySelector('form').onsubmit=async event=>{
    event.preventDefault();
    const status=panel.querySelector('#withingsStatus');
    const form=new FormData(event.currentTarget);
    try{
      const fresh=parseWithings(await form.get('file').text(),form.get('unit'));
      if(!fresh.length)throw Error('Nema čitljivih redaka s težinom u datoteci.');
      const measurements=data.measurements??[];
      const keys=new Set(measurements.filter(x=>x.source==='Withings').map(x=>[x.date,x.kg,x.fat].join('|')));
      let added=0;
      for(const measure of fresh){
        const key=[measure.date,measure.kg,measure.fat].join('|');
        if(keys.has(key))continue;
        measurements.push(measure);keys.add(key);added++;
      }
      data.measurements=measurements.sort((a,b)=>new Date(b.date)-new Date(a.date));save();render();
      const report=document.querySelector('#withingsStatus');
      report.closest('details').open=true;
      report.textContent=added?'Uvezeno mjerenja: '+added+'.':'Sva ta mjerenja već su spremljena.';
    }catch(error){status.textContent=error.message;}
  };
}
