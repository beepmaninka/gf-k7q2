'use strict';
// Offline: jezgra appa se sprema odmah, fotke vježbi kad se prvi put prikažu.
const V='gymfit-sa-19';
const CORE=["./", "app.js", "brand.css", "catalog-additions.js", "catalog-import.js", "coach.js", "exercise-catalog.js", "exercise-guides.js", "exercise-media.js", "extras.js", "gymfit-gf-180.png", "gymfit-gf-192.png", "gymfit-gf-512.png", "gymfit-intro.webp", "index.html", "manifest.webmanifest", "nutrition.js", "polish.js", "pro.css", "pro.js", "body-pro.css", "body-pro.js", "keep-awake.js", "level.js", "level.css", "diary.js", "diary.css", "muscle3d.js", "models/ecorche-gymfit.glb", "vendor/GLTFLoader.js", "vendor/BufferGeometryUtils.js", "vendor/meshopt_decoder.module.js", "vendor/pp/CopyShader.js", "vendor/pp/EffectComposer.js", "vendor/pp/LuminosityHighPassShader.js", "vendor/pp/MaskPass.js", "vendor/pp/OutputPass.js", "vendor/pp/OutputShader.js", "vendor/pp/Pass.js", "vendor/pp/RenderPass.js", "vendor/pp/ShaderPass.js", "vendor/pp/UnrealBloomPass.js", "vendor/three.module.min.js", "vendor/three.core.min.js", "keep-awake.mp4", "recap.js", "refresh.css", "rest-beeps.mp3", "rest-countdown.mp3", "routine-catalog.js", "session-duration.js", "set-prescription.js", "sport.css", "standalone.js", "style.css", "sync.js", "theme.css", "training-flow.js", "week.js", "workout-library.js", "workout-ui.css", "workout-ui.js", "workout-visuals.js", "workout-weights.webp"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const photo=u.pathname.includes('/photos/');
  e.respondWith(photo
    ?caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(e.request,c));}return res;}))
    :fetch(e.request,{cache:'no-cache'}).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(e.request,c));}return res;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
