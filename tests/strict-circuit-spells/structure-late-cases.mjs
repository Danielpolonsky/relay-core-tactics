import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture} from './structure-late-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),end={type:'end'};
const specs={
'build_relay_pylon.2.a':[['S:ram','shield',1,0,0],['S:architect','shield',0,1,0]],
'build_relay_pylon.2.b':[['S:architect','health',3,2,4]],
'build_charge_generator.1.a':[['N:coil','health',7,5,7]],
'build_charge_generator.2.a':[['N:ram','health',5,7,7]],
'build_arc_turret.1.a':[['N:coil','health',6,7,7]],
'sig_architect_siege.1.b':[['N:coil','health',5,7,7]],
'sig_architect_siege.3.a':[['S:architect','shield',1,0,0]],
'sig_architect_siege.3.b':[['S:volt','health',4,2,4],['N:device','health',null,2,2]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='N:device'?'buildings':'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(s,on){const f=fixture(id,on);if(id==='build_charge_generator.1.a'&&on){assert.throws(()=>E.apply(s,f.ordinary[0]),/power/);assert.doesNotThrow(()=>E.apply(s,{type:'structure',action:'fire',actorId:'S:cannon',buildingId:'S:cannon',targetId:'N:coil'}));}if(id==='build_charge_generator.2.a'&&!on){const after=f.ordinary.slice(0,3).reduce((a,c)=>E.apply(a,c),s);assert.throws(()=>E.apply(after,f.actions.at(-1)),/power/);}if(['build_arc_turret.1.a','sig_architect_siege.1.b'].includes(id)&&!on)assert.throws(()=>E.apply(s,f.actions[0]));return on?f.actions:f.ordinary},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(s){const actorId='S:volt',a=s.units[actorId],c=E.legalActions(s,{actorId,mode:'step'}).find(x=>x.path?.length===1);assert(c,'Need genuine unrelated non-trigger paid move');return [c]},probes,active:p.map(x=>x[4]),control:p.map(x=>x[4])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
