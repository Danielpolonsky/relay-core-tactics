// Shared self-play checks for the preset league and generated crew decks.
import assert from 'node:assert/strict';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import * as E from '../dist/engine.js';

export async function playMatch(initial,seed,bots,observe){
 let state=initial;
 while(state.phase!=='ended'&&state.history.length<600){
  const order=bots[state.activeTeam](state);
  observe?.(state,order);
  state=E.apply(state,order);
  E.invariants(state);
  if(state.history.length%8===0)await yieldToHost();
 }
 assert.equal(state.phase,'ended',initial.mapId+' timed out');
 assert.deepEqual(JSON.parse(JSON.stringify(state.history)).reduce((s,order)=>E.apply(s,order),initial),state);
 return {map:state.mapId,objective:state.objective,seed,first:initial.firstTeam,
  seats:['S','N'].map(t=>state.players[t].faction),winner:state.winner,reason:state.resultReason,
  turns:state.completedPlayerTurns,commands:state.history.length};
}
