import fs from 'node:fs';import assert from 'node:assert/strict';import {prep} from './root-bramble-cases-explore.mjs';import {E,at} from './strict-bramble-crew-travel-fixture.mjs';
const id='willow.1.a',stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url))),end={type:'end'};
function setup(on) {
 const f=prep(id,on);f.t.position=at(-1,2);
 const {s}=f,cards=Object.keys(s.cardInstances).filter(k=>s.cardInstances[k].owner==='N'&&s.cardInstances[k].definitionId==='cmd_shove');assert.equal(cards.length,2);
 for(const ci of cards){for(const z of ['hand','drawPile','discardPile'])s.players.N[z]=s.players.N[z].filter(x=>x!==ci);s.players.N.hand.push(ci);}
 f.shoves=cards.map(cardId=>({type:'play',actorId:f.t.id,cardId,targetId:f.h.id}));return f;
}
function go(s,c) {const before=JSON.stringify(s),n=E.apply(s,c);assert.deepEqual(n,E.apply(JSON.parse(before),c));assert.equal(JSON.stringify(s),before);E.invariants(n);return n;}
function run(f,seq){let s=f.s;for(const c of seq)s=go(s,c);return s;}
function commands(on,use) {
 const f=setup(on),chosen=on&&use,seq=chosen?f.active:f.control;
 if(chosen) {
  // The actual Mender healed a wounded patient at its trailhead, a paid Move happened,
  // Safe Trail paid normal energy and readied exactly one Move while forfeiting shield.
  const before=run(f,seq.slice(0,3)),afterCast=run(f,seq.slice(0,4)),returned=run(f,seq);
  assert.equal(before.units[f.h.id].health,3);assert.equal(before.units[f.h.id].basicMoveTurn,before.globalTurn);
  assert.equal(afterCast.units[f.h.id].basicMoveTurn,null);assert.equal(afterCast.units[f.h.id].shield,before.units[f.h.id].shield);
  assert.equal(afterCast.players.S.energy,before.players.S.energy-E.CA.sig_willow_trail.energy);
  assert.equal(returned.players.S.energy,afterCast.players.S.energy-1);assert.equal(returned.units[f.h.id].basicMoveTurn,returned.globalTurn);
  assert.deepEqual(returned.units[f.h.id].position,at(0,2));
  const opposing=go(returned,end),once=go(opposing,f.shoves[0]);assert.deepEqual(once.units[f.h.id].position,at(0,2));
  // The next attempted shove uses a different actual card and now displaces.
  assert.deepEqual(go(once,f.shoves[1]).units[f.h.id].position,at(1,2));
  // No attack this opposing turn: guard expires before next owner turn.
  const nextOwner=go(opposing,end);assert.equal(nextOwner.units[f.h.id].bramble?.trailGuard,undefined);
  const laterOpponent=go(nextOwner,end);assert.deepEqual(go(laterOpponent,f.shoves[0]).units[f.h.id].position,at(1,2));
 }
 return [...seq,end,f.shoves[0]];
}
const probes=[{pool:'units',id:'S:pip',field:'position'},{pool:'units',id:'S:pip',field:'health'},{pool:'units',id:'S:pip',field:'shield'}];
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,all:false,cases:[{id,create:on=>setup(on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active:[at(0,2),3,2],control:[at(1,2),3,3]},negative:{commands:(_s,on)=>commands(on,false),probes,active:[at(1,2),3,3],control:[at(1,2),3,3]}}]};
