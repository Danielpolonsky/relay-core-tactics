import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import * as B from '../dist/progression/battle-ui.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {composeMatch} from '../dist/progression/match.js';
import {newCollection,applyCommand,viewItem} from '../dist/progression/collection.js';

const catalog=releaseProgressionCatalog().legacyCatalog;
E.configure(catalog.content);
const hex=(q,r)=>({q,r}), end={type:'end'};
const deploy=(unitId,q,r)=>({type:'deploy',unitId,hex:hex(q,r)});
const move=(actorId,...path)=>({type:'basic',action:'step',actorId,path});
function play(s,c){
 const next=E.apply(s,c);
 E.invariants(next);
 return next;
}
function opening(south,north,rules,commands){
 const progression=composeMatch(catalog,{...rules,south,north});
 const s=E.createMatch({mapId:'atrium',seed:314159,south,north,objective:'assault',deploymentMode:'paid',mode:'local',progression});
 return commands.reduce(play,s);
}
const routes=(s,actorId,dest)=>B.battleOrders(E,s,{actorId,mode:'step'}).filter(c=>c.path?.length&&E.eq(c.path.at(-1),dest));
const labels=(s,c)=>B.orderTargets(s,c,catalog.content).rows;

test('Dart can retreat to either approach and shoot from the reserved origin',()=>{
 const D='S:dart',W='S:willow',T='N:dart';
 const south=E.completeDeck({characters:['dart','willow','oak','hazel']});
 const north=E.completeDeck({characters:['dart','scout','oak','pip']});
 const s=opening(south,north,{kind:'friend-equalized',equalLevel:15,branchSelections:{S:{dart:{'dart.2':'dart.2.b'}}}},[
  deploy(D,-1,3),end,deploy(T,-1,-3),end,deploy(W,-2,3),move(D,hex(-1,2)),end,
  move(T,hex(-1,-2),hex(-2,-1),hex(-3,0)),end
 ]);
 const dest=hex(-2,1),via=hex(-1,0);
 const choices=routes(s,D,dest).filter(c=>c.crewEvolution?.id==='dart.2.b');
 const retreat=choices.find(c=>E.eq(c.path.at(-2),via));
 assert.ok(retreat);
 assert.ok(choices.some(c=>E.eq(c.path.at(-2),hex(-1,1))));
 assert.ok(labels(s,retreat).some(row=>row.label==='Retreat to'&&row.text===B.hexText(via)));
 const cardId=s.players.S.hand.find(id=>s.cardInstances[id].definitionId==='sig_willow_trail');
 const turn=[retreat,{type:'play',actorId:W,cardId,mode:'printed',targetId:D},move(D,via)];
 const ready=turn.reduce(play,s);
 assert.deepEqual(ready.units[D].bramble.shotOrigin.hex,dest);
 const hit=play(ready,{type:'basic',action:'jab',actorId:D,targetId:T});
 assert.equal(hit.units[T].health,2);
 assert.ok(!hit.units[D].bramble.shotOrigin);
});

test('Drift can carve a lane before Whiteout moves, without prompting on ordinary moves',()=>{
 const D='S:drift',W='S:whiteout',dest=hex(-3,3),via=hex(-3,2);
 const deck=characters=>E.completeDeck({characters,commonCards:['cmd_mark','cmd_shove','cmd_bolt'],generalId:catalog.content.generals.find(g=>g.faction===catalog.byId[characters[0]].faction).id});
 const south=deck(['drift','whiteout','rimeguard','permafrost']);
 const north=deck(['oracle','vesper','leech','mycel']);
 const create=d=>newCollection(catalog,{starters:[...d.characters,...d.commonCards]});
 const start=S=>opening(south,north,{kind:'friend-collection',profiles:{S,N:create(north)}},[
  deploy(D,-4,3),end,end,deploy(W,-3,4),end,end
 ]);
 let profile=create(south);
 const plain=start(profile),ordinary=routes(plain,D,dest);
 assert.ok(ordinary.length>1);
 assert.equal(B.needsOrderChoice(plain,ordinary),false);
 for(const {id,level} of [{id:'drift',level:3},...catalog.byId.drift.milestones[0].choices[0].requires]){
  while(profile.items[id].level<level){
   profile.items[id].copies=viewItem(catalog,profile,id).copiesRequired;
   profile=applyCommand(catalog,profile,{type:'upgrade',id});
  }
 }
 const s=start(applyCommand(catalog,profile,{type:'evolve',id:'drift',evolutionId:'drift.1.a'}));
 const choices=routes(s,D,dest);
 assert.ok(B.needsOrderChoice(s,choices));
 const direct=choices.find(c=>c.path.length===1);
 const lane=choices.find(c=>c.path.length===2&&E.eq(c.path[0],via));
 assert.equal(B.needsOrderChoice(s,[lane]),false);
 assert.ok(labels(s,lane).some(row=>row.label==='Lane starts at'&&row.text===B.hexText(via)));
 assert.equal(routes(play(s,direct),W,via).length,0);
 const next=play(s,lane);
 const follow=routes(next,W,via).find(c=>c.rimeLane===D);
 assert.ok(follow);
 const result=play(next,follow);
 assert.deepEqual(result.units[W].position,via);
 assert.equal(result.players.S.energy,s.players.S.energy-2);
 assert.ok(!result.units[D].rime.lane);
});
