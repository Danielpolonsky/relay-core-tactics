// Manual probes from the existing Circuit combat fixtures and printed budgets.
// No dynamic discovery of expectations or evidence generation from event logs.
import fs from 'node:fs';import * as E from '../../dist/engine.js';
import {fx as area} from './circuit-area-fixture.mjs';
import {fixture as support} from './circuit-support-fixture.mjs';
import {fx as rail} from './rail-spells-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const P=(q,r)=>({q,r}),M={sourceTeam:'S',expiresAfterSourceTurn:2},N={sourceTeam:'N',expiresAfterSourceTurn:4};
const step=(actorId,position)=>({type:'basic',action:'step',actorId,path:[position]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),end={type:'end'};
// Each entry specifies concrete material outcomes, with selected effect off/on.
const spec={
 'fac_overcharge.1.a':[['S:spark','power',0,1],['S:zip','power',1,null]],
 'fac_overcharge.1.b':[['S:spark','power',null,1],['S:zip','shield',1,0]],
 'fac_overcharge.2.a':[['N:patch','health',3,4]],
 'fac_overcharge.2.b':[['S:spark','power',0,1],['S:zip','power',1,null]],
 'fac_overcharge.3.a':[['S:spark','shield',1,0]],
 'fac_overcharge.3.b':[['N:patch','health',4,5],['N:patch','shield',2,0]],
 'fac_discharge.1.a':[['N:patch','mark',null,M]],
 'fac_discharge.1.b':[['N:ram','mark',M,null],['N:patch','mark',null,M]],
 'fac_discharge.2.a':[['N:ram','health',7,5],['N:patch','shield',0,1]],
 'fac_discharge.2.b':[['N:ram','health',7,4],['N:patch','mark',null,M]],
 'fac_discharge.3.a':[['N:patch','mark',null,M]],
 'fac_grid.1.b':[['S:zip','shield',0,2]],
 'fac_grid.2.a':[['S:patch','shield',0,2],['S:spark','shield',1,2],['S:zip','shield',1,2]],
 'fac_grid.2.b':[['S:spark','shield',0,2],['S:patch','shield',2,2]],
 'fac_grid.3.a':[['S:zip','shield',1,0]],
 'fac_grid.3.b':[['S:zip','mark',null,N]],
 'fac_vent.1.b':[['S:patch','position',P(0,2),P(0,1)],['N:ram','position',P(1,-1),P(2,-2)]],
 'fac_vent.2.a':[['N:ram','position',P(1,-1),P(2,-2)],['N:patch','position',P(0,-1),P(0,-2)]],
 'fac_vent.3.a':[['S:patch','shield',1,0],['N:ram','position',P(1,-1),P(2,-2)]],
 'fac_vent.3.b':[['N:ram','position',P(1,-1),P(2,-2)]],
 'fac_reboot.1.a':[['S:spark','basicMoveTurn',null,1]],
 'fac_reboot.1.b':[['S:patch','shield',0,1],['S:spark','shield',1,0],['S:spark','spores',1,0]],
 'fac_reboot.2.a':[['S:zip','basicJabTurn',null,1]],
 'fac_reboot.3.a':[['S:spark','basicJabTurn',null,1]],
 'fac_reboot.3.b':[['S:zip','spores',0,2]],
 'fac_rail.2.a':[['N:pylon','health',4,2]],
 'fac_rail.2.b':[['N:patch','mark',M,null]],
};
const follows={ 'fac_overcharge.1.a':[step('S:spark',P(1,1))], 'fac_overcharge.2.a':[end,jab('N:patch','S:spark')], 'fac_overcharge.3.a':[end], 'fac_overcharge.3.b':[jab('S:spark','N:patch')], 'fac_reboot.3.a':[jab('S:spark','N:patch')] };
const fixture=(id,on)=>id.startsWith('fac_discharge')||id.startsWith('fac_vent')?area(id,on):id.startsWith('fac_rail')?rail(id,on):support(id,on);
const base=f=>{let c=f.base||{...f.cmd};delete c.railOrder;return c};
const cases=Object.entries(spec).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:id==='N:pylon'?'buildings':'units',id,field}));return {
 id,create(on){return fixture(id,on).s},
 positive:{commands(_s,on){const f=fixture(id,on);return [on?f.cmd:base(f),...(follows[id]||[])]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(_s,on){const f=fixture(id,on);return [base(f),...(follows[id]||[])]},probes,active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
