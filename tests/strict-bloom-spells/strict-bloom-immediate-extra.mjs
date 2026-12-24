import fs from 'node:fs';import {fixture,E,P} from './bloom-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const M={sourceTeam:'N',expiresAfterSourceTurn:10},SM={sourceTeam:'S',expiresAfterSourceTurn:2},LM={sourceTeam:'S',expiresAfterSourceTurn:10};
const u=(id,field,on,off)=>({pool:'units',id,field,on,off});
// Explicit expectations from the printed budgets, fixed health/shield/spore formulas and chosen target geometry.
// No evidence for deferred payloads in this tranche: their eventual effects require a subsequent real command.
const V={
 // Vesper strips one overflow shield before a three-point hit; ordinary hit stops at three armor.
 'sig_vesper_seed.2.a':[0,3,{targetId:'N:patch'},{},[u('N:patch','health',2,3),u('N:patch','spores',3,3)]],
 // Vesper trades lethal direct damage for one allied spore removed and the three-component infection.
 'sig_vesper_seed.2.b':[0,0,{targetId:'N:hook'},{v:'S:thorn'},[u('N:hook','health',1,0),u('N:hook','spores',3,0),u('S:thorn','spores',1,2)]],
 // Drain's one health packet would heal Leech one; giving up that heal leaves it at one.
 'sig_leech_drain.1.b':[0,0,{targetId:'N:hook'},{},[u('S:leech','health',1,2),u('N:hook','health',0,0)]],
 'sig_leech_drain.2.a':[0,0,{targetId:'N:hook'},{},[u('S:leech','health',1,2),u('N:hook','health',0,0)]],
 // Consume one existing spore for the wounded thorn and reduce normal drain budget.
 'sig_leech_drain.2.b':[0,0,{targetId:'N:ram'},{v:'S:thorn'},[u('S:thorn','health',4,3)]],
 // Rift deposit chosen existing spore, not the entire surrounding arrival burst.
 'sig_wisp_rift.2.b':[0,0,{hex:P(1,-3)},{v:'S:vesper',w:'N:ram'},[u('S:vesper','spores',1,2),u('N:ram','spores',3,3),u('N:mechanarch','spores',null,3)]],
 // Bounce to one rather than all: zip's one shield and two HP untouched.
 'sig_prism_ray.1.a':[0,0,{targetId:'N:hook'},{v:'N:ram'},[u('N:zip','health',2,1),u('N:zip','shield',1,0)]],
 // Shield-only bounce consumes one existing shield, no overrun health damage.
 'sig_prism_ray.1.b':[0,0,{targetId:'N:hook'},{v:'N:zip'},[u('N:zip','health',2,1),u('N:zip','shield',0,0)]],
 // Lens redirects bounce through the infected ally to a different victim.
 'sig_prism_ray.2.a':[1,1,{targetId:'N:ram'},{v:'S:thorn'},[u('N:zip','shield',0,2)]],
 // Refraction consumes exactly one lens spore, redirects fixed two-point secondary budget.
 'sig_prism_ray.3.a':[2,0,{targetId:'N:hook'},{v:'N:ram'},[u('N:zip','spores',1,2),u('N:zip','health',2,1),u('N:ram','shield',1,3)]],
 // Group's two bounces concentrated on zip (4 damage), ram untouched.
 'sig_prism_ray.3.b':[0,0,{targetId:'N:hook'},{v:'N:zip',w:'N:ram'},[u('N:zip','health',0,1),u('N:ram','shield',3,1)]],
 // Save one nucleus spore: two base + one consumed vs two consumed, shield absorbs two.
 'sig_eclipse_nova.2.a':[0,2,{}, {},[u('N:patch','health',1,0),u('N:patch','spores',1,0)]],
 // Narrow line through nucleus omits non-collinear ram entirely.
 'sig_eclipse_nova.2.b':[0,1,{}, {axis:P(1,0)},[u('N:ram','health',2,0),u('N:ram','spores',3,0)]],
 // Bloom growth center switches to organic building, not caster: outer crew excluded.
 'sig_mycel_grow.1.a':[0,1,{}, {b:'S:test-organ'},[u('S:wisp','shield',0,3)]],
 'sig_mycel_grow.1.b':[0,0,{}, {v:'N:ram',w:'N:zip'},[u('N:ram','spores',2,3),u('N:zip','mark',SM,null)]],
 'sig_mycel_grow.2.a':[0,0,{}, {v:'N:ram'},[u('N:ram','spores',2,3)]],
 'sig_mycel_grow.2.b':[0,0,{}, {v:'S:prism'},[u('S:vesper','shield',0,3),u('S:thorn','shield',1,3),u('S:prism','shield',3,3)]],
 // Harvest consumes a marked full-health ally's mark instead of spending the one-point heal.
 'sig_leech_harvest.1.b':[0,1,{targetId:'N:hook'},{v:'S:prism',st:'mark'},[u('S:prism','mark',null,M),u('S:vesper','health',2,3)]],
 'sig_leech_harvest.2.a':[1,0,{targetId:'N:ram'},{v:'S:prism'},[u('S:thorn','health',2,4)]],
 'sig_leech_harvest.2.b':[0,1,{targetId:'N:ram'},{v:'S:thorn',w:'S:vesper',cut:1},[u('N:ram','spores',1,0),u('S:thorn','health',4,6),u('S:vesper','health',3,4)]],
 // Veil removes selected status from prism and redirects all its shield to vesper.
 'sig_wisp_veil.1.b':[0,0,{targetId:'S:prism'},{v:'S:vesper',st:'mark'},[u('S:prism','shield',2,3),u('S:vesper','shield',3,0),u('S:prism','mark',null,null)]],
 // Chorus 1-point printed hit leaves 2 armor, strips another instead of adding spore.
 'sig_brood_chorus.1.b':[0,8,{targetId:'N:ram'},{},[u('N:ram','shield',1,2),u('N:ram','spores',2,3)]],
 'sig_brood_chorus.2.a':[0,1,{targetId:'N:zip'},{v:'S:thorn'},[u('N:zip','spores',2,3),u('S:thorn','health',4,3)]],
 'sig_brood_chorus.3.b':[0,2,{targetId:'N:patch'},{v:'S:vesper'},[u('S:vesper','spores',1,2)]],
 // Thorn chooses root over two extra damage; shield absorbs three, ram survives.
 'sig_thorn_barb.1.a':[0,0,{targetId:'N:ram'},{},[u('N:ram','health',1,0),u('N:ram','root',{untilOwnerTurn:1},null)]],
 'sig_thorn_barb.1.b':[0,3,{targetId:'N:hook'},{},[u('N:hook','health',1,0),u('N:hook','spores',3,0)]],
 'sig_thorn_barb.2.a':[0,1,{targetId:'N:ram'},{},[u('N:ram','health',1,0),u('N:ram','mark',SM,null)]],
 'sig_thorn_barb.3.a':[0,0,{targetId:'N:ram'},{v:'N:patch'},[u('N:ram','health',1,0),u('N:patch','health',3,5),u('N:ram','spores',1,0)]],
 'sig_thorn_barb.3.b':[0,1,{targetId:'N:hook'},{b:'S:test-organ'},[u('N:hook','health',1,0)]],
 // Maw stops one step before the ordinary forced movement and shields the patient.
 'sig_maw_tug.2.b':[1,0,{targetId:'N:patch'},{v:'S:prism'},[u('N:patch','position',P(0,-2),P(0,-1)),u('N:patch','spores',0,3),u('S:prism','shield',1,0)]],
};
function setup(id,on){const [layout,variant]=V[id];return fixture(id,{layout,variant,on})}
function command(id,on,use){const f=setup(id,on),v=V[id];return {type:'play',cardId:f.card,actorId:f.A.id,mode:'printed',...v[2],...(on&&use?{bloomSpell:{id,...v[3]}}:{})}}
const cases=Object.entries(V).filter(([id])=>!process.env.FOCUS||id===process.env.FOCUS).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[command(id,on,true)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.on),control:v[4].map(p=>p.off)},negative:{commands:(_s,on)=>[command(id,on,false)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.off),control:v[4].map(p=>p.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
