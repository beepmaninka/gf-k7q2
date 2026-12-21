// GYMFIT 3D karta mišića, hologramski stil.
// Model: Écorché (github.com/Charleeh/ecorche), CC BY-SA 4.0, na temelju BodyParts3D (DBCLS, CC BY 4.0)
// i Z-Anatomy (Gauthier Kervyn, CC BY-SA 4.0). Pojednostavljen i grupiran u 14 GYMFIT skupina (models/ecorche-gymfit.glb).
// Učitava se lijeno (import()) tek kad se otvori Oporavak. Crta samo dok je vidljiv i dok se nešto miče.
import * as THREE from './vendor/three.module.min.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';
import {EffectComposer} from './vendor/pp/EffectComposer.js';
import {RenderPass} from './vendor/pp/RenderPass.js';
import {UnrealBloomPass} from './vendor/pp/UnrealBloomPass.js';
import {OutputPass} from './vendor/pp/OutputPass.js';

const COLORS={bad:0xff3548,mid:0xffc93c,good:0x35ef91,idle:0x9aaecb};
const MUSCLES=['Prsa','Ramena','Biceps','Triceps','Podlaktice','Core','Leđa','Trapez','Gluteusi','Pregibači kuka','Kvadricepsi','Aduktori','Stražnja loža','Listovi'];
const BACK=['Leđa','Triceps','Gluteusi','Stražnja loža','Listovi','Trapez'];

const modelReady=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('./models/ecorche-gymfit.glb',import.meta.url).href);

