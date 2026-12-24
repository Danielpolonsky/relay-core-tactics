import fs from 'node:fs';import {E,fixture} from './patch-up-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url))),P=(q,r)=>({q,r});
const specs={
'sig_patch_up.1.a':[['S:ram','health',6,5],['S:zip','health',1,2]],
'sig_patch_up.2.a':[['S:ram','health',3,5],['S:zip','health',3,1]],
'sig_patch_up.2.b':[['S:ram','health',6,5]],
'sig_patch_up.3.a':[['S:ram','health',6,5]],
'sig_patch_up.3.b':[['S:ram','position',P(0,1),P(0,2)],['S:ram','shield',0,1]],
};
const cases=Object.entries(specs).map(([id,p])=>{const probes=p.map(([id,field])=>({pool:'units',id,field}));return {id,create(on){return fixture(id,on).s},positive:{commands(_s,on){const f=fixture(id,on);return [on?f.variant:f.base,...f.follow]},probes,active:p.map(x=>x[2]),control:p.map(x=>x[3])},negative:{commands(_s,on){const f=fixture(id,on);return id==='sig_patch_up.1.a'?f.follow:[f.base,...f.follow]},probes,active:id==='sig_patch_up.1.a'?[2,1]:p.map(x=>x[3]),control:id==='sig_patch_up.1.a'?[2,1]:p.map(x=>x[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
