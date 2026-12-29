import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
const C=structuredClone(legacyFixture);E.configure(C);
const p=(q,r)=>({q,r});
function fixture(south=['hook','coil','zip'],north=['fuse','patch','rook']){
 const deck=characters=>E.completeDeck({characters,commonCards:[]});
 const s=E.createMatch({south:deck(south),north:deck(north),mode:'local'});
 s.globalTurn=5;s.players.S.turnsStarted=3;s.players.N.turnsStarted=2;s.players.S.energy=6;
 s.core={mode:'ground',position:p(3,0)};
 south.forEach((id,i)=>Object.assign(s.units['S:'+id],{position:[p(0,0),p(0,1),p(-1,1)][i],shield:0}));
 north.forEach((id,i)=>Object.assign(s.units['N:'+id],{position:[p(0,-1),p(1,-1),p(1,-2)][i],shield:0}));
 s.events=[];s.history=[];E.invariants(s);return s;
}
const basic=(s,action,id,extra={})=>E.apply(s,{type:'basic',action,actorId:id,...extra});
function play(s,id,actorId,extra={}){const cardId='extra:'+id;s.cardInstances[cardId]={definitionId:id,owner:s.activeTeam};s.players[s.activeTeam].hand.push(cardId);return E.apply(s,{type:'play',cardId,actorId,...extra});}

