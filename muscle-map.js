// GYMFIT hologram karta oporavka: neutralna plava ilustracija (body-map/body.webp) i maska mišića (body-map/mask.png).
// Maska: R = redni broj skupine × 16, G = jačina. Boja stanja nanosi se na svjetlinu ilustracije pa vlakna ostaju vidljiva.
(()=>{
  const MUSCLES=['Prsa','Ramena','Biceps','Triceps','Podlaktice','Core','Leđa','Trapez','Gluteusi','Pregibači kuka','Kvadricepsi','Aduktori','Stražnja loža','Listovi'];
  const BACK=['Leđa','Triceps','Gluteusi','Stražnja loža','Listovi','Trapez'];
  const COLORS={bad:[255,45,66],mid:[255,196,40],good:[38,240,130],idle:[176,190,214]};
  const GAIN={bad:1.12,mid:1.05,good:1.05,idle:.8};
  const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
  const pixels=img=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);return x.getImageData(0,0,c.width,c.height);};
  let ready=null;
  const assets=()=>ready??=Promise.all([load('body-map/body.webp'),load('body-map/mask.png')]).then(([b,m])=>{
    const base=pixels(b),mask=pixels(m).data,n=base.width*base.height;
    const idx=new Uint8Array(n),wt=new Uint8Array(n);
    for(let i=0;i<n;i++){idx[i]=Math.round(mask[i*4]/16);wt[i]=mask[i*4+1];}
    // Težište svake skupine sprijeda (lijeva polovica slike) i straga (desna), za kadriranje na mišić
    const sums=MUSCLES.map(()=>[[0,0,0],[0,0,0]]);
    for(let y=0,i=0;y<base.height;y++)for(let x=0;x<base.width;x++,i++)if(idx[i]&&wt[i]>90){const q=sums[idx[i]-1][x<base.width/2?0:1];q[0]+=x;q[1]+=y;q[2]++;}
    const centers=new Map(MUSCLES.map((m,k)=>{const [f,b]=sums[k],q=(BACK.includes(m)&&b[2]>f[2]*.6)||!f[2]?b:f;return [m,{x:q[0]/q[2]/base.width,y:q[1]/q[2]/base.height}];}));
    return {w:base.width,h:base.height,base:base.data,idx,wt,centers};
  }).catch(e=>{ready=null;throw e;});

  // Sloj u boji za zadane skupine (proziran izvan mišića)
  function layer(canvas,a,colorOf){
    canvas.width=a.w;canvas.height=a.h;
    const x=canvas.getContext('2d'),out=x.createImageData(a.w,a.h),o=out.data,cols=[null,...MUSCLES.map(colorOf)];
    for(let i=0,p=0;i<a.idx.length;i++,p+=4){
      const c=a.idx[i]&&cols[a.idx[i]];if(!c)continue;
      const v=Math.min(1,Math.max(a.base[p],a.base[p+1],a.base[p+2])/255*c.gain);
      const hot=Math.max(0,(v-.78)/.22);const white=hot*hot*.85,lum=Math.min(1,.1+v*1.12);
      for(let k=0;k<3;k++)o[p+k]=(c.rgb[k]*(1-white)+255*white)*lum;
      o[p+3]=a.wt[i];
    }
    x.putImageData(out,0,0);
  }

  async function mount(el,{states,onPick,only=false}={}){
    const a=await assets();
    el.classList.remove('has-pick');
    el.innerHTML=`<div class="mm-scene" style="aspect-ratio:${a.w}/${a.h}"><img src="body-map/body.webp" alt="" draggable="false"><canvas class="mm-glow"></canvas><canvas class="mm-color"></canvas><canvas class="mm-pulse"></canvas><canvas class="mm-pick"></canvas></div>`;
    const scene=el.firstElementChild,[glow,color,pulse,pickC]=scene.querySelectorAll('canvas');
    // Razina 0–1 (aktivni trening): od hladnog tona tijela do užarene crvene
    const heat=l=>{const t=l?.35+.65*l:0;return {rgb:[120,150,205].map((v,k)=>v+(COLORS.bad[k]-v)*t),gain:.8+.4*l,s:'live'};};
    const tint=m=>{if(only&&!states.has(m))return null;const l=states.get(m)?.level;if(l!=null)return heat(l);const s=states.get(m)?.state??'idle';return {rgb:COLORS[s],gain:GAIN[s],s};};
    function paint(){
      layer(color,a,tint);
      // Mekani sjaj: mala kopija sloja, zamućena CSS filterom
      glow.width=Math.round(a.w/4);glow.height=Math.round(a.h/4);glow.getContext('2d').drawImage(color,0,0,glow.width,glow.height);
      // Sloj za pulsiranje zauzima memoriju samo kad ima umornih mišića
      if(MUSCLES.some(m=>tint(m)?.s==='bad'))layer(pulse,a,m=>{const t=tint(m);return t?.s==='bad'?{rgb:t.rgb,gain:1.45}:null;});else pulse.width=pulse.height=1;
    }
    paint();
    let picked=null,view='both';
    function setView(v){view=v;el.dataset.view=v;}
    function pick(m,zoom=true){
      picked=MUSCLES.includes(m)?m:null;
      el.classList.toggle('has-pick',!!picked);
      if(picked){layer(pickC,a,x=>x===picked?{rgb:tint(x).rgb,gain:1.5}:null);if(zoom&&view!=='both')setView(BACK.includes(m)?'back':'front');}
      return view;
    }
    // Istakni više skupina odjednom (npr. sve spremne); prazan popis vraća puni prikaz
    function focus(list){
      picked=null;el.classList.toggle('has-pick',list.length>0);
      if(list.length)layer(pickC,a,x=>list.includes(x)?{rgb:tint(x).rgb,gain:1.25}:null);
    }
    function hit(e){
      const r=scene.getBoundingClientRect(),cx=(e.clientX-r.left)/r.width*a.w,cy=(e.clientY-r.top)/r.height*a.h;
      // najbliži mišić unutar ~14 px prsta
      const R=14*a.w/r.width;let best=null,bd=1e9;
      for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(a.h,cy+R);y+=2)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(a.w,cx+R);x+=2){
        const i=y*a.w+x;if(!a.idx[i]||a.wt[i]<90)continue;const d=(x-cx)**2+(y-cy)**2;if(d<bd&&d<=R*R){bd=d;best=MUSCLES[a.idx[i]-1];}}
      return best;
    }
    scene.addEventListener('click',e=>{const m=hit(e),next=m===picked?null:m;pick(next,false);onPick?.(next);});
    setView('both');
    return {pick,setView,focus,center:m=>a.centers.get(m),update(next){states=next;paint();}};
  }
  window.gymfitMap={mount};
})();
