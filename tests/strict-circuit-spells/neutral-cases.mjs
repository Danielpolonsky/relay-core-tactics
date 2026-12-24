import fs from 'node:fs';import * as E from '../../dist/engine.js';import {fixture} from './neutral-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),M={sourceTeam:'S',expiresAfterSourceTurn:2},LONG={sourceTeam:'S',expiresAfterSourceTurn:99},N={sourceTeam:'N',expiresAfterSourceTurn:99},R={untilOwnerTurn:99};
const spec={
 'cmd_strike.1.a':[['N:patch','health',4,3]],
 'cmd_strike.2.a':[['N:patch','mark',M,null],['N:patch','health',4,3]],
 'cmd_strike.2.b':[['S:ram','shield',1,0],['N:patch','health',4,3]],
 'cmd_strike.3.a':[['N:zip','mark',M,null],['N:patch','health',4,3]],
 'cmd_jam.1.a':[['N:patch','shield',3,1],['N:patch','mark',LONG,M]],
 'cmd_jam.1.b':[['N:patch','shield',0,1],['N:zip','shield',0,1],['N:zip','mark',null,M]],
 'cmd_jam.2.a':[['N:patch','shield',0,1],['N:patch','mark',null,M]],
 'cmd_jam.2.b':[['N:zip','shield',3,1],['N:zip','mark',null,M]],
 'cmd_jam.3.b':[['N:patch','power',0,2],['N:zip','shield',3,1],['N:patch','shield',0,1]],
 'cmd_shove.1.a':[['S:spark','position',P(2,-2),P(1,-1)],['N:patch','position',P(0,-1),P(0,-2)]],
 'cmd_shove.2.a':[['S:patch','position',P(1,-1),P(0,0)]],
 'cmd_shove.2.b':[['S:zip','shield',1,0]],
 'cmd_shove.3.a':[['S:spark','position',P(2,-2),P(1,-1)],['S:spark','shield',1,0]],
 'cmd_mark.1.a':[['N:patch','shield',2,1],['N:patch','mark',null,M],['N:zip','mark',M,null]],
 'cmd_mark.1.b':[['N:patch','mark',null,M],['N:zip','shield',1,2]],
 'cmd_mark.3.b':[['S:patch','shield',1,0],['N:patch','mark',null,M]],
 'cmd_repair.1.a':[['S:ram','shield',0,1],['S:zip','shield',1,0]],
 'cmd_repair.1.b':[['S:ram','shield',0,1],['S:ram','spores',1,2]],
 'cmd_repair.3.a':[['S:zip','shield',1,0]],
 'cmd_bolt.1.a':[['N:leech','health',3,2],['N:brood','health',5,6]],
 'cmd_bolt.2.a':[['N:leech','health',3,2],['N:brood','shield',1,2]],
 'cmd_bolt.3.a':[['S:patch','shield',1,0],['N:leech','health',3,2]],
 'cmd_bolt.3.b':[['N:brood','mark',{sourceTeam:'S',expiresAfterSourceTurn:6},null]],
 'cmd_cleanse.1.a':[['S:zip','shield',1,2],['S:ram','shield',1,0]],
 'cmd_cleanse.1.b':[['S:zip','root',R,null],['S:ram','root',null,R],['S:ram','spores',0,1]],
 'cmd_cleanse.2.a':[['S:zip','spores',1,0]],
 'cmd_cleanse.3.a':[['S:zip','shield',1,2],['S:zip','spores',1,0],['S:ram','root',null,R]],
 'cmd_swap.1.a':[['S:patch','shield',1,2],['S:ram','shield',1,0]],
 'cmd_swap.1.b':[['S:patch','mark',null,N],['S:ram','mark',N,null]],
 'cmd_swap.2.a':[['S:patch','shield',0,2],['S:ram','shield',2,0]],
 'cmd_swap.2.b':[['S:patch','position',P(0,0),P(1,0)],['S:patch','shield',0,2],['S:ram','position',P(1,0),P(0,0)],['S:ram','shield',2,0]],
 'cmd_swap.3.a':[['S:patch','mark',N,null],['S:ram','mark',null,N]],
};
const cases=Object.entries(spec).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(_s,on){const f=fixture(id,on);return [on?f.c:f.b]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){return [fixture(id,on).b]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