test('Content has a small ability budget and no unprinted faction resource costs',()=>{
 for(const u of C.characters){assert.ok(u.passive.type!=='family');assert.ok(u.signatureCardIds.length<=1);assert.ok(!u.evolution);}
 for(const d of [...C.cards,...C.generals.map(g=>({effect:g.ability}))]){assert.ok(!d.effect.spend);assert.ok((d.effect.ops?.length||0)<=2);assert.ok(!d.effect.drawOnPair&&!d.effect.healUnshielded&&!d.effect.retreatShield&&!d.effect.markedRangeBonus);assert.ok(!d.effect.ops?.some(o=>['gain','formationGain','koGain','convertShield','optionalShield','optionalRoot'].includes(o.type)));}
 for(const id of ['robots','squirrels'])assert.equal(C.factions.find(f=>f.id===id).resource,null);
 assert.equal(C.characters.length,100);assert.equal(C.cards.length,186);
});
test('Saved decks keep their name, crew and legal choices when personal slots shrink',()=>{
 const old={id:'saved-team',name:'My team',characters:['patch','coil','zip','rook'],commonCards:['cmd_dash','cmd_dash','cmd_strike','cmd_swap','cmd_guard','cmd_shove']};
 const upgraded=E.completeDeck(old);E.validateDeck(upgraded,{size:4});assert.deepEqual(upgraded.characters,old.characters);assert.equal(upgraded.name,old.name);assert.deepEqual(upgraded.commonCards.slice(0,6),old.commonCards);assert.equal(E.personalCards(upgraded).length+upgraded.commonCards.length,14);assert.equal(old.commonCards.length,6);
});
test('Former second personal cards stay available as faction shared cards',()=>{
 const s=fixture();assert.equal(E.CA.sig_repulsor.actor,'anyFriendly');assert.equal(E.CA.sig_repulsor.faction,'robots');
 const n=play(s,'sig_repulsor','S:hook',{targetId:'N:fuse'});assert.equal(n.players.S.energy,5);
 const alien=fixture(['vesper','mycel','leech']);assert.throws(()=>play(alien,'sig_repulsor','S:vesper',{targetId:'N:fuse'}),/another faction/);
});
test('Share shield works with any adjacent ally, once per turn, and never recurses',()=>{
 let s=fixture(['coil','zip','loom']);s.units['S:loom'].position=p(2,1);
 s=play(s,'cmd_guard','S:coil');assert.equal(s.units['S:coil'].shield,2);assert.equal(s.units['S:zip'].shield,1);assert.equal(s.units['S:loom'].shield,0);
 s.units['S:coil'].shield=0;s=play(s,'cmd_guard','S:coil');assert.equal(s.units['S:zip'].shield,1);assert.equal(s.players.S.resource,0);
});
test('Quick cover belongs to a basic Move, never a card move or forced movement',()=>{
 let s=fixture(['zip','coil','loom']);s=basic(s,'step','S:zip',{path:[p(-1,0)]});assert.equal(s.units['S:zip'].shield,1);assert.ok(!s.units['S:zip'].momentum);
 s=fixture(['zip','coil','loom']);s=play(s,'cmd_dash','S:zip',{path:[p(-1,0)]});assert.equal(s.units['S:zip'].shield,0);
});
test('Counterfire hits back once without a retaliation loop',()=>{
 const s=fixture();const health=s.units['S:hook'].health,foe=s.units['N:fuse'].health;
 const n=basic(s,'jab','S:hook',{targetId:'N:fuse'});assert.equal(n.units['S:hook'].health,health-1);assert.equal(n.units['N:fuse'].health,foe-E.jabPower(s.units['S:hook']));assert.equal(n.events.filter(e=>e.type==='counterfire').length,1);E.invariants(n);
});
test('Counterfire requires survival and range, and can knock out its attacker',()=>{
 let s=fixture();s.units['N:fuse'].health=1;let n=basic(s,'jab','S:hook',{targetId:'N:fuse'});assert.equal(n.events.some(e=>e.type==='counterfire'),false);
 s=fixture();s.units['N:fuse'].position=p(0,-3);n=play(s,'cmd_bolt','S:hook',{targetId:'N:fuse'});assert.equal(n.events.some(e=>e.type==='counterfire'),false);
 s=fixture();s.units['S:hook'].health=1;n=basic(s,'jab','S:hook',{targetId:'N:fuse'});assert.equal(n.units['S:hook'].position,null);assert.equal(n.units['S:hook'].basicJabTurn,n.globalTurn);E.invariants(n);
});
test('Drain heals only actual health damage, respects maximum health and shield absorption',()=>{
 let s=fixture(['leech','mycel','vesper'],['zip','patch','rook']);s.units['S:leech'].health=1;s.units['N:zip'].health=1;
 let n=basic(s,'jab','S:leech',{targetId:'N:zip'});assert.equal(n.units['S:leech'].health,2);assert.equal(n.units['N:zip'].health,0);
 s=fixture(['leech','mycel','vesper'],['zip','patch','rook']);s.units['S:leech'].health=1;s.units['N:zip'].shield=3;n=basic(s,'jab','S:leech',{targetId:'N:zip'});assert.equal(n.units['S:leech'].health,1);
});
test('Contagion spreads from an infected basic target, including a knockout, and caps at 3',()=>{
 let s=fixture(['oracle','mycel','vesper'],['zip','patch','rook']);s.units['N:zip'].spores=1;s.units['N:zip'].health=1;s.units['N:patch'].spores=3;
 const n=basic(s,'jab','S:oracle',{targetId:'N:zip'});assert.equal(n.units['N:patch'].spores,3);assert.equal(n.units['N:rook'].spores,1);assert.equal(n.units['N:zip'].position,null);E.invariants(n);
 s=fixture(['oracle','mycel','vesper'],['zip','patch','rook']);const clean=basic(s,'jab','S:oracle',{targetId:'N:zip'});assert.equal(clean.units['N:patch'].spores||0,0);
});
test('Follow through advances after a basic knockout and picks up a dropped core',()=>{
 const s=fixture(['rook','coil','zip'],['zip','patch','rook']);s.units['N:zip'].health=1;s.core={mode:'carried',carrierId:'N:zip'};
 const n=basic(s,'jab','S:rook',{targetId:'N:zip'});assert.deepEqual(n.units['S:rook'].position,p(0,-1));assert.equal(n.core.carrierId,'S:rook');assert.equal(E.coreTravelLeft(n),0);assert.equal(n.players.S.energy,5);assert.equal(n.units['S:rook'].basicJabTurn,n.globalTurn);E.invariants(n);
});
test('Root prevents Follow through, but the basic attack still resolves',()=>{
 const s=fixture(['rook','coil','zip'],['zip','patch','rook']);s.units['S:rook'].root={untilOwnerTurn:9};s.units['N:zip'].health=1;
 const n=basic(s,'jab','S:rook',{targetId:'N:zip'});assert.deepEqual(n.units['S:rook'].position,p(0,0));assert.equal(n.units['N:zip'].position,null);E.invariants(n);
});
test('Follow through obeys traps and stops on knockout without a ghost occupant',()=>{
 const s=fixture(['rook','coil','zip'],['zip','patch','rook']);s.units['S:rook'].health=1;s.units['N:zip'].health=1;s.zones=[{team:'N',sourceId:'N:patch',position:p(0,-1),kind:'mine',amount:2,expiresAfterOwnerTurn:9}];
 const n=basic(s,'jab','S:rook',{targetId:'N:zip'});assert.equal(n.units['S:rook'].position,null);assert.equal(n.zones.length,0);assert.equal(E.at(n,p(0,-1)),undefined);E.invariants(n);
});
test('Switcheroo swaps adjacent enemy crew and is blocked on generals',()=>{
 const s=fixture(['maple','hazel','pip'],['zip','patch','rook']);const n=play(s,'sig_maple_trade','S:maple',{targetId:'N:zip'});assert.deepEqual(n.units['S:maple'].position,p(0,-1));assert.deepEqual(n.units['N:zip'].position,p(0,0));E.invariants(n);
 const a=E.createMatch({objective:'assault',south:E.completeDeck({characters:['maple','hazel','oak','pip'],commonCards:[]})});a.players.S.energy=6;const g=E.general(a,'N');a.units['S:maple'].position=p(g.position.q,g.position.r+1);assert.throws(()=>play(a,'sig_maple_trade','S:maple',{targetId:g.id}),/crew/);
});
test('New passive chains replay exactly and legal-action enumeration leaves its input unchanged',()=>{
 const initial=fixture(),before=structuredClone(initial);const actions=E.legalActions(initial,{mode:'jab'});assert.deepEqual(initial,before);let live=E.apply(initial,actions.find(a=>a.actorId==='S:hook'&&a.targetId==='N:fuse'));live=E.apply(live,{type:'end'});let replay=structuredClone(initial);for(const a of live.history)replay=E.apply(replay,a);assert.deepEqual(replay,live);E.invariants(live);
});
