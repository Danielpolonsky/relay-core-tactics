// Real reviewed battle geometry from progression-general-command.test.mjs,
// with exact current general growth curves and only one evolution selected.
// Immediate selected alternatives act on concrete, identified recipients;
// the ordinary paid action with the option equipped is the negative case.
import fs from 'node:fs';
import {fixture,E} from './strict-generals-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'N',expiresAfterSourceTurn:2};
const probe=(id,field)=>({pool:'units',id,field});
const specs={
 'mechanarch.1.a':[['S:spark','power',null,1],['S:zip','power',1,null]],
 'matriarch.1.a':[['N:spark','spores',1,2],['N:zip','spores',1,null]],
 'matriarch.3.a':[['S:vesper','spores',0,1]],
 'kingbriar.1.a':[['S:flint','shield',0,3],['S:scout','shield',3,0]],
 'kingbriar.1.b':[['S:flint','mark',null,mark]],
 'wintermere.1.a':[['N:spark','chill',1,2],['N:zip','chill',1,null]],
 'wintermere.3.b':[['S:sleet','chill',1,2],['N:spark','chill',1,2]]
};
const cases=Object.entries(specs).map(([id,p])=>({
 id,create(on){return fixture(id,on).s},
 positive:{commands(_s,on){const f=fixture(id,on),{generalEvolution,...plain}=f.action;return[on?f.action:plain]},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[2]),control:p.map(x=>x[3])},
 negative:{commands(){const {generalEvolution,...plain}=fixture(id,false).action;return[plain]},probes:p.map(([a,b])=>probe(a,b)),active:p.map(x=>x[3]),control:p.map(x=>x[3])}
}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
