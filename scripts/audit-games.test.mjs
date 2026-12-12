import {test} from 'node:test';
import assert from 'node:assert/strict';
import {probe,frameBlocked} from './audit-games.mjs';
const response=(status,headers={})=>new Response(null,{status,headers});
test('respect frame headers, including allowed origin',()=>{
 assert.equal(frameBlocked(new Headers({'X-Frame-Options':'SAMEORIGIN'})),true);
 assert.equal(frameBlocked(new Headers({'Content-Security-Policy':"default-src 'self'; frame-ancestors https://math.nicholasgp.lol"})),false);
 assert.equal(frameBlocked(new Headers({'Content-Security-Policy':"frame-ancestors https://another.example"})),true);
 assert.equal(frameBlocked(new Headers({'Content-Security-Policy':"frame-ancestors 'none'"})),true);
});
test('classify failed, blocked and healthy links',async()=>{
 const u='https://example.com/game';
 assert.equal((await probe(u,async()=>response(404))).launch,'unavailable');
 assert.equal((await probe(u,async()=>response(429))).launch,'unknown');
 assert.equal((await probe(u,async()=>response(200,{'X-Frame-Options':'DENY'}))).launch,'external');
 assert.equal((await probe(u,async()=>response(200))).launch,'embed');
 assert.equal((await probe(u,async()=>response(302,{location:'https://maddox.example/game'}))).launch,'unavailable');
});
