import {randomChoices,selectGames,migrateIds,recommendations,isModern,playable,corrections,exactTitle} from "./library.mjs?v=26";
const $=id=>document.getElementById(id);
const get=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const put=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
const array=(key)=>{const v=get(key,[]);return Array.isArray(v)?v.filter(x=>typeof x==="string"):[]};
let later=new Set(array("ngp.later"));
let favorites=new Set(array("ngp.saved")),recent=array("ngp.recent"),games=[],visible=[],aliases={},current=null,view="home",collection="",type="all",limit=72,loadToken=0,timeout=0,toastTimer=0,previousScroll=0;
const prefs={theme:"graphite",size:"normal",weather:get("ngp.snow",true)?"snow":"off",...get("ngp.preferences",{})};
const deviceMotion=matchMedia("(prefers-reduced-motion: reduce)");delete prefs.reduced;
function icon(id){const ns="http://www.w3.org/2000/svg",s=document.createElementNS(ns,"svg"),u=document.createElementNS(ns,"use");s.setAttribute("class","icon");s.setAttribute("aria-hidden","true");u.setAttribute("href","/icons.svg?v=2#"+id);s.append(u);return s}
function toast(message,undo){
 clearTimeout(toastTimer);
 const bar=$("toast");
 bar.textContent=message;bar.hidden=false;
 if(undo){
  const button=document.createElement("button");
  button.className="text-button";button.textContent="Undo";button.onclick=undo;bar.append(button);
 }
 toastTimer=setTimeout(()=>{bar.hidden=true;bar.replaceChildren()},undo?9000:2600);
}
function removeHistory(id){
 if(!id&&!confirm("Clear recently played games on this device? Favorites and game saves will stay."))return;
 const previous=recent;
 recent=id?recent.filter(x=>x!==id):[];
 const saved=put("ngp.recent",recent);
 render();
 toast(saved?(id?"Removed from history":"History cleared"):"Changed in this tab only",()=>{
  // Merge any new plays that arrived in this tab while Undo was available.
  const fresh=recent.filter(x=>!previous.includes(x));
  recent=[...fresh,...previous].slice(0,100);
  const ok=put("ngp.recent",recent);render();
  toast(ok?"History restored":"History restored in this tab only");
 });
}
$("clear-history").onclick=()=>removeHistory();
function historyControl(tile,game,show){
 let button=tile.querySelector(".remove-recent");
 if(!show){button?.remove();return}
 if(button)return;
 button=document.createElement("button");button.className="remove-recent";
 button.title="Remove from history";
 button.setAttribute("aria-label","Remove "+game.title+" from history");
 button.append(icon("close"));
 button.onclick=()=>{
  const next=tile.nextElementSibling||tile.previousElementSibling;
  removeHistory(game.id);
  (next?.querySelector(".game")||$("search")).focus({preventScroll:true});
 };
 tile.append(button);
}
function syncLater(g,b){
 const queued=later.has(g.id);
 b.setAttribute("aria-pressed",String(queued));
 b.title=queued?"Remove from Play later":"Play later";
 b.setAttribute("aria-label",b.title+" · "+g.title);
 if(b===$("later"))$("later-label").textContent=queued?"Queued":"Play later";
}
function updateLater(){
 $("later-count").textContent=later.size||"";
 if(!current)return;
 $("later").hidden=!playable(current);
 syncLater(current,$("later"));
 const ids=[...later],start=ids.indexOf(current.id)+1;
 const next=ids.slice(start).concat(ids.slice(0,start)).find(id=>id!==current.id);
 const item=games.find(g=>g.id===next),button=$("next-later");
 button.hidden=!item;
 if(item){
  button.textContent="Play next · "+item.title;
  button.onclick=()=>open(item);
 }
}
// Reorder by ID so a filtered list still changes the correct positions.
function queueControls(tile,game,position){
 let tools=tile.querySelector(".queue-order");
 if(!position){tools?.remove();return}
 if(!tools){
  tools=document.createElement("div");tools.className="queue-order";
  const number=document.createElement("span");tools.append(number);
  for(const [label,offset] of [["Earlier",-1],["Later",1]]){
   const b=document.createElement("button");b.type="button";b.textContent=offset<0?"↑":"↓";
   b.title="Move "+label.toLowerCase();b.setAttribute("aria-label",b.title+" · "+game.title);
   b.onclick=()=>{
    const list=[...later],from=list.indexOf(game.id);
    const index=visible.findIndex(item=>item.id===game.id);
    const neighbor=visible[index+offset],to=neighbor?list.indexOf(neighbor.id):-1;
    if(current||view!=="later"||index<0||from<0||to<0)return;
    [list[from],list[to]]=[list[to],list[from]];
    later=new Set(list);const saved=put("ngp.later",list);
    // Keep the moved tile visible across a Load more boundary.
    if(index+offset>=limit)limit+=72;
    render();
    const target=b.disabled?tools.querySelector("button:not(:disabled)"):b;
    target?.focus({preventScroll:true});tile.scrollIntoView({block:"nearest"});
    toast("Moved to position "+(to+1)+(saved?"":" · This tab only"));
   };
   tools.append(b);
  }
  tile.append(tools);
 }
 const [number,up,down]=tools.children;
 number.textContent="#"+position;number.title="Position in Play later";
 up.disabled=visible[0]?.id===game.id;down.disabled=visible.at(-1)?.id===game.id;
}
window.addEventListener("storage",event=>{
 if(event.key!=="ngp.later"||!games.length)return;
 const known=new Set(games.filter(playable).map(g=>g.id));
 later=new Set(migrateIds(array("ngp.later"),aliases).filter(id=>known.has(id)));
 if(!current)render();
 else{
  updateLater();
  if(view==="later"){
   visible=selectGames(games,{view,collection,type,query:$("search").value,sort:$("sort").value,later:[...later]});
   syncRandom();
  }
  fill("related-list",recommendations(games,current));
 }
});
function toggleLater(game){
 const removing=later.has(game.id),position=[...later].indexOf(game.id);
 function refresh(){
  const saved=put("ngp.later",[...later]);
  if(!current&&view==="later")render();
  if(view==="later"&&current){
   visible=selectGames(games,{view,collection,type,query:$("search").value,sort:$("sort").value,later:[...later],recent});
   syncRandom();
  }
  document.querySelectorAll("[data-later]").forEach(button=>{if(button.dataset.later===game.id)syncLater(game,button)});
  updateLater();
  return saved;
 }
 if(removing)later.delete(game.id);else later.add(game.id);
 const ok=refresh();
 toast((removing?"Removed from Play later":"Added to Play later")+(ok?"":" · This tab only"),()=>{
  if(removing){
   const rows=[...later];rows.splice(position,0,game.id);later=new Set(rows);
  }else later.delete(game.id);
  toast(refresh()?"Change undone":"Undone in this tab only");
 });
}
function syncFavorite(g,b){const yes=favorites.has(g.id);b.setAttribute("aria-pressed",String(yes));b.setAttribute("aria-label",(yes?"Remove favorite: ":"Save favorite: ")+g.title);b.title=yes?"Remove favorite":"Save favorite";if(b===$("save"))$("save-label").textContent=yes?"Saved":"Save"}
function toggleFavorite(g){favorites.has(g.id)?favorites.delete(g.id):favorites.add(g.id);const saved=put("ngp.saved",[...favorites]);document.querySelectorAll("[data-favorite]").forEach(b=>{if(b.dataset.favorite===g.id)syncFavorite(g,b)});if(current?.id===g.id)syncFavorite(g,$("save"));$("saved-count").textContent=favorites.size||"";if(view==="saved"&&!current)render();toast(saved?(favorites.has(g.id)?"Added to favorites":"Removed from favorites"):"Storage unavailable. Favorites will last until reload.")}
function safeUrl(s){try{const u=new URL(s,location.origin);return (u.protocol==="https:"||u.origin===location.origin)&&!u.username&&!u.password?u.href:null}catch{return null}}
function card(g,priority=false){const wrap=document.createElement("article");wrap.className="tile";wrap.dataset.gameId=g.id;const b=document.createElement("button");b.className="game";b.title=g.title;const thumb=document.createElement("div");thumb.className="thumb";thumb.append(icon("game"));const urls=[...new Set([g.thumb,g.image,g.imageFallback].filter(Boolean).map(safeUrl).filter(Boolean))];if(urls.length){const img=new Image();img.alt="";img.loading=priority?"eager":"lazy";img.fetchPriority=priority?"high":"auto";img.decoding="async";img.referrerPolicy="no-referrer";if(g.client)img.className="client-cover";let i=0;img.onload=()=>img.classList.add("ready");img.onerror=()=>{if(++i<urls.length)img.src=urls[i];else img.remove()};thumb.append(img);img.src=urls[0]}const play=document.createElement("span");play.className="play-mark";play.append(icon("play"));thumb.append(play);const name=document.createElement("strong");name.className="name";name.textContent=g.client?"NGP Client · "+(g.id==="ngp-wasm"?"WASM":"JS"):g.title;b.setAttribute("aria-label",g.title);const kind=document.createElement("small");kind.className="kind";kind.textContent=g.launch==="external"?"Unavailable":g.launch==="unavailable"?"Unavailable":g.id==="ngp-track"?"Made by AI":g.client?"Minecraft 1.12.2":g.type;b.append(thumb,name,kind);b.onclick=()=>open(g);const f=document.createElement("button");f.className="favorite";f.dataset.favorite=g.id;f.append(icon("heart"));syncFavorite(g,f);f.onclick=()=>toggleFavorite(g);wrap.append(b,f);
 if(playable(g)){
  const queue=document.createElement("button");queue.dataset.later=g.id;queue.className="later-button";
  queue.append(icon("later"));syncLater(g,queue);queue.onclick=()=>toggleLater(g);wrap.append(queue);
 }
 return wrap}
