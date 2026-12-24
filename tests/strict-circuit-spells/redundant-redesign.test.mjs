import test from 'node:test';import assert from 'node:assert/strict';import {E,lane,recall} from './redundant-redesign-cases.mjs';
const P=(q,r)=>({q,r});
test('Passing lane permits only a single extra final step funded by an actual crossed allied departure, not a normal move or recursive use',()=>{
 const f=lane(true),prior=structuredClone(f.s),u=f.s.units['S:patch'],cost=E.matchCardDefinition(f.s,f.card).energy;
 assert.equal(f.variant.path.length,5);assert(u.cfo.departure);assert(E.legalActions(f.s,{cardId:f.card,actorId:f.A}).some(c=>c.circuitVariant?.k==='1a'&&c.path.length===5&&E.eq(c.path.at(-1),P(-1,2))));
 const a=E.apply(f.s,f.variant);assert.deepEqual(a.units[f.A].position,P(-1,2));assert.equal(a.players.S.energy,f.s.players.S.energy-cost);assert.equal(a.players.S.discardPile.filter(x=>x===f.card).length,1);
 assert.equal(a.units['S:patch'].cfo.departure,undefined);assert.deepEqual(f.s,prior);assert.deepEqual(a,E.apply(JSON.parse(JSON.stringify(f.s)),f.variant));assert.throws(()=>E.apply(f.s,{...f.variant,path:f.variant.path.slice(0,4)}));
 const stale=structuredClone(f.s);stale.units['S:patch'].cfo.departure.turn=0;assert.throws(()=>E.apply(stale,f.variant));const missing=structuredClone(f.s);delete missing.units['S:patch'].cfo.departure;assert.throws(()=>E.apply(missing,f.variant));
 const wrong=structuredClone(f.s);wrong.units['S:patch'].cfo.departure.hex=P(-2,1);assert.throws(()=>E.apply(wrong,f.variant));const locked=lane(false);assert.throws(()=>E.apply(locked.s,f.variant));assert.throws(()=>E.apply(locked.s,{...f.variant,circuitVariant:undefined}));
});
test('Recall redirects only a genuine caster shield packet to an actual linked mover beyond arrival radius, with conserved energy and no extra shield',()=>{
 const f=recall(true),cost=E.matchCardDefinition(f.s,f.card).energy,prior=structuredClone(f.s),a=E.apply(f.s,f.variant),b=E.apply(f.s,f.base),v=f.v;
 assert(E.dist(f.s.units[v].position,f.variant.hex)>1);assert(E.legalActions(f.s,{cardId:f.card,actorId:f.A}).some(c=>c.circuitVariant?.k==='3a'&&c.circuitVariant.peer===v&&E.eq(c.hex,f.variant.hex)));
 assert.equal(a.units[f.A].shield,b.units[f.A].shield-1);assert.equal(a.units[v].shield,b.units[v].shield+1);
 const total=s=>Object.values(s.units).filter(u=>u.team==='S').reduce((n,u)=>n+u.shield,0);assert.equal(total(a),total(b));assert.equal(a.players.S.energy,b.players.S.energy);assert.equal(a.players.S.energy,f.s.players.S.energy-cost);
 assert.equal(a.units[v].cfVacated,undefined);assert.deepEqual(f.s,prior);assert.deepEqual(a,E.apply(JSON.parse(JSON.stringify(f.s)),f.variant));
 const stale=structuredClone(f.s);stale.units[v].cfVacated.turn=0;assert.throws(()=>E.apply(stale,f.variant));
 const full=structuredClone(f.s);full.units[v].shield=3;assert.throws(()=>E.apply(full,f.variant));const capped=structuredClone(f.s);capped.units[f.A].shield=3;assert.throws(()=>E.apply(capped,f.variant));
 const disconnected=structuredClone(f.s);disconnected.units['S:volt'].position=P(2,2);assert.throws(()=>E.apply(disconnected,f.variant));
 const locked=recall(false);assert.throws(()=>E.apply(locked.s,f.variant));
});
