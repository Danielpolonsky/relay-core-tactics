import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';
E.configure(C);
function setup(cards=false,opponent){
 const deck=E.completeDeck(C.assaultPresets.find(x=>x.id==='assault_robots_easy'));
 deck.generalId=C.generals.find(x=>x.faction==='robots').id;
 const s=E.createMatch({south:deck,north:opponent||deck,objective:'assault',deploymentMode:'paid',mapId:'causeway',difficulty:'standard'});
 const p=s.players.S;
 p.drawPile.push(...p.hand);p.hand=[];p.energy=1;
 if(cards)p.hand.push(p.drawPile.splice(p.drawPile.findIndex(id=>s.cardInstances[id].definitionId==='cmd_strike'),1)[0]);
 for(const u of Object.values(s.units))if(u.isGeneral)u.basicJabTurn=s.globalTurn;
 return s;
}
function near(s,u,d=1){
 return E.cells(s).find(x=>E.free(s,x)&&E.dist(x,u.position)===d);
}
function place(s,id,pos,hp=1){
 assert(pos&&E.free(s,pos),id);
 return Object.assign(s.units[id],{health:hp,position:pos,deployments:1});
}
function choose(s){
 const diagnostics={},a=edgeBotOrder(s,{diagnostics});
 assert(diagnostics.probes<=EDGE_BOT_PROBES.standard);
 return E.apply(s,a);
}
test('one energy: remove a lethal attacker before taking a remote KO',()=>{
 const s=setup(),g=E.general(s,'S');g.health=1;
 const threat=place(s,'N:zip',near(s,g));
 place(s,'S:zip',near(s,threat));
 const decoy=place(s,'N:patch',{q:0,r:0});
 place(s,'S:patch',near(s,decoy));
 const loss=E.apply(E.apply(s,{type:'end'}),{type:'basic',action:'jab',actorId:threat.id,targetId:g.id});
 assert.equal(loss.winner,'N');
 const n=choose(s);
 assert.equal(n.units[threat.id].position,null,JSON.stringify(n.history));
});
test('flanked Crossfire wins before spending the last energy on a crew KO',()=>{
 const s=setup(true),g=E.general(s,'N');g.health=3;
 const a=place(s,'S:patch',near(s,g)),b=place(s,'S:zip',near(s,g));
 for(const [actor,id] of [[a,'N:patch'],[b,'N:zip']])place(s,id,near(s,actor));
 const lethal={type:'play',mode:'printed',actorId:a.id,targetId:g.id,cardId:s.players.S.hand[0]};
 assert.equal(E.apply(s,lethal).winner,'S');
 const n=choose(s);
 assert.equal(n.winner,'S',JSON.stringify(n.history));
});

test('Team Strike support makes a one-power jab a lethal two-point threat',()=>{
 const s=setup(false,C.assaultPresets.find(x=>x.id==='assault_bramble_pack'));
 const g=E.general(s,'S');g.health=2;
 const threat=place(s,'N:scout',near(s,g));
 place(s,'S:zip',near(s,threat));
 const decoy=place(s,'N:pip',{q:0,r:0});
 place(s,'S:patch',near(s,decoy));
 place(s,'N:hazel',near(s,g),3);
 E.invariants(s);
 const strike={type:'basic',action:'jab',actorId:threat.id,targetId:g.id};
 assert.equal(E.jabPower(threat),1);
 assert.equal(E.apply(E.apply(s,{type:'end'}),strike).winner,'N');
 const n=choose(s);
 assert.equal(n.units[threat.id].position,null,JSON.stringify(n.history));
});

test('two decoys do not push a lethal Team Strike out of the probe budget',()=>{
 for(const difficulty of ['standard','hard','nightmare']){
  const s=setup(false,C.assaultPresets.find(x=>x.id==='assault_bramble_pack'));
  s.difficulty=difficulty;
  const general=E.general(s,'S');general.health=2;
  place(s,'N:scout',{q:-2,r:3});
  place(s,'N:hazel',{q:-1,r:3},3);
  place(s,'S:zip',{q:-2,r:2});
  place(s,'N:pip',{q:-2,r:1});
  place(s,'N:bramble',{q:-3,r:2});
  E.invariants(s);
  const diagnostics={},order=edgeBotOrder(s,{diagnostics});
  assert(diagnostics.probes<=EDGE_BOT_PROBES[difficulty]);
  assert.equal(E.apply(s,order).units['N:scout'].position,null,difficulty);
 }
});