// Hologram materijal: AO i tetive iz boja modela, vlakna mišića u shaderu, cijan rub (fresnel), sjaj u boji stanja.
function holo({color,rim,ri,glow=0x000000,gi=0,fib=.6,fibCol=0x9fe6ff}){
  const m=new THREE.MeshStandardMaterial({color,roughness:.9,metalness:0,vertexColors:true});
  const u=m.userData;u.rim={value:new THREE.Color(rim)};u.ri={value:ri};u.glow={value:new THREE.Color(glow)};u.gi={value:gi};u.fib={value:fib};u.fibCol={value:new THREE.Color(fibCol)};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{uRim:u.rim,uRi:u.ri,uGlow:u.glow,uGi:u.gi,uFib:u.fib,uFibCol:u.fibCol});
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 _fiber;varying vec3 vObjP;varying vec3 vObjN;varying vec3 vFib;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvObjP=position;vObjN=normal;vFib=_fiber;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 uRim;uniform float uRi;uniform vec3 uGlow;uniform float uGi;uniform float uFib;uniform vec3 uFibCol;varying vec3 vObjP;varying vec3 vObjN;varying vec3 vFib;float gLine;')
      .replace('#include <color_fragment>',`
float mxc=max(vColor.r,max(vColor.g,vColor.b)),mnc=min(vColor.r,min(vColor.g,vColor.b));
float ao=clamp(mxc*1.1,0.,1.);float tendon=clamp((mnc/max(.001,mxc)-.4)*2.2,0.,1.);
diffuseColor.rgb=diffuse*(.3+.7*ao)*(1.+.3*tendon);
vec3 ft=cross(normalize(vFib+1e-5),normalize(vObjN));float fl=length(ft);ft=ft/max(fl,1e-4);
float fu=dot(vObjP,ft)*430.+sin(dot(vObjP,vFib)*40.)*1.6;float fw=fwidth(fu);
gLine=smoothstep(.35,1.,.5+.5*cos(fu))*(1.-smoothstep(1.2,3.,fw))*smoothstep(.15,.5,fl)*uFib*(1.-tendon*.7);
diffuseColor.rgb*=1.-.45*gLine;`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float fr=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.4);
totalEmissiveRadiance+=uRim*fr*uRi+uGlow*uGi*(.25+.9*ao*(1.-fr)+.9*fr)+uFibCol*gLine*(.06+uGi*.35)*(1.-fr);`);
  };
  return m;
}

function mount(el,{states,onPick}={}){
  const canvas=document.createElement('canvas');canvas.className='m3d-canvas';el.appendChild(canvas);
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){canvas.remove();return null;}
  renderer.setPixelRatio(Math.min(1.75,window.devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;renderer.setClearColor(0x02050b,1);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(26,1,.1,20);camera.position.set(0,.98,4.4);camera.lookAt(0,.9,0);
  scene.add(new THREE.HemisphereLight(0x9fd8ff,0x0a1020,1.1));
  const key=new THREE.DirectionalLight(0xdff3ff,1.2);key.position.set(1.2,2.6,2.8);scene.add(key);
  const fillL=new THREE.DirectionalLight(0x5bcfff,1.0);fillL.position.set(-2.2,1.2,1.5);scene.add(fillL);
  const back1=new THREE.DirectionalLight(0x5bcfff,2.4);back1.position.set(-2,1.8,-2.6);scene.add(back1);
  const back2=new THREE.DirectionalLight(0x4f7dff,1.6);back2.position.set(2.2,1.4,-2.4);scene.add(back2);
  const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(91,207,255,.35)');r.addColorStop(.5,'rgba(60,159,202,.12)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1.3,.6),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.003;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.4,.41,128),new THREE.MeshBasicMaterial({color:0xff3548,transparent:true,opacity:.4}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.005;scene.add(ring);

  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.65,.55,.5);composer.addPass(bloom);composer.addPass(new OutputPass());
  const SC=Object.fromEntries(Object.entries(COLORS).map(([k,v])=>[k,new THREE.Color(v)]));
  const bodyMat=holo({color:0x3d7db0,rim:0x6fd8ff,ri:.75,glow:0x10385a,gi:.3,fib:0});
  const boneMat=holo({color:0x4486b8,rim:0x7fdcff,ri:.8,glow:0x0d3a5c,gi:.2,fib:0});
  const body=new THREE.Group();scene.add(body);
  const pickables=[],muscleMeshes=[];let loaded=false;
  let stateArr=MUSCLES.map(()=>'idle'),picked=null,t0=performance.now();
  function colorize(now=performance.now()){
    const pulse=(Math.sin((now-t0)/170)+1)/2;
    for(const m of muscleMeshes){
      const g=m.userData.gf,st=stateArr[g]||'idle',c=SC[st],mat=m.material;
      const isSel=picked!=null&&MUSCLES[g]===picked,dim=picked!=null&&!isSel;
      const U=mat.userData;
      if(st==='idle'){mat.color.set(0x5d7fa6);U.glow.value.set(0x2a4868);U.gi.value=.45;U.rim.value.set(0xbfd8f2);U.ri.value=1.0;U.fibCol.value.set(0xd6e6ff);}
      else{mat.color.copy(c).multiplyScalar(.5);U.glow.value.copy(c);U.gi.value=.55;U.rim.value.copy(c).lerp(new THREE.Color(0xffffff),.3);U.ri.value=1.1;U.fibCol.value.copy(c).lerp(new THREE.Color(0xffffff),.5);}
      if(isSel){U.gi.value+=.25+.45*pulse;U.ri.value+=.6*pulse;}
      if(dim){U.gi.value*=.35;U.ri.value*=.5;mat.color.multiplyScalar(.55);}
    }
    const d=picked!=null?.5:1;bodyMat.userData.gi.value=.3*d;boneMat.userData.gi.value=.2*d;bodyMat.userData.ri.value=.75*d;
  }
  function paint(st){stateArr=MUSCLES.map(n=>st?.get(n)?.state??'idle');if(loaded)colorize();}
  paint(states);
  let disposed=false;
  modelReady.then(gltf=>{
    if(disposed)return;
    const root=gltf.scene.clone(true);
    root.traverse(o=>{if(!o.isMesh)return;const kind=o.userData.kind;
      if(kind==='muscle'){o.material=holo({color:0x3d7db0,rim:0x6fd8ff,ri:.75,glow:0x10385a,gi:.3,fib:0});muscleMeshes.push(o);}
      else o.material=kind==='bone'?boneMat:bodyMat;
      pickables.push(o);});
    const box=new THREE.Box3().setFromObject(root),c=new THREE.Vector3();box.getCenter(c);
    root.position.set(-c.x,-box.min.y,-c.z);
    body.add(root);loaded=true;colorize();intro=0;dirty=true;loop();
  }).catch(e=>{console.warn('3D model',e);});

  // Interakcija: povuci za okretanje, tap za mišić
  let rotY=-.35,vel=0,auto=true,drag=null,dirty=true;
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
  canvas.style.touchAction='pan-y';
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,last:e.clientX,t:performance.now(),moved:0};auto=false;vel=0;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.last;drag.moved+=Math.abs(dx)+Math.abs(e.clientY-drag.y)*.2;drag.last=e.clientX;rotY+=dx*.012;vel=dx*.012;dirty=true;});
  const up=e=>{
    if(!drag)return;const tap=drag.moved<8;drag=null;
    if(tap){const r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
      ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(pickables,false)[0];
      let name=null;if(hit&&hit.object.userData.kind==='muscle')name=MUSCLES[hit.object.userData.gf]??null;setPick(name);onPick?.(name);}
  };
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',()=>{drag=null;});

  function setPick(name){picked=name;t0=performance.now();colorize(performance.now());dirty=true;}
  function faceFor(name){ // okreni prema mišiću
    return BACK.includes(name)?Math.PI:0;
  }
  function pick(name){
    setPick(name);auto=false;
    if(name!=null){const target=faceFor(name);let d=((target-rotY)%(Math.PI*2)+Math.PI*3)%(Math.PI*2)-Math.PI;spinTo=rotY+d;}
  }
  let spinTo=null;

  function resize(){const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(w,h);bloom.resolution.set(w/2,h/2);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}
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
      if(!loaded){raf=requestAnimationFrame(frame);return;}
      if(animating||dirty){
        const e=1-Math.pow(1-intro,3);
        body.rotation.y=rotY;body.position.y=(1-e)*-.15;body.scale.setScalar(.92+.08*e);
        ring.material.opacity=.35*e;
        if(picked!=null)colorize(now);
        composer.render();dirty=false;
      }
      raf=requestAnimationFrame(frame);
    });
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastT=performance.now();loop();}});
  loop();
  return {
    pick,update(st){paint(st);dirty=true;},
    dispose(){disposed=true;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();renderer.dispose();canvas.remove();}
  };
}

window.gymfit3D={mount,COLORS};
window.dispatchEvent(new Event('gymfit3d-ready'));
