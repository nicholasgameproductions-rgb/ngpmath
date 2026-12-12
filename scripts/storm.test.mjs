import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
const code=await fs.readFile('public/snow-rider-storm.js','utf8');
test('night, moving rain and soundtrack are reversible without changing the game iframe',async()=>{
 const store=new Map(),listeners=new Map();
 function el(tag){const classes=new Set();return {tag,children:[],hidden:false,classList:{add:x=>classes.add(x),remove:(...xs)=>xs.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)},setAttribute(){},append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}},remove(){this.parent.children=this.parent.children.filter(n=>n!==this)},querySelector:()=>null}}
 class Audio{constructor(){this.paused=true}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}removeAttribute(){}load(){}}
 const window={},document={hidden:false,createElement:el,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
 const ctx=vm.createContext({window,document,Audio,matchMedia:()=>({matches:false}),localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});
 vm.runInContext(code,ctx);
 const stage=el('div'),frame=el('iframe'),btn=el('button'),rain=el('button'),music=el('button'),vol=el('input');frame.src='https://gamesunborked.github.io/snowrider3d/';stage.append(frame);
 window.NGPStorm.attach(stage,frame,btn,rain,music,vol);await Promise.resolve();
 assert.equal(stage.children.length,2);assert.ok(stage.classList.contains('ngp-night'));assert.ok(stage.classList.contains('ngp-moving'));assert.equal(stage.children[1].children.length,5);assert.equal(music.hidden,false);
 rain.onclick();assert.equal(stage.classList.contains('ngp-moving'),false);rain.onclick();assert.ok(stage.classList.contains('ngp-moving'));
 btn.onclick();assert.equal(frame.classList.contains('ngp-night-game'),false);btn.onclick();assert.ok(frame.classList.contains('ngp-night-game'));
 music.onclick();assert.equal(store.get('ngp.snowrider.music'),'off');
 window.NGPStorm.detach();assert.equal(stage.children.length,1);assert.equal(stage.children[0],frame);assert.equal(frame.src,'https://gamesunborked.github.io/snowrider3d/');assert.equal(listeners.size,0);assert.equal(btn.hidden,true);assert.equal(music.hidden,true);
});
