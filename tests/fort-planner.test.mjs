import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';

E.configure(content);
function setup(team,preset,crew,characters){
 const base=content.assaultPresets.find(d=>d.id===preset);
 const deck=characters?{...base,characters}:base;
 const s=E.createMatch({south:deck,north:deck,objective:'assault',deploymentMode:'paid',mode:'local',
  mapId:'atrium',seed:731,firstTeam:team,difficulty:'easy',rankedOpening:true});
 const p=s.players[team];
 p.drawPile.push(...p.hand.splice(0));p.energy=4;
 E.general(s,team).generalAbilityTurn=s.globalTurn;
 for(const name of crew){
  const u=s.units[team+':'+name];
  Object.assign(u,{health:E.unitMaxHealth(u),position:{...u.originalSlot},deployments:1});
 }
 E.invariants(s);
 return s;
}
function decide(s,d={}){
 const before=structuredClone(s),order=edgeBotOrder(s,{diagnostics:d});
 assert.ok(d.probes<=EDGE_BOT_PROBES[s.difficulty]);
 const hidden=structuredClone(s),foe=hidden.players[E.other(s.activeTeam)];
 foe.drawPile.reverse();foe.hand.reverse();
 assert.deepEqual(edgeBotOrder(hidden),order);
 assert.deepEqual(s,before);
 E.invariants(E.apply(s,order));
 return order;
}
for(const team of ['S','N']){
 for(const [preset,builder,...runners] of [
  ['assault_bloom_signal','brood','leech','vesper'],
  ['assault_bramble_pack','hazel','pip','scout'],
  ['assault_rime_shatter','whiteout','icicle','hoarfang']
 ])test(team+' checks deployment after two advances despite idle '+builder+' construction',()=>{
  const s=setup(team,preset,[builder,...runners]),actor=s.units[team+':'+builder];
  actor.basicMoveTurn=s.globalTurn;
  assert.ok(E.legalActions(s,{mode:'construct',actorId:actor.id}).length);
  const reserve=Object.values(s.units).find(u=>u.team===team&&E.canDeploy(s,u));
  assert.ok(reserve);
  const order=decide(s);
  assert.equal(order.type,'deploy');
  assert.equal(order.unitId,reserve.id);
 });
 for(const tied of [false,true])test(team+(tied?' preserves a tied first build':' retains the last construction probe')+' after rejected orders',()=>{
  const crew=['brood',tied?'grafter':'carapace'];
  const s=setup(team,'assault_bloom_signal',crew,[...crew,'leech','vesper']),p=s.players[team];
  if(tied)s.difficulty='standard';
  // Field Repair cannot heal a general. Both crew have the wounded general in range.
  E.general(s,team).health-=3;
  for(const u of E.alive(s,team))u.basicMoveTurn=s.globalTurn;
  const i=p.drawPile.findIndex(id=>s.cardInstances[id].definitionId==='cmd_repair');
  assert.ok(i>=0);
  p.hand.push(...p.drawPile.splice(i,1));
  assert.ok(E.canDeploy(s,s.units[team+':vesper']));
  const diagnostics={},order=decide(s,diagnostics);
  assert.equal(diagnostics.probes,EDGE_BOT_PROBES[s.difficulty]);
  assert.equal(order.type,'construct');
  assert.equal(order.actorId,team+':brood');
 });
 test(team+' builds a Field Kitchen that heals a neighbor on the next owner turn',()=>{
  const s=setup(team,'assault_bramble_pack',['hazel','pip','bramble','scout']);
  for(const u of E.alive(s,team))u.basicMoveTurn=s.globalTurn;
  const hazel=s.units[team+':hazel'];
  hazel.health-=2;
  const order=decide(s);
  assert.equal(order.type,'construct');
  assert.equal(order.actorId,hazel.id);
  const next=[order,{type:'end'},{type:'end'}].reduce((state,cmd)=>E.apply(state,cmd),s);
  E.invariants(next);
  assert.equal(next.units[hazel.id].health,E.unitMaxHealth(hazel));
  assert.equal(next.family.bramblefolk[team].acorns,1);
 });
}
