import {test} from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {compress,permitted,prioritize} from './optimize-thumbs.mjs';
test('convert oversized artwork to a small WebP',async()=>{
 const input=await sharp({create:{width:1600,height:1200,channels:3,background:'#8d5871'}}).png().toBuffer();
 const result=await compress(input),meta=await sharp(result).metadata();
 assert.equal(meta.format,'webp');assert.ok(meta.width<=448&&meta.height<=336);assert.ok(result.length<input.length);
});
test('allow known artwork origins and prioritize main collection',()=>{
 assert.ok(permitted('https://raw.githubusercontent.com/a/b/main/icon.png'));
 assert.equal(permitted('https://localhost/a.png'),null);
 assert.equal(permitted('http://raw.githubusercontent.com/a.png'),null);
 assert.deepEqual(prioritize([{id:'a',rank:0},{id:'b',rank:9,curated:true}]).map(g=>g.id),['b','a']);
});
