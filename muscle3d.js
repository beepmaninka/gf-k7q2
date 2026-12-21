// GYMFIT 3D karta mišića: vlastiti stilizirani anatomski model (three.js), bez vanjskih modela.
// Učitava se lijeno (import()) tek kad se otvori Oporavak. Crta samo dok je vidljiv i dok se nešto miče.
import * as THREE from './vendor/three.module.min.js';

const COLORS={bad:0xff4d66,mid:0xffb547,good:0x3ddc97,idle:0x5d6276};
const BASE=0x30354a;

const ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
// Meki "prozor": 1 unutar [lo,hi], glatko pada na 0 kroz širinu soft
const win=(x,lo,hi,soft)=>ss(lo-soft,lo+soft*.2,x)*(1-ss(hi-soft*.2,hi+soft,x));
const wrapPi=a=>Math.atan2(Math.sin(a),Math.cos(a));

function smoothProfile(pts,n=90){
  // Catmull-Rom kroz [r,y] točke → glatki profil
  const out=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    const steps=Math.max(2,Math.round(n/(pts.length-1)));
    for(let k=0;k<steps;k++){const t=k/steps,t2=t*t,t3=t2*t;
      const f=j=>.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3);
      out.push(new THREE.Vector2(Math.max(0,f(0)),f(1)));}
  }
  out.push(new THREE.Vector2(...pts.at(-1)));
  return out;
}

// Svaki dio tijela je lathe; regije mišića se "slikaju" po vrhovima i blago izbočuju (reljef).
function part(profile,{segs=72,zScale=1,region,side=1,bulge=.012}){
  const g=new THREE.LatheGeometry(smoothProfile(profile,220),segs);
  g.scale(1,1,zScale);
  const pos=g.attributes.position,n=pos.count;
  const mIdx=new Int16Array(n).fill(-1),mW=new Float32Array(n);
  g.computeVertexNormals();
  const nor=g.attributes.normal;
  for(let i=0;i<n;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const th=Math.atan2(side*x,z/zScale); // 0 = naprijed, + = vanjska strana
    const r=region?region(y,th):null;
    if(r&&r[1]>0){mIdx[i]=MUSCLES.indexOf(r[0]);mW[i]=r[1];
      const d=bulge*Math.min(1,r[1])*(r[2]??1);
      pos.setXYZ(i,x+nor.getX(i)*d,y+nor.getY(i)*d,z+nor.getZ(i)*d);}
  }
  g.computeVertexNormals();
  g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
  g.userData={mIdx,mW};
  return g;
}
const MUSCLES=['Prsa','Ramena','Biceps','Triceps','Podlaktice','Core','Leđa','Trapez','Gluteusi','Pregibači kuka','Kvadricepsi','Aduktori','Stražnja loža','Listovi'];
const best=(...c)=>c.filter(Boolean).reduce((a,b)=>b[1]>a[1]?b:a,['',0]);

// Mišić = jedna ili više elipsa u prostoru (visina y, kut oko osi). Razmaci između elipsa daju anatomske "brazde".
const E=(y,t,yc,tc,ry,rt)=>{const d=((y-yc)/ry)**2+((t-tc)/rt)**2;return ss(0,.42,1-d);};
const mx=(...v)=>Math.max(...v);
function torsoRegion(y,th){
  const a=Math.abs(th),bk=Math.PI-a;
  return best(
    ['Prsa',E(y,a,1.305,.56,.085,.6),1.3],
    ['Ramena',E(y,a,1.39,1.45,.06,.32),1],
    ['Core',mx(...[1.165,1.09,1.015,.94].map(yc=>E(y,a,yc,.2,.036,.19))),1],
    ['Core',E(y,a,1.04,1.02,.13,.32),.8],
    ['Trapez',mx(E(y,bk,1.40,0,.1,.85),E(y,bk,1.26,0,.1,.3)),1.1],
    ['Leđa',mx(E(y,a,1.2,2.18,.15,.55),E(y,bk,1.03,.22,.11,.15)),1.25],
    ['Gluteusi',E(y,a,.875,2.6,.1,.62),1.4],
    ['Pregibači kuka',E(y,a,.88,.62,.045,.2),.7]
  );
}
function legRegion(y,th){
  const a=Math.abs(th),bk=Math.PI-a;
  return best(
    ['Kvadricepsi',mx(E(y,th,.675,.05,.17,.5),E(y,th,.64,.92,.15,.48),E(y,th,.55,-.7,.085,.42)),1.4],
    ['Aduktori',E(y,th,.72,-1.65,.13,.5),1],
    ['Stražnja loža',E(y,bk,.65,.42,.155,.42),1.25],
    ['Gluteusi',E(y,bk,.855,.6,.06,1.1),1.3],
    ['Listovi',E(y,bk,.31,.45,.12,.45),1.5]
  );
}
function armRegion(y,th){
  const a=Math.abs(th),bk=Math.PI-a;
  return best(
    ['Ramena',E(y,a,-.03,1.4,.11,1.9),1.45],
    ['Biceps',E(y,th,-.215,-.05,.105,1.0),1.4],
    ['Triceps',E(y,bk,-.2,.2,.12,.75),1.25],
    ['Podlaktice',mx(E(y,th,-.43,.3,.12,1.3),E(y,bk,-.43,.4,.11,.9)),1.05]
  );
}

