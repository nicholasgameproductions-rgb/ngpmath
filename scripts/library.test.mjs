import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectGames,migrateIds,recommendations} from '../public/library.mjs';
const games=[{id:'a',title:'Snow Rider 3D',type:'HTML5',curated:true,rank:2},{id:'b',title:'Geometry Dash SubZero',type:'HTML5',brow:true,rank:9},{id:'c',title:'Minecraft WASM',type:'Minecraft',client:true,rank:0},{id:'d',title:'Duck Life',type:'Flash',duck:true,rank:20},{id:'e',title:'Block Blast',type:'HTML5',latest:true,curated:true,rank:8}];
test('home, all, collections and platform',()=>{assert.deepEqual(selectGames(games).map(g=>g.id),['c','a','e']);assert.equal(selectGames(games,{view:'all'}).length,5);assert.deepEqual(selectGames(games,{view:'all',collection:'brow'}).map(g=>g.id),['b']);assert.deepEqual(selectGames(games,{view:'all',type:'Flash'}).map(g=>g.id),['d'])});
test('global search and favorites/history',()=>{assert.deepEqual(selectGames(games,{query:'geometry subzero'}).map(g=>g.id),['b']);assert.deepEqual(selectGames(games,{view:'saved',favorites:['d']}).map(g=>g.id),['d']);assert.deepEqual(selectGames(games,{view:'recent',recent:['d','a']}).map(g=>g.id),['d','a'])});
test('aliases and related games',()=>{assert.deepEqual(migrateIds(['old','a','other'],{old:'older',older:'a'}),['a','other']);assert.ok(recommendations(games,games[0]).every(g=>g.id!=='a'))});