function fill(id,rows,priority=0){
 const positions=id==="list"&&view==="later"?new Map([...later].map((key,i)=>[key,i+1])):null;
 const el=$(id),existing=new Map([...el.children].map(n=>[n.dataset.gameId,n]));const nodes=rows.map((g,i)=>{
 const node=existing.get(g.id)||card(g,i<priority);
 historyControl(node,g,id==="list"&&view==="recent");
 queueControls(node,g,positions?.get(g.id));
 const laterButton=node.querySelector("[data-later]");
 if(laterButton){
  laterButton.hidden=id==="list"&&view==="recent";
  if(laterButton.getAttribute("aria-pressed")!==String(later.has(g.id)))syncLater(g,laterButton);
 }
 const button=node.querySelector("[data-favorite]");
 if(button?.getAttribute("aria-pressed")!==String(favorites.has(g.id)))syncFavorite(g,button);
 return node;
});if(nodes.length===el.children.length&&nodes.every((n,i)=>el.children[i]===n))return;for(let i=0;i<nodes.length;i++){if(el.children[i]!==nodes[i])el.insertBefore(nodes[i],el.children[i]||null)}while(el.children.length>nodes.length)el.lastElementChild.remove()}
// Store the view in the URL. Keep the last scroll position on this history entry.
const pick=(name,value,fallback)=>[...document.querySelectorAll("[data-"+name+"]")].some(b=>b.dataset[name]===value)?value:fallback;
function libraryURL(){
 const q=new URLSearchParams();
 if(view!=="home")q.set("view",view);
 if(collection)q.set("collection",collection);
 if(type!=="all")q.set("type",type);
 if($("sort").value!=="recommended")q.set("sort",$("sort").value);
 if($("search").value.trim())q.set("q",$("search").value.trim());
 return "/"+(q.size?"?"+q:"");
}
function readView(){
 const q=new URLSearchParams(location.search);
 view=pick("view",q.get("view"),"home");
 collection=pick("collection",q.get("collection"),"");
 type=pick("type",q.get("type"),"all");
 $("sort").value=[...$("sort").options].some(o=>o.value===q.get("sort"))?q.get("sort"):"recommended";
 $("search").value=(q.get("q")||"").slice(0,180);
 limit=Math.max(72,Math.min(games.length,Number(history.state?.limit)||72));
}
function updateView(){
 if(!current)history.replaceState({limit},"",libraryURL());
 render();
}
function emptyState(query){
 const box=document.createElement("div");box.className="empty";
 const filtered=collection||type!=="all"||view==="saved"||view==="recent"||view==="later";
 box.textContent=query?"No matching games.":view==="later"?"Queue a game with its Play later button. Your list is saved in this browser.":view==="saved"?"No favorites yet. Save a game with its heart button.":view==="recent"?"Nothing played yet.":"No more games in this collection.";
 const choices=document.createElement("div");choices.className="suggestions";
 function suggest(label,value,global=false){
  const button=document.createElement("button");button.className="quiet";button.textContent=label;
  button.onclick=()=>{
   if(global){view="all";type="all";collection=""}
   $("search").value=value;limit=72;updateView();$("search").focus();
  };
  choices.append(button);
 }
 if(query){
  const available=selectGames(games,{view:view==="home"?"all":view,collection,type,favorites:[...favorites],later:[...later],recent});
  for(const title of corrections(available,query))suggest("Try “"+title+"”",title);
 }
 if(filtered)suggest(query?"Search all games":"Browse all games",query,true);
 if(choices.childElementCount)box.append(choices);
 $("list").append(box);
}
function render(){updateLater();$("sort").hidden=view==="later";const query=$("search").value.trim();visible=selectGames(games,{view,collection,type,query,sort:$("sort").value,favorites:[...favorites],later:[...later],recent});const isHome=view==="home"&&!query&&!collection&&type==="all"&&$("sort").value==="recommended";$("home-content").hidden=!isHome;$("clear-search").hidden=!query;$("library-title").textContent=query?"Search results":collection?({modern:"Popular games",latest:"Latest additions",brow:"Classic arcade",duck:"More games",gn:"New browser games",local:"NGP games"}[collection]||"Games"):type!=="all"?type:view==="later"?"Play later":view==="saved"?"Favorites":view==="recent"?"Recently played":view==="home"?"Home":"All games";$("count").textContent=visible.length.toLocaleString()+(visible.length===1?" game":isHome?" handpicked games":" games");$("total-count").textContent=games.filter(playable).length.toLocaleString();$("saved-count").textContent=favorites.size||"";syncRandom();
 let rows=visible;
 if(isHome){const continuing=recent.map(id=>games.find(g=>g.id===id)).filter(g=>g&&playable(g)).slice(0,6);$("continue-section").hidden=!continuing.length;fill("continue-list",continuing,Math.min(4,continuing.length));const continuingIds=new Set(continuing.map(g=>g.id));const picks=visible.filter(g=>!continuingIds.has(g.id)).slice(0,6);fill("featured-list",picks,continuing.length?0:4);const seen=new Set([...continuing,...picks].map(g=>g.id));const latest=visible.filter(g=>(g.latest||g.gn)&&!seen.has(g.id)).slice(0,6);$("latest-section").hidden=!latest.length;fill("latest-list",latest);const exclude=new Set([...continuing,...picks,...latest].map(g=>g.id));rows=visible.filter(g=>!exclude.has(g.id))}
 fill("list",rows.slice(0,limit),isHome?0:4);if(!rows.length)emptyState(query);
 $("clear-history").hidden=view!=="recent"||!recent.length||!!query||type!=="all";
 $("page-info").textContent=rows.length?"Showing "+Math.min(limit,rows.length).toLocaleString()+" of "+rows.length.toLocaleString():"";$("more").hidden=rows.length<=limit;syncNav()}
