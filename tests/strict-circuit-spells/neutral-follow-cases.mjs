import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture} from './neutral-follow-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),M={sourceTeam:'S',expiresAfterSourceTurn:2},L={sourceTeam:'S',expiresAfterSourceTurn:99},end={type:'end'};
const specs={
'cmd_swap.3.b':[['S:patch','position',P(0,0),P(1,0)],['S:ram','position',P(1,0),P(0,0)]],
'cmd_mark.2.a':[['N:patch','mark',null,M],['N:zip','mark',M,null]],
'cmd_mark.2.b':[['N:patch','health',4,5],['N:patch','shield',0,1],['N:patch','mark',null,M]],
'cmd_mark.3.a':[['N:patch','mark',null,M],['N:zip','shield',0,1],['N:zip','mark',M,null]],
'cmd_bolt.2.b':[['N:leech','health',3,2]],
'cmd_repair.2.b':[['S:ram','health',7,5]],
'cmd_repair.3.b':[['S:ram','health',6,7],['S:zip','shield',1,0]],
'cmd_cleanse.3.b':[['S:zip','position',P(-1,-1),P(1,-1)]],
'cmd_jam.3.a':[['N:patch','shield',1,3],['N:patch','mark',M,L]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(s,on){const f=fixture(id,on);if(!on){assert.throws(()=>E.apply(s,f.c));if(id==='cmd_jam.3.a'){const ordinary={...f.c};delete ordinary.empOrder;assert.throws(()=>E.apply(s,ordinary));}else if(['cmd_mark.2.b','cmd_cleanse.3.b'].includes(id)){const paid=E.apply(s,f.b);assert.throws(()=>E.apply(paid,f.follow[0]));}}
 return on?[f.c,...f.follow]:[f.b,...f.baseFollow]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(_s,on){const f=fixture(id,on);return [f.b,...f.baseFollow]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
