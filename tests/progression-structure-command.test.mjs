import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as E from '../dist/engine.js';import * as X from '../dist/progression/structures.js';
import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';
import {CARD_RARITY} from '../dist/rarity.js';
const content=structuredClone(legacyFixture);E.configure(content);
const here=(q,r)=>({q,r}),buildCards=content.cards.filter(c=>c.effect.handler==='build'),choices=Object.values(X.structureDeltas);
const rules={...MILESTONES,id:'structureProof',costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)])),winsPerDrop:3,copiesPerDrop:2};
const roster={robots:['architect','volt','ram','coil'],aliens:['grafter','vesper','brood','oracle'],squirrels:['waykeeper','flint','tuck','scout']};
const first={relay_pylon:4,charge_generator:3,arc_turret:3,phase_gate:3,siege_cannon:3,spore_organ:4,mycel_root:4,living_husk:4,tunnel_entrance:4,acorn_cache:4,decoy_drey:4};
const rows=buildCards.map(c=>{const d=E.CH[c.effect.buildingId],cs=choices.filter(x=>x.constructionId===d.id),levels=[first[d.id],8,15];return {id:c.id,ownerId:c.kind==='signature'?c.actor:null,kind:'spell',rarity:CARD_RARITY[c.id],faction:d.faction,grows:[{label:'Hull',path:'building.maxHealth',values:Array.from({length:15},(_,i)=>d.maxHealth+(i>=7?1:0))}],milestones:levels.map((level,i)=>({id:c.id+'.'+(i+1),name:'Milestone '+(i+1),level,choices:cs.slice(i*2,i*2+2)}))}});
const cat=compileCatalog({content,rows,rules,rarities:CARD_RARITY,allowedHooks:new Set(choices.map(c=>c.hook))});
const deckFor=c=>E.completeDeck({characters:roster[E.CH[c.effect.buildingId].faction],commonCards:c.kind==='signature'?[]:[c.id]});
function composition(c,bits,cap=15){const d=deckFor(c),ms=cat.byId[c.id].milestones,unlockedEvolutions=ms.map((m,i)=>m.choices[(bits>>i)&1].id),p={items:{[c.id]:{level:15,unlockedEvolutions}}};return composeMatch(cat,{kind:'ranked',arenaId:'test',arenaCaps:{test:cap},profiles:{S:p,N:{items:{}}},allOwned:true,south:d,north:d});}
function start(c,bits,cap=15){
 const d=deckFor(c),s=E.createMatch({objective:'assault',south:d,north:d,mapId:'atrium',deploymentMode:'paid',progression:composition(c,bits,cap)});
 const by=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===c.id);
 for(const zone of ['drawPile','hand','discardPile'])s.players.S[zone]=s.players.S[zone].filter(k=>k!==by);s.players.S.hand.push(by);s.players.S.energy=6;
 const u=s.units['S:'+(c.kind==='signature'?c.actor:d.characters[0])];u.position=here(0,1);u.health=E.unitMaxHealth(u);u.deployments=1;
 const a={type:'play',cardId:by,actorId:u.id,...(c.effect.buildingId==='phase_gate'?{hexes:[here(0,0),here(1,1)]}:{hex:here(0,0)})};
 E.invariants(s);return {s,by,a};}
