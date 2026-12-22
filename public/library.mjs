export const norm=s=>String(s??"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
// Popular picks, not release dates. Nobody needs to pretend a ten-year-old game is brand damn new.
const modernGroups=[["NGP Track"],["Snow Rider 3D"],["Polytrack","Poly Track"],["Slope"],["Block Blast","BlockBlast"],["Drive Mad"],["Retro Bowl"],["Monkey Mart"],["Geometry Dash"],["Ragdoll Archers"],["1v1.lol"],["OvO"],["Subway Surfers","Subway Surfers Barcelona"],["Basketball Stars"],["Drift Hunters"],["Smash Karts"],["CrazyCattle3D","Crazy Cattle 3D"],["Cheese Chompers 3D"],["Basket Random","Basketball Random"],["Soccer Random"],["Boxing Random"],["Volley Random"],["Getaway Shootout"],["Rooftop Snipers","Rooftop Sniper"],["Retro Bowl College"],["Super Liquid Soccer"],["Dreadhead Parkour"],["Stickman Hook"],["Ragdoll Hit"],["Race Survival Arena King"],["Deadly Descent"],["Obby But Youre On A Bike"],["Funny Shooter 2"],["Drift Boss"],["Eggy Car"],["Crossy Road","Crossy Roads"],["Tunnel Rush"],["Moto X3M"],["Moto X3M 2"],["Moto X3M Winter"],["Moto X3M Pool Party"],["Moto X3M Spooky Land"],["Vex 6"],["Vex 7"],["Vex 8"],["Geometry Dash SubZero"],["Geometry Dash World"],["Geometry Dash Meltdown"],["X Trench Run"],["A Small World Cup"],["Ages of Conflict"],["Sandboxels","Sand Boxels"],["Baldi's Basics"],["Granny"],["Five Nights at Freddy's","FNAF","FNAF 1"],["Five Nights at Freddy's 2","FNAF 2"],["Five Nights at Freddy's 3","FNAF 3"],["Five Nights at Freddy's 4","FNAF 4"],["Backrooms"],["Friday Night Funkin"],["Ultrakill"],["Buckshot Roulette"],["99 Nights in the Forest"],["Grow a Garden"],["Steal a Brainrot"],["Among Us"],["BitLife"],["Idle Breakout"],["Capybara Clicker"],["Idle Ants"],["Cookie Clicker"],["Burrito Bison"],["Gun Spin"],["Run 3"],["Happy Wheels"],["Jetpack Joyride"],["Draw the Hill"],["Hide & Smash","Hide and Smash"],["Paper.io 2"],["Hole.io"],["Temple Run 2"],["Tomb of the Mask"],["Solar Smash"],["Crazy Cars"],["Basketball Legends"],["Madalin Stunt Cars 2"],["Madalin Stunt Cars 3"],["Incredibox"],["Getting Over It"],["Gladihoppers"],["Doge Miner"],["Bloons Tower Defense 5","Bloons TD 5"],["Plants vs. Zombies"],["Super Smash Flash 2"],["Undertale Yellow"],["Deltarune"],["Undertale"],["10 Minutes Till Dawn"],["A Dance of Fire and Ice"]];
const titleKey=s=>norm(s).replace(/ /g,"");
modernGroups.push(["Bowmasters"],["OvO 2"],["OvO 3 Dimensions"],["Ice Dodo"],["Speed Stars"],["Space Waves"],["Level Devil"],["Sprunki"],["Snow Rider 3D"],["Sling Drift"],["Snowball.io"],["Basketball Bros"],["Football Bros"],["Soccer Bros"],["Basketball Superstars"],["Slice Master"],["Ragdoll Playground"],["Escape Road"],["Escape Road 2"],["Escape Road City"],["Race Survival"],["Crazy Motorcycle"],["Drift Boss"],["Racing Limits"],["Highway Traffic"],["Stickman Clash"],["Traffic Rider"],["Stack Ball"],["Geometry Dash Lite"],["Bad Piggies"],["Tap Road"],["Slope 2"],["Slope 3"],["N-Gon"],["Zombs Royale"],["Time Shooter 2"],["Time Shooter 3"],["Gun Mayhem 2"],["House of Hazards"],["Eaglercraft"],["Iron Snout"],["Wordle"]);
const modernOrder=new Map();modernGroups.forEach((group,i)=>group.forEach(title=>{const k=titleKey(title);if(!modernOrder.has(k))modernOrder.set(k,i)}));
export const modernRank=g=>g.client? (g.id==="ngp-wasm"?-2:-1) : (g.type==="DOS"?Infinity:modernOrder.get(titleKey(g.title))??Infinity);
export const isModern=g=>Number.isFinite(modernRank(g));
// Old game IDs can point in circles. Don't get stuck chasing that shit forever.
export function migrateIds(ids,map){return [...new Set(ids.map(id=>{const seen=new Set();while(typeof map[id]==="string"&&!seen.has(id)){seen.add(id);id=map[id]}return id}))]}
// The catalog is immutable after loading. Normalize each title only once.
const labels=new WeakMap();
function searchText(game){
 if(!labels.has(game)){
  const title=norm(game.title);
  const text=norm([title,game.tags||"",game.type||"",game.id==="ngp-js"?"javascript":game.id==="ngp-wasm"?"webassembly":""].join(" "));
  labels.set(game,{title,text,compact:title.replaceAll(" ",""),joined:text.replaceAll(" ","")});
 }
 return labels.get(game);
}
export function exactTitle(game,query){
 const needle=norm(query).replaceAll(" ","");
 return !!needle&&searchText(game).compact===needle;
}

// Offer a correction for a single insertion, deletion, substitution or adjacent swap.
function nearby(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return nearby(b,a);
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
export function corrections(rows,query){
 const needle=norm(query).replaceAll(" ","");
 if(needle.length<4||needle.length>60)return [];
 const result=[];
 for(const game of rows){
  const title=searchText(game).compact;
  if(nearby(needle,title)&&!result.includes(game.title))result.push(game.title);
  if(result.length===3)break;
 }
 return result;
}
export function selectGames(games, {
  view = "home", collection = "", type = "all", query = "",
  sort = "recommended", favorites = [], recent = [], later = []
} = {}) {
  const q = norm(query);
  const words = q ? q.split(" ") : [];
  const compact=q.replaceAll(" ","");
  const scores=new Map();
  const saved = new Set(favorites);
  const history = new Map(recent.map((id, i) => [id, i]));
  const queued = new Map(later.map((id,i)=>[id,i]));
  const personalView = view === "saved" || view === "recent";
  const curatedHome = !q && view === "home" && type === "all" && !collection;

  const rows = games.filter(g => {
    if (view === "saved" && !saved.has(g.id)) return false;
    if (view === "recent" && !history.has(g.id)) return false;
    if (view === "later" && !queued.has(g.id)) return false;
    if (!personalView && !playable(g)) return false;
    if (words.length) {
      const label=searchText(g);
      if(!label.joined.includes(compact)&&!words.every(word=>label.text.includes(word)))return false;
      scores.set(g,label.compact===compact?0:label.compact.startsWith(compact)?1:
        label.compact.includes(compact)?2:words.every(word=>label.title.includes(word))?3:4);
    }
    if (type !== "all" && g.type !== type) return false;
    if (collection === "modern" && !isModern(g)) return false;
    if (collection === "local" && !g.local && !g.client) return false;
    if (collection && collection !== "modern" && collection !== "local" && !g[collection]) return false;
    return !curatedHome || isModern(g);
  });

  const rank = g => Number.isFinite(g.rank) ? g.rank : 9999;
  const byTitle = (a, b) => a.title.localeCompare(b.title, undefined, {numeric: true, sensitivity: "base"});
  const byRecent = (a, b) => (history.get(a.id) ?? Infinity) - (history.get(b.id) ?? Infinity) || rank(a) - rank(b);
  const byRecommendation = (a, b) => {
    const x = modernRank(a), y = modernRank(b);
    if (x !== y) return x < y ? -1 : 1;
    return rank(a) - rank(b) || (a.shuffle ?? 0) - (b.shuffle ?? 0) || byTitle(a, b);
  };

  if (sort === "az") return rows.sort(byTitle);
  if (sort === "za") return rows.sort((a, b) => byTitle(b, a));
  if (sort === "played" || view === "recent") return rows.sort(byRecent);
  if(view==="later")return rows.sort((a,b)=>queued.get(a.id)-queued.get(b.id));
  if(q)return rows.sort((a,b)=>scores.get(a)-scores.get(b)||byRecommendation(a,b));
  return rows.sort(byRecommendation);
}
export function recommendations(games,current,n=6){games=games.filter(g=>g.launch!=="unavailable"&&g.launch!=="external");const modern=games.filter(g=>isModern(g)&&g.id!==current.id);if(isModern(current)&&modern.length>=n)games=modern;const tokens=new Set(norm(current.tags).split(" ").filter(Boolean));return games.filter(g=>g.id!==current.id).map(g=>({g,score:(g.type===current.type?3:0)+(g.collection&&g.collection===current.collection?2:0)+(g.curated?2:0)+norm(g.tags).split(" ").filter(x=>tokens.has(x)).length*2})).sort((a,b)=>b.score-a.score||(a.g.rank??9999)-(b.g.rank??9999)).slice(0,n).map(x=>x.g)}

export const playable=g=>g.launch!=='external'&&g.launch!=='unavailable';

// Try a new game before repeating any of the last 100 launches.
export function randomChoices(rows,recent,currentId){
  const previous=new Set(recent);
  const pool=rows.filter(g=>playable(g)&&g.id!==currentId);
  const fresh=pool.filter(g=>!previous.has(g.id));
  return fresh.length?fresh:pool;
}
