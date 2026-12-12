import {spawnSync} from 'node:child_process';for(const file of ['public/app.js','public/emulator.js','scripts/import-games.mjs','scripts/merge-games.mjs']){const r=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});if(r.status!==0)throw Error('Syntax check failed: '+file)}
import fs from 'node:fs/promises';import path from 'node:path';let count=0,bad=[];async function walk(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isSymbolicLink())throw Error('Symlink: '+p);if(e.isDirectory())await walk(p);else if(e.isFile()){count++;if((await fs.stat(p)).size>25*1024*1024)bad.push(p)}}}await walk('public');const catalog=JSON.parse(await fs.readFile('public/catalog.json','utf8'));if(!catalog.length||!catalog.some(g=>g.id==='ngp-wasm')||!catalog.some(g=>g.id==='ngp-js'))throw Error('Invalid library');console.log(count+' files, '+catalog.length+' entries; '+bad.length+' oversized');if(count>20000||bad.length){console.error(bad);process.exitCode=1}
const normalized=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
const names=new Set(),ids=new Set();
for(const g of catalog){const k=normalized(g.title);if(names.has(k)||ids.has(g.id))throw Error('Duplicate '+g.title);names.add(k);ids.add(g.id);if(!g.url||!Number.isFinite(g.rank))throw Error('Unplayable entry '+g.title);if(g.local&&g.url.startsWith('/games/'))await fs.access('public'+g.url);}
if(!catalog.some(g=>g.id==='b-snowrider3d'))throw Error('Second catalog missing Snow Rider');

if(!catalog.some(g=>g.id==='c-blockblast')||!catalog.some(g=>g.id==='c-idle-breakout'))throw Error('Third game collection missing');

const duckSource=JSON.parse(await fs.readFile('scripts/duck-catalog.json','utf8'));if(duckSource.some(g=>/maddox/i.test(g.url)))throw Error('Retired host in DuckMath catalog');if(catalog.some(g=>g.collection==='duck'&&(/minecraft|eaglercraft/i.test(g.title)||g.curated)))throw Error('Invalid fourth-catalog entry');

const latestTest=spawnSync(process.execPath,['--test','scripts/latest-games.test.mjs'],{stdio:'inherit'});if(latestTest.status!==0)throw Error('Latest catalog parser test failed');

const page=await fs.readFile('public/index.html','utf8'),app=await fs.readFile('public/app.js','utf8');
for(const m of app.matchAll(/\$\("([^"]+)"\)/g))if(!page.includes('id="'+m[1]+'"'))throw Error('Missing DOM element: '+m[1]);
if(page.includes('snow-rider-storm.js')||app.includes('NGPStorm'))throw Error('Obsolete overlay is still active');
if(!page.includes('id="random"')||!page.includes('data-collection="latest"'))throw Error('Library navigation incomplete');

const brow=JSON.parse(await fs.readFile('scripts/brow-catalog.json','utf8'));if(!brow.length||!catalog.some(g=>g.brow))throw Error('Classic arcade catalog missing');if(brow.some(g=>!g.path||/minecraft|eaglercraft|emulation\//i.test(g.path)))throw Error('Invalid classic arcade entry');

const libraryTest=spawnSync(process.execPath,['--test','scripts/library.test.mjs'],{stdio:'inherit'});if(libraryTest.status!==0)throw Error('Library tests failed');

const thumbTest=spawnSync(process.execPath,['--test','scripts/thumbs.test.mjs'],{stdio:'inherit'});if(thumbTest.status!==0)throw Error('Thumbnail tests failed');
for(const g of catalog)if(g.thumb){if(!/^\/thumbs\/[0-9a-f]{24}\.webp$/.test(g.thumb))throw Error('Invalid thumbnail path');await fs.access('public'+g.thumb)}
console.log('Optimized thumbnails:',catalog.filter(g=>g.thumb).length);

const gnSource=JSON.parse(await fs.readFile('scripts/gn-catalog.json','utf8'));
if(gnSource.length<100)throw Error('GN Math snapshot missing');
if(catalog.some(g=>[g.url,g.image,g.imageFallback,g.original].some(v=>/maddox/i.test(String(v??'')))))throw Error('Retired game host in public catalog');
const poly=catalog.find(g=>g.title==='PolyTrack');
if(!poly||poly.url!=='https://kodub.itch.io/polytrack'||poly.launch!=='external')throw Error('Official PolyTrack missing');
console.log('GN Math entries:',catalog.filter(g=>g.gn).length);

const auditTest=spawnSync(process.execPath,['--test','scripts/audit-games.test.mjs'],{stdio:'inherit'});if(auditTest.status!==0)throw Error('Launch audit tests failed');
if(catalog.some(g=>!['embed','external','unknown','unavailable'].includes(g.launch)))throw Error('Missing launch status');

if(!catalog.some(g=>g.id==='ngp-track'&&g.local&&g.url==='/track/index.html'))throw Error('NGP Track missing');
await fs.access('public/track/index.html');const trackCheck=spawnSync(process.execPath,['--check','public/track/track.js'],{stdio:'inherit'});if(trackCheck.status!==0)throw Error('Racing game syntax error');

const audit=spawnSync(process.execPath,['scripts/catalog-report.mjs'],{stdio:'inherit'});if(audit.status!==0)throw Error('Game audit failed');
