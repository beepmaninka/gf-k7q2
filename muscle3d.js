// GYMFIT 3D karta mišića. Tijelo: MakeHuman bazni model (CC0), mišićna građa i mape mišića
// pripremljene unaprijed u body.bin. Boje stanja i isticanje rade se u shaderu.
// Učitava se lijeno (import()) tek kad se otvori Oporavak. Crta samo dok je vidljiv i dok se nešto miče.
import * as THREE from './vendor/three.module.min.js';

const COLORS={bad:0xff4d66,mid:0xffb547,good:0x3ddc97,idle:0x6b7189};
const BASE=0x343a4d;
const MUSCLES=['Prsa','Ramena','Biceps','Triceps','Podlaktice','Core','Leđa','Trapez','Gluteusi','Pregibači kuka','Kvadricepsi','Aduktori','Stražnja loža','Listovi'];
const BACK=['Leđa','Triceps','Gluteusi','Stražnja loža','Listovi','Trapez'];
const HEIGHT=1.8;

// Loop subdivizija u pregledniku (isti redoslijed kao priprema podataka), da datoteka ostane mala.
function loopSubdivide(P,I,nv){
  const nt=I.length/3,keys=new Int32Array(nt*3);
  for(let t=0;t<nt;t++)for(let k=0;k<3;k++){const a=I[t*3+k],b=I[t*3+(k+1)%3];keys[t*3+k]=Math.min(a,b)*nv+Math.max(a,b);}
  const sorted=keys.slice().sort();const uk=[];for(let i=0;i<sorted.length;i++)if(i===0||sorted[i]!==sorted[i-1])uk.push(sorted[i]);
  const ne=uk.length,eid=new Map();uk.forEach((k,i)=>eid.set(k,i));
  const cnt=new Uint8Array(ne),os=new Float32Array(ne*3),te=new Int32Array(nt*3);
  for(let t=0;t<nt;t++)for(let k=0;k<3;k++){const e=eid.get(keys[t*3+k]);te[t*3+k]=e;cnt[e]++;const o=I[t*3+(k+2)%3];os[e*3]+=P[o*3];os[e*3+1]+=P[o*3+1];os[e*3+2]+=P[o*3+2];}
  const out=new Float32Array((nv+ne)*3),deg=new Uint16Array(nv),nb=new Float32Array(nv*3),bnd=new Uint8Array(nv);
  for(let e=0;e<ne;e++){const a=Math.floor(uk[e]/nv),b=uk[e]%nv;deg[a]++;deg[b]++;
    for(let c=0;c<3;c++){nb[a*3+c]+=P[b*3+c];nb[b*3+c]+=P[a*3+c];
      out[(nv+e)*3+c]=cnt[e]===1?(P[a*3+c]+P[b*3+c])/2:.375*(P[a*3+c]+P[b*3+c])+.125*os[e*3+c];}
    if(cnt[e]===1){bnd[a]=1;bnd[b]=1;}}
  for(let v=0;v<nv;v++){const k=deg[v];const beta=k>3?3/(8*k):3/16;
    for(let c=0;c<3;c++)out[v*3+c]=(bnd[v]||!k)?P[v*3+c]:(1-k*beta)*P[v*3+c]+beta*nb[v*3+c];}
  const idx=new Uint32Array(nt*12);
  for(let t=0;t<nt;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2],ab=nv+te[t*3],bc=nv+te[t*3+1],ca=nv+te[t*3+2];
    idx.set([a,ab,ca],t*3);idx.set([ab,b,bc],(nt+t)*3);idx.set([ca,bc,c],(2*nt+t)*3);idx.set([ab,bc,ca],(3*nt+t)*3);}
  return {pos:out,idx,count:nv+ne};
}

let bodyData=null;
const bodyReady=fetch(new URL('./body.bin',import.meta.url)).then(r=>{if(!r.ok)throw new Error('body.bin');return r.arrayBuffer();}).then(buf=>{
  const dv=new DataView(buf);const nv=dv.getUint32(4,true),ni=dv.getUint32(8,true),ne=dv.getUint32(12,true);
  const f=new Float32Array(buf.slice(16,40));let o=40;
  const q=new Uint16Array(buf,o,nv*3);o+=nv*6;
  const tri=new Uint16Array(buf,o,ni*3);o+=ni*6;
  const ns=nv+ne;const mi=new Uint8Array(buf,o,ns);o+=ns;const mw=new Uint8Array(buf,o,ns);
  const s=HEIGHT/(f[4]*65535);const P=new Float32Array(nv*3);
  for(let v=0;v<nv;v++){P[v*3]=(f[0]+q[v*3]*f[3])*s;P[v*3+1]=(q[v*3+1]*f[4])*s;P[v*3+2]=(f[2]+q[v*3+2]*f[5])*s;}
  const sub=loopSubdivide(P,tri,nv);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(sub.pos,3));
  g.setIndex(new THREE.BufferAttribute(sub.idx,1));
  g.setAttribute('aMus',new THREE.BufferAttribute(Float32Array.from(mi),1));
  g.setAttribute('aW',new THREE.BufferAttribute(Float32Array.from(mw,x=>x/255),1));
  g.computeVertexNormals();g.computeBoundingBox();
  const c=new THREE.Vector3();g.boundingBox.getCenter(c);g.translate(0,0,-c.z);
  bodyData={g,mi,mw};return bodyData;
});

