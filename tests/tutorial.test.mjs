import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import * as T from '../dist/tutorial.js';
E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));

test('Every teaching position uses paid Assault and a valid 14-card team',()=>{
 const validate=()=>E.validateDeck(T.starterDeck,{size:4});
 if(E.C.familyVersion===1){
  assert.throws(validate,/ten shared cards/);
  E.withLegacy(validate);
 }else validate();
 for(const track of ['core','finish','buildings']){
  const s=T.makeTrack(track);
  E.invariants(s);
  assert.equal(s.objective,'assault');
  assert.equal(s.deploymentMode,'paid');
  assert.equal(E.cells(s).length,51);
  assert.equal(Object.keys(s.units).length,10);
  for(const p of Object.values(s.players)){
   assert.equal(p.hand.length,5);
   assert.equal(p.hand.length+p.drawPile.length,14);
  }
  for(const u of Object.values(s.units).filter(u=>!u.isGeneral)){
   assert.equal(u.deployments,u.position?1:0);
   if(track==='core'&&u.team==='S')assert.equal(u.position,null);
  }
  assert.equal(E.general(s,'N').health,track==='finish'?5:12);
 }
});

function advance(s,i){
 const c=T.tutorialCommand(s,i);
 if(c.type!=='end'){
  const mode=c.type==='basic'?c.action:c.type==='play'?c.mode:c.type==='cycle'?undefined:c.type;
  const options={mode,cardId:c.cardId,actorId:c.actorId||c.unitId,includeCycle:true};
  assert.ok(E.legalActions(s,options).some(a=>T.tutorialAllows(s,i,a)),i);
 }
 const next=T.applyTutorial(JSON.parse(JSON.stringify(s)),i,c);
 E.invariants(next);
 return next;
}

test('Deploy first, play an action before basics, trade at zero, combine ability and card for lethal',()=>{
 let s=T.makeTrack();
 const energy={deploy:0,pass:3,shield:2,move:1,jab:0,cycle:0,protocol:3,aim:2,fire:1,finish:0};
 for(const i of T.tutorialTracks.core){
  if(i==='protocol')s=T.makeTrack('finish');
  const before=s;
  s=advance(s,i);
  assert.equal(s.players.S.energy,energy[i],i);
  if(i==='deploy'){
   assert.equal(s.units['S:zip'].deployments,1);
   assert.equal(s.units['S:zip'].health,E.CH.zip.maxHealth);
   assert.ok(s.events.some(e=>e.type==='deploy'));
  }
  if(i==='shield'){
   assert.equal(s.units['S:zip'].shield,2);
   assert.equal(s.players.S.hand.length,4);
  }
  if(i==='move')assert.equal(s.units['S:zip'].shield,3);
  if(i==='jab'){
   assert.equal(s.units['N:stalker'].health,0);
   assert.equal(s.units['N:stalker'].position,null);
   assert.equal(E.canDeploy(s,s.units['N:stalker']),false);
  }
  if(i==='cycle'){
   assert.equal(s.players.S.cyclesUsed,1);
   assert.equal(s.players.S.hand.length,4);
   assert.equal(s.players.S.drawPile.at(-1),T.tutorialCommand(before,i).cardId);
   assert.equal(s.players.S.hand.at(-1),before.players.S.drawPile[0]);
  }
  if(i==='protocol'){
   assert.equal(s.units['S:volt'].power,1);
   assert.equal(s.units['S:volt'].shield,1);
  }
  if(i==='fire'){
   assert.equal(E.general(s,'N').health,3);
   assert.equal(s.units['S:volt'].power,0);
  }
 }
 assert.equal(s.phase,'ended');assert.equal(s.winner,'S');assert.equal(E.general(s,'N').health,0);
 assert.equal(E.structures(s).length,0);
});

test('An off-script card cannot spend the last energy or alter a checkpoint',()=>{
 let s=T.makeTrack('finish');
 for(const i of ['protocol','aim','fire'])s=advance(s,i);
 const snapshot=structuredClone(s);
 const c={...T.tutorialCommand(s,'finish'),cardId:s.players.S.hand[0]};
 assert.throws(()=>T.applyTutorial(s,'finish',c),/Follow this step/);
 assert.deepEqual(s,snapshot);
 assert.equal(advance(s,'finish').winner,'S');
});

test('Optional lesson builds, powers, then combines basic movement with Dash',()=>{
 let s=T.makeTrack('buildings');
 const energy={build:0,power:3,advance:2,dash:1};
 for(const i of T.tutorialTracks.buildings){
  s=advance(s,i);
  assert.equal(s.players.S.energy,energy[i]);
  assert.equal(E.structures(s).length,1);
  assert.equal(E.buildingActive(s,E.structures(s)[0]),i!=='build');
  if(i==='power'){
   assert.ok(E.powered(s,E.structures(s)[0]));
   assert.ok(s.events.some(e=>e.type==='shield'));
  }
 }
 assert.equal(s.units['S:ram'].basicMoveTurn,s.globalTurn);
 assert.deepEqual(s.units['S:ram'].position,{q:1,r:-1});
});

test('New labels keep old saves and rooms compatible',()=>{
 assert.equal(E.CH.zip.name,'Kiro');
 assert.equal(E.C.familyVersion===1?E.withLegacy(()=>E.CONTENT_HASH):E.CONTENT_HASH,'5d87727e');
 for(const {id:mapId} of E.C.maps){
  const prior={mapId,contentHash:'ca2f70af'};
  assert(E.compatibleContent(prior));
  assert(!E.compatibleContent({...prior,units:{a:{characterId:'tappet'}}}));
 }
 assert.equal(E.C.help.basics.basicActions.title,'Move + Attack');
});

test('Training keeps the lesson deck and returns to family Assault even after a rejected order',()=>{
 if(E.C.familyVersion!==1)return;
 const {C,CH,CA,CONTENT_HASH}=E;
 const s=T.makeTrack();
 assert.equal(s.familyVersion,undefined);
 assert.equal(s.contentHash,'5d87727e');
 assert.ok(E.compatibleContent(s));
 assert.equal(s.units['N:stalker'].health,1);
 assert.throws(()=>E.apply(s,{type:'deploy',unitId:'N:stalker',hex:{q:0,r:0}}));
 E.withLegacy(()=>{
  assert.equal(E.CH.zip.name,'Kiro');
  assert.equal(E.CH.zip.passive.type,'runnerShield');
  assert.deepEqual(E.CH.zip.signatureCardIds,['sig_slipstream']);
 });
 assert.equal(E.C,C);
 assert.equal(E.CH,CH);
 assert.equal(E.CA,CA);
 assert.equal(E.CONTENT_HASH,CONTENT_HASH);
 const family=E.createMatch({objective:'assault'});
 assert.equal(family.familyVersion,1);
 assert.equal(family.contentHash,CONTENT_HASH);
 for(const team of ['S','N']){
  const ids=Object.values(family.cardInstances).filter(x=>x.owner===team).map(x=>x.definitionId);
  assert.equal(ids.length,14);
  assert.deepEqual(ids.filter(id=>id.startsWith('family_')).sort(),family.players[team].characterIds.map(id=>'family_'+id).sort());
 }
});
