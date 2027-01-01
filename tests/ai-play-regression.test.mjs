import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {createBot} from '../dist/bot.js';

test('both current Assault bots deploy, finish and replay a paid match',()=>{
 E.configureClient(content);
 const deck=f=>E.C.assaultPresets.find(d=>E.factionOf(d)===f);
 const initial=E.createMatch({south:deck('robots'),north:deck('aliens'),firstTeam:'S',seed:20261029,
  difficulty:'easy',objective:'assault',deploymentMode:'paid'});
 assert.equal(initial.familyVersion,1);
 assert.equal(initial.deploymentMode,'paid');
 const bots={S:createBot(),N:createBot()},deployed=new Set();
 let s=structuredClone(initial);
 for(let n=0;n<600&&s.phase==='actions';n++){
  const seat=s.activeTeam;
  s=E.apply(s,bots[seat](s));
  E.invariants(s);
  if(s.events.some(e=>e.type==='deploy'&&!e.redeployment))deployed.add(seat);
 }
 assert.equal(s.phase,'ended');
 assert.deepEqual(deployed,new Set(['S','N']));
 let replay=initial;
 for(const command of s.history)replay=E.apply(replay,command);
 assert.deepEqual(replay,s);
});