function makeMaterial(uniforms){
  const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.5,metalness:.04});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms);
    sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
attribute float aMus;attribute float aW;uniform vec3 uCol[14];uniform vec3 uBase;uniform float uPick;uniform float uPulse;
varying vec3 vMusCol;varying float vW;varying float vSel;`).replace('#include <begin_vertex>',`#include <begin_vertex>
int mIdx=int(aMus+.5);vMusCol=uBase;vSel=0.;
if(mIdx<14){vMusCol=uCol[mIdx];if(uPick>-.5){if(abs(aMus-uPick)<.5){vSel=1.;}}}
vW=aW;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 uBase;uniform float uPick;uniform float uPulse;varying vec3 vMusCol;varying float vW;varying float vSel;`).replace('#include <color_fragment>',`#include <color_fragment>
float fill=smoothstep(.30,.46,vW);
float edge=smoothstep(.16,.30,vW)*(1.-smoothstep(.34,.5,vW));
vec3 base=uBase;
vec3 mc=vMusCol;
if(uPick>-.5){ if(vSel>.5){mc=mix(mc,vec3(1.),.10+.22*uPulse);} else {mc=mix(base,mc,.3);base*=.8;} }
vec3 col=mix(base,mc,fill);
col*=1.-.38*edge;
diffuseColor.rgb=col;`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
totalEmissiveRadiance+=vec3(.42,.26,.40)*fr*.55+mix(vec3(0.),diffuseColor.rgb,fill)*.10;`);
  };
  return m;
}

function mount(el,{states,onPick}={}){
  const canvas=document.createElement('canvas');canvas.className='m3d-canvas';el.appendChild(canvas);
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){canvas.remove();return null;}
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(26,1,.1,20);camera.position.set(0,1.0,4.5);camera.lookAt(0,.92,0);
  scene.add(new THREE.HemisphereLight(0xd6dcff,0x181a22,1.25));
  const key=new THREE.DirectionalLight(0xffffff,2.3);key.position.set(1.4,2.8,2.6);scene.add(key);
  const fill=new THREE.DirectionalLight(0xb8c4ff,.7);fill.position.set(-2,1,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xff6b81,2.2);rim.position.set(-2.2,1.6,-2.5);scene.add(rim);
  const rim2=new THREE.DirectionalLight(0x7fb3ff,1.4);rim2.position.set(2.4,1.2,-2.2);scene.add(rim2);
  const shadowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(1.0,.45),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));
  floor.rotation.x=-Math.PI/2;floor.position.y=.005;scene.add(floor);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.36,.372,96),new THREE.MeshBasicMaterial({color:0xff4d66,transparent:true,opacity:.35}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.006;scene.add(ring);

  const SC=Object.fromEntries(Object.entries(COLORS).map(([k,v])=>[k,new THREE.Color(v)]));
  const uniforms={uCol:{value:MUSCLES.map(()=>SC.idle.clone())},uBase:{value:new THREE.Color(BASE)},uPick:{value:-1},uPulse:{value:0}};
  const body=new THREE.Group();scene.add(body);
  let mesh=null;const muscles=[];
  let stateArr=MUSCLES.map(()=>'idle'),picked=null,t0=performance.now();
  function colorize(now=performance.now()){
    uniforms.uPulse.value=(Math.sin((now-t0)/170)+1)/2;
    uniforms.uPick.value=picked!=null?MUSCLES.indexOf(picked):-1;
    MUSCLES.forEach((n,k)=>uniforms.uCol.value[k].copy(SC[stateArr[k]]||SC.idle));
  }
  function paint(st){stateArr=MUSCLES.map(n=>st?.get(n)?.state??'idle');colorize();}
  paint(states);
  bodyReady.then(d=>{if(disposed)return;mesh=new THREE.Mesh(d.g,makeMaterial(uniforms));body.add(mesh);muscles.push(mesh);intro=0;dirty=true;loop();}).catch(()=>{});
  let disposed=false;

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
      let name=null;if(hit?.face&&bodyData){const vs=[hit.face.a,hit.face.b,hit.face.c].filter(v=>bodyData.mi[v]<14&&bodyData.mw[v]>70);if(vs.length)name=MUSCLES[bodyData.mi[vs[0]]];}setPick(name);onPick?.(name);}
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
      if(!mesh){raf=requestAnimationFrame(frame);return;}
      if(animating||dirty){
        const e=1-Math.pow(1-intro,3);
        body.rotation.y=rotY;body.position.y=(1-e)*-.15;body.scale.setScalar(.92+.08*e);
        ring.material.opacity=.35*e;
        if(picked!=null)colorize(now);
        renderer.render(scene,camera);dirty=false;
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
