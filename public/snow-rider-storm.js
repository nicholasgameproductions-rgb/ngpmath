"use strict";
(() => {
  let active=null, night=true, moving=true, musicOn=true, volume=.32;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  try{night=localStorage.getItem("ngp.snowrider.storm")!=="off";const pref=localStorage.getItem("ngp.snowrider.motion");moving=pref===null?!motion.matches:pref==="on";musicOn=localStorage.getItem("ngp.snowrider.music")!=="off";const v=localStorage.getItem("ngp.snowrider.volume");if(v!==null&&Number.isFinite(+v))volume=Math.max(0,Math.min(1,+v));}catch{}
  const track="https://cdn.jsdelivr.net/gh/nicholasgameproductions-rgb/ngpclientfr@caad33c2207c3a50573c88bc0ebae9dc80c986ae/music/track-145.ogg";
  function store(k,v){try{localStorage.setItem("ngp.snowrider."+k,v)}catch{}}
  function label(btn,text,pressed){if(!btn)return;btn.hidden=false;btn.setAttribute("aria-pressed",String(pressed));const l=btn.querySelector("span");if(l)l.textContent=text;btn.title=text;btn.setAttribute("aria-label",text)}
  function detach(){const s=active;if(!s)return;active=null;s.stage.classList.remove("ngp-night","ngp-moving");s.frame.classList.remove("ngp-night-game");s.layer.remove();s.audio.pause();s.audio.removeAttribute("src");s.audio.load();for(const b of [s.button,s.rainButton,s.musicButton])if(b){b.hidden=true;b.onclick=null}if(s.volume){s.volume.hidden=true;s.volume.oninput=null}document.removeEventListener("visibilitychange",s.visibility);}
  function attach(stage,frame,button,rainButton,musicButton,volumeInput){
    detach();if(!stage||!frame||!button)return;
    const layer=document.createElement("div");layer.className="ngp-storm-layer";layer.setAttribute("aria-hidden","true");
    for(const cls of ["ngp-storm-haze","ngp-rain-far","ngp-rain-mid","ngp-rain-near","ngp-storm-lightning"]){const el=document.createElement("div");el.className=cls;layer.append(el)}
    stage.append(layer);
    const audio=new Audio();audio.preload="none";audio.src=track;audio.loop=true;audio.volume=volume;
    const s={stage,frame,button,rainButton,musicButton,volume:volumeInput,layer,audio,visibility:null};active=s;
    function sync(){stage.classList.toggle("ngp-night",night);stage.classList.toggle("ngp-moving",night&&moving);frame.classList.toggle("ngp-night-game",night);layer.hidden=!night;label(button,night?"Night on":"Night off",night);label(rainButton,moving?"Rain moving":"Animate rain",moving);if(rainButton)rainButton.disabled=!night;label(musicButton,musicOn&&!audio.paused?"Music on":"Play music",musicOn&&!audio.paused)}
    function play(){if(!musicOn||document.hidden||active!==s)return;audio.play().then(()=>{if(active===s)sync()}).catch(()=>{if(active===s)sync()});}
    button.onclick=()=>{night=!night;store("storm",night?"on":"off");sync()};
    if(rainButton)rainButton.onclick=()=>{moving=!moving;store("motion",moving?"on":"off");sync()};
    if(musicButton)musicButton.onclick=()=>{if(!audio.paused){musicOn=false;store("music","off");audio.pause();sync()}else{musicOn=true;store("music","on");play()}};
    if(volumeInput){volumeInput.hidden=false;volumeInput.value=String(Math.round(volume*100));volumeInput.oninput=()=>{volume=Math.max(0,Math.min(1,Number(volumeInput.value)/100));audio.volume=volume;store("volume",String(volume))}}
    s.visibility=()=>{if(document.hidden){audio.pause();sync()}else play()};
    document.addEventListener("visibilitychange",s.visibility);sync();play();
  }
  window.NGPStorm=Object.freeze({attach,detach});
})();
