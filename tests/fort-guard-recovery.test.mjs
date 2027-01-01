import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {replayCursor} from '../dist/extras.js';
import {checkSavedBattle,encodeReplay,decodeReplay} from '../dist/portable-replay.js';

E.configureClient(content);
const reload=x=>JSON.parse(JSON.stringify(x));

for(const objective of ['assault','heist'])test(objective+' undo and branching after reload keep the original replay isolated',()=>{
 const initial=E.createMatch({objective,mode:'local',deploymentMode:'paid',firstTeam:'N',seed:192});
 const choices=E.legalActions(initial,{mode:'deploy'});
 const first=choices[0],alternate=choices.find(c=>c.unitId===first.unitId&&!E.eq(c.hex,first.hex));
 assert.ok(alternate);
 const original=E.apply(initial,first);
 const saved=reload({initial,state:original});
 checkSavedBattle(saved.initial,saved.state);
 const bytes=encodeReplay(saved.initial,saved.state);
 const file=decodeReplay(bytes),seek=replayCursor(E,file.initial,file.commands);
 const undone=seek(0);
 const changed=E.apply(undone,alternate);
 assert.equal(changed.history.length,saved.state.history.length);
 assert.notDeepEqual(changed.units[first.unitId].position,saved.state.units[first.unitId].position);
 checkSavedBattle(undone,changed);
 assert.throws(()=>encodeReplay(undone,{...changed,history:saved.state.history}));
 const next=E.apply(changed,{type:'end'});
 const branch=decodeReplay(encodeReplay(undone,next));
 assert.deepEqual(reload(replayCursor(E,branch.initial,branch.commands)(2)),reload(next));
 // A failed seek or a changed caller-owned snapshot cannot poison an earlier checkpoint.
 assert.throws(()=>seek(2),RangeError);
 seek(1).players.N.hand.length=0;
 assert.deepEqual(reload(seek(1)),saved.state);
 assert.deepEqual(reload(seek(0)),saved.initial);
 assert.equal(encodeReplay(initial,original),bytes);
 assert.equal(E.C.familyVersion,content.familyVersion);
});
