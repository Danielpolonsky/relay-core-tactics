import test from 'node:test';
import assert from 'node:assert/strict';
import {referenceCount,referenceFaction,referenceLevel,referenceStat,referenceHeal,referenceCopies} from '../dist/progression/reference-ink.js';
const text=html=>html.replace(/<[^>]+>/g,'');
test('reference ink composes every actual count, level, stat and balance without a baked value',()=>{
 for(const n of [0,1,2,3,7,8,9,10,15,67,89,101,143,999]){
  assert.equal(text(referenceCount(n)),n+(n===1?' Card':' Cards'));
  assert.equal(text(referenceLevel(n)),'Lv '+n);
  assert.equal(text(referenceStat(n)),String(n));
  assert.equal(text(referenceCopies(n,1000)),'Copies: '+n+'/1000');
 }
 assert.match(referenceLevel(7),/ref-ink-fallback/);
 assert.match(referenceCount(143),/ref-ink-glyph/);
 assert.equal(text(referenceStat(-3.5)),'-3.5');
 assert.equal(text(referenceHeal()),'Heal');
 assert.equal(text(referenceFaction('All Factions')),'All Factions');
 assert.equal(text(referenceFaction('The Circuit')),'The Circuit');
 assert.equal(referenceFaction('<script>'),'&lt;script&gt;');
});