function buildBody(){
  const body=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.06});
  const plain=new THREE.MeshStandardMaterial({color:BASE,roughness:.55,metalness:.06});
  const meshes=[];
  const addPart=(parent,geo,pos=[0,0,0],rot=[0,0,0])=>{const m=new THREE.Mesh(geo,geo.userData.mIdx?mat:plain);m.position.set(...pos);m.rotation.set(...rot);parent.add(m);if(geo.userData.mIdx)meshes.push(m);return m;};
  const sph=new THREE.SphereGeometry(1,48,32);
  const ell=(parent,pos,scale)=>{const m=new THREE.Mesh(sph,plain);m.position.set(...pos);m.scale.set(...scale);parent.add(m);return m;};

  ell(body,[0,1.665,.008],[.09,.115,.102]);              // glava
  ell(body,[0,1.6,.035],[.062,.05,.07]);                  // čeljust
  addPart(body,part([[0,1.44],[.056,1.45],[.054,1.52],[.05,1.6],[0,1.61]],{segs:40,region:(y,th)=>best(['Trapez',win(y,1.46,1.56,.03)*win(Math.abs(th),1.3,2.6,.2),.6])}));
  addPart(body,part([[0,.79],[.13,.8],[.168,.84],[.172,.9],[.158,.98],[.146,1.05],[.15,1.12],[.168,1.2],[.192,1.28],[.205,1.35],[.2,1.41],[.16,1.455],[.09,1.48],[.05,1.5],[0,1.505]],{segs:150,zScale:.62,region:torsoRegion,bulge:.016}));

  for(const s of [-1,1]){
    const leg=new THREE.Group();leg.position.set(s*.09,0,0);leg.rotation.z=s*.015;body.add(leg);
    addPart(leg,part([[0,.035],[.036,.04],[.042,.08],[.046,.14],[.056,.22],[.063,.3],[.057,.38],[.046,.45],[.048,.5],[.06,.57],[.074,.66],[.086,.76],[.092,.84],[.07,.89],[0,.9]],{segs:110,zScale:.96,region:legRegion,side:s,bulge:.011}));
    ell(leg,[0,.028,.04],[.041,.028,.1]);
    const arm=new THREE.Group();arm.position.set(s*.205,1.415,0);arm.rotation.z=s*.12;body.add(arm);
    addPart(arm,part([[0,-.585],[.025,-.58],[.03,-.54],[.038,-.45],[.04,-.37],[.035,-.31],[.04,-.25],[.047,-.16],[.056,-.06],[.058,.01],[.03,.05],[0,.055]],{segs:90,zScale:.92,region:armRegion,side:s,bulge:.01}));
    ell(arm,[0,-.64,0],[.028,.055,.017]);
  }
  return {body,meshes};
}

