import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {needsOrderChoice,orderTargets} from '../dist/progression/battle-ui.js';

E.configureClient(content);
const pos=(q,r)=>({q,r});

test('Zip can choose an equally short route around an enemy trap instead of losing health automatically',()=>{
 const south=E.withLegacy(()=>E.C.presets.find(d=>d.id==='first_crew'));
 const state=E.createMatch({mode:'local',mapId:'atrium',firstTeam:'S',seed:721,south});
 const actorId='S:zip';
 state.units[actorId].position=pos(-1,3);
 state.units['S:coil'].position=pos(-2,3);
 const steps=()=>E.legalActions(state,{mode:'step',actorId}).filter(a=>E.eq(a.path?.at(-1),pos(0,1)));
 assert.equal(needsOrderChoice(state,steps()),false,'unremarkable paths still play in one tap');
 state.zones=[{kind:'trap',team:'N',sourceId:'N:vesper',position:pos(0,2),amount:1,expiresAfterOwnerTurn:2}];
 E.invariants(state);
 const routes=steps(),outcomes=routes.map(c=>E.apply(state,c));
 assert.equal(routes.length,2);
 assert.deepEqual(outcomes.map(s=>s.units[actorId].health).sort(),[3,4]);
 assert.ok(outcomes.every(s=>E.eq(s.units[actorId].position,pos(0,1))));
 assert.equal(needsOrderChoice(state,routes),true);
 const labels=routes.map(c=>orderTargets(state,c,E.C).rows.map(r=>r.text).join(' '));
 assert.notEqual(labels[0],labels[1]);
 routes.forEach((c,i)=>assert.equal(orderTargets(state,c,E.C).rows.some(r=>r.label==='Enemy field'),outcomes[i].units[actorId].health===3));
 assert.equal(needsOrderChoice(state,routes.slice(0,1)),false);
 state.zones[0].team='S';
 assert.equal(needsOrderChoice(state,routes),false,'friendly traps do not affect either path');
});
