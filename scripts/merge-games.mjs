import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const other='gamesunborked/gamesunborked.github.io',site='https://gamesunborked.github.io/',raw='https://raw.githubusercontent.com/'+other+'/main/';
const key=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
const alias=new Map([['fireboyandwatergirlintheforesttemple','fireboyandwatergirl1'],['fireboyandwatergirl','fireboyandwatergirl1'],['chromedinosaur','chromedino'],['dinosaurgame','chromedino'],['thedinosaurgame','chromedino'],['retrobowl','retrobowl'],['minecraftclassic','minecraftclassic'],['basketballrandom','basketrandom'],['rooftopsniper','rooftopsnipers'],['bloonstd5','bloonstowerdefense5'],['plantsvzombies','plantsvszombies'],['ducklife1','ducklife']]);
export const gameKey=s=>alias.get(key(s))||key(s);
const best=['Minecraft 1.12.2 (NGP Client WASM)','Minecraft 1.12.2 (NGP Client JS)','Snow Rider 3D','Slope','Retro Bowl','Monkey Mart','Geometry Dash','OvO','1v1.LOL','Basket Random','Cookie Clicker','Moto X3M','Moto X3M 2','Eggy Car','Vex 7','Vex 6','Tunnel Rush','Subway Surfers','Run 3','Soccer Random','Boxing Random','Volley Random','BitLife','A Dance of Fire and Ice','10 Minutes Till Dawn','Papa’s Freezeria','Duck Life','Fireboy and Watergirl in the Forest Temple','2048','Hextris','A Dark Room','Pac-Man','Tetris','Snake','Flappy Bird','Chrome Dino','World’s Hardest Game','Bad Ice Cream','Riddle School'];
const priority=new Map(best.map((s,i)=>[gameKey(s),i]));
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function quality(g){return (g.client?1000:0)+(g.local?100:0)+(g.url?40:0)+(g.collection==='second'?18:0)+(g.image?6:0)+(g.imageFallback?1:0)+(g.type==='HTML5'?4:0)}
async function request(url,json=false){const r=await fetch(url,{headers:{'User-Agent':'ngpmath-build'},signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(url+' HTTP '+r.status);return json?r.json():r.text()}
const root=await request(raw+'index.html');
const tree={tree:JSON.parse(await fs.readFile('scripts/second-artwork.json','utf8')),truncated:false};
if(tree.truncated||!Array.isArray(tree.tree))throw Error('Second catalog tree incomplete');
const blobs=tree.tree.filter(x=>x.type==='blob'),entries=new Set(blobs.filter(x=>/^[^/]+\/index\.html$/.test(x.path)).map(x=>x.path.split('/')[0]));
const links=new Map();
const entities=s=>s.replace(/&amp;/g,'&').replace(/&#39;|&apos;/g,"'").replace(/&quot;/g,'"').replace(/&nbsp;/g,' ');
for(const m of root.matchAll(/<a\s+[^>]*href=["']([^"']+)["'][^>]*>([^<]+)<\/a>/gi)){
 const slug=m[1].replace(/^\.?\//,'').replace(/\/$/,'');if(entries.has(slug))links.set(slug,entities(m[2].trim()));
}
const additions={'motox3m':'Moto X3M','eggy-car':'Eggy Car','slope3':'Slope 3','factoryballsforever':'Factory Balls Forever'};
for(const [slug,title] of Object.entries(additions))if(entries.has(slug))links.set(slug,title);
const excluded=new Set(['webretro','flappybird.old','cuttherope.broken','cuttherope2.broken']);
const localSlugs=new Set(['2048','adarkroom','hextris']);
const sourceDir=path.resolve('.game-source-second');
function git(...args){const r=spawnSync('git',args,{stdio:'inherit'});if(r.error||r.status!==0)throw Error('Game checkout failed')}
try{await fs.access(path.join(sourceDir,'.git'))}catch{git('clone','--depth','1','--filter=blob:none','--no-checkout','--branch','main','https://github.com/'+other+'.git',sourceDir)}
git('-C',sourceDir,'sparse-checkout','init','--no-cone');
git('-C',sourceDir,'sparse-checkout','set','--no-cone','--','/2048/','/adarkroom/','/hextris/','/LICENSE');
git('-C',sourceDir,'checkout','main');
await fs.rm('public/games',{recursive:true,force:true});await fs.mkdir('public/games',{recursive:true});
for(const slug of localSlugs){await fs.cp(path.join(sourceDir,slug),path.join('public/games',slug),{recursive:true,filter:async p=>!(await fs.lstat(p)).isSymbolicLink()&&!['_headers','_redirects','CNAME'].includes(path.basename(p))})}
await fs.copyFile(path.join(sourceDir,'LICENSE'),'public/games/LICENSE');
function artwork(slug){
 const list=blobs.filter(x=>x.path.startsWith(slug+'/')&&/\.(png|jpe?g|webp|ico)$/i.test(x.path)&&x.size>1000&&x.size<1800000);
 function score(x){const n=x.path.split('/').pop().toLowerCase();let s=0;if(/splash|cover|thumbnail|preview/.test(n))s+=90;if(/favicon|apple-touch-icon|^icon[-.]|^logo[.]|snow-rider-3d/.test(n))s+=70;if(x.path.split('/').length===2)s+=30;if(/branding|preloader|progress|sheet|sprite|loading|coin|trophy|unity|webgl|font/.test(n))s-=100;if(/\.ico$/.test(n))s-=20;return s}
 list.sort((a,b)=>score(b)-score(a)||b.size-a.size);
 return list.find(x=>score(x)>=55)?.path;
}
const old=JSON.parse(await fs.readFile('public/catalog.json','utf8')),merged=new Map(),idMap={};
let archiveOnly=0,duplicates=0,added=0;
function add(g){const k=gameKey(g.title);if(!k)return;const prev=merged.get(k);if(!prev){merged.set(k,g);return}duplicates++;const winner=quality(g)>quality(prev)?g:prev,loser=winner===g?prev:g;if(!winner.image&&loser.image){winner.image=loser.image;winner.imageFallback=loser.imageFallback}else if(winner.image&&loser.image&&winner.image!==loser.image)winner.imageFallback=loser.image;idMap[loser.id]=winner.id;merged.set(k,winner)}
// Archive-only records are not displayed as playable games. Keep their count in the build report.
for(const g of old){if(!g.url){archiveOnly++;continue}add(g)}
for(const [slug,title] of links){if(excluded.has(slug)||/^minecraft|eagler/i.test(slug))continue;const art=artwork(slug),local=localSlugs.has(slug);const g={id:'b-'+slug,title:title.replace(/^(Papa's )(.+)/i,(_,p,s)=>p+s.replace(/\b\w/g,c=>c.toUpperCase())),type:'HTML5',url:local?'/games/'+slug+'/index.html':site+encodeURIComponent(slug)+'/',local,collection:'second',tags:''};if(art)g.image=raw+art.split('/').map(encodeURIComponent).join('/');const oldMatch=old.find(x=>gameKey(x.title)===gameKey(g.title));if(oldMatch?.image){if(g.image)g.imageFallback=oldMatch.image;else{g.image=oldMatch.image;g.imageFallback=oldMatch.imageFallback}}add(g);added++}
// Third catalog: curated direct game entries only. Do not import its site shell,
// analytics, panic keys, menu pages, or game binaries without a license.
const third=JSON.parse(await fs.readFile('scripts/third-catalog.json','utf8'));
const thirdBase='https://gibbat2.github.io/Games/';
const thirdRaw='https://raw.githubusercontent.com/Gibbat2/Games/main/';
const curated=new Map();
for(const [slug,title,art,prefer] of third){
 const g={id:'c-'+slug,title,type:'HTML5',url:thirdBase+'games/'+slug+'/',collection:'third',tags:'',image:art.startsWith('https://')?art:thirdRaw+'images/'+art};
 const k=gameKey(title),prev=merged.get(k);
 if(prev){duplicates++;if(prefer&&!prev.local&&!prev.client){idMap[prev.id]=g.id;g.imageFallback=prev.image;merged.set(k,g)}else{ idMap[g.id]=prev.id;if(!prev.image)prev.image=g.image;else if(!prev.imageFallback)prev.imageFallback=g.image;}}
 else{merged.set(k,g);added++}
 curated.set(k,true);
}
const records=[...merged.values()];for(const g of records){if(curated.has(gameKey(g.title))||g.collection==='second'||g.client||g.local)g.curated=true;}
for(const g of records){g.rank=priority.get(gameKey(g.title))??(100+(!g.image?200:0)+(g.curated?0:300)+(g.type==='HTML5'?0:100));g.shuffle=hash(g.id);delete g.original}
records.sort((a,b)=>a.rank-b.rank||a.shuffle-b.shuffle);
for(const k of Object.keys(idMap)){let target=idMap[k],n=0;while(idMap[target]&&n++<20)target=idMap[target];idMap[k]=target}
await fs.writeFile('public/catalog.json',JSON.stringify(records));await fs.writeFile('public/game-aliases.json',JSON.stringify(idMap));
const report=JSON.parse(await fs.readFile('import-report.json','utf8'));Object.assign(report,{secondCandidates:added,duplicatesRemoved:duplicates,archiveOnlyOmitted:archiveOnly,published:records.length,secondLocal:localSlugs.size,thirdCandidates:third.length,curated:records.filter(g=>g.curated).length});await fs.writeFile('import-report.json',JSON.stringify(report,null,2));console.log('Merged catalog:',report);
