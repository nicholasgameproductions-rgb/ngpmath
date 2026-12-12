"use strict";
(()=>{
 let active=null,rainOn=!matchMedia("(prefers-reduced-motion: reduce)").matches,volume=.32;
 try{const v=localStorage.getItem("ngp.snowrider.live-rain");if(v!==null)rainOn=v==="on";const n=localStorage.getItem("ngp.snowrider.volume");if(n!==null&&Number.isFinite(+n))volume=Math.max(0,Math.min(1,+n))}catch{}
 const track="https://cdn.jsdelivr.net/gh/nicholasgameproductions-rgb/ngpclientfr@caad33c2207c3a50573c88bc0ebae9dc80c986ae/music/track-145.ogg";
 const rand=(a,b)=>a+Math.random()*(b-a);
 function store(k,v){try{localStorage.setItem("ngp.snowrider."+k,v)}catch{}}
 function label(b,t,on){if(!b)return;b.hidden=false;b.setAttribute("aria-pressed",String(on));b.title=t;b.setAttribute("aria-label",t);const l=b.querySelector("span");if(l)l.textContent=t}
 function detach(){const s=active;if(!s)return;active=null;s.stop();s.observer?.disconnect();window.removeEventListener("resize",s.resize);document.removeEventListener("visibilitychange",s.visibility);s.stage.classList.remove("ngp-live-rain");s.layer.remove();s.audio.pause();s.audio.removeAttribute("src");s.audio.load();for(const b of [s.button,s.rainButton,s.musicButton])if(b){b.hidden=true;b.onclick=null}if(s.volumeInput){s.volumeInput.hidden=true;s.volumeInput.oninput=null}if(s.notice){s.notice.hidden=true;s.notice.textContent=""}}
 function attach(stage,frame,button,rainButton,musicButton,volumeInput,notice){
  detach();if(!stage||!frame||!rainButton)return;
  const layer=document.createElement("canvas");layer.className="ngp-live-rain-canvas";layer.setAttribute("aria-hidden","true");stage.append(layer);stage.classList.add("ngp-live-rain");
  const ctx=layer.getContext("2d",{alpha:true}),audio=new Audio();audio.preload="none";audio.src=track;audio.loop=true;audio.volume=volume;
  const s={stage,frame,button,rainButton,musicButton,volumeInput,notice,layer,audio,raf:0,last:0,w:1,h:1,drops:[],observer:null,authorized:false};active=s;if(button)button.hidden=true;
  function tell(t){if(notice){notice.hidden=!t;notice.textContent=t}}
  function drop(initial){const z=rand(.1,1);return{x:rand(-.03,1.2)*s.w,y:initial?rand(-.08,1.1)*s.h:rand(-.22,-.025)*s.h,z,speed:rand(.30,.55),drift:rand(.08,.15),len:rand(7,14)}}
  function resize(){const r=stage.getBoundingClientRect();s.w=Math.max(1,r.width);s.h=Math.max(1,r.height);const d=Math.min(window.devicePixelRatio||1,1.5,1600/s.w,1000/s.h);layer.width=Math.max(1,Math.round(s.w*d));layer.height=Math.max(1,Math.round(s.h*d));if(!ctx)return;ctx.setTransform(layer.width/s.w,0,0,layer.height/s.h,0,0);s.drops=Array.from({length:Math.max(55,Math.min(160,Math.round(s.w*s.h/5900)))},()=>drop(true))}
  function clear(){ctx?.clearRect(0,0,s.w,s.h)}
  function stop(){cancelAnimationFrame(s.raf);s.raf=0;s.last=0;clear()}
  function tick(now){s.raf=0;if(active!==s||!rainOn||document.hidden||!ctx)return;const dt=s.last?Math.min(.06,(now-s.last)/1000):1/60;s.last=now;clear();const wind=.014*Math.sin(now*.0008),bands=[[],[],[]];
   for(let i=0;i<s.drops.length;i++){let p=s.drops[i];const depth=.55+p.z*.85,vx=-(p.drift+wind)*s.h*depth,vy=p.speed*s.h*depth;p.x+=vx*dt;p.y+=vy*dt;if(p.y>s.h+40||p.x< -40)p=s.drops[i]=drop(false);const len=p.len*(.55+p.z*1.25);bands[Math.min(2,Math.floor(p.z*3))].push([p.x,p.y,p.x-vx/vy*len,p.y-len])}
   ctx.lineCap="round";for(let i=0;i<3;i++){ctx.beginPath();ctx.lineWidth=[.65,.9,1.2][i];ctx.strokeStyle=["rgba(177,211,235,.28)","rgba(188,220,245,.42)","rgba(213,236,255,.59)"][i];for(const [x,y,tx,ty] of bands[i]){ctx.moveTo(x,y);ctx.lineTo(tx,ty)}ctx.stroke()}s.raf=requestAnimationFrame(tick)}
  function start(){if(active!==s||!rainOn||document.hidden||!ctx||s.raf)return;s.last=0;s.raf=requestAnimationFrame(tick)}
  function rainSync(){layer.hidden=!rainOn;label(rainButton,rainOn?"Rain on":"Rain off",rainOn);stop();start()}
  function musicSync(){label(musicButton,audio.paused?"Play NGP music":"Pause NGP music",!audio.paused)}
  rainButton.onclick=()=>{rainOn=!rainOn;store("live-rain",rainOn?"on":"off");rainSync()};
  if(musicButton)musicButton.onclick=async()=>{if(!audio.paused){audio.pause();musicSync();return}if(!s.authorized){if(!window.confirm("Have you muted the game's own music?")){tell("Mute the game’s music using its settings first.");return}s.authorized=true}try{await audio.play();if(active===s){musicSync();tell("")}}catch{if(active===s)tell("Music could not start. Try again.")}};
  if(volumeInput){volumeInput.hidden=false;volumeInput.value=String(Math.round(volume*100));volumeInput.oninput=()=>{volume=Math.max(0,Math.min(1,Number(volumeInput.value)/100));audio.volume=volume;store("volume",String(volume))}}
  s.resize=resize;s.stop=stop;s.visibility=()=>{if(document.hidden){stop();audio.pause();musicSync()}else start()};
  window.addEventListener("resize",resize,{passive:true});document.addEventListener("visibilitychange",s.visibility);if(typeof ResizeObserver==="function"){s.observer=new ResizeObserver(resize);s.observer.observe(stage)}
  resize();rainSync();musicSync();tell("NGP music: mute the game’s own music first.");
 }
 window.NGPStorm=Object.freeze({attach,detach});
})();
