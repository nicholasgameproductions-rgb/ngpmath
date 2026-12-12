import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cards,player} from './latest-games.mjs';
test('extract catalog cards and direct player, not navigation or ads',()=>{
 const c=cards('<a href="../game/dreadhead-parkour.html"><img data-src="../img/cover.png" alt="DreadHead Parkour"></a><a href="../category/arcade.html">Arcade</a><a href="../game/dreadhead-parkour.html">Duplicate</a>');
 assert.equal(c.length,1);assert.equal(c[0].title,'DreadHead Parkour');
 assert.equal(c[0].image,'https://githubgames.gitlab.io/img/cover.png');
 const p=player('<iframe src="https://doubleclick.net/ads"></iframe><iframe id="game" src="https://ubgwtf.gitlab.io/example/" allowfullscreen></iframe>',c[0].page);
 assert.equal(p.url,'https://ubgwtf.gitlab.io/example/');
 assert.equal(player('<iframe src="javascript:alert(1)"></iframe>',c[0].page),null);
});
