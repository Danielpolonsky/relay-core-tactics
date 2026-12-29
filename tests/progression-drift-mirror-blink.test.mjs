import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import A from 'node:assert/strict';
import fs from 'node:fs';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
import {indexCatalog,orderTargets,orderTitle,battleOrders,publicOutcome} from '../dist/progression/battle-ui.js';
const id='sig_drift_froststep.2.a',actor='S:rimeguard',partner='S:drift';
const content=structuredClone(legacyFixture),design=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const copy=structuredClone,fixture=()=>{const f=fx(id);f.s=copy(f.s);return f};
function paid(s,c){const before=JSON.stringify(s),n=E.apply(s,c);A.equal(JSON.stringify(s),before);A.deepEqual(n,E.apply(JSON.parse(before),copy(c)));E.invariants(n);return n}
const rejected=(edit)=>{const {s,c}=fixture();edit(s,c);const before=JSON.stringify(s);A.throws(()=>E.apply(s,c));A.equal(JSON.stringify(s),before);};
test('Mirror Blink uses actual paid legal order, one virtual launch, original ally stays, third lily reachable',()=>{
 const {s,c}=fixture(),def=E.matchCardDefinition(s,c.cardId),n=paid(s,c);
 A.equal(E.dist(s.units[actor].position,c.hex),def.effect.range+1);A.equal(E.dist(c.rimeField.origin,c.hex),def.effect.range);
 A.deepEqual(n.units[actor].position,c.hex);A.deepEqual(n.units[partner].position,s.units[partner].position);
 A.equal(n.events.filter(e=>e.type==='move'&&e.unitId===actor).length,1);
 A.ok(!Object.values(n.units).some(u=>E.eq(u.position,c.rimeField.origin)));
 A.equal(n.players.S.energy,s.players.S.energy-E.cardCost(s,def,s.units[actor]));A.ok(n.players.S.discardPile.includes(c.cardId));
 A.deepEqual(n.units[actor].warm,{untilOwnerTurn:2});A.equal(n.units[actor].chill,0);
 A.throws(()=>E.apply(n,c));
 const orders=battleOrders(E,s,{cardId:c.cardId,actorId:actor}),v=orders.find(a=>a.rimeField?.id===id&&E.eq(a.hex,c.hex)&&E.eq(a.rimeField.origin,c.rimeField.origin)&&a.rimeField.unit===partner);
 A.ok(v);A.deepEqual(E.apply(s,v,{record:false}).units,n.units);
 const ui=orderTargets(s,v,content),title=orderTitle(s,v,content,indexCatalog(design.rows));
 A.ok(ui.hexes.some(h=>h.key==='Origin'&&E.eq(h.pos,c.rimeField.origin)));A.ok(ui.hexes.some(h=>h.key==='Destination'&&E.eq(h.pos,c.hex)));
 A.match(title,/Mirror Blink.*Drift.*Lily 1, 0/);A.ok(publicOutcome(E,s,v,content).rows.some(x=>/moves to/.test(x)));
});
test('Mirror Blink rejects unavailable choice, energy, malformed or occupied origin, unqualified ally and beyond-range landing',()=>{
 rejected((s,c)=>{const t=s.cardInstances[c.cardId].training;delete t.hooks[fieldBindings[id].hook];t.evolutions=[]});
 rejected((s,c)=>{s.cardInstances[c.cardId].training.level=8});
 rejected((s,c)=>{s.collectionRules.cap=8});
 rejected((s,c)=>{s.players.S.energy=0});
 rejected((s,c)=>{delete c.rimeField.origin});
 rejected((s,c)=>{c.rimeField.origin={q:1,r:0,forged:true}});
 rejected((s,c)=>{c.rimeField.origin={q:1.5,r:0}});
 rejected((s,c)=>{c.rimeField.origin={q:0,r:1}});
 rejected((s,c)=>{s.units['N:spark'].position=copy(c.rimeField.origin)});
 rejected((s,c)=>{c.rimeField.origin={q:1,r:-1}});
 rejected((s,c)=>{c.rimeField.unit=actor});
 rejected((s,c)=>{c.rimeField.unit='N:ram'});
 rejected((s,c)=>{s.units[partner].chill=0;s.units[partner].frozen={untilOwnerTurn:2}});
 rejected((s,c)=>{c.hex=copy(c.rimeField.origin)});
 rejected((s,c)=>{c.hex={q:3,r:1}});
 rejected((s,c)=>{s.units[actor].root={untilOwnerTurn:3}});
});
test('Core carrier still cannot blink more than one hex via Mirror Blink',()=>{
 const catalog=compileStagingCatalog({content,...design,acceptedChoices:[id]});
 const south=E.completeDeck({characters:['rimeguard','drift','flurry'],commonCards:['sig_drift_froststep']}),north=E.completeDeck({characters:['ram','coil','volt']});
 const p=composeMatch(catalog,{kind:'friend-equalized',equalLevel:9,south,north,branchSelections:{S:{sig_drift_froststep:{'sig_drift_froststep.2':id}}}});
 let s=copy(E.createMatch({objective:'heist',mapId:'atrium',south,north,progression:p, deploymentMode:'paid'}));
 const positions={[actor]:[-1,0],[partner]:[0,1],'S:flurry':[-1,1],'N:ram':[2,-2],'N:coil':[0,-1],'N:volt':[1,-2]};
 for(const [uId,[q,r]] of Object.entries(positions)){const u=s.units[uId];u.position={q,r};u.health=E.unitMaxHealth(u);u.deployments=1;}
 const key=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='sig_drift_froststep');
 for(const zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(k=>k!==key);s.players.S.hand.push(key);
 s.players.S.energy=6;const c={type:'play',actorId:actor,cardId:key,hex:{q:2,r:1},rimeField:{id,unit:partner,origin:{q:1,r:0}}};
 E.invariants(s);s=paid(s,{type:'basic',action:'step',actorId:actor,path:[{q:0,r:0}]});A.equal(s.core.carrierId,actor);
 // A real core pickup spends this turn's travel budget. Let it reset, then
 // test the extension while this carrier has an otherwise available Move.
 s=paid(paid(s,{type:'end'}),{type:'end'});
 const before=JSON.stringify(s);A.throws(()=>E.apply(s,c));A.equal(JSON.stringify(s),before);
 A.ok(!E.legalActions(s,{actorId:actor,cardId:key}).some(a=>a.rimeField?.id===id&&E.dist(s.units[actor].position,a.hex)>1));
 const short={...c,hex:{q:1,r:-1}},n=paid(s,short);A.equal(n.core.carrierId,actor);A.deepEqual(n.units[actor].position,short.hex);A.equal(n.coreTravelUsed,1);
});
