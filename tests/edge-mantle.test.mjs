import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,E} from './mantle-fixture.mjs';
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';
import {validateBattleCommand} from '../server/battle-command-schema.mjs';

// Isolate the printed card after the team has used its basic commands.
function lastCard(id,side,choices=[]){
 const {s,a,t,v,cardId}=setup(id,side,choices);
 const p=s.players[side];
 v.chill=0;
 p.drawPile.push(...p.hand.filter(x=>x!==cardId));
 p.hand=[cardId];
 p.energy=E.matchCardDefinition(s,cardId).energy;
 for(const u of E.alive(s,side))u.basicMoveTurn=u.basicJabTurn=u.generalAbilityTurn=s.globalTurn;
 E.invariants(s);
 return {s,a,t,cardId};
}
function decide(s){
 const before=JSON.stringify(s),diagnostics={};
 const action=edgeBotOrder(s,{diagnostics});
 assert.ok(diagnostics.probes<=EDGE_BOT_PROBES[s.difficulty]);
 assert.equal(JSON.stringify(s),before);
 const restored=JSON.parse(before),foe=restored.players[E.other(s.activeTeam)];
 foe.hand.reverse();
 foe.drawPile.reverse();
 assert.deepEqual(edgeBotOrder(restored),action);
 validateBattleCommand(action);
 const next=E.apply(s,action);
 E.invariants(next);
 return {action,next};
}

for(const side of ['S','N']){
 test('Server bot plays Tick’s legal signature instead of cycling it on '+side,()=>{
  const {s,a,t,cardId}=lastCard('tick',side);
  const legal=E.legalActions(s,{cardId,mode:'printed'});
  assert.equal(legal.length,1);
  const {action,next}=decide(s);
  assert.deepEqual(action,legal[0]);
  assert.equal(next.units[a.id].shield,1);
  assert.equal(next.units[t.id].shield,0);
  assert.equal(next.players[side].energy,0);
  t.spores=0;
  assert.equal(decide(s).action.type,'cycle');
 });
 test('Server bot can reclaim Hickory’s adjacent Deadfall even at zero energy on '+side,()=>{
  const {s,a,cardId}=lastCard('hickory',side,['sig_hickory_deadfall.3.a']);
  const cast=E.legalActions(s,{cardId,mode:'printed',withStates:true}).find(({state})=>
   state.mantle.fields.some(f=>f.take&&E.dist(a.position,f.tiles[0])===1));
  assert.ok(cast);
  const placed=E.apply(s,cast.action);
  assert.equal(placed.players[side].energy,0);
  const order={type:'mantleOrder',actorId:a.id,kind:'Deadfall'};
  assert.ok(E.legalActions(placed,{mode:'mantleOrder'}).some(x=>x.kind===order.kind));
  const {action,next}=decide(placed);
  assert.deepEqual(action,order);
  assert.equal(next.units[a.id].shield,1);
  assert.equal(next.mantle.fields.length,0);
  assert.equal(decide(next).action.type,'end');
 });
}

test('Nested signature choices charge rejected prefixes to each server probe budget',()=>{
 const {s,cardId}=lastCard('sumac','S');
 const legal=E.legalActions(s,{mode:'printed',cardId});
 assert.ok(legal.length>EDGE_BOT_PROBES.nightmare);
 for(const [difficulty,limit] of Object.entries(EDGE_BOT_PROBES)){
  s.difficulty=difficulty;
  const diagnostics={};
  const action=edgeBotOrder(s,{diagnostics});
  assert.equal(diagnostics.probes,limit);
  // Two choice points precede the first complete legal successor.
  if(limit===2)assert.equal(action.type,'cycle');
  else{
   assert.equal(action.type,'play');
   assert.equal(action.mantle.length,2);
   assert.ok(legal.slice(0,limit-2).some(candidate=>candidate.hex.q===action.hex.q&&candidate.hex.r===action.hex.r));
  }
  assert.deepEqual(decide(s).action,action);
 }
});

test('A deep signature cannot starve the only ordinary move',()=>{
 const {s,a}=lastCard('sumac','S');
 s.difficulty='very-easy';
 a.basicMoveTurn=null;
 const {action}=decide(s);
 assert.equal(action.action,'step');
});

test('A Mantle discount is resolved by the engine before rejecting a cast',()=>{
 const {s,t,cardId}=lastCard('toll','S',['sig_toll_terms.2.b']);
 // Leave exactly one valid target to fit both price branches in four probes.
 for(const u of E.alive(s,'N'))if(!u.isGeneral&&u!==t)u.frozen={untilOwnerTurn:s.players.N.turnsStarted+1};
 s.players.S.energy--;
 const {action,next}=decide(s);
 assert.equal(action.cardId,cardId);
 assert.equal(action.type,'play');
 assert.equal(next.players.S.energy,0);
 assert.equal(next.mantle.fields[0].kind,'Terms');
});
