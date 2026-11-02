// Complete real matches against the three authored arena decks; correctness, not a balance verdict.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import * as A from '../dist/arena.js';
import {createBot} from '../dist/bot.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const results=[];
for(const [index,o]of A.OPPONENTS.entries()){
 const deck=content.assaultPresets.find(d=>d.id==='assault_first_crew');let state=E.createMatch({objective:'assault',south:deck,north:A.opponentDeck(content,o.id),mapId:o.mapId,difficulty:o.difficulty,seed:8301+index*131});
 state.arenaRun={arenaId:A.ARENA_ID,stageId:o.id,runId:'arena-selfplay-'+index};const initial=structuredClone(state),bots={S:createBot(),N:createBot()},events={};let commands=0;const start=performance.now();
 while(state.phase!=='ended'&&commands<650){const action=bots[state.activeTeam]({...state,difficulty:state.activeTeam==='S'?'standard':o.difficulty});state=E.apply(state,action);E.invariants(state);for(const e of state.events)events[e.type]=(events[e.type]||0)+1;commands++;}
 assert.equal(state.phase,'ended');let replay=initial;for(const command of state.history)replay=E.apply(replay,command);assert.deepEqual(replay,state);
 const result={opponent:o.id,difficulty:o.difficulty,winner:state.winner,reason:state.resultReason,rounds:Math.ceil(state.globalTurn/2),commands,seconds:Math.round((performance.now()-start)/1000),events};results.push(result);console.log(JSON.stringify(result));
 fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/arena-selfplay.json',JSON.stringify({contentHash:E.CONTENT_HASH,results},null,2)+'\n');
}
