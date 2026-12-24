import test from 'node:test';import{B,assert,E,fx,prove,go,P,O,U,V,J,A,W,end,step,jab}from './bramble-common-fixtures.mjs';
import {playerView}from '../server/rooms.mjs';import{chooseAction}from '../dist/bot.js';
const eq=(a,b)=>a.q===b.q&&a.r===b.r;
function card(s,id,t='S'){const k=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner===t&&s.cardInstances[x].definitionId===id);assert(k,id);for(const key of ['hand','drawPile','discardPile'])s.players[t][key]=s.players[t][key].filter(x=>x!==k);s.players[t].hand.push(k);return k;}
for(const id of ['sig_hazel_feast.3.b','sig_willow_rally.1.b'])test(id+' consumes only a real forced-displacement resistance then allows next real push',()=>{
 const f=fx(id),{s,o,cmd,u}=f;delete cmd.targetId;o.u=U;u.health--;const r=prove(f),z=go(r,end);z.players.N.energy=6;
 const first=card(z,'cmd_shove','N'),push={type:'play',actorId:A,targetId:U,cardId:first};const guarded=go(z,push);assert.deepEqual(guarded.units[U].position,z.units[U].position);assert.equal(guarded.units[U].bcReceipts.brace,undefined);
 const second=Object.keys(guarded.cardInstances).find(x=>x!==first&&guarded.cardInstances[x].owner==='N'&&guarded.cardInstances[x].definitionId==='cmd_shove');assert(second);for(const key of ['hand','drawPile','discardPile'])guarded.players.N[key]=guarded.players.N[key].filter(x=>x!==second);guarded.players.N.hand.push(second);const released=go(guarded,{...push,cardId:second});assert.deepEqual(released.units[U].position,P(1,1));
});
test('A common card can be cast without a living namesake or any signature access',()=>{
const f=fx('sig_scout_ambush.2.b'),{s,cmd,o}=f;s.units[O].health=0;s.units[O].position=null;cmd.actorId=U;const r=go(s,cmd);assert.equal(r.units[A].bcReceipts.departMark.source,U);assert(E.legalActions(s,{cardId:f.cardId,actorId:U}).some(q=>q.brambleSpell?.k==='exitMark'));
});
test('Sight origin geometries distinguish caster-adjacent from victim-adjacent, preserving printed target range',()=>{
const f=fx('sig_scout_ambush.2.a'),{s,o,cmd,t,u}=f;t.position=P(0,-2);s.units[W].position=P(-1,2);u.position=P(1,0);o.u=U;const r=prove(f);assert(r.units[A].health<t.health);
const v=fx('sig_scout_ambush.1.b');v.t.position=P(0,-2);v.s.units[W].position=P(-1,2);v.o.u=U;assert.throws(()=>E.apply(v.s,v.cmd),/Wrong spotter geometry/);
});
test('No trap-program metadata can be attached to a different non-spell card or basic action',()=>{
 const {s}=fx('sig_scout_ambush.1.a'),c=card(s,'cmd_guard');assert.throws(()=>E.apply(s,{type:'play',actorId:O,cardId:c,brambleSpell:{k:'trapShot',p:P(0,1)}}));assert.throws(()=>E.apply(s,{type:'play',actorId:O,cardId:c,packOrder:{k:'snare',p:P(0,1)}}));assert.throws(()=>E.apply(s,{type:'play',actorId:O,cardId:c,brambleLookout:P(0,1)}));
});
test('Bramble fields/public commands and bot choice independent from unrevealed opponent order',()=>{
 const f=fx('sig_scout_ambush.1.a'),{s,cmd,o,cardId}=f;delete cmd.targetId;o.p=P(2,-1);const x=structuredClone(s);x.players.N.hand.reverse();x.players.N.drawPile.reverse();const room=z=>({id:'fixture',revision:0,phase:'battle',players:{S:{name:'S'},N:{name:'N'}},state:z});
 assert.deepEqual(playerView(room(s),'S'),playerView(room(x),'S'));assert.deepEqual(E.legalActions(s,{cardId,actorId:O}),E.legalActions(x,{cardId,actorId:O}));
 const a=go(s,cmd),b=go(x,cmd);assert.deepEqual(playerView(room(a),'S'),playerView(room(b),'S'));assert.deepEqual(a.bcFields,b.bcFields);a.players.S.energy=1;b.players.S.energy=1;const ca=chooseAction(a,{difficulty:'very-easy'}),cb=chooseAction(b,{difficulty:'very-easy'});assert.deepEqual(ca,cb);go(a,ca);
});
