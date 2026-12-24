import fs from 'node:fs';import {E,fixture} from './structure-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const M={sourceTeam:'N',expiresAfterSourceTurn:10},S={sourceTeam:'S',expiresAfterSourceTurn:2};
const spec={
'build_relay_pylon.1.a':[['S:architect','shield',0,1,0],['S:ram','shield',2,1,1]],
'build_relay_pylon.1.b':[['S:architect','shield',0,1,0],['S:architect','mark',null,M,M]],
'build_relay_pylon.3.a':[['S:ram','shield',1,0,0]],
'build_relay_pylon.3.b':[['S:volt','shield',0,1,1],['S:device','health',3,2,4]],
'build_charge_generator.1.b':[['S:device','health',4,5,5],['S:gun','health',2,1,1]],
'build_charge_generator.2.b':[['S:architect','mark',null,M,M]],
'build_charge_generator.3.a':[['S:device','health',4,5,5],['S:gun','health',4,3,5]],
'build_charge_generator.3.b':[['S:volt','shield',0,1,1],['S:device','health',4,3,5]],
'build_arc_turret.1.b':[['N:coil','health',6,5,7],['N:coil','mark',S,null,null]],
'build_arc_turret.2.a':[['N:coil','health',6,7,7]],
'build_arc_turret.2.b':[['N:ram','health',6,7,7],['N:coil','health',6,5,7]],
'build_arc_turret.3.a':[['N:coil','health',5,7,7],['S','energy',5,6,5]],
'build_arc_turret.3.b':[['S:architect','shield',1,0,0],['S:ram','shield',0,1,1],['N:coil','health',6,5,7]],
'build_phase_gate.1.a':[['S:architect','shield',0,1,0],['S:architect','mark',null,M,M]],
'build_phase_gate.1.b':[['S:architect','shield',0,1,0],['S:volt','shield',1,0,0]],
'build_phase_gate.2.a':[['S:architect','shield',0,1,0],['S:volt','shield',1,0,0]],
'build_phase_gate.2.b':[['S:architect','health',3,2,2],['S:architect','shield',0,1,0]],
'build_phase_gate.3.a':[['S:volt','spores',0,1,1]],
'build_phase_gate.3.b':[['S:architect','shield',0,2,1],['S:volt','shield',1,0,0]],
'sig_architect_siege.1.a':[['N:device','health',1,2,5]],
'sig_architect_siege.2.a':[['N:coil','shield',0,1,1],['N:device','health',3,2,5]],
'sig_architect_siege.2.b':[['S:architect','shield',1,0,0]],
};
const cases=Object.entries(spec).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='S'?'players':id.endsWith(':device')||id.endsWith(':gun')?'buildings':'units',id,field}));
 return {id,create(on){return fixture(id,on).s},
 positive:{commands(_s,on){const f=fixture(id,on);return on?f.actions:f.ordinary},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(){return [{type:'basic',actorId:'S:volt',action:'step',path:[id.startsWith('build_phase_gate')?{q:2,r:-1}:{q:-1,r:-1}]}]},probes,active:p.map(x=>x[4]),control:p.map(x=>x[4])}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
