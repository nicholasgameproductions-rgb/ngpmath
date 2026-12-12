import {isMaddox} from './gn-games.mjs';
const site='https://math.nicholasgp.lol';
export function frameBlocked(headers){
 const csp=headers.get('content-security-policy')||'';
 const policies=csp.split(',').map(p=>p.match(/(?:^|;)\s*frame-ancestors\s+([^;]+)/i)?.[1]).filter(Boolean);
 // A restrictive CSP must permit this site's origin. Do not remove or bypass policies.
 if(policies.length)return policies.some(p=>!p.trim().split(/\s+/).some(s=>s==='*'||s==='https:'||s===site||s===site+'/'||s==='https://*.nicholasgp.lol'));
 return /\b(?:deny|sameorigin)\b/i.test(headers.get('x-frame-options')||'');
}
export async function probe(url,fetcher=fetch){
 try{
  let u=new URL(url);const signal=AbortSignal.timeout(6500);
  for(let i=0;i<5;i++){
   if(u.protocol!=='https:'||u.username||u.password||isMaddox(u.href))return {launch:'unavailable',reason:'Unsupported game URL'};
   const r=await fetcher(u.href,{signal,redirect:'manual',headers:{'User-Agent':'NGP-Math-Link-Audit/1.0','Accept':'text/html,application/xhtml+xml,*/*;q=0.8'}});
   const next=r.headers.get('location');await r.body?.cancel();
   if(r.status>=300&&r.status<400&&next){u=new URL(next,u);continue}
   if(r.status===404||r.status===410)return {launch:'unavailable',reason:'Provider returned '+r.status};
   if(!r.ok)return {launch:'unknown',reason:'Provider returned '+r.status};
   if(frameBlocked(r.headers))return {launch:'external',reason:'Provider does not allow embedded play'};
   return {launch:'embed',reason:'HTTP and frame-header check passed'};
  }
  return {launch:'unknown',reason:'Redirect limit'};
 }catch{return {launch:'unknown',reason:'Provider not verified'};}
}
export async function auditGames(rows){
 const pending=rows.filter(g=>!g.local&&!g.client&&g.launch!=='external').sort((a,b)=>Number(!!b.curated)-Number(!!a.curated)||(a.rank??9999)-(b.rank??9999));
 const report={embed:0,external:0,unavailable:0,unknown:0,unchecked:0,local:0};
 const results=new Map(),deadline=Date.now()+210000;let cursor=0;
 async function worker(){while(cursor<pending.length&&Date.now()<deadline){
  const g=pending[cursor++];if(!results.has(g.url))results.set(g.url,probe(g.url));Object.assign(g,await results.get(g.url));
 }}
 await Promise.all(Array.from({length:24},worker));
 for(const g of rows){
  if(g.local||g.client){g.launch='embed';report.local++;continue}
  if(!g.launch){g.launch='unknown';g.reason='Not checked within build time limit';report.unchecked++}
  report[g.launch]++;
 }
 console.log('Game launch audit:',JSON.stringify(report));return report;
}