const roundTrip=(s,a)=>{const before=JSON.stringify(s),next=E.apply(s,a);assert.equal(JSON.stringify(s),before,'applying an action mutated its input');assert.deepEqual(next,E.apply(JSON.parse(before),a));E.invariants(next);return next;};
for(const c of buildCards){
 test(c.id+' | eight player-selected loadouts: build, ready, end turns, legal actions, replay, both gate endpoints',()=>{for(let bits=0;bits<8;bits++){
  const {s,by,a}=start(c,bits);let next=roundTrip(s,a);let structures=E.structures(next,'S');assert.equal(structures.length,c.effect.count||1);
  for(const b of structures){assert.equal(b.cardId,by);assert.deepEqual(b.training,next.cardInstances[by].training);assert.equal(E.buildingActive(next,b),false);assert.equal(b.health,E.CH[b.characterId].maxHealth+1);assert.equal(b.training.evolutions.length,3);}
  next=roundTrip(next,{type:'end'});next=roundTrip(next,{type:'end'});assert.ok(E.structures(next,'S').every(b=>E.buildingActive(next,b)));assert.equal(next.cardInstances[by].training.evolutions.length,3);
 }});
 test(c.id+' | cuts off immediately below each card’s actual milestone, unlocks exactly at it; no premature effects',()=>{const ms=cat.byId[c.id].milestones;for(const [i,m] of ms.entries()){for(const cap of [m.level-1,m.level]){let f=start(c,7,cap),next=roundTrip(f.s,f.a),b=E.structures(next,'S')[0];assert.equal(X.hasStructureChoice(b,i*2+1),cap===m.level);assert.ok(!X.hasStructureChoice(b,i*2));}}});
}
// Public game entry point, actual hit/Mark/KO, energy and one-use paid fire, with a stock counterfactual.
test('paid Tracer shot marks and loses one damage; stock shot does not, re-firing is rejected and replay is identical',()=>{
 const c=E.CA.build_arc_turret;for(const [bits,cap,wantMark] of [[1,3,true],[1,2,false]]){
  const {s,a}=start(c,bits,cap);let n=roundTrip(s,a);const b=E.structures(n,'S')[0];b.readyAtOwnerTurn=0;
  const volt=n.units['S:volt'];volt.position=here(-1,0);volt.health=E.unitMaxHealth(volt);volt.deployments=1;
  const v=n.units['N:coil'];v.position=here(0,-1);v.health=E.unitMaxHealth(v);v.deployments=1;
  const attack={type:'structure',action:'fire',buildingId:b.id,actorId:b.id,targetId:v.id},before=n.players.S.energy,hp=v.health;const after=roundTrip(n,attack);
  assert.equal(after.players.S.energy,before-1);assert.equal(after.units[v.id].health,hp-(wantMark?1:2));assert.equal(!!after.units[v.id].mark,wantMark);assert.throws(()=>E.apply(after,attack),/already fired/);
  const general=E.general(after,'N');assert.throws(()=>E.apply(n,{...attack,targetId:general.id}));}
});
test('actual next-turn Pylon clean signal spends a single powered pulse; baseline gives shield instead',()=>{
 const c=E.CA.build_relay_pylon;for(const [cap,clean] of [[4,true],[3,false]]){
  const {s,a}=start(c,1,cap);let n=roundTrip(s,a);const v=n.units['S:volt'];v.position=here(-1,0);v.health=E.unitMaxHealth(v);v.deployments=1;
  const u=n.units['S:architect'];u.mark={sourceTeam:'N',expiresAfterSourceTurn:10};n=roundTrip(n,{type:'end'});n=roundTrip(n,{type:'end'});assert.equal(!n.units[u.id].mark,clean);assert.equal(n.units[u.id].shield,clean?0:1);}
});
test('only one paid travel; actual gate effects respect both powered ends, currency, readiness, rooted/frozen and clear destination',()=>{
 const c=E.CA.build_phase_gate,{s,a}=start(c,0,3);let n=roundTrip(s,a);let [g,h]=E.structures(n,'S');g.readyAtOwnerTurn=h.readyAtOwnerTurn=0;
 const volt=n.units['S:volt'];volt.position=here(1,0);volt.health=E.unitMaxHealth(volt);volt.deployments=1;let u=n.units['S:architect'];u.mark={sourceTeam:'N',expiresAfterSourceTurn:3};const to=here(1,2);
 const cmd={type:'travel',actorId:u.id,buildingId:g.id,exitId:h.id,hex:to};
 // Pick a real free neighboring destination from the legal action generator; no extra target or cost.
 const legal=E.legalActions(n,{mode:'travel',actorId:u.id,buildingId:g.id}).find(x=>x.exitId===h.id);assert.ok(legal);cmd.hex=legal.hex;
 for(const disabled of ['root','frozen','unpowered','unfinished']){const fail=structuredClone(n);if(disabled==='root')fail.units[u.id].root={untilOwnerTurn:9};if(disabled==='frozen')fail.units[u.id].frozen={untilOwnerTurn:9};if(disabled==='unpowered'){fail.units[volt.id].position=here(-3,3);}if(disabled==='unfinished')fail.buildings[h.id].readyAtOwnerTurn=100;assert.throws(()=>E.apply(fail,cmd));}
 const before=n.players.S.energy;const m=roundTrip(n,cmd);assert.equal(m.players.S.energy,before-1);assert.equal(m.units[u.id].mark,null);assert.equal(m.units[u.id].shield,0);assert.deepEqual(m.units[u.id].position,cmd.hex);assert.throws(()=>E.apply(m,cmd));});
test('overwatch: pay from remaining energy on ending your turn, keep first round playable, trigger once on a legal enemy step, never the general',()=>{
 const {s,a}=start(E.CA.build_arc_turret,0),n=roundTrip(s,a);const b=E.structures(n,'S')[0],volt=n.units['S:volt'];b.readyAtOwnerTurn=0;volt.position=here(-1,0);volt.health=E.unitMaxHealth(volt);volt.deployments=1;
 const e=n.units['N:coil'];e.position=here(1,-2);e.health=E.unitMaxHealth(e);e.deployments=1;const energy=n.players.S.energy,m=roundTrip(n,{type:'end'});assert.equal(m.players.S.energy,energy-1);assert.equal(m.buildings[b.id].evoReserve,m.globalTurn);
 const path=[here(0,-1)],z=roundTrip(m,{type:'basic',action:'step',actorId:e.id,path});assert.equal(z.units[e.id].health,E.unitMaxHealth(e)-2);assert.equal(z.buildings[b.id].evoReserve,undefined);assert.equal(z.players.S.energy,energy-1);
});
test('evolved Phase Gates cannot mix between two different cards',()=>{
 const {s,a}=start(E.CA.build_phase_gate,0),n=roundTrip(s,a);let [g,h]=E.structures(n,'S');g.readyAtOwnerTurn=h.readyAtOwnerTurn=0;const x=structuredClone(h);x.id='other-gate';x.cardId='other-card';x.position=here(1,-1);n.cardInstances[x.cardId]={owner:'S',definitionId:'build_phase_gate',training:structuredClone(s.cardInstances[a.cardId].training)};n.buildings[x.id]=x;
 const u=n.units['S:architect'],volt=n.units['S:volt'];volt.position=here(1,0);volt.health=E.unitMaxHealth(volt);volt.deployments=1;const cmd={type:'travel',actorId:u.id,buildingId:g.id,exitId:x.id,hex:here(1,-2)};assert.throws(()=>E.apply(n,cmd),/paired exit/);
});
