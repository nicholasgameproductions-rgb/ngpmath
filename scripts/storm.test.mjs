import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
const code=await fs.readFile('public/snow-rider-storm.js','utf8');
test('rain moves, soundtrack requires deliberate play, iframe stays intact',async()=>{
 const tasks=new Map(),store=new Map([['ngp.snowrider.motion','off']]),listeners=new Map();let seq=0,draw=[],plays=0,confirmed=false;
 const ctx2d={setTransform(){},clearRect(){draw=[]},beginPath(){},moveTo(x,y){draw.push([x,y])},lineTo(){},stroke(){}};
 function el(){return {children:[],hidden:false,classList:{add(){},remove(){}},setAttribute(){},append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}},remove(){this.parent.children=this.parent.children.filter(n=>n!==this)},querySelector:()=>null,getContext:()=>ctx2d,getBoundingClientRect:()=>({width:1000,height:600})}}
 class Audio{constructor(){this.paused=true}play(){plays++;this.paused=false;return Promise.resolve()}pause(){this.paused=true}removeAttribute(){}load(){}}
 const window={devicePixelRatio:1,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k),confirm:()=>confirmed};
 const document={hidden:false,createElement:el,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
 vm.runInContext(code,vm.createContext({window,document,Audio,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},requestAnimationFrame:f=>{tasks.set(++seq,f);return seq},cancelAnimationFrame:id=>tasks.delete(id)}));
 const stage=el(),frame=el(),night=el(),rain=el(),music=el(),vol=el(),notice=el();frame.src='https://gamesunborked.github.io/snowrider3d/';stage.append(frame);
 window.NGPStorm.attach(stage,frame,night,rain,music,vol,notice);assert.equal(plays,0);assert.equal(night.hidden,true);assert.equal(tasks.size,1);
 function step(t){const [id,f]=tasks.entries().next().value;tasks.delete(id);f(t)}
 step(1000);assert.ok(draw.length>=55);const first=JSON.stringify(draw);step(1034);assert.notEqual(JSON.stringify(draw),first);
 rain.onclick();assert.equal(tasks.size,0);rain.onclick();assert.equal(tasks.size,1);
 await music.onclick();assert.equal(plays,0);confirmed=true;await music.onclick();assert.equal(plays,1);await music.onclick();
 window.NGPStorm.detach();assert.equal(tasks.size,0);assert.equal(stage.children.length,1);assert.equal(frame.src,'https://gamesunborked.github.io/snowrider3d/');assert.equal(listeners.size,0);
});