function syncRandom(){$("random").disabled=!visible.some(g=>playable(g)&&g.id!==current?.id)}
function syncNav(){document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("selected",!collection&&type==="all"&&b.dataset.view===view));document.querySelectorAll("[data-collection]").forEach(b=>b.classList.toggle("selected",b.dataset.collection===collection));document.querySelectorAll("[data-type]").forEach(b=>b.classList.toggle("selected",b.dataset.type===type));document.querySelectorAll("[data-view],[data-type],[data-collection]").forEach(b=>b.setAttribute("aria-pressed",String(b.classList.contains("selected"))))}
function closeMenu(){$("sidebar").classList.remove("open");$("mobile-shade").hidden=true;$("menu").setAttribute("aria-expanded","false")}
function stopFrame(){loadToken++;clearTimeout(timeout);$("stage").querySelector("iframe")?.remove();$("loading").hidden=true;$("launch-panel").hidden=true}
function home(push=true,restore=false){stopFrame();current=null;document.body.classList.remove("playing","theater");$("focus").setAttribute("aria-pressed","false");$("player").hidden=true;$("library").hidden=false;document.title="NGP Math";if(push&&location.pathname+location.search!==libraryURL())history.pushState({limit},"",libraryURL());
 render();weatherSync();
 if(restore)requestAnimationFrame(()=>{if(!current){scrollTo(0,previousScroll);returnFocus?.focus({preventScroll:true})}});
 else scrollTo(0,0)}
