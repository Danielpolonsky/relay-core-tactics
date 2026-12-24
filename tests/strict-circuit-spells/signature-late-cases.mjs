import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture,end} from './signature-late-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),M={sourceTeam:'S',expiresAfterSourceTurn:2};
const specs={
'sig_link_line.1.a':[['S:patch','shield',2,1],['S:volt','shield',1,0]],
'sig_link_line.3.b':[['S:patch','shield',1,0],['S:volt','shield',1,2]],
'sig_reel_in.3.b':[['S:patch','position',P(2,1),P(0,1)]],
'sig_tag.1.a':[['N:rook','health',5,6]],
'sig_pulse.1.a':[['N:patch','health',5,4],['N:ram','health',6,7]],
'sig_pulse.3.a':[['N:patch','health',4,5],['N:ram','health',7,6]],
'sig_pulse.3.b':[['N:patch','health',2,5]],
'sig_primer.1.a':[['N:patch','health',2,5]],
'sig_primer.2.a':[['N:zip','mark',null,M]],
'sig_primer.3.a':[['N:patch','health',4,5]],
'sig_ricochet.3.a':[['N:patch','health',4,5],['N:ram','health',7,6]],
'sig_ricochet.3.b':[['S:glint','health',3,2],['N:patch','health',5,4]],
'sig_consume_signal.3.a':[['N:patch','health',4,5]],
'sig_consume_signal.3.b':[['S:rook','health',5,4],['N:zip','health',2,1]],
'sig_lunge.2.a':[['S:rook','position',P(1,0),P(0,0)]],
'sig_lunge.3.a':[['S:patch','position',P(1,0),P(-1,1)]],
'sig_relay_orders.3.b':[['S:zip','position',P(0,1),P(-1,0)]],
'sig_volt_arc.3.a':[['S:gun','health',1,null]],
'sig_volt_arc.3.b':[['S:patch','health',5,4]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='S:gun'?'buildings':'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(s,on){const f=fixture(id,on);if(!on){assert.throws(()=>E.apply(s,f.c));if(f.checkBase)assert.throws(()=>E.apply(s,f.b));else if(f.follow.length&&f.baseFollow[0]?.type==='end'&&f.follow[0]?.type!=='end'){const a=E.apply(s,f.b),ordinary={...f.follow[0]};delete ordinary.circuitSight;assert.throws(()=>E.apply(a,ordinary));}}return on?[f.c,...f.follow]:[f.base,...f.baseFollow]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){const f=fixture(id,on);return [f.base,...f.baseFollow]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
