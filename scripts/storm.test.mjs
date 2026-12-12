import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs/promises';
const code=await fs.readFile('public/snow-rider-storm.js','utf8');
test('storm starts, toggles without reloading Unity, and detaches cleanly',()=>{
 const tasks=new Map();let seq=0;
 const listeners=new Map(),motionListeners=new Map(),store=new Map();
 let strokes=0,segments=0;const context2d=new Proxy({stroke(){strokes++},lineTo(){segments++}}, {get:(o,k)=>o[k]??(()=>{})});
 function el(tag){const classes=new Set(),props=new Map();return {tag,children:[],hidden:false,style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)},classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x),toggle:(x,b)=>b?classes.add(x):classes.delete(x)},setAttribute:(k,v)=>props.set(k,v),getAttribute:k=>props.get(k),append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}},remove(){this.parent.children=this.parent.children.filter(n=>n!==this)},getBoundingClientRect:()=>({width:1000,height:600}),getContext:()=>context2d,querySelector:()=>null}}
 const window={devicePixelRatio:1,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
 const document={hidden:false,createElement:el,addEventListener:(k,v)=>listeners.set(k,v),removeEventListener:k=>listeners.delete(k)};
 const motion={matches:false,addEventListener:(k,v)=>motionListeners.set(k,v),removeEventListener:k=>motionListeners.delete(k)};
 const ctx=vm.createContext({window,document,matchMedia:()=>motion,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},requestAnimationFrame:f=>{tasks.set(++seq,f);return seq},cancelAnimationFrame:id=>tasks.delete(id)});
 vm.runInContext(code,ctx);
 const stage=el('div'),frame=el('iframe'),btn=el('button');
 frame.src='https://gamesunborked.github.io/snowrider3d/';stage.append(frame);
 window.NGPStorm.attach(stage,frame,btn);
 assert.equal(stage.children.length,2);assert.equal(stage.children[0],frame);assert.equal(btn.hidden,false);
 assert.equal(frame.classList.contains('ngp-night-game'),true);assert.equal(tasks.size,1);
 let [id,fn]=tasks.entries().next().value;tasks.delete(id);fn(1000);
 [id,fn]=tasks.entries().next().value;tasks.delete(id);fn(1040);assert.ok(strokes>=6);assert.ok(segments>100,"Rain must draw visible streaks");
 btn.onclick();assert.equal(frame.classList.contains('ngp-night-game'),false);assert.equal(tasks.size,0);assert.equal(frame.src,'https://gamesunborked.github.io/snowrider3d/');
 btn.onclick();assert.equal(tasks.size,1);
 motion.matches=true;const before=segments;motionListeners.get("change")();assert.equal(tasks.size,0);assert.ok(segments>before,"Reduced motion retains static rain");
 window.NGPStorm.detach();assert.equal(stage.children.length,1);assert.equal(stage.children[0],frame);assert.equal(tasks.size,0);assert.equal(btn.hidden,true);assert.equal(listeners.size,0);assert.equal(motionListeners.size,0);
});
