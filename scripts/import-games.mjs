import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {inflateRawSync,unzipSync} from 'node:zlib';
const repo='https://github.com/HackerGavin/g.git',pub=path.resolve('public'),source=path.resolve('.game-source');
export function decodeCatalog(b){
 if(b.subarray(0,6).toString('hex')!=='8063626a6601')throw Error('Unexpected catalog format');
 const raw=b[6]===0?b.subarray(7):b[6]===1?inflateRawSync(b.subarray(7),{maxOutputLength:64*1024*1024}):b[6]===3?unzipSync(b.subarray(7),{maxOutputLength:64*1024*1024}):null;if(!raw)throw Error('Unsupported compression');
 let p=0;const bytes=n=>{if(n<0||p+n>raw.length)throw Error('Truncated catalog');const r=raw.subarray(p,p+n);p+=n;return r},u=()=>bytes(4).readUInt32LE(),str=()=>bytes(u()).toString('utf8');
 function val(d=0){if(d>32)throw Error('Excessive nesting');switch(bytes(1)[0]){case 0:case 255:return null;case 10:return bytes(1)[0];case 11:return bytes(2).readUInt16LE();case 12:return u();case 13:return Number(bytes(8).readBigUInt64LE());case 20:return bytes(1).readInt8();case 21:return bytes(2).readInt16LE();case 22:return bytes(4).readInt32LE();case 23:return Number(bytes(8).readBigInt64LE());case 32:return bytes(4).readFloatLE();case 33:return bytes(8).readDoubleLE();case 99:{const n=u();if(n>100000)throw Error('Array too large');return Array.from({length:n},()=>val(d+1))}case 100:{const n=u();if(n>10000)throw Error('Object too large');const o=Object.create(null);for(let i=0;i<n;i++)o[str()]=val(d+1);return o}case 101:return str();case 102:return bytes(u());default:throw Error('Unknown field')}}
 const rows=val();if(!Array.isArray(rows)||p!==raw.length)throw Error('Invalid catalog');return rows;
}
const safeRel=s=>typeof s==='string'&&/^\/(r|d|e)\//.test(s)&&!s.includes('\\')&&!s.includes('\0')&&!s.split('/').some(x=>x==='..'||x==='.')&&!/[?#]/.test(s);
const webPath=s=>s.split('/').map(encodeURIComponent).join('/');
const exists=p=>fs.access(p).then(()=>true,()=>false);
function git(...args){const r=spawnSync('git',args,{stdio:'inherit'});if(r.error||r.status!==0)throw Error('Git checkout failed');}
const approvals=new Set(JSON.parse(await fs.readFile('approved-games.json','utf8')).map(String));
const res=await fetch('https://raw.githubusercontent.com/HackerGavin/g/Main/d/index.json',{signal:AbortSignal.timeout(90000)});if(!res.ok)throw Error('Catalog HTTP '+res.status);
const rows=decodeCatalog(Buffer.from(await res.arrayBuffer()));
const clientBase='https://nicholasgp.lol/client/';
const artBase='https://raw.githubusercontent.com/HackerGavin/g/Main';
const clientArt='https://raw.githubusercontent.com/nicholasgameproductions-rgb/ngpclientfr/main/logo.png';
// Git tree endpoints return full directory listings (unlike the 1000-item contents endpoint).
const artFiles=new Set();
for(const [dir,sha] of [['d','d6d8142a8effed7f0d3488f26e021ecf35e5cfa9'],['e','ef1ce340003848da73c120f4f3a79b39fdb77cfd']]){
 try{const r=await fetch('https://api.github.com/repos/HackerGavin/g/git/trees/'+sha,{headers:{'User-Agent':'ngpmath-build'},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(String(r.status));const j=await r.json();for(const f of j.tree||[])if(f.type==='blob')artFiles.add('/'+dir+'/'+f.path)}catch(e){console.warn('Artwork index unavailable:',dir,e.message)}
}
const records=[{id:'ngp-wasm',title:'Minecraft 1.12.2 (NGP Client WASM)',type:'Minecraft',url:clientBase+'wasm/',original:clientBase+'wasm/',client:true,image:clientArt},{id:'ngp-js',title:'Minecraft 1.12.2 (NGP Client JS)',type:'Minecraft',url:clientBase+'js/',original:clientBase+'js/',client:true,image:clientArt}];
const selected=rows.filter(g=>safeRel(g.path)&&g.path.startsWith('/r/')&&(approvals.has(g.name)||approvals.has('g-'+Number(g.date).toString(36)))&&!/eaglercraft/i.test(g.name));
if(selected.length){if(!await exists(path.join(source,'.git'))){git('clone','--depth','1','--filter=blob:none','--no-checkout','--branch','Main',repo,source)}git('-C',source,'sparse-checkout','init','--no-cone');const rel=[...new Set(selected.map(g=>g.path).concat('/lib/ruffle/','/lib/jsdos/'))];git('-C',source,'sparse-checkout','set','--no-cone','--',...rel);git('-C',source,'checkout','Main');}
for(const dir of ['r','d','e','lib','game-source-notices'])await fs.rm(path.join(pub,dir),{recursive:true,force:true});
const report={source:repo,catalog:rows.length,local:0,external:0,originalOnly:0,replaced:0,missing:[],limits:[]};
const copied=new Set();async function copy(rel){if(copied.has(rel))return;const a=path.join(source,rel),b=path.join(pub,rel);const st=await fs.lstat(a);if(st.isSymbolicLink())throw Error('Symlink refused');await fs.mkdir(path.dirname(b),{recursive:true});await fs.cp(a,b,{recursive:st.isDirectory(),filter:async f=>!(await fs.lstat(f)).isSymbolicLink()&&!['.git','_headers','_redirects','_routes.json','CNAME'].includes(path.basename(f))});copied.add(rel)}
const seen=new Set();let flash=false,dos=false;
for(const g of rows){if(typeof g.name!=='string'||!g.name.trim())continue;const id='g-'+Number(g.date).toString(36);if(seen.has(id))continue;seen.add(id);if(/eaglercraft/i.test(g.name)){report.replaced++;continue}
 const type=({html5:'HTML5',flash:'Flash',dos:'DOS'})[g.type]||'Other',original='https://nettleweb.com/'+Number(g.date).toString(36);
 const entry={id,title:g.name.trim(),type,original,tags:typeof g.tags==='string'?g.tags:''};
 // Use the source repository's actual thumbnails, with the original site as fallback.
 const art=safeRel(g.prev)&&/^\/(d|e)\//.test(g.prev)?g.prev:'/d/'+g.name+'.jpg';
 if(artFiles.has(art)||artFiles.size===0||safeRel(g.prev)){entry.image=artBase+webPath(art);entry.imageFallback='https://nettleweb.com'+webPath(art);}
 if(safeRel(g.path)&&g.path.startsWith('/r/')){
   const rel=g.path.slice(1),approved=approvals.has(id)||approvals.has(g.name);
   if(approved&&await exists(path.join(source,rel))){const st=await fs.lstat(path.join(source,rel));let launch=webPath(g.path);
    if(type==='HTML5'&&st.isDirectory()&&await exists(path.join(source,rel,'index.html')))launch+='/index.html';
    else if(type==='HTML5'&&(st.isDirectory()||!(/\.html?$/i.test(rel)))){report.missing.push(g.name);records.push(entry);continue}
    if(['HTML5','Flash','DOS'].includes(type)&&!st.isSymbolicLink()){await copy(rel);if(type==='Flash')flash=true;if(type==='DOS')dos=true;entry.local=true;entry.url=type==='HTML5'?launch:'/emulator.html?'+new URLSearchParams({type:type.toLowerCase(),file:launch});report.local++;}
   }
   if(!entry.local)report.originalOnly++;
 }else{try{const url=new URL(g.path);if(url.protocol!=='https:')throw Error();entry.url=url.href;entry.original=url.href;report.external++}catch{report.missing.push(g.name)}}
 records.push(entry);
}
if(flash)await copy('lib/ruffle');if(dos)await copy('lib/jsdos');
if(selected.length){await fs.mkdir(path.join(pub,'game-source-notices'),{recursive:true});for(const n of ['README.md','LICENSE','LICENSE.md','NOTICE','COPYING'])if(await exists(path.join(source,n)))await fs.copyFile(path.join(source,n),path.join(pub,'game-source-notices',n));}
await fs.writeFile(path.join(pub,'catalog.json'),JSON.stringify(records));
await fs.writeFile('import-report.json',JSON.stringify(report,null,2));console.log(report);

await import('./merge-games.mjs');
