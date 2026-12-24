import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture,end} from './final-faction-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r});
const specs={
'fac_discharge.3.b':[['N:patch','health',3,5]],
'fac_vent.2.b':[['N:zip','position',P(0,1),P(0,2)]],
'fac_reboot.2.b':[['S:spark','basicMoveTurn',null,1],['S:spark','basicJabTurn',1,null]],
'fac_rail.3.b':[['N:zip','health',3,4]],
'cmd_shove.3.b':[['N:zip','shield',1,2]],
'sig_volt_capacitor.1.b':[['S:patch','shield',0,2]],
'sig_bastion_siege.2.a':[['S:rook','health',6,4],['N:gun','health',4,3]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='N:gun'?'buildings':'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(s,on){const f=fixture(id,on);if(!on){assert.throws(()=>E.apply(s,f.c));if(['fac_discharge.3.b','fac_rail.3.b','cmd_shove.3.b'].includes(id)){const ordinary={...f.follow[0]};delete ordinary.dischargeAim;delete ordinary.railBreach;delete ordinary.sightOrder;assert.throws(()=>E.apply(E.apply(s,f.b),ordinary));}}else if(id==='sig_bastion_siege.2.a'){const a=E.apply(E.apply(s,f.c),end);assert.throws(()=>E.apply(a,f.baseFollow[1]),/jammed/);}return on?[f.c,...f.follow]:[f.b,...f.baseFollow]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){const f=fixture(id,on);return [f.b,...f.baseFollow]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
