import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomChoices,selectGames,migrateIds,recommendations,playable,exactTitle,corrections} from '../public/library.mjs';
const games=[{id:'a',title:'Snow Rider 3D',type:'HTML5',curated:true,rank:2},{id:'b',title:'Geometry Dash SubZero',type:'HTML5',brow:true,rank:9},{id:'c',title:'Minecraft WASM',type:'Minecraft',client:true,rank:0},{id:'d',title:'Duck Life',type:'Flash',duck:true,rank:20},{id:'e',title:'Block Blast',type:'HTML5',latest:true,curated:true,rank:8}];
test('home, all, collections and platform',()=>{assert.deepEqual(selectGames(games).map(g=>g.id),['c','a','e','b']);assert.equal(selectGames(games,{view:'all'}).length,5);assert.deepEqual(selectGames(games,{view:'all',collection:'brow'}).map(g=>g.id),['b']);assert.deepEqual(selectGames(games,{view:'all',type:'Flash'}).map(g=>g.id),['d'])});
test('global search and favorites/history',()=>{assert.deepEqual(selectGames(games,{query:'geometry subzero'}).map(g=>g.id),['b']);assert.deepEqual(selectGames(games,{view:'saved',favorites:['d']}).map(g=>g.id),['d']);assert.deepEqual(selectGames(games,{view:'recent',recent:['d','a']}).map(g=>g.id),['d','a'])});
test('aliases and related games',()=>{assert.deepEqual(migrateIds(['old','a','other'],{old:'older',older:'a'}),['a','other']);assert.ok(recommendations(games,games[0]).every(g=>g.id!=='a'))});

test('modern home excludes archive filler even when marked curated',()=>{const older={id:'old',title:'Solitaire',type:'HTML5',curated:true,rank:0};const dos={id:'dos',title:'Slope',type:'DOS',curated:true,rank:0};const rows=[older,dos,...games];assert.ok(!selectGames(rows).some(g=>g.id==='old'||g.id==='dos'));assert.equal(selectGames(rows,{view:'all'}).length,7);assert.equal(selectGames(rows,{query:'solitaire'})[0].id,'old');assert.ok(selectGames(rows,{view:'saved',favorites:['old']}).some(g=>g.id==='old'));assert.ok(selectGames(rows,{view:'all',collection:'modern'}).every(g=>g.id!=='old'&&g.id!=='dos'));});

test('search respects favorites, platform and collection; random skips unavailable games',()=>{assert.deepEqual(selectGames(games,{view:'saved',favorites:['a'],query:'geometry'}),[]);assert.deepEqual(selectGames(games,{view:'all',type:'Flash',query:'snow'}),[]);assert.deepEqual(selectGames(games,{view:'all',collection:'brow',query:'snow'}),[]);assert.equal(playable({launch:'external'}),false);assert.equal(playable({launch:'unavailable'}),false);assert.equal(playable(games[0]),true)});

test('search finds engine names and joined titles even with punctuation',()=>{
 const builds=[{id:'ngp-js',title:'NGP Client JS',client:true},{id:'ngp-wasm',title:'NGP Client WASM',client:true}];
 assert.equal(selectGames(builds,{query:'javascript'})[0].id,'ngp-js');
 assert.equal(selectGames(builds,{query:'webassembly'})[0].id,'ngp-wasm');
 assert.equal(selectGames(games,{query:'snowrider'})[0].id,'a');
 assert.equal(selectGames(games,{query:'snow rider',view:'saved',favorites:[]}).length,0);
});

test('the exact title outranks series titles and tag matches, without changing explicit sorts',()=>{
 const rows=[
  {title:'Slope 3D',id:'1',rank:0},
  {title:'A runner',tags:'Slope',id:'2',rank:1},
  {title:'Slope',id:'3',rank:99}
 ];
 assert.deepEqual(selectGames(rows,{query:'slopE'}).map(g=>g.id),['3','1','2']);
 assert.equal(selectGames(rows,{query:'slope',sort:'az'})[0].id,'2');
 assert.ok(exactTitle(games[0],'SNOWRIDER3D'));
 assert.equal(exactTitle(games[0],'Snow Rider'),false);
});
test('one-character corrections stay within the provided collection',()=>{
 for(const query of ['Snow Ridre 3D','Snow Rider3','Snow Roder 3D','Snow Riderr 3D']){
  assert.deepEqual(corrections(games,query),['Snow Rider 3D']);
 }
 assert.deepEqual(corrections([], 'Snow Ridre 3D'),[]);
 assert.deepEqual(corrections(games,'nope'),[]);
});

test('Play later preserves queue order while honoring search and platform',()=>{
 const rows=[{id:'1',title:'Race',type:'HTML5'},{id:'2',title:'Race 2',type:'Flash'},{id:'3',title:'Gone',launch:'unavailable'}];
 const scope={view:'later',later:['2','3','1']};
 assert.deepEqual(selectGames(rows,scope).map(g=>g.id),['2','1']);
 assert.deepEqual(selectGames(rows,{...scope,query:'race',type:'HTML5'}).map(g=>g.id),['1']);
 assert.deepEqual(selectGames(rows,{view:'later'}),[]);
 assert.deepEqual(randomChoices(rows,['1']).map(g=>g.id),['2']);
 assert.deepEqual(randomChoices(rows,['1','2'],'2').map(g=>g.id),['1']);
});
