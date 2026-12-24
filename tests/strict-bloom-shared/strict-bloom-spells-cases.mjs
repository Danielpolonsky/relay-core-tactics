import fs from 'node:fs';import {fixture,E,P} from './bloom-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const M={sourceTeam:'N',expiresAfterSourceTurn:10},SM={sourceTeam:'S',expiresAfterSourceTurn:2},LM={sourceTeam:'S',expiresAfterSourceTurn:10};
const u=(id,field,on,off)=>({pool:'units',id,field,on,off});
// Fixed hand-reviewed variants with explicit expected board outcomes from rule summaries
// and original paid-cast packet budgets. Delayed effects are excluded here.
const V={
 'sig_mycel_web.1.b':[0,0,{}, {v:'S:vesper'}, [u('S:vesper','health',2,4),u('S:vesper','spores',1,2)]],
 'sig_mycel_web.2.a':[0,8,{}, {v:'S:mycel'}, [u('S:mycel','shield',2,1),u('S:vesper','shield',1,2)]],
 'sig_leech_drain.1.a':[0,0,{targetId:'N:hook'},{v:'S:thorn'},[u('S:leech','health',1,2),u('S:thorn','health',4,3)]],
 'sig_oracle_vision.1.b':[0,0,{targetId:'N:ram'},{},[u('N:ram','mark',SM,null)]],
 'sig_oracle_vision.2.a':[0,1,{targetId:'N:hook'},{v:'S:oracle'},[u('S:oracle','shield',2,1)]],
 'sig_oracle_vision.2.b':[0,0,{targetId:'N:patch'},{v:'S:oracle'},[u('S:oracle','shield',1,0)]],
 'sig_oracle_vision.3.a':[0,0,{targetId:'N:hook'},{v:'N:ram'},[u('N:ram','mark',SM,null)]],
 'sig_wisp_rift.1.b':[0,1,{hex:P(0,-3)},{v:'S:vesper'},[u('S:wisp','position',P(0,-3),P(0,-3)),u('S:wisp','shield',0,1),u('S:vesper','shield',3,2)]],
 'sig_wisp_rift.3.a':[0,0,{hex:P(2,-1)},{mode:'shield'},[u('S:wisp','position',P(2,-1),P(2,-1)),u('S:wisp','shield',1,0),u('N:zip','spores',2,3)]],
 'sig_wisp_rift.3.b':[0,0,{hex:P(2,-1)},{v:'S:vesper',w:'N:zip'},[u('S:vesper','spores',1,2),u('N:zip','spores',3,3)]],
 'sig_thorn_snare.1.b':[0,0,{targetId:'N:ram'},{v:'N:patch'},[u('N:patch','mark',null,LM),u('N:ram','mark',LM,null),u('N:ram','shield',3,0)]],
 'sig_thorn_snare.2.a':[0,0,{targetId:'N:patch'},{},[u('N:patch','health',3,4),u('N:patch','root',{untilOwnerTurn:8},{untilOwnerTurn:1})]],
 'sig_thorn_snare.3.b':[0,0,{targetId:'N:patch'},{hex:P(0,1)},[u('S:thorn','position',P(0,1),P(0,0)),u('N:patch','health',5,4)]],
 'sig_maw_bite.1.a':[0,2,{targetId:'N:zip'},{},[u('S:maw','health',3,5),u('N:zip','position',P(2,-2),P(1,-1))]],
 'sig_maw_bite.1.b':[0,0,{targetId:'N:patch'},{v:'S:thorn'},[u('S:maw','health',1,6),u('S:thorn','shield',3,2)]],
 'sig_maw_bite.2.a':[0,0,{targetId:'N:patch'},{v:'S:vesper'},[u('S:maw','health',1,6),u('S:vesper','health',4,2)]],
 'sig_maw_bite.2.b':[0,1,{targetId:'N:zip'},{},[u('N:zip','health',1,0),u('N:zip','mark',SM,null)]],
 'sig_maw_bite.3.a':[0,0,{targetId:'N:patch'},{v:'S:thorn'},[u('S:maw','health',1,6),u('S:thorn','health',6,3),u('N:patch','health',1,0)]],
 'sig_molt_shed.1.b':[0,0,{}, {v:'S:thorn',st:'mark'},[u('S:thorn','health',3,6),u('S:thorn','mark',null,M)]],
 'sig_molt_shed.2.a':[0,0,{}, {v:'S:thorn',st:'mark'},[u('S:thorn','health',3,6),u('S:thorn','mark',null,M)]],
 'sig_molt_shed.2.b':[1,1,{}, {v:'S:vesper',w:'S:prism'},[u('S:vesper','health',3,4),u('S:prism','health',2,1)]],
 'sig_nexus_fold.1.a':[0,0,{targetId:'S:thorn'},{v:'S:prism'},[u('S:nexus','position',P(0,0),P(-1,1)),u('S:thorn','position',P(0,2),P(0,0)),u('S:prism','position',P(-1,1),P(0,2))]],
 'sig_nexus_fold.1.b':[0,0,{targetId:'S:prism'},{},[u('S:nexus','shield',3,0),u('S:prism','shield',0,3),u('S:nexus','position',P(0,0),P(0,2)),u('S:prism','position',P(0,2),P(0,0))]],
 'sig_nexus_fold.2.a':[0,0,{targetId:'S:vesper'},{v:'S:prism'},[u('S:nexus','position',P(0,0),P(1,0)),u('S:vesper','position',P(0,2),P(0,0)),u('S:prism','position',P(1,0),P(0,2))]],
 'sig_nexus_fold.2.b':[0,0,{targetId:'S:prism'},{give:'target'},[u('S:nexus','spores',1,0),u('S:prism','spores',1,2)]],
 'sig_vesper_bloom.1.b':[0,0,{targetId:'N:ram'},{v:'N:patch'},[u('N:zip','spores',2,3)]],
 'sig_vesper_bloom.2.a':[0,1,{targetId:'N:ram'},{v:'N:zip',w:'N:patch'},[u('N:patch','spores',2,3),u('N:zip','spores',2,3)]],
 'sig_vesper_bloom.2.b':[0,0,{targetId:'N:zip'},{v:'N:patch',w:'S:thorn'},[u('S:thorn','spores',1,2),u('N:patch','spores',0,3)]],
 'sig_vesper_bloom.3.b':[0,2,{targetId:'N:patch'},{b:'S:test-organ'},[u('N:zip','spores',0,3),u('N:ram','spores',0,3)]],
 'sig_oracle_doom.2.b':[0,0,{targetId:'N:ram'},{},[u('N:ram','health',1,0),u('S:vesper','shield',1,0)]],
 'sig_prism_shell.1.a':[0,0,{targetId:'S:prism'},{v:'S:vesper'},[u('S:vesper','shield',3,0),u('S:prism','shield',2,3)]],
 'sig_prism_shell.1.b':[0,0,{targetId:'S:prism'},{},[u('S:prism','mark',null,M)]],
 'sig_prism_shell.2.b':[0,0,{targetId:'S:vesper'},{v:'S:thorn',w:'N:patch'},[u('S:vesper','shield',0,3),u('S:thorn','spores',1,2),u('N:patch','spores',1,0)]],
 'sig_prism_shell.3.b':[0,1,{targetId:'S:prism'},{v:'S:vesper'},[u('S:vesper','shield',3,1)]],
 'sig_molt_adapt.1.a':[0,1,{}, {},[u('S:vesper','spores',0,1)]],
 'sig_molt_adapt.1.b':[0,0,{}, {},[u('S:vesper','shield',0,3),u('S:vesper','root',null,{untilOwnerTurn:8})]],
 'sig_nexus_awakening.1.b':[0,0,{}, {v:'S:thorn',st:'spores'},[u('S:thorn','spores',0,2),u('N:zip','spores',2,3),u('N:ram','spores',2,3)]],
 'sig_nexus_awakening.2.a':[0,0,{}, {v:'N:zip',w:'S:thorn'},[u('S:thorn','spores',1,2),u('N:zip','spores',2,3)]],
 'sig_nexus_awakening.2.b':[0,0,{}, {v:'S:prism',w:'S:thorn'},[u('S:prism','mark',null,M),u('S:prism','power',null,1),u('S:thorn','power',1,1)]],
 'sig_nexus_awakening.3.a':[1,0,{}, {v:'S:thorn',w:'S:wisp'},[u('S:thorn','power',0,1),u('S:wisp','power',1,null)]],
 'sig_nexus_awakening.3.b':[0,0,{}, {v:'S:thorn',w:'N:zip'},[u('S:thorn','power',0,1),u('N:zip','shield',0,1)]]
};
function setup(id,on){const [layout,variant]=V[id];return fixture(id,{layout,variant,on})}
function command(id,on,use){const f=setup(id,on),v=V[id];return {type:'play',cardId:f.card,actorId:f.A.id,mode:'printed',...v[2],...(on&&use?{bloomSpell:{id,...v[3]}}:{})}}
const cases=Object.entries(V).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[command(id,on,true)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.on),control:v[4].map(p=>p.off)},negative:{commands:(_s,on)=>[command(id,on,false)],probes:v[4].map(({pool,id,field})=>({pool,id,field})),active:v[4].map(p=>p.off),control:v[4].map(p=>p.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
