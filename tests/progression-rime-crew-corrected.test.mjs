import test from 'node:test';
import A from 'node:assert/strict';
import {E} from './strict-rime-crew-fixture.mjs';
import {board,make} from './strict-rime-crew-corrected-cases.mjs';
const ids=['hail.1.b','hail.2.a','sleet.1.b'],end={type:'end'};
const paid=(s,c)=>{const old=JSON.stringify(s),n=E.apply(s,c);A.equal(JSON.stringify(s),old);A.deepEqual(n,E.apply(JSON.parse(old),structuredClone(c)));E.invariants(n);return n};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const id of ids)test(id+' two genuinely paid options, real enumeration and no fabricated token',()=>{
 let s=board(id,true),cmds=make(id,true),ctrl=board(id,false),regular=make(id,false);
 const owner=cmds[0].actorId,enemy=cmds[0].targetId;A.throws(()=>E.apply(ctrl,cmds[0]));
 A.throws(()=>E.apply(s,cmds.at(-1)),'missing real antecedent accepted');
 for(let i=0;i<cmds.length;i++){
  const c=cmds[i],mode=c.type==='basic'?c.action:undefined,cardId=c.cardId,opts=E.legalActions(s,{actorId:c.actorId,mode,cardId,includeCrewEvolutions:true});
  A.ok(opts.some(o=>same({...o,mode:o.mode==='printed'?undefined:o.mode},{...c,mode:undefined}))||opts.some(o=>o.type===c.type&&o.actorId===c.actorId&&o.cardId===c.cardId&&o.action===c.action&&o.targetId===c.targetId&&same(o.path,c.path)&&same(o.rime,c.rime)&&o.rimeSight===c.rimeSight),id+' legal selection missing');
  const p=s.players.S.energy;s=paid(s,c);A.ok(s.players.S.energy<p);
  ctrl=paid(ctrl,regular[i]);
  if(i===0){A.equal(s.units[enemy].chill,0);if(id==='sleet.1.b')A.ok(s.units[owner].rime.sight);else if(id==='hail.1.b')A.ok(s.units[owner].rime.gauge);else A.ok(s.units[owner].rime.forecast);}
 }
 A.equal(s.players.S.energy,ctrl.players.S.energy,'paid budget differed');A.equal(s.units[owner].rime?.sight,undefined);A.equal(s.units[owner].rime?.gauge,undefined);A.equal(s.units[owner].rime?.forecast,undefined);
 A.throws(()=>E.apply(s,cmds.at(-1)),'same paid release repeated');
});
test('Sleet short sight rejects non-adjacent ally and other target, no extra Chill',()=>{
 let s=paid(board('sleet.1.b',true),make('sleet.1.b',true)[0]),c=make('sleet.1.b',true)[1],old=JSON.stringify(s);
 A.throws(()=>E.apply(s,{...c,targetId:'N:coil'}));A.equal(JSON.stringify(s),old);
 s=structuredClone(s);s.units['S:sleet'].position={q:1,r:2};A.throws(()=>E.apply(s,c));
});
test('Hail gauge adds only the recorded hidden foe, visible foes receive one ordinary pulse',()=>{
 const cmds=make('hail.1.b',true);let s=paid(board('hail.1.b',true),cmds[0]);s=paid(s,cmds[1]);s=structuredClone(s);
 s.units['N:volt'].position={q:-3,r:1};s.units['N:volt'].health=E.unitMaxHealth(s.units['N:volt']);s.units['N:volt'].deployments=1;
 const old=s.units['N:ram'].health,visible=s.units['N:volt'];A.ok(E.los(s,s.units['S:hail'].position,visible.position));const n=paid(s,cmds[2]);A.equal(old-n.units['N:ram'].health,1);A.equal(n.units['N:ram'].chill,1);A.equal(visible.health-n.units['N:volt'].health,1);A.equal(n.units['N:volt'].chill,1);
});
