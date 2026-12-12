const source='https://githubgames.gitlab.io/category/latest.html';
const origin=new URL(source).origin;
const decode=s=>String(s??'').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&nbsp;/gi,' ').replace(/&#(\d+);/g,(_,n)=>Number(n)<1114112?String.fromCodePoint(Number(n)):'');
function attribute(tag,name){const m=tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));return m?decode(m[1]??m[2]??m[3]):''}
function url(value,base){try{const u=new URL(value,base);return u.protocol==='https:'&&!u.username&&!u.password?u:null}catch{return null}}
function text(s){return decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim()}
export function cards(html){
 const result=new Map();
 for(const m of html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a\s*>/gi)){
  const open=m[0].match(/^<a\b[^>]*>/i)[0],u=url(attribute(open,'href'),source);
  if(!u||u.origin!==origin||!/^\/game\/[a-z0-9_-]+\.html$/i.test(u.pathname))continue;
  const img=m[0].match(/<img\b[^>]*>/i)?.[0]||'';
  const title=text(m[0])||attribute(img,'alt')||attribute(open,'title');
  const art=url(attribute(img,'data-src')||attribute(img,'data-original')||attribute(img,'src'),source);
  const old=result.get(u.pathname);
  if(!old||(!old.image&&art))result.set(u.pathname,{page:u.href,title:title.replace(/\s*[-|]\s*Github Games\s*$/i,''),image:art?.href});
 }
 return [...result.values()];
}
export function player(html,page){
 const candidates=[];
 for(const [i,m] of [...html.matchAll(/<iframe\b[^>]*>/gi)].entries()){
  const tag=m[0],raw=attribute(tag,'data-src')||attribute(tag,'src'),u=url(raw,page);
  if(!raw||!u||u.href===page||/googlesyndication|doubleclick|youtube|facebook|twitter|discord|analytics|\/(?:category|ads?)\//i.test(u.href))continue;
  const id=attribute(tag,'id')+' '+attribute(tag,'class');
  const score=(/game|player|playframe/i.test(id)?10:0)+(u.hostname==='ubgwtf.gitlab.io'?8:0)+(attribute(tag,'allowfullscreen')||/\ballowfullscreen\b/i.test(tag)?3:0);
  candidates.push({url:u.href,score,i});
 }
 candidates.sort((a,b)=>b.score-a.score||a.i-b.i);
 if(!candidates.length)return null;
 const h=html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
 const og=[...html.matchAll(/<meta\b[^>]*>/gi)].map(x=>x[0]).find(t=>attribute(t,'property')==='og:image');
 return {url:candidates[0].url,title:h?text(h[1]):'',image:og?url(attribute(og,'content'),page)?.href:undefined};
}
async function fetchHtml(u){
 const r=await fetch(u,{signal:AbortSignal.timeout(12000),redirect:'follow',headers:{'User-Agent':'NGP-Math-Catalog/1.0'}});
 if(!r.ok)throw Error('HTTP '+r.status);
 return r.text();
}
export async function latestGames(){
 const report={listed:0,resolved:0,unresolved:[],error:null};let listing;
 try{listing=cards(await fetchHtml(source));report.listed=listing.length;if(!listing.length)throw Error('No game cards found')}catch(e){report.error=e.message;console.warn('Latest catalog:',e.message);return {games:[],report}}
 const games=[];
 // Limit concurrency and never copy third-party game binaries or site HTML.
 for(let i=0;i<listing.length;i+=5){
  const batch=await Promise.all(listing.slice(i,i+5).map(async item=>{
   try{
    const resolved=player(await fetchHtml(item.page),item.page);
    if(!resolved)throw Error('No public iframe');
    const slug=new URL(item.page).pathname.split('/').pop().replace(/\.html$/i,'');
    const title=item.title||resolved.title||slug.replace(/-/g,' ');
    return {id:'l-'+slug,title,type:'HTML5',url:resolved.url,image:item.image||resolved.image,collection:'latest',latest:true,externalUnverified:true};
   }catch(e){report.unresolved.push({page:item.page,error:e.message});return null}
  }));
  games.push(...batch.filter(Boolean));
 }
 report.resolved=games.length;
 return {games,report};
}
