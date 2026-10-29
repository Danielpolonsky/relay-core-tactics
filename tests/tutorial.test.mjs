import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import * as T from '../dist/tutorial.js';
E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));

test('Guided Assault uses a valid fixed 14-card team and two legal training positions',()=>{
 E.validateDeck(T.starterDeck,{size:4});
 for(const finale of [false,true]){const s=T.makeTutorial(finale);E.invariants(s);assert.equal(s.objective,'assault');assert.equal(E.cells(s).length,51);assert.equal(Object.keys(s.units).length,10);for(const p of Object.values(s.players))assert.equal(p.hand.length+p.drawPile.length,14);assert.equal(E.general(s,'N').health,finale?6:12);}
});
test('Every guided order is legal, spends real energy, activates support and wins by general defeat',()=>{
 let s=T.makeTutorial();
 const energy=[1,0,3,2,0,4,3,1,0,4,3,2,1,0];
 for(let i=0;i<T.tutorialSteps.length;i++){
  if(i===9)s=T.makeTutorial(true);
  const command=T.tutorialCommand(s,i);
  if(command.type!=='end')assert.ok(E.legalActions(s,{mode:command.type==='basic'?command.action:command.type==='general'?'general':command.mode,cardId:command.cardId,actorId:command.actorId}).some(a=>T.tutorialAllows(s,i,a)),T.tutorialSteps[i].title);
  s=T.applyTutorial(s,i,command);E.invariants(s);assert.equal(s.players.S.energy,energy[i]);
  if(i===1){assert.equal(s.units['N:stalker'].health,0);assert.equal(E.returnTurns(s,s.units['N:stalker']),4);}
  if(i===3){assert.equal(s.units['S:sentinel'].shield,3);assert.equal(s.players.S.resource,2);}
  if(i===4){assert.equal(E.structures(s).length,1);assert.equal(E.buildingActive(s,E.structures(s)[0]),false);}
  if(i===5){assert.equal(E.buildingActive(s,E.structures(s)[0]),true);assert.equal(E.powered(s,E.structures(s)[0]),true);assert.ok(s.events.some(e=>e.type==='shield'));}
  if(i===7){assert.equal(s.units['S:ram'].power,1);assert.equal(s.units['S:ram'].shield,2);}
  if(i===8){assert.equal(s.units['S:ram'].basicMoveTurn,s.globalTurn);assert.deepEqual(s.units['S:ram'].position,{q:1,r:-1});}
  if(i===10)assert.equal(E.general(s,'N').health,5);
  if(i===12)assert.equal(E.general(s,'N').health,2);
 }
 assert.equal(s.phase,'ended');assert.equal(s.winner,'S');assert.equal(E.general(s,'N').health,0);
});
test('Training rejects off-step orders atomically and survives a serialized checkpoint',()=>{
 const s=T.makeTutorial(),snapshot=structuredClone(s);
 assert.throws(()=>T.applyTutorial(s,0,{type:'end'}),/current tutorial step/);assert.deepEqual(s,snapshot);
 const saved=JSON.parse(JSON.stringify(T.applyTutorial(s,0,T.tutorialCommand(s,0))));
 const resumed=T.applyTutorial(saved,1,T.tutorialCommand(saved,1));assert.equal(resumed.units['N:stalker'].health,0);E.invariants(resumed);
});
test('Short core lesson wins without infrastructure; the optional building lesson remains legal',()=>{
 for(const track of ['core','buildings']){
  let s=T.makeTrack(track);for(const i of T.tutorialTracks[track]){if(track==='core'&&i===9)s=T.makeTutorial(true);s=T.applyTutorial(s,i,T.tutorialCommand(s,i));E.invariants(s);}
  if(track==='core'){assert.equal(s.phase,'ended');assert.equal(s.winner,'S');assert.equal(E.structures(s).length,0);}
  else{assert.equal(E.structures(s).length,1);assert.ok(E.powered(s,E.structures(s)[0]));assert.equal(s.units['S:ram'].power,1);}
 }
});
