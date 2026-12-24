import fs from 'node:fs';import {E,fixture} from './deferred-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r}),M={sourceTeam:'S',expiresAfterSourceTurn:2};
const specs={
'sig_brace.1.a':[['N:rook','position',P(0,1),P(0,2)]],
'sig_brace.3.a':[['N:zip','position',P(0,2),P(0,1)]],
'sig_link_line.3.a':[['S:patch','health',5,4],['S:volt','shield',1,2]],
'sig_siphon.2.b':[['S:patch','shield',0,2],['S:ram','shield',2,0]],
'sig_intercept.2.b':[['S:rook','shield',0,1],['S:patch','health',4,3]],
'sig_intercept.3.a':[['S:rook','shield',0,1],['S:patch','health',5,4]],
'sig_primer.3.b':[['N:ram','mark',M,null]],
'sig_backstep.2.b':[['S:patch','shield',1,0]],
'sig_bastion_siege.2.b':[['N:zip','health',4,3],['N:ram','root',{untilOwnerTurn:2},null]],
'sig_tag.1.b':[['N:zip','mark',M,null]],
'sig_tag.3.a':[['S:patch','shield',1,0]],
'sig_scatterburst.3.a':[['S:patch','health',3,4],['N:rook','health',5,6]],
'sig_scatterburst.3.b':[['S:patch','health',3,4]],
'sig_ricochet.2.b':[['N:rook','health',4,5],['N:patch','health',5,4]],
'sig_slipstream.3.b':[['S:zip','position',P(0,2),P(0,1)]],
'sig_relay_orders.1.a':[['S:patch','basicMoveTurn',null,1]],
'sig_relay_orders.3.a':[['S:patch','basicMoveTurn',null,1]],
'cmd_strike.3.b':[['N:patch','health',4,3],['N:zip','health',0,1]],
'cmd_guard.3.a':[['S:patch','shield',1,2],['S:zip','health',4,3]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(_s,on){const f=fixture(id,on);return [on?f.c:f.b,...f.follow]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){const f=fixture(id,on);return [f.b,...f.follow]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
const awaitingHistoryRepair=new Set(['sig_link_line.3.a','sig_tag.1.b','sig_tag.3.a']);
export const pendingHistoryCases=cases.filter(c=>awaitingHistoryRepair.has(c.id));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases:cases.filter(c=>!awaitingHistoryRepair.has(c.id)),all:false};
