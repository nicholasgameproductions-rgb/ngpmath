import fs from 'node:fs/promises';
export const isMaddox=value=>/maddox/i.test(String(value??''));
const site='https://gn-math.github.io/html/';
const covers='https://raw.githubusercontent.com/gn-math/covers/main/';
export async function checkPage(url){
 try{
  const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(8500),headers:{'User-Agent':'NGP-Math-Catalog/1.0'}});
  if(!r.ok||!r.body){await r.body?.cancel();return false}
  const xfo=r.headers.get('x-frame-options')||'',csp=r.headers.get('content-security-policy')||'';
  if(/deny|sameorigin/i.test(xfo)||/frame-ancestors\s+[^;]*(?:'none'|'self')/i.test(csp)){await r.body.cancel();return false}
  const max=3*1024*1024;
  if(Number(r.headers.get('content-length'))>max){await r.body.cancel();return false}
  const reader=r.body.getReader(),chunks=[];let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)return false;chunks.push(Buffer.from(value))}}finally{await reader.cancel().catch(()=>{})}
  const text=Buffer.concat(chunks,n).toString('utf8');
  return !isMaddox(text)&&/<(?:html|script|iframe|canvas|body)\b/i.test(text)&&!/<title>\s*(?:404|site not found)/i.test(text);
 }catch{return false}
}
export async function gnGames(){
 const source=JSON.parse(await fs.readFile('scripts/gn-catalog.json','utf8')),games=[];
 const report={listed:source.length,checked:0,accepted:0,rejected:0,notChecked:0};
 let cursor=0;const deadline=Date.now()+180000;
 async function worker(){while(cursor<source.length&&Date.now()<deadline){
   const g=source[cursor++];if(!/^[a-zA-Z0-9_.-]+\.html$/.test(g.file)){report.rejected++;continue}
   const url=site+encodeURIComponent(g.file);report.checked++;
   if(!await checkPage(url)){report.rejected++;continue}
   games.push({id:g.id,title:g.title,type:'HTML5',url,image:g.cover?covers+encodeURIComponent(g.cover):undefined,gn:true,collection:'gn',externalUnverified:true});
 }}
 await Promise.all(Array.from({length:18},worker));
 report.accepted=games.length;report.notChecked=source.length-cursor;
 games.sort((a,b)=>Number(a.id.slice(3))-Number(b.id.slice(3)));
 console.log('GN Math page checks:',JSON.stringify(report));
 return {games,report};
}