let returnFocus=null;
function navigate(v,c="",t="all"){view=v;collection=c;type=t;limit=72;$("search").value="";$("sort").value="recommended";closeMenu();home()}
function load(){const g=current;if(!g)return;stopFrame();const token=loadToken,url=safeUrl(g.url);$("full").disabled=g.launch==="external"||g.launch==="unavailable"||!url;$("focus").disabled=$("full").disabled;if(!url||g.launch==="external"||g.launch==="unavailable"){$("launch-panel").hidden=false;$("launch-heading").textContent="Game unavailable";$("launch-description").textContent="This game cannot run inside NGP Math right now. Try another game.";$("status").textContent="";return}$("loading").hidden=false;$("status").textContent="Loading…";const f=document.createElement("iframe");f.title=g.title;f.allow="fullscreen; gamepad; autoplay";f.allowFullscreen=true;f.referrerPolicy="no-referrer";if(!g.client)f.sandbox=g.local?"allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-modals":"allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-modals";f.onload=()=>{if(token!==loadToken)return;clearTimeout(timeout);$("loading").hidden=true;$("status").textContent=g.local?"Hosted on NGP":g.client?"NGP Client":g.launch==="unknown"?"If the game fails, try reloading.":""};f.onerror=()=>{if(token!==loadToken)return;clearTimeout(timeout);$("loading").hidden=true;$("status").textContent="Could not load the game. Try reloading."};f.src=url;$("stage").append(f);timeout=setTimeout(()=>{if(token!==loadToken)return;$("loading").hidden=true;$("status").textContent="Taking longer than usual. Try reloading."},18000)}
function open(g,push=true){
 if(!current&&push){
  previousScroll=scrollY;
  returnFocus=document.activeElement;
  history.replaceState({limit,scroll:previousScroll},"",libraryURL());
 }
 current=g;syncRandom();updateLater();if(playable(g)){recent=[g.id,...recent.filter(x=>x!==g.id)].slice(0,100);put("ngp.recent",recent)}document.body.classList.add("playing");$("library").hidden=true;$("player").hidden=false;$("title").textContent=g.title;$("kind").textContent=g.id==="ngp-track"?"HTML5 · Made by AI":g.client?"Minecraft · NGP Client":g.type;$("help-panel").hidden=true;syncFavorite(g,$("save"));fill("related-list",recommendations(games,g));$("report").href="https://github.com/nicholasgameproductions-rgb/ngpmath/issues/new?title="+encodeURIComponent("Game issue: "+g.title);document.title=g.title+" · NGP Math";if(push){
  const url=new URL(libraryURL(),location.href);url.searchParams.set("game",g.id);
  // Related games share the same return destination.
  if(history.state?.fromLibrary||history.state?.directGame)history.replaceState(history.state,"",url);
  else history.pushState({fromLibrary:true,limit},"",url);
 }
 closeMenu();load();weatherSync();scrollTo(0,0);$("back").focus({preventScroll:true})}
