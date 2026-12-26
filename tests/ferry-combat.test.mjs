import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
test('battle choreography keeps the approved timings',async()=>{
 const {TIME}=await import('../dist/ferry/combat.js');
 assert.deepEqual([TIME.lean,TIME.step,TIME.settle],[60,180,140]);
 assert.deepEqual([TIME.wind,TIME.strike,TIME.holdPose,TIME.recover],[100,60,70,200]);
 assert.deepEqual([TIME.deploy,TIME.ko,TIME.shieldBreak,TIME.freeze,TIME.royalEnd],[380,520,180,240,900]);
 const [,enter,hold,exit]=read('turn-announcement.js').match(/enter:(\d+),hold:(\d+),exit:(\d+)/).map(Number);
 assert.equal(enter+hold+exit,600);
});
test('choreography can watch a battle but never decide one',()=>{
 const src=read('ferry/combat.js');
 assert.doesNotMatch(src,/^import /m,'no engine, storage or network dependency');
 assert.doesNotMatch(src,/localStorage|fetch\(|Math\.random|E\.apply|postMessage/);
 assert.doesNotMatch(src,/(?:prev|next)\.[\w.[\]]+\s*=[^=]/,'resolved states are read only');
});
test('offline installs carry the choreography',()=>assert.match(read('sw.js'),/"ferry\/combat\.js"/));
