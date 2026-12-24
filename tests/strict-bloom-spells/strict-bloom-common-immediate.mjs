import fs from 'node:fs';import {fixture,E,P} from './common-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const M={sourceTeam:'N',expiresAfterSourceTurn:10},SM={sourceTeam:'S',expiresAfterSourceTurn:2},LM={sourceTeam:'S',expiresAfterSourceTurn:10};
const u=(id,field,on,off)=>({pool:'units',id,field,on,off});
// Explicit expectations from the printed budgets, fixed health/shield/spore formulas and chosen target geometry.
// No evidence for deferred payloads in this tranche: their eventual effects require a subsequent real command.
const b=(id,field,on,off)=>({pool:'buildings',id,field,on,off});
const V={
 // Seed trades one dose to a two-spore host for one mark; capped spores remain three.
 'fac_seed.1.b':[0,0,{targetId:'N:ram'},{kind:'tag'},[u('N:ram','mark',SM,null),u('N:ram','spores',3,3)]],
 // Three-saturated host gives one existing spore, neighbor starts with one.
 'fac_seed.3.a':[0,1,{targetId:'N:ram'},{kind:'graft',peer:'N:patch'},[u('N:ram','spores',2,3),u('N:patch','spores',2,1)]],
 // Spend existing mark to reroute one overflow dose to patch.
 'fac_seed.3.b':[0,1,{targetId:'N:hook'},{kind:'tilt',peer:'N:patch'},[u('N:hook','mark',null,LM),u('N:patch','spores',2,1)]],
 // Bloom spare chosen host, heal wounded ally three instead of caster.
 'fac_bloom.1.a':[0,0,{}, {kind:'rehome',host:'N:ram',peer:'S:thorn'},[u('N:ram','spores',2,3),u('S:thorn','health',5,2),u('S:vesper','health',1,4)]],
 'fac_bloom.2.a':[0,0,{}, {kind:'rootConduit',building:'S:test-organ',peer:'S:prism'},[u('S:vesper','health',1,4),u('S:prism','health',4,3)]],
 'fac_bloom.3.b':[0,0,{}, {kind:'repair',building:'S:test-organ'},[u('S:vesper','health',1,4),b('S:test-organ','health',4,3)]],
 // Retain one spore and shave one point of damage; host remains infected.
 'fac_rupture.1.b':[0,3,{targetId:'N:ram'},{kind:'retain'},[u('N:ram','spores',1,0)]],
 // Existing two-spore bonus moved to patch, ordinary primary hit still occurs.
 'fac_rupture.2.a':[0,0,{targetId:'N:ram'},{kind:'relay',peer:'N:patch'},[u('N:patch','health',3,5)]],
 // Root shifts to next adjacent infected crew, leaving initial target unrooted.
 'fac_tendrils.2.a':[0,0,{targetId:'N:ram'},{kind:'shift',peer:'N:zip'},[u('N:ram','root',null,{untilOwnerTurn:1}),u('N:zip','root',{untilOwnerTurn:1},null)]],
 'fac_tendrils.2.b':[0,1,{targetId:'N:ram'},{kind:'flare',peer:'N:zip'},[u('N:ram','root',{untilOwnerTurn:8},{untilOwnerTurn:1}),u('N:zip','mark',SM,null)]],
 // Two infected foes yield two shield budget; split one to adjacent crew.
 'fac_exchange.1.a':[0,0,{targetId:'S:prism'},{kind:'split',peer:'S:vesper',n:1},[u('S:vesper','shield',1,0),u('S:prism','shield',3,3)]],
 'fac_exchange.1.b':[0,0,{targetId:'S:prism'},{kind:'host',host:'N:zip',peer:'S:vesper'},[u('S:vesper','shield',2,0),u('S:prism','shield',2,3)]],
 'fac_exchange.2.a':[0,0,{targetId:'S:prism'},{kind:'twoPatients',peer:'S:vesper'},[u('S:vesper','health',4,1),u('S:prism','health',3,4)]],
 'fac_exchange.2.b':[0,0,{targetId:'S:vesper'},{kind:'cleanSpore',peer:'S:thorn'},[u('S:thorn','spores',1,2),u('S:vesper','health',1,4)]],
 'fac_exchange.3.a':[0,0,{targetId:'S:prism'},{kind:'toll',host:'N:zip',peer:'S:thorn'},[u('S:thorn','spores',1,2)]],
 // Area hit two plus three spores. Spare the edge hook and directional cone behind.
 'fac_miasma.1.a':[0,0,{}, {kind:'spare',target:'N:hook'},[u('N:hook','shield',2,0),u('N:hook','spores',0,3)]],
 'fac_miasma.1.b':[0,0,{}, {kind:'cone',dir:P(1,-1)},[u('N:patch','health',5,3),u('N:patch','spores',0,3)]],
 'fac_miasma.2.a':[1,0,{}, {kind:'root',building:'S:test-organ'},[u('N:patch','health',5,3),u('N:hook','spores',0,3),u('N:ram','shield',3,1)]],
 'fac_miasma.2.b':[0,0,{}, {kind:'strip',target:'N:hook'},[u('N:hook','shield',1,0)]],
};
const field=id=>id.startsWith('fac_seed')||id.startsWith('fac_exchange')?'colonySpell':id.startsWith('fac_bloom')||id.startsWith('fac_rupture')?'burstOrder':'bloomField';
function setup(id,on){const [layout,variant]=V[id];return fixture(id,{layout,variant,on})}
function command(id,on,use){const f=setup(id,on),v=V[id];return {type:'play',cardId:f.card,actorId:f.A.id,mode:'printed',...v[2],...(on&&use?{[field(id)]:v[3]}:{})}}
const cases=Object.entries(V).filter(([id])=>!process.env.FOCUS||id===process.env.FOCUS).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[command(id,on,true)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.on),control:v[4].map(p=>p.off)},negative:{commands:(_s,on)=>[command(id,on,false)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.off),control:v[4].map(p=>p.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
