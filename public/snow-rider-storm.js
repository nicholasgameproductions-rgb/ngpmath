"use strict";
(() => {
  // Visual layer only: do not access the cross-origin game document, Unity,
  // input handlers, audio, storage, or the game's existing iframe URL.
  let active = null;
  let preferred = true;
  try { preferred = localStorage.getItem("ngp.snowrider.storm") !== "off"; } catch {}
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const random = (a,b) => a + Math.random() * (b-a);
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));

  function detach() {
    const s = active;
    if (!s) return;
    active = null;
    cancelAnimationFrame(s.raf);
    s.observer?.disconnect();
    window.removeEventListener("resize", s.resize);
    document.removeEventListener("visibilitychange", s.visibility);
    reduced.removeEventListener?.("change",s.motion);
    s.button.onclick = null;
    s.button.hidden = true;
    s.stage.classList.remove("ngp-night");
    s.stage.style.removeProperty("--storm-light");
    s.frame.classList.remove("ngp-night-game");
    s.layer.remove();
  }

  function attach(stage,frame,button) {
    detach();
    if (!stage || !frame || !button) return;
    const layer = document.createElement("div");
    layer.className = "ngp-storm-layer";
    layer.setAttribute("aria-hidden","true");
    const rain = document.createElement("canvas");
    rain.className = "ngp-storm-rain";
    const haze = document.createElement("div");
    haze.className = "ngp-storm-haze";
    layer.append(haze,rain);
    stage.append(layer);
    const ctx = rain.getContext("2d",{alpha:true});
    const s = {stage,frame,button,layer,raf:0,w:0,h:0,drops:[],last:0,drawn:0,time:0,flashAt:random(12,24),bolt:null,observer:null};
    active = s;
    button.hidden = false;

    function drop(initial=false,depth=random(.85,2.9)) {
      const aspect=s.w/Math.max(1,s.h),focal=.78;
      // A perspective volume in front of a moving camera: far rain is finer
      // and slower, near rain has wider, faster streaks and mild parallax.
      return {x:random(-.58,.65)*aspect*depth/focal,y:(initial?random(-.32,.68):random(-.47,-.32))*depth/focal,z:depth,speed:random(.65,1.10),length:random(.065,.125)};
    }
    function resize(){
      const rect=stage.getBoundingClientRect();
      s.w=Math.max(1,rect.width);s.h=Math.max(1,rect.height);
      const dpr=Math.min(window.devicePixelRatio||1,1.5,1600/s.w,1000/s.h);
      rain.width=Math.max(1,Math.round(s.w*dpr));rain.height=Math.max(1,Math.round(s.h*dpr));
      if(!ctx)return;
      ctx.setTransform(rain.width/s.w,0,0,rain.height/s.h,0,0);
      const n=clamp(Math.round(s.w*s.h/3000),95,240);
      s.drops=Array.from({length:n},()=>drop(true));if(reduced.matches&&preferred)still();
    }
    s.resize=resize;
    function project(x,y,z){const f=s.h*.78/z;return [s.w*.5+x*f,s.h*.32+y*f]}
    function clear(){if(ctx)ctx.clearRect(0,0,s.w,s.h);stage.style.setProperty("--storm-light","0")}
    function still(){if(!ctx||!preferred)return;ctx.clearRect(0,0,s.w,s.h);ctx.lineCap="round";for(const p of s.drops){const [x,y]=project(p.x,p.y,p.z),[tx,ty]=project(p.x+.03,p.y-p.length,p.z);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.strokeStyle="rgba(192,220,246,.42)";ctx.lineWidth=1;ctx.stroke()}}
    function stop(){cancelAnimationFrame(s.raf);s.raf=0;s.last=0;s.drawn=0;clear()}
    function start(){if(!preferred||document.hidden||!ctx||s.raf||active!==s)return;if(reduced.matches){still();return;}s.last=0;s.drawn=0;s.raf=requestAnimationFrame(tick)}
    function tick(now) {
      if(active!==s||!preferred||reduced.matches||document.hidden){s.raf=0;return}
      s.raf=requestAnimationFrame(tick);
      // Cap overlay at 30fps rather than compete with Unity's render loop.
      if(s.drawn&&now-s.drawn<32)return;
      const dt=s.last?Math.min(.07,(now-s.last)/1000):0;
      s.last=now;s.drawn=now;s.time+=dt;
      ctx.clearRect(0,0,s.w,s.h);
      const wind=.32+.08*Math.sin(s.time*.55)+.035*Math.sin(s.time*1.7);
      const approach=.09;
      const batches=[[],[],[]];
      for(let i=0;i<s.drops.length;i++){
        let p=s.drops[i];
        p.x-=wind*dt;p.y+=p.speed*dt;p.z-=approach*dt;
        if(p.z<.70){s.drops[i]=drop(true,2.9);continue}
        const [x,y]=project(p.x,p.y,p.z);
        if(y>s.h+45||x < -65||x>s.w+85){s.drops[i]=drop(x < -65 || x>s.w+85);continue}
        const duration=p.length/p.speed;
        const [tx,ty]=project(p.x+wind*duration,p.y-p.length,p.z+approach*duration);
        const band=p.z<1.15?2:p.z<2.05?1:0;
        batches[band].push([x,y,tx,ty]);
      }
      const colors=["rgba(175,201,235,.35)","rgba(198,221,248,.48)","rgba(221,239,255,.63)"];ctx.lineCap="round";
      for(let i=0;i<3;i++){ctx.beginPath();ctx.strokeStyle=colors[i];ctx.lineWidth=[.8,1.1,1.45][i];for(const [x,y,tx,ty] of batches[i]){ctx.moveTo(x,y);ctx.lineTo(tx,ty)}ctx.stroke()}
      if(s.time>=s.flashAt){
        // One soft lightning pulse, separated by long intervals. No strobe.
        const x=random(.22,.78)*s.w;
        let bx=x,by=-s.h*.025;
        const points=[[bx,by]];
        for(let i=0;i<7;i++){bx+=random(-.035,.035)*s.w;by+=random(.014,.036)*s.h;points.push([bx,by])}
        s.bolt={start:s.time,points};s.flashAt=s.time+random(16,30);
      }
      let flash=0;
      if(s.bolt){const t=s.time-s.bolt.start;flash=t<.09?t/.09:Math.exp(-(t-.09)*7);
        if(t>1.1){s.bolt=null;flash=0}
        else if(t<.32){ctx.beginPath();for(const [i,p] of s.bolt.points.entries()){i?ctx.lineTo(...p):ctx.moveTo(...p)}ctx.lineWidth=2;ctx.strokeStyle="rgba(170,200,245,"+(.22*flash)+")";ctx.stroke();ctx.lineWidth=.8;ctx.strokeStyle="rgba(234,244,255,"+(.70*flash)+")";ctx.stroke()}
      }
      stage.style.setProperty("--storm-light",String(Math.min(.7,flash*.7)));
    }
    function sync(){
      stage.classList.toggle("ngp-night",preferred);
      frame.classList.toggle("ngp-night-game",preferred);
      layer.hidden=!preferred;
      button.setAttribute("aria-pressed",String(preferred));
      button.title=preferred?"Switch to daylight":"Switch to nighttime storm";
      button.setAttribute("aria-label",button.title);
      const label=button.querySelector("span");
      if(label)label.textContent=preferred?"Storm on":"Storm off";
      stop();
      if(preferred)start();
    }
    button.onclick=()=>{preferred=!preferred;try{localStorage.setItem("ngp.snowrider.storm",preferred?"on":"off")}catch{}sync()};
    s.visibility=()=>{if(document.hidden)stop();else start()};
    s.motion=()=>{stop();start()};
    document.addEventListener("visibilitychange",s.visibility);
    reduced.addEventListener?.("change",s.motion);
    window.addEventListener("resize",resize,{passive:true});
    if(typeof ResizeObserver==="function"){s.observer=new ResizeObserver(resize);s.observer.observe(stage)}
    resize();sync();
  }
  window.NGPStorm=Object.freeze({attach,detach});
})();