function route(){
 closeMenu();
 readView();
 const url=new URL(location.href),id=url.searchParams.get("game");
 const canonical=migrateIds(id?[id]:[],aliases)[0],g=games.find(x=>x.id===canonical);
 if(g){
  if(!history.state?.fromLibrary||id!==canonical){
   url.searchParams.set("game",canonical);
   history.replaceState(history.state?.fromLibrary?history.state:{directGame:true,limit},"",url);
  }
  visible=selectGames(games,{view,collection,type,query:$("search").value,sort:$("sort").value,favorites:[...favorites],later:[...later],recent});
  open(g,false);
 }else{
  if(id){history.replaceState({limit},"",libraryURL());toast("Game not found. Try searching the library.")}
  const restore=Number.isFinite(history.state?.scroll);
  previousScroll=restore?history.state.scroll:0;
  home(false,restore);
 }
}
function backToLibrary(){
 if(history.state?.fromLibrary){history.back();return}
 history.replaceState({limit},"",libraryURL());home(false,true);
}
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>navigate(b.dataset.view));document.querySelectorAll("[data-collection]").forEach(b=>b.onclick=()=>navigate("all",b.dataset.collection));document.querySelectorAll("[data-type]").forEach(b=>b.onclick=()=>{if(b.closest(".sidebar"))navigate("all","",b.dataset.type);else{type=b.dataset.type;limit=72;updateView()}});$("brand").onclick=e=>{e.preventDefault();navigate("home")};$("menu").onclick=()=>{const yes=$("sidebar").classList.toggle("open");$("mobile-shade").hidden=!yes;$("menu").setAttribute("aria-expanded",String(yes))};$("mobile-shade").onclick=closeMenu;
$("search-form").onsubmit=e=>{
 e.preventDefault();
 const q=$("search").value.trim();
 if(current||!q)return;
 const matches=visible.filter(playable);
 const exact=matches.filter(g=>exactTitle(g,q));
 if(exact.length===1)open(exact[0]);
 else if(matches.length===1)open(matches[0]);
 else $("list").querySelector("button")?.focus();
};
$("search").onkeydown=e=>{
 if(e.isComposing||e.key!=="ArrowDown"||current)return;
 const active=[...$("library").querySelectorAll("button.game,.suggestions button")].find(b=>b.offsetWidth);
 if(active){e.preventDefault();active.focus()}
};
$("search").oninput=()=>{
 limit=72;
 if(current)home();
 else{updateView();if(scrollY)scrollTo(0,0)}
};
$("clear-search").onclick=()=>{$("search").value="";limit=72;updateView();$("search").focus()};$("sort").onchange=()=>{limit=72;updateView()};$("more").onclick=()=>{limit+=72;updateView()};$("random").onclick=()=>{const pool=randomChoices(visible,recent,current?.id);if(pool.length)open(pool[Math.floor(Math.random()*pool.length)])};$("back").onclick=backToLibrary;$("later").onclick=()=>{if(current&&playable(current))toggleLater(current)};$("save").onclick=()=>{if(current)toggleFavorite(current)};$("reload").onclick=load;$("game-help").onclick=()=>{$("help-panel").hidden=!$("help-panel").hidden};$("share").onclick=async()=>{if(!current)return;try{await navigator.clipboard.writeText(location.origin+"/?game="+encodeURIComponent(current.id));toast("Game link copied")}catch{toast("Could not copy link")}};$("focus").onclick=()=>{const on=document.body.classList.toggle("theater");$("focus").setAttribute("aria-pressed",String(on))};$("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $("stage").requestFullscreen()}catch{toast("Fullscreen unavailable")}};addEventListener("popstate",route);document.addEventListener("keydown",e=>{if($("preferences").open||e.isComposing)return;
 if(e.key==="Escape"){
  if($("sidebar").classList.contains("open")){closeMenu();$("menu").focus()}
  else if(current&&document.body.classList.contains("theater"))$("focus").click();
 }
 if(!e.altKey&&!e.shiftKey&&(e.key==="/"||((e.ctrlKey||e.metaKey)&&e.key==="k"))&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();closeMenu();if(current)home(true,false);$("search").focus()}});
