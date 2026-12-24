import test from 'node:test';
import assert from 'node:assert/strict';
import storedReceipts from '../private-progression/final-circuit-combat-receipts.json' with {type:'json'};
import {fixture,catalog,E,D,repulsor,phase,move,apply,P,unit,hand,cCard,end,row,A,B,V,Q,T,U,W,O} from './progression-circuit-final-quarantine-fixtures.mjs';
import {hasCombatReceipt} from '../dist/progression/evidence.js';
import {reviewReadiness} from '../dist/progression/release.js';
import {finalCircuitReceipts} from '../tools/verify-final-circuit-branches.mjs';

const rejects=(s,c)=>{const prev=JSON.stringify(s);assert.throws(()=>E.apply(s,c));assert.equal(JSON.stringify(s),prev);assert(!E.legalActions(s,{actorId:c.actorId,cardId:c.cardId}).some(x=>JSON.stringify(x)===JSON.stringify(c)));};
const packet=s=>s.circuitParcels?.find(x=>x.slot==='returnCell');
const dash=(s,actorId,...path)=>({type:'play',mode:'printed',actorId,cardId:cCard(s,'cmd_dash'),path});
test('Both previously quarantined masteries have actual engine bindings, exact staged choices, positive+control+negative replay evidence',()=>{
 assert.equal(catalog.stageReport.disabled.length,0);assert.equal(catalog.stageReport.enabled.length,1224);
 assert.equal(new Set(D.acceptedChoices).size,1224);assert.equal(D.report.counts.unavailable,0);assert.equal(reviewReadiness({content:catalog.content,rows:D.rows}).filter(r=>r.state==='planned').length,0);
 const receipts=finalCircuitReceipts();assert.deepEqual(receipts,storedReceipts);assert.equal(Object.keys(receipts.cases).length,2);
 for(const id of ['sig_repulsor','sig_relay_gate']){const r=row(id),m=r.milestones.at(-1),c=m.choices.find(x=>x.id===id+'.3.b');assert(hasCombatReceipt(receipts,r,m,c,D.rules.id,E.COLLECTION_RULES_PROTOCOL));}
});
test('Switch Blocker uses actual friendly straight push blocker two hexes away, no attack/displacement, paid exactly once, legal action shown',()=>{
 const s=fixture('sig_repulsor'),c=repulsor(s),r=apply(s,c);assert.equal(r.players.S.energy,s.players.S.energy-1);
 assert.equal(r.players.S.discardPile.filter(x=>x===c.cardId).length,1);assert.deepEqual(unit(r,A).position,unit(s,B).position);assert.deepEqual(unit(r,B).position,unit(s,A).position);assert.deepEqual(unit(r,T),unit(s,T));
 assert(r.events.filter(e=>e.type==='damage').length===0);assert(!r.events.some(e=>e.type==='move'&&e.unitId===T));assert(E.legalActions(s,{actorId:A,cardId:c.cardId}).some(x=>x.circuitVariant?.k==='3b'&&x.targetId===T));rejects(r,c);
 // Ordinary Repulsor is still selectable and performs its actual ordinary
 // blocked damage. No bonus attack or duplicate push with the alternate.
 const normal=apply(s,repulsor(s,false));assert.deepEqual(unit(normal,A).position,unit(s,A).position);assert(unit(normal,T).health<unit(s,T).health);assert.equal(unit(normal,T).shield,0);
});
test('Switch Blocker rejects empty straight destination, adjacent non-blocker, enemy blocker, Rooted/Frozen endpoints and core carrier endpoints',()=>{
 let s=fixture('sig_repulsor');unit(s,B).position=P(0,1);rejects(s,repulsor(s));
 s=fixture('sig_repulsor');unit(s,B).position=P(0,1);unit(s,W).position=P(2,-2);rejects(s,repulsor(s));
 s=fixture('sig_repulsor');rejects(s,{...repulsor(s),circuitVariant:{k:'3b',peer:V}});
 for(const who of [A,B])for(const condition of ['root','frozen']){s=fixture('sig_repulsor');unit(s,who)[condition]={untilOwnerTurn:999};rejects(s,repulsor(s));}
 for(const who of [A,B]){s=fixture('sig_repulsor',true,{heist:true});s.core.carrierId=who;rejects(s,repulsor(s));}
});
test('Phase Gate Return Address blinks normally and replaces all arrival shields with one level-resolved reserved packet',()=>{
 const s=fixture('sig_relay_gate'),c=phase(s),r=apply(s,c);assert.equal(r.players.S.energy,s.players.S.energy-2);assert.equal(r.players.S.discardPile.filter(x=>x===c.cardId).length,1);
 assert.deepEqual(unit(r,A).position,P(-1,0));assert.equal(unit(r,A).shield,0);assert.equal(unit(r,V).shield,0);assert.equal(unit(r,Q).shield,0);
 assert.deepEqual(packet(r),{team:'S',expiry:'next',hex:P(0,0),n:3,slot:'returnCell'});
 assert(E.legalActions(s,{actorId:A,cardId:c.cardId}).some(x=>x.circuitVariant?.k==='3b'&&x.hex.q===-1&&x.hex.r===0));
 const n=apply(r,move(B,P(0,0)));assert.equal(n.players.S.energy,r.players.S.energy-1);assert.equal(unit(n,B).shield,3);assert.equal(packet(n),undefined);
 // Marker already consumed. Vacate it with a printed Dash, then another
 // ordinary paid Move onto the now-empty cell yields no second packet.
 const q=apply(n,dash(n,B,P(0,1)));const again=apply(q,move(V,P(0,0)));assert.equal(unit(again,V).shield,0);assert.equal(packet(again),undefined);
});
test('Return Address does not collect through a movement spell, crossing through, full shield, or an opponent move; expires on caster next turn',()=>{
 let s=fixture('sig_relay_gate'),r=apply(s,phase(s)),n=apply(r,dash(r,B,P(0,0)));assert.equal(unit(n,B).shield,0);assert(packet(n));
 s=fixture('sig_relay_gate',true,{runner:true});r=apply(s,phase(s));n=apply(r,move('S:zip',P(0,0),P(1,-1)));assert.equal(unit(n,'S:zip').shield,1,'only normal runner cover');assert(packet(n));
 s=fixture('sig_relay_gate');unit(s,B).shield=3;r=apply(s,phase(s));n=apply(r,move(B,P(0,0)));assert.equal(unit(n,B).shield,3);assert(packet(n));
 s=fixture('sig_relay_gate');unit(s,U).position=P(1,-1);r=apply(s,phase(s));n=apply(r,end);n.players.N.energy=6;const enemy=apply(n,move(U,P(0,0)));assert.equal(unit(enemy,U).shield,0);assert(packet(enemy));const expire=apply(enemy,end);assert.equal(packet(expire),undefined);
});
test('Return Address rejects occupied/same/too-far target, no duplicate reserve onto previously reserved departure, unequipped or below actual ranked cap',()=>{
 let s=fixture('sig_relay_gate');for(const target of [P(0,0),unit(s,B).position,P(4,-4)])rejects(s,phase(s,true,target));
 s=fixture('sig_relay_gate');s.circuitParcels=[{team:'S',expiry:'next',hex:P(0,0),n:3,slot:'returnCell'}];rejects(s,phase(s));
 for(const id of ['sig_relay_gate','sig_repulsor'])for(const setup of [{enabled:false,cap:15},{enabled:true,cap:14}]){
  const t=fixture(id,setup.enabled,{cap:setup.cap}),c=id==='sig_relay_gate'?phase(t):repulsor(t);rejects(t,c);
  assert(!E.legalActions(t,{actorId:A,cardId:c.cardId}).some(x=>x.circuitVariant?.k==='3b'));
 }
});
test('Existing battle action sheet names and previews both unlocked masteries and exposes public one-use Return Address marker',async()=>{
 const ui=await import('../dist/progression/battle-ui.js'),copies=ui.indexCatalog(D.rows);
 for(const [id,name] of [['sig_repulsor','Switch Blocker'],['sig_relay_gate','Return Address']]){
  const s=fixture(id),orders=ui.battleOrders(E,s,{actorId:A,cardId:cCard(s,id)}),action=orders.find(c=>c.circuitVariant?.k==='3b'&&(id==='sig_repulsor'?c.targetId===T:c.hex?.q===-1&&c.hex?.r===0));
  assert(action);assert.equal(ui.orderTitle(s,action,catalog.content,copies),name);assert.equal(ui.choiceRows(s,action,copies)[0].id,id+'.3.b');
  const preview=ui.publicOutcome(E,s,action,catalog.content);assert(preview);assert.equal(preview.cost,id==='sig_repulsor'?1:2);
  if(id==='sig_relay_gate'){
   const r=apply(s,action),markers=ui.battleMarkers(r,'N',catalog.content,{allowOwn:false,copy:copies});
   const marker=markers.find(m=>m.title==='Return cell');assert(marker);assert.equal(marker.scope,'public');assert.deepEqual(marker.position,P(0,0));assert.match(marker.detail,/Stored amount 3/);assert.match(marker.detail,/next own turn/);
   assert(!ui.battleMarkers(apply(r,move(B,P(0,0))),'S',catalog.content,{allowOwn:true,copy:copies}).some(m=>m.title==='Return cell'));
  }
 }
});
