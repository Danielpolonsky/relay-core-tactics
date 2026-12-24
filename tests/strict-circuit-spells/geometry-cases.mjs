import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture,end} from './geometry-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r});
const specs={
'fac_rail.1.a':[['N:patch','health',3,5]],
'fac_rail.1.b':[['N:patch','health',4,5]],
'fac_rail.3.a':[['N:patch','health',3,5]],
'sig_repulsor.2.b':[['S:patch','position',P(0,2),P(0,1)]],
'sig_backstep.2.a':[['S:rook','position',P(-1,1),P(0,0)],['N:zip','health',3,4]],
'sig_backstep.3.a':[['S:rook','position',P(-1,1),P(0,0)],['N:zip','health',3,4]],
'sig_grapple.1.a':[['S:patch','position',P(0,1),P(0,3)]],
'sig_grapple.3.a':[['N:zip','position',P(1,0),P(1,1)]],
'sig_slipstream.2.b':[['S:zip','position',P(-1,1),P(0,0)],['S:patch','position',P(0,0),P(-1,1)]],
'cmd_shove.1.b':[['N:patch','shield',1,2]],
'cmd_repair.2.a':[['S:b0','health',4,1]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='S:b0'?'buildings':'units',id,field}));return {
 id,create(on){return fixture(id,on).s},
 positive:{commands(s,on){const f=fixture(id,on);if(!on){assert.throws(()=>E.apply(s,f.c),'Locked variant must reject');assert.throws(()=>E.apply(s,f.b),'Ordinary cast cannot perform this geometry');return [end];}return [f.c]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(s,on){const f=fixture(id,on);if(!on)assert.throws(()=>E.apply(s,f.c));return [end]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