function sharedTheme(){
 if(location.hostname!=="nicholasgp.lol"&&!location.hostname.endsWith(".nicholasgp.lol"))return "";
 return document.cookie.match(/(?:^|;\s*)ngp_appearance=(light|dark)(?:;|$)/)?.[1]||"";
}
function shareTheme(mode){
 if(location.protocol==="https:"&&(location.hostname==="nicholasgp.lol"||location.hostname.endsWith(".nicholasgp.lol")))
 document.cookie="ngp_appearance="+mode+"; Domain=nicholasgp.lol; Path=/; Max-Age=31536000; Secure; SameSite=Lax";
}
function followTheme(){
 const mode=sharedTheme();
 if(!mode)return;
 if(mode==="light"&&prefs.theme!=="light"){prefs.lastDark=prefs.theme;prefs.theme="light"}
 else if(mode==="dark"&&prefs.theme==="light")prefs.theme=prefs.lastDark||"graphite";
}
function applyPrefs(){if(!["graphite","rose","midnight","light"].includes(prefs.theme))prefs.theme="graphite";if(!["small","normal","large"].includes(prefs.size))prefs.size="normal";if(!["snow","rain","off"].includes(prefs.weather))prefs.weather="off";document.body.dataset.theme=prefs.theme;document.body.dataset.size=prefs.size;document.body.classList.toggle("reduced",deviceMotion.matches);$("theme").value=prefs.theme;$("tile-size").value=prefs.size;$("weather-mode").value=prefs.weather;put("ngp.preferences",prefs);weatherSync()}
function exportLibrary(){
 const blob=new Blob([JSON.stringify({format:"ngp-math-library-v1",favorites:[...favorites],later:[...later],recent},null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");
 a.href=url;a.download="ngp-math-library.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("library-export").onclick=exportLibrary;
$("library-import").onclick=()=>$("library-file").click();
$("library-file").onchange=async e=>{
 const file=e.target.files?.[0];e.target.value="";
 if(!file)return;
 try{
  if(file.size>200000)throw Error("Backup too large");
  const data=JSON.parse(await file.text());
  if(data.format!=="ngp-math-library-v1")throw Error("Not an NGP Math library backup");
  const valid=rows=>Array.isArray(rows)&&rows.length<=5000&&rows.every(id=>typeof id==="string"&&id.length<=150);
  if(!valid(data.favorites)||!valid(data.recent)||(data.later!==undefined&&!valid(data.later)))throw Error("Invalid library backup");
  const known=new Set(games.filter(playable).map(g=>g.id));
  later=new Set(migrateIds([...later,...(data.later||[])],aliases).filter(id=>known.has(id)));
  // Merge instead of nuking the games someone already saved.
  favorites=new Set(migrateIds([...favorites,...data.favorites],aliases));
  recent=migrateIds([...recent,...data.recent],aliases).slice(0,100);
  const saved=put("ngp.saved",[...favorites]),queued=put("ngp.later",[...later]),stored=put("ngp.recent",recent);render();
  if(current)fill("related-list",recommendations(games,current));
  if(current)syncFavorite(current,$("save"));
  toast(saved&&stored&&queued?"Library merged":"Library merged in this tab only. Device storage unavailable.");
 }catch(err){toast(err.message)}
};
$("settings").onclick=()=>{$("preferences").showModal()};$("close-settings").onclick=()=>{$("preferences").close()};$("theme").onchange=()=>{prefs.theme=$("theme").value;if(prefs.theme!=="light")prefs.lastDark=prefs.theme;shareTheme(prefs.theme==="light"?"light":"dark");applyPrefs()};$("tile-size").onchange=()=>{prefs.size=$("tile-size").value;applyPrefs()};$("weather-mode").onchange=()=>{prefs.weather=$("weather-mode").value;applyPrefs()};$("density").onclick=()=>{prefs.size=({small:"normal",normal:"large",large:"small"})[prefs.size];applyPrefs()};$("weather").onclick=()=>{prefs.weather=prefs.weather==="off"?"snow":prefs.weather==="snow"?"rain":"off";applyPrefs();toast("Weather: "+prefs.weather)};
const canvas=$("snow"),ctx=canvas.getContext("2d");let w=1,h=1,particles=[],raf=0,last=0,wind=0,target=0,scrollBefore=scrollY;function resize(){w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);canvas.width=w*d;canvas.height=h*d;ctx?.setTransform(d,0,0,d,0,0);particles=Array.from({length:Math.max(45,Math.min(155,Math.round(w*h/10000)))},()=>({x:Math.random()*w,y:Math.random()*h,z:.3+Math.random()*.7,phase:Math.random()*6.28}))}
function weatherSync(){const on=prefs.weather!=="off"&&!deviceMotion.matches&&!current&&!document.hidden&&!!ctx;canvas.hidden=!on;$("weather").setAttribute("aria-pressed",String(on));$("weather").title="Weather: "+prefs.weather;if(!on){cancelAnimationFrame(raf);raf=0;last=0;ctx?.clearRect(0,0,w,h)}else if(!raf){last=0;raf=requestAnimationFrame(tick)}}
function tick(now){raf=0;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;ctx.clearRect(0,0,w,h);target*=.94;wind+=(target-wind)*.08;const rain=prefs.weather==="rain";ctx.lineCap="round";for(const p of particles){const vy=(rain?180:18)*p.z+(rain?130:8),vx=(rain?-35:Math.sin(now/1800+p.phase)*8)+wind*p.z;p.x=(p.x+vx*dt+w)%w;p.y+=vy*dt;if(p.y>h+20){p.y=-20;p.x=Math.random()*w}if(rain){ctx.beginPath();ctx.strokeStyle="rgba(180,208,235,"+(.12+p.z*.25)+")";ctx.lineWidth=.5+p.z*.7;ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-vx/vy*12*p.z,p.y-12*p.z);ctx.stroke()}else{ctx.beginPath();ctx.fillStyle="rgba(255,241,249,"+(.14+p.z*.38)+")";ctx.arc(p.x,p.y,.6+1.3*p.z,0,Math.PI*2);ctx.fill()}}raf=requestAnimationFrame(tick)}
resize();addEventListener("resize",resize);addEventListener("pointermove",e=>{target=Math.max(-35,Math.min(35,e.movementX*1.5))},{passive:true});addEventListener("scroll",()=>{const delta=scrollY-scrollBefore;scrollBefore=scrollY;for(const p of particles)p.y=((p.y-delta*.04)%h+h)%h},{passive:true});document.addEventListener("visibilitychange",()=>{if(!document.hidden){followTheme();applyPrefs()}else weatherSync()});followTheme();applyPrefs();
// Other tabs can edit the library while a game stays open.
addEventListener("storage",event=>{
 if(event.key!==null&&!["ngp.saved","ngp.recent"].includes(event.key))return;
 if(event.storageArea!==localStorage)return;
 if(event.key!=="ngp.saved"&&$("toast").querySelector("button")){$("toast").hidden=true;$("toast").replaceChildren()}
 favorites=new Set(migrateIds(array("ngp.saved"),aliases));
 recent=migrateIds(array("ngp.recent"),aliases).slice(0,100);
 if(!games.length)return;
 render();
 if(current){syncFavorite(current,$("save"));fill("related-list",recommendations(games,current))}
});
function loadJSON(path,ms){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),ms);
 return fetch(path,{signal:controller.signal}).then(r=>{
  if(!r.ok)throw Error("Library unavailable");
  return r.json();
 }).finally(()=>clearTimeout(timer));
}
Promise.all([loadJSON("/catalog.json",20000),loadJSON("/game-aliases.json",8000).catch(()=>({}))]).then(([rows,map])=>{if(!Array.isArray(rows))throw Error("Invalid catalog");games=rows.filter(g=>g&&typeof g.id==="string"&&typeof g.title==="string"&&g.title&&typeof g.url==="string"&&safeUrl(g.url)&&!/maddox/i.test(g.url));if(!games.length)throw Error("Empty catalog");aliases=map||{};const playableIds=new Set(games.filter(playable).map(g=>g.id));later=new Set(migrateIds([...later],aliases).filter(id=>playableIds.has(id)));favorites=new Set(migrateIds([...favorites],aliases));recent=migrateIds(recent,aliases);put("ngp.saved",[...favorites]);put("ngp.recent",recent);route()}).catch(()=>{$("count").textContent="Library unavailable";$("list").replaceChildren();const retry=document.createElement("button");retry.className="quiet";retry.textContent="Could not load games. Retry";retry.onclick=()=>location.reload();$("list").append(retry)});

deviceMotion.addEventListener?.("change",applyPrefs);
