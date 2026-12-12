"use strict";
(()=>{
const $=id=>document.getElementById(id),canvas=$("road"),ctx=canvas.getContext("2d"),keys=new Set();
const SEG=180,MAX=9600,ROAD=1450,DRAW=140,DEPTH=.82;
const courses=[{name:"Ridge",sky:"#9ab6ce",hill:"#587287",ground:["#546f63","#4d655a"],road:"#303b42",length:430,curve:i=>Math.sin(i*.031)*1.3+Math.sin(i*.071)*.65,height:i=>Math.sin(i*.026)*680},{name:"Coast",sky:"#b1d6e5",hill:"#7d9fad",ground:["#a5a589","#98997e"],road:"#41444b",length:390,curve:i=>Math.sin(i*.022)*1.7,height:i=>Math.sin(i*.034)*290},{name:"Switchback",sky:"#677b99",hill:"#414a63",ground:["#4f5c64","#46555d"],road:"#2e343e",length:465,curve:i=>Math.sin(i*.056)*2.1+Math.sin(i*.013),height:i=>Math.sin(i*.034)*530}];
let course=courses[0],segments=[],w=800,h=450,position=0,speed=0,offset=0,elapsed=0,running=false,last=0,steer=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function build(){let x=0;segments=Array.from({length:course.length+DRAW+20},(_,i)=>{const c=i<12?0:course.curve(i);x+=c;return{x,y:course.height(i),curve:c}})}
function resize(){const d=Math.min(devicePixelRatio||1,1.5);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));ctx.setTransform(d,0,0,d,0,0)}
function best(){try{return Number(localStorage.getItem("ngp.track.best."+course.name))||0}catch{return 0}}
function showBest(){const t=best();$("best").textContent=t?t.toFixed(2):"—"}
function reset(){position=0;speed=0;offset=0;elapsed=0;steer=0;keys.clear();running=true;$("menu").hidden=true;showBest()}
function menu(){running=false;keys.clear();$("menu").hidden=false}
$("course").onchange=()=>{course=courses[Number($("course").value)]||courses[0];build();position=0;speed=0;offset=0;showBest()};
$("start").onclick=reset;
addEventListener("keydown",e=>{if(/^(Arrow|Key[WASDR]|Escape)/.test(e.code)){if(e.target.tagName==="SELECT")return;e.preventDefault();keys.add(e.code);if(e.code==="KeyR")reset();if(e.code==="Escape")menu()}});
addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>keys.clear());document.addEventListener("visibilitychange",()=>{keys.clear();last=0});
document.querySelectorAll("[data-key]").forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key)});
function quad(color,x1,y1,r1,x2,y2,r2){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x1-r1,y1);ctx.lineTo(x2-r2,y2);ctx.lineTo(x2+r2,y2);ctx.lineTo(x1+r1,y1);ctx.closePath();ctx.fill()}
function poly(color,pts){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);ctx.closePath();ctx.fill()}
function project(i,camX,camY){const z=i*SEG-position;if(z<=0)return null;const s=DEPTH/z;return{x:w/2+(segments[i].x*ROAD*.047-camX)*s*w/2,y:h*.48-(segments[i].y-camY)*s*h/2,r:s*ROAD*w/2}}
function draw(){ctx.fillStyle=course.sky;ctx.fillRect(0,0,w,h);const horizon=h*.48;poly(course.hill,[[0,horizon],[0,horizon-h*.13],[w*.13,horizon-h*.28],[w*.28,horizon-h*.12],[w*.44,horizon-h*.22],[w*.62,horizon-h*.1],[w*.8,horizon-h*.26],[w,horizon-h*.12],[w,horizon]]);
ctx.fillStyle=course.ground[0];ctx.fillRect(0,horizon,w,h-horizon);
const idx=Math.floor(position/SEG),frac=position/SEG-idx,here=segments[idx],next=segments[idx+1],camX=(here.x+(next.x-here.x)*frac)*ROAD*.047+offset*ROAD,camY=here.y+(next.y-here.y)*frac+900;
let far=null;
for(let i=Math.min(segments.length-1,idx+DRAW);i>idx;i--){const p=project(i,camX,camY);if(!p)continue;if(far&&p.y>far.y){const alt=Math.floor(i/3)%2,finish=i>=course.length-3&&i<=course.length;ctx.fillStyle=course.ground[alt];ctx.fillRect(0,far.y,w,p.y-far.y+1);quad(alt?"#e3e6dd":"#a3574b",p.x,p.y,p.r*1.09,far.x,far.y,far.r*1.09);quad(course.road,p.x,p.y,p.r,far.x,far.y,far.r);if(alt||finish){quad(finish?"#fff":"#c9d4d5",p.x,p.y,p.r*.012,far.x,far.y,far.r*.012)}if(finish)for(let k=0;k<10;k++)quad((k+i)%2?"#20252b":"#eee",p.x+p.r*(-.9+k*.2),p.y,p.r*.1,far.x+far.r*(-.9+k*.2),far.y,far.r*.1)}far=p}
const cx=w/2+steer*w*.022,cy=h*.84,s=Math.min(w,h)*.17;poly("#151c24",[[cx-s*.65,cy+s*.4],[cx-s*.6,cy-s*.14],[cx-s*.4,cy-s*.32],[cx+s*.4,cy-s*.32],[cx+s*.6,cy-s*.14],[cx+s*.65,cy+s*.4]]);poly("#7fa5bb",[[cx-s*.45,cy-s*.2],[cx-s*.26,cy-s*.5],[cx+s*.26,cy-s*.5],[cx+s*.45,cy-s*.2],[cx+s*.58,cy+s*.25],[cx-s*.58,cy+s*.25]]);poly("#1c303d",[[cx-s*.27,cy-s*.43],[cx+s*.27,cy-s*.43],[cx+s*.36,cy-s*.16],[cx-s*.36,cy-s*.16]]);ctx.fillStyle="#d56d6a";ctx.fillRect(cx-s*.49,cy+s*.1,s*.2,s*.08);ctx.fillRect(cx+s*.29,cy+s*.1,s*.2,s*.08)}
const down=(...v)=>v.some(k=>keys.has(k));
function update(dt){if(!running)return;elapsed+=dt;const gas=down("ArrowUp","KeyW"),brake=down("ArrowDown","KeyS"),turn=Number(down("ArrowRight","KeyD"))-Number(down("ArrowLeft","KeyA"));speed=clamp(speed+(gas?5400:brake?-12500:-1800)*dt,0,MAX);steer+=(turn-steer)*Math.min(1,dt*9);const i=Math.floor(position/SEG);offset+=steer*dt*(.45+speed/MAX*1.7)-segments[i].curve*(speed/MAX)**2*dt*.32;if(Math.abs(offset)>1){speed=Math.max(0,speed-6200*dt)}offset=clamp(offset,-1.55,1.55);position+=speed*dt;if(position>=course.length*SEG){position=course.length*SEG;running=false;const old=best();if(!old||elapsed<old)try{localStorage.setItem("ngp.track.best."+course.name,String(elapsed))}catch{}showBest();$("start").textContent="Race again";$("menu").querySelector("p").textContent="Finished · "+elapsed.toFixed(2)+" s";menu()}}
function frame(t){const dt=last?Math.min(.05,(t-last)/1000):0;last=t;update(dt);draw();$("time").textContent=elapsed.toFixed(2);$("speed").textContent=Math.round(speed/MAX*260)+" km/h";$("progress").textContent=Math.floor(position/(course.length*SEG)*100)+"%";requestAnimationFrame(frame)}
build();resize();showBest();addEventListener("resize",resize);requestAnimationFrame(frame);
})();
