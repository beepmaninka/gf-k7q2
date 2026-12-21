'use strict';
// Ekran ostaje budan tijekom treninga i kardija.
// iOS web app s početnog zaslona ne drži uvijek Screen Wake Lock (pušta ga nakon nekog vremena ili ga ne dobije bez dodira),
// pa se lock obnavlja na svaki dodir i kad ga sustav pusti, a kao rezerva se vrti nevidljivi utišani video (iOS tad ne gasi ekran).
(()=>{
  const running=()=>{try{return Boolean((data.active&&!data.active.ended)||data.cardio);}catch(e){return false;}};
  let lock=null,pending=false,video=null;

  async function ensureLock(){
    if(!('wakeLock' in navigator)||document.hidden||!running())return;
    if(pending||(lock&&!lock.released))return;
    pending=true;
    try{
      lock=await navigator.wakeLock.request('screen');
      lock.addEventListener('release',()=>{if(running()&&!document.hidden)setTimeout(ensureLock,300);});
    }catch(e){}finally{pending=false;}
  }
  function getVideo(){
    if(video)return video;
    video=document.createElement('video');
    video.src='keep-awake.mp4';
    video.muted=true;video.loop=true;video.playsInline=true;
    video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('aria-hidden','true');
    Object.assign(video.style,{position:'fixed',width:'1px',height:'1px',opacity:'0.01',left:'0',bottom:'0',pointerEvents:'none',zIndex:'-1'});
    document.body.appendChild(video);
    return video;
  }
  function sync(){
    if(running()&&!document.hidden){
      ensureLock();
      const v=getVideo();if(v.paused)v.play().catch(()=>{});
    }else{
      if(video&&!video.paused)video.pause();
      if(!running()&&lock&&!lock.released){lock.release().catch(()=>{});lock=null;}
    }
  }
  // Dodir je korisnička gesta: iOS tad sigurno dopušta i lock i video.
  document.addEventListener('pointerdown',()=>setTimeout(sync,0),{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>setTimeout(sync,250));
  window.addEventListener('pageshow',()=>setTimeout(sync,250));
  setInterval(sync,20000);
  if(typeof render==='function'){const base=render;render=function(...a){const r=base.apply(this,a);try{sync();}catch(e){}return r;};}
  sync();
})();