function mount(el,{states,onPick}={}){
  const canvas=document.createElement('canvas');canvas.className='m3d-canvas';el.appendChild(canvas);
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){canvas.remove();return null;}
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.3;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(26,1,.1,20);camera.position.set(0,1.0,4.5);camera.lookAt(0,.92,0);
  scene.add(new THREE.HemisphereLight(0xcfd6ff,0x14161d,1.1));
  const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(1.6,2.6,2.4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xff6b81,2.4);rim.position.set(-2.2,1.6,-2.5);scene.add(rim);
  const rim2=new THREE.DirectionalLight(0x7fb3ff,1.3);rim2.position.set(2.4,1.2,-2.2);scene.add(rim2);
  // Sjena na podu
  const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1.1,.5),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.005;scene.add(floor);
  // Prsten ispod figure
  const ring=new THREE.Mesh(new THREE.RingGeometry(.36,.375,64),new THREE.MeshBasicMaterial({color:0xff4d66,transparent:true,opacity:.35}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.006;scene.add(ring);

  const {body,meshes}=buildBody();scene.add(body);
  const muscles=meshes;
  const base=new THREE.Color(BASE),tmp=new THREE.Color(),idleC=new THREE.Color(0x6b7189);
  let stateArr=MUSCLES.map(()=>'idle'),picked=null,t0=performance.now();
  const SC=Object.fromEntries(Object.entries(COLORS).map(([k,v])=>[k,new THREE.Color(v)]));SC.idle=idleC;
  const white=new THREE.Color(0xffffff);
  function colorize(now=0){
    const pulse=(Math.sin((now-t0)/170)+1)/2;
    const pc=MUSCLES.map((n,k)=>{const c=SC[stateArr[k]].clone();if(picked!=null){if(n===picked)c.lerp(white,.12+.28*pulse);else c.multiplyScalar(.55);}return c;});
    const bc=picked!=null?base.clone().multiplyScalar(.8):base;
    for(const m of meshes){
      const {mIdx,mW}=m.geometry.userData,arr=m.geometry.attributes.color.array;
      for(let i=0,j=0;i<mIdx.length;i++,j+=3){
        const k=mIdx[i];
        if(k<0){arr[j]=bc.r;arr[j+1]=bc.g;arr[j+2]=bc.b;continue;}
        const w=ss(.02,.35,mW[i]),c=pc[k];
        arr[j]=bc.r+(c.r-bc.r)*w;arr[j+1]=bc.g+(c.g-bc.g)*w;arr[j+2]=bc.b+(c.b-bc.b)*w;
      }
      m.geometry.attributes.color.needsUpdate=true;
    }
  }
  function paint(st){stateArr=MUSCLES.map(n=>st?.get(n)?.state??'idle');colorize();}
  paint(states);

  // Interakcija: povuci za okretanje, tap za mišić
  let rotY=-.35,vel=0,auto=true,drag=null,dirty=true;
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  canvas.style.touchAction='pan-y';
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,last:e.clientX,t:performance.now(),moved:0};auto=false;vel=0;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.last;drag.moved+=Math.abs(dx)+Math.abs(e.clientY-drag.y)*.2;drag.last=e.clientX;rotY+=dx*.012;vel=dx*.012;dirty=true;});
  const up=e=>{
    if(!drag)return;const tap=drag.moved<8;drag=null;
    if(tap){const r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
      ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(muscles,false)[0];
      let name=null;if(hit?.face){const g=hit.object.geometry.userData;const vs=[hit.face.a,hit.face.b,hit.face.c].filter(v=>g.mIdx[v]>=0&&g.mW[v]>.3);if(vs.length)name=MUSCLES[g.mIdx[vs[0]]];}setPick(name);onPick?.(name);}
  };
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',()=>{drag=null;});

  function setPick(name){picked=name;t0=performance.now();colorize(performance.now());dirty=true;}
  function faceFor(name){ // okreni prema mišiću
    const back=['Leđa','Triceps','Gluteusi','Stražnja loža','Listovi','Trapez'].includes(name);
    return back?Math.PI:0;
  }
  function pick(name){
    setPick(name);auto=false;
    if(name!=null){const target=faceFor(name);let d=((target-rotY)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;spinTo=rotY+d;}
  }
  let spinTo=null;

  function resize(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
  const ro=new ResizeObserver(resize);ro.observe(el);resize();

  let lastPaint=0,visible=true,raf=0,lastT=performance.now(),intro=0;
  const io=new IntersectionObserver(([en])=>{visible=en.isIntersecting;if(visible)loop();});io.observe(el);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function loop(){
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(function frame(now){
      if(!visible||document.hidden)return;
      const dt=Math.min(.05,(now-lastT)/1000);lastT=now;
      let animating=false;
      if(intro<1){intro=Math.min(1,intro+dt*1.6);animating=true;}
      if(auto&&!reduce){rotY+=dt*.45;animating=true;}
      if(!drag&&Math.abs(vel)>.0005){rotY+=vel;vel*=.92;animating=true;}
      if(spinTo!=null){rotY+=(spinTo-rotY)*Math.min(1,dt*7);if(Math.abs(spinTo-rotY)<.002){rotY=spinTo;spinTo=null;}animating=true;}
      if(picked!=null)animating=true;
      if(animating||dirty){
        const e=1-Math.pow(1-intro,3);
        body.rotation.y=rotY;body.position.y=(1-e)*-.15;body.scale.setScalar(.92+.08*e);
        ring.material.opacity=.35*e;
        if(picked!=null&&now-(lastPaint||0)>60){colorize(now);lastPaint=now;}
        renderer.render(scene,camera);dirty=false;
      }
      raf=requestAnimationFrame(frame);
    });
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastT=performance.now();loop();}});
  loop();
  return {
    pick,update(st){paint(st);dirty=true;},
    dispose(){cancelAnimationFrame(raf);ro.disconnect();io.disconnect();renderer.dispose();canvas.remove();}
  };
}

window.gymfit3D={mount,COLORS};
window.dispatchEvent(new Event('gymfit3d-ready'));
