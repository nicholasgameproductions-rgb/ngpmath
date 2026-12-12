import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
const cache=path.resolve('.thumb-cache'),dest=path.resolve('public/thumbs');
const hosts=new Set(['raw.githubusercontent.com','cdn.jsdelivr.net','nettleweb.com','www.nettleweb.com','gamesunborked.github.io','gibbat2.github.io','browlu27.github.io','githubgames.gitlab.io','ubgwtf.gitlab.io','sandboxels.r74n.com','img.poki.com']);
const digest=b=>createHash('sha256').update(b).digest('hex');
export function permitted(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts.has(u.hostname)?u.href:null}catch{return null}}
export function prioritize(rows){return [...rows].sort((a,b)=>Number(!!(b.client||b.curated))-Number(!!(a.client||a.curated))||Number(!!(b.latest||b.brow||b.gn))-Number(!!(a.latest||a.brow||a.gn))||(a.rank??9999)-(b.rank??9999))}
export async function compress(buffer){
 const input=sharp(buffer,{limitInputPixels:20_000_000,failOn:'error',animated:false});
 const meta=await input.metadata();
 if(!['jpeg','png','webp','gif','avif','heif','tiff'].includes(meta.format)||!meta.width||!meta.height)throw Error('Unsupported artwork');
 return input.rotate().resize(448,336,{fit:'inside',withoutEnlargement:true}).webp({quality:72,effort:3}).toBuffer();
}
async function download(url){
 const signal=AbortSignal.timeout(7000);
 for(let i=0;i<4;i++){
  const safe=permitted(url);if(!safe)throw Error('Unapproved image host');
  const r=await fetch(safe,{redirect:'manual',signal,headers:{'User-Agent':'NGP-Math-Thumbnail/1.0','Accept':'image/webp,image/png,image/jpeg,image/*'}});
  if([301,302,303,307,308].includes(r.status)){const next=r.headers.get('location');await r.body?.cancel();if(!next)throw Error('Missing redirect');url=new URL(next,safe).href;continue}
  if(!r.ok||!r.body){await r.body?.cancel();throw Error('HTTP '+r.status)}
  const max=6*1024*1024;
  if(Number(r.headers.get('content-length'))>max){await r.body.cancel();throw Error('Image too large')}
  const reader=r.body.getReader(),chunks=[];let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('Image too large');chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}
  return Buffer.concat(chunks,n);
 }
 throw Error('Too many redirects');
}
async function cached(url){
 const file=path.join(cache,digest('v1:'+url)+'.webp');
 try{const st=await fs.stat(file);if(Date.now()-st.mtimeMs<14*86400000)return {buffer:await fs.readFile(file),hit:true}}catch{}
 const buffer=await compress(await download(url));await fs.writeFile(file,buffer);return {buffer,hit:false};
}
export async function optimize(){
 const rows=JSON.parse(await fs.readFile('public/catalog.json','utf8'));
 await fs.mkdir(cache,{recursive:true});await fs.rm(dest,{recursive:true,force:true});await fs.mkdir(dest,{recursive:true});
 sharp.concurrency(1);
 const queue=prioritize(rows),inflight=new Map(),saved=new Map(),report={total:rows.length,optimized:0,cacheHits:0,failed:0,skipped:0,bytes:0};
 const deadline=Date.now()+5*60*1000;let cursor=0;
 function acquire(u){if(!inflight.has(u))inflight.set(u,cached(u));return inflight.get(u)}
 async function worker(){while(cursor<queue.length){
  const g=queue[cursor++];delete g.thumb;
  const urls=[...new Set([g.image,g.imageFallback].map(permitted).filter(Boolean))];
  if(!urls.length||Date.now()>deadline){report.skipped++;continue}
  let ok=false;
  for(const u of urls){try{
   const {buffer,hit}=await acquire(u),name=digest(buffer).slice(0,24)+'.webp';
   if(!saved.has(name)){report.bytes+=buffer.length;saved.set(name,fs.writeFile(path.join(dest,name),buffer))}
   await saved.get(name);g.thumb='/thumbs/'+name;report.optimized++;if(hit)report.cacheHits++;ok=true;break;
  }catch{}}
  if(!ok)report.failed++;
 }}
 await Promise.all(Array.from({length:14},worker));
 await fs.writeFile('public/catalog.json',JSON.stringify(rows));
 try{const old=JSON.parse(await fs.readFile('import-report.json','utf8'));old.thumbnails=report;await fs.writeFile('import-report.json',JSON.stringify(old,null,2))}catch{}
 console.log('Thumbnail optimization:',JSON.stringify(report));
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await optimize();
