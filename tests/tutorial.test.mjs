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
test('Every guided order is legal, spends real energy, teaches paid deployment and wins by general defeat',()=>{
 let s=T.makeTutorial();
 assert.equal(s.deploymentMode,'paid','Lessons use the same paid deployment as real matches');
 assert.equal(s.units['S:volt'].position,null,'Volt starts in reserve');assert.equal(s.units['S:volt'].deployments,0);
 for(const u of Object.values(s.units).filter(u=>!u.isGeneral&&u.position))assert.equal(u.deployments,1,'Units on the board count as deployed once');
 const energy={0:1,1:0,2:3,3:2,14:0,9:4,10:3,11:2,12:1,13:0};
 for(const i of T.tutorialTracks.core){
  if(i===9)s=T.makeTutorial(true);
  const command=T.tutorialCommand(s,i);
  if(command.type!=='end')assert.ok(E.legalActions(s,{mode:command.type==='basic'?command.action:command.type==='general'?'general':command.type==='deploy'?'deploy':command.mode,cardId:command.cardId,actorId:command.actorId||command.unitId}).some(a=>T.tutorialAllows(s,i,a)),T.tutorialSteps[i].title);
  s=T.applyTutorial(s,i,command);E.invariants(s);assert.equal(s.players.S.energy,energy[i],T.tutorialSteps[i].title);
  if(i===1){assert.equal(s.units['N:stalker'].health,0);assert.equal(s.units['N:stalker'].position,null);assert.equal(E.canDeploy(s,s.units['N:stalker']),false,'No free return');}
  if(i===3){assert.equal(s.units['S:sentinel'].shield,3);assert.equal(s.players.S.resource,2);}
  if(i===14){const v=s.units['S:volt'];assert.deepEqual(v.position,{q:-2,r:3});assert.equal(v.deployments,1);assert.equal(v.health,E.CH.volt.maxHealth);assert.ok(s.events.some(e=>e.type==='deploy'));}
  if(i===10)assert.equal(E.general(s,'N').health,5);
  if(i===12)assert.equal(E.general(s,'N').health,2);
 }
 assert.equal(s.phase,'ended');assert.equal(s.winner,'S');assert.equal(E.general(s,'N').health,0);
 // Optional buildings lesson: prepared team with Volt deployed, real energy throughout.
 s=T.makeTrack('buildings');assert.equal(s.units['S:volt'].deployments,1);const b={4:0,5:4,6:3,7:1,8:0};
 for(const i of T.tutorialTracks.buildings){s=T.applyTutorial(s,i,T.tutorialCommand(s,i));E.invariants(s);assert.equal(s.players.S.energy,b[i],T.tutorialSteps[i].title);
  if(i===4){assert.equal(E.structures(s).length,1);assert.equal(E.buildingActive(s,E.structures(s)[0]),false);}
  if(i===5){assert.equal(E.buildingActive(s,E.structures(s)[0]),true);assert.equal(E.powered(s,E.structures(s)[0]),true);assert.ok(s.events.some(e=>e.type==='shield'));}
  if(i===7){assert.equal(s.units['S:ram'].power,1);assert.equal(s.units['S:ram'].shield,2);}
  if(i===8){assert.equal(s.units['S:ram'].basicMoveTurn,s.globalTurn);assert.deepEqual(s.units['S:ram'].position,{q:1,r:-1});}
 }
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
