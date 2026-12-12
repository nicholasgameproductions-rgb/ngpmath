export const norm=s=>String(s??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function migrateIds(ids,map){return [...new Set(ids.map(id=>{const seen=new Set();while(typeof map[id]==="string"&&!seen.has(id)){seen.add(id);id=map[id]}return id}))]}
export function selectGames(games,{view="home",collection="",type="all",query="",sort="recommended",favorites=[],recent=[]}={}){
 const q=norm(query),fav=new Set(favorites),history=new Map(recent.map((id,i)=>[id,i]));
 const rows=games.filter(g=>{
 if(view==="saved"&&!fav.has(g.id)||view==="recent"&&!history.has(g.id))return false;
 if(q)return q.split(" ").every(t=>norm(g.title+" "+(g.tags||"")+" "+g.type).includes(t));
 if(type!=="all"&&g.type!==type)return false;
 if(collection&&!g[collection])return false;
 if(view==="home"&&type==="all"&&!collection&&!g.curated&&!g.client&&!g.local)return false;
 return true});
 const rank=g=>Number.isFinite(g.rank)?g.rank:9999;
 const cmp=(a,b)=>a.title.localeCompare(b.title,undefined,{numeric:true,sensitivity:"base"});
 const played=(a,b)=>(history.get(a.id)??Infinity)-(history.get(b.id)??Infinity)||rank(a)-rank(b);
 rows.sort(sort==="az"?cmp:sort==="za"?(a,b)=>cmp(b,a):sort==="played"||view==="recent"?played:(a,b)=>rank(a)-rank(b)||(a.shuffle??0)-(b.shuffle??0)||cmp(a,b));
 return rows;
}
export function recommendations(games,current,n=6){const tokens=new Set(norm(current.tags).split(" ").filter(Boolean));return games.filter(g=>g.id!==current.id).map(g=>({g,score:(g.type===current.type?3:0)+(g.collection&&g.collection===current.collection?2:0)+(g.curated?2:0)+norm(g.tags).split(" ").filter(x=>tokens.has(x)).length*2})).sort((a,b)=>b.score-a.score||(a.g.rank??9999)-(b.g.rank??9999)).slice(0,n).map(x=>x.g)}
