import fs from 'node:fs';
import {setup,organ,E,pt,jab,end} from './strict-bloom-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const cases=[];
const own=f=>[jab(f.a,f.v)],defend=f=>[end,jab(f.v,f.a)],next=f=>[end,end],allyDefend=f=>[end,jab(f.v,f.b)],organDefend=f=>[end,jab(f.v,f.host)];
// Probe values are computed from prepared initial state and reviewed existing test expectations,
// not engine output, logs, or evolution markers. Ordinary unarmed identical command is the negative.
function add(id,prepare,play,expect){
 const fixture=on=>{const f=setup(id,on);f.target=prepare(f);return f;};
 const f=fixture(false);
 const p=expect(f);
 const probes=p.map(([v,field])=>({pool:v.isBuilding?'buildings':'units',id:v.id,field}));
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 const commands=(on,selected)=>{const f=fixture(on);return [...(selected&&on?[{type:'bloomOrder',actorId:f.a.id,choiceId:id,...f.target&&{targetId:f.target.id}}]:[]),...play(f)]};
 cases.push({id,create:on=>fixture(on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}});
}
add('vesper.1.b',f=>{f.a.spores=2},own,f=>[[f.a,'spores',1,2],[f.v,'spores',0,1]]);
add('oracle.1.b',f=>{f.v.spores=1},own,f=>[[f.z,'spores',0,1]]);
add('leech.1.b',f=>{f.a.health-=2;f.z.shield=1;return f.z},own,f=>[[f.z,'shield',0,1],[f.a,'health',f.a.health,f.a.health+E.jabPower(f.a)]]);
add('maw.1.b',f=>{f.a.health-=3;f.v.health=E.jabPower(f.a)+1},own,f=>[[f.a,'health',f.a.health,f.a.health+3]]);
for(const id of ['molt.1.b','carapace.1.b'])add(id,f=>{f.a.spores=2},defend,f=>[[f.a,'spores',1,2],[f.a,'health',f.a.health-E.jabPower(f.v),f.a.health-E.jabPower(f.v)+1]]);
add('mycel.1.b',f=>{f.b.health-=2;f.b.spores=2},next,f=>[[f.b,'spores',1,2],[f.b,'health',f.b.health,f.b.health+1]]);
add('nexus.1.b',f=>{f.b.health-=2;f.b.mark={sourceTeam:'N',expiresAfterSourceTurn:10}},next,f=>[[f.a,'mark',f.b.mark,null],[f.b,'mark',null,f.b.mark]]);
add('grafter.1.b',f=>{f.host=organ(f);return f.host},next,f=>[[f.host,'health',f.host.health+1,f.host.health],[f.a,'shield',0,1]]);
for(const id of ['vesper.2.a','brood.1.b'])add(id,f=>{if(id.startsWith('brood'))f.v.spores=3;return f.z},own,f=>[[f.z,'spores',1,0]]);
add('vesper.2.b',f=>{f.b.spores=2;return f.b},own,f=>[[f.b,'spores',1,2],[f.v,'spores',1,1]]);
add('leech.2.a',f=>{f.a.health--;f.b.spores=2;return f.b},own,f=>[[f.b,'spores',1,2],[f.a,'health',f.a.health,f.a.health+1]]);
add('leech.1.a',()=>{},f=>[...own(f),...defend(f)],f=>[[f.a,'health',f.a.health-E.jabPower(f.v)+1,f.a.health-E.jabPower(f.v)]]);
add('maw.1.a',f=>{f.b.health--;return f.b},own,f=>[[f.b,'health',f.b.health+1,f.b.health]]);
add('maw.2.a',f=>{f.a.health-=2;f.v.health=1;return f.b},own,f=>[[f.a,'health',f.a.health,f.a.health+1]]);
add('oracle.2.a',f=>{f.v.spores=1;return f.z},own,f=>[[f.w,'spores',0,1]]);
add('eclipse.1.b',f=>{f.v.spores=1;return f.z},own,f=>[[f.v,'spores',0,1],[f.z,'spores',1,1],[f.w,'spores',0,1]]);
add('prism.2.b',f=>{f.v.spores=1;f.b.spores=2;return f.b},own,f=>[[f.b,'spores',1,2]]);
add('thorn.2.a',()=>{},defend,f=>[[f.v,'health',f.v.health,f.v.health-1]]);
add('thorn.3.b',f=>{f.z.root={untilOwnerTurn:9};return f.z},defend,f=>[[f.z,'health',f.z.health-1,f.z.health],[f.v,'health',f.v.health,f.v.health-1]]);
add('mycel.1.a',f=>{f.b.health--;f.h.health--;return f.h},next,f=>[[f.h,'health',f.h.health+1,f.h.health]]);
add('mycel.2.a',f=>{f.host=organ(f);f.b.position=pt(-2,1);f.b.health-=2;return f.host},next,f=>[[f.b,'health',f.b.health+1,f.b.health]]);
add('mycel.2.b',f=>{f.host=organ(f);f.a.shield=1;f.b.health--},next,f=>[[f.b,'shield',1,0],[f.b,'health',f.b.health,f.b.health+1]]);
add('nexus.2.a',f=>{f.a.shield=2;f.b.health--},next,f=>[[f.b,'shield',2,0],[f.b,'health',f.b.health,f.b.health+1]]);
add('nexus.2.b',f=>{f.a.shield=1;f.b.health-=3},f=>[...next(f),...next(f)],f=>[[f.b,'shield',1,0],[f.b,'health',f.b.health+1,f.b.health+2]]);
add('grafter.2.b',f=>{f.host=organ(f);f.a.shield=1;return f.b},next,f=>[[f.a,'shield',0,2],[f.b,'shield',1,0]]);
for(const id of ['molt.2.a','carapace.1.a','carapace.2.a'])add(id,f=>{f.b.health--;f.v.position=pt(-1,1);return f.b},allyDefend,f=>[[f.b,'health',f.b.health-E.jabPower(f.v)+1,f.b.health-E.jabPower(f.v)]]);
for(const id of ['molt.2.b','carapace.2.b'])add(id,f=>{f.v=f.z;f.v.position=pt(-2,1);f.host=organ(f);return f.host},organDefend,f=>[[f.host,'health',f.host.health-E.jabPower(f.v)+1,f.host.health-E.jabPower(f.v)]]);
add('stalker.2.b',f=>{f.v.health=1},own,f=>[[f.a,'position',f.v.position,f.a.position]]);
add('wisp.1.b',f=>{f.a.spores=2},f=>[{type:'basic',action:'step',actorId:f.a.id,path:[pt(-1,1)]}],f=>[[f.a,'shield',0,1],[f.a,'spores',0,2]]);
add('wisp.2.b',f=>{f.a.spores=2;f.host=organ(f,pt(-1,1));f.b.position=pt(-1,2);f.b.health--;return f.b},f=>[{type:'basic',action:'step',actorId:f.a.id,path:[pt(0,1)]}],f=>[[f.a,'shield',0,1],[f.b,'shield',1,0]]);
add('maw.3.b',f=>{f.a.health-=4;f.v.shield=1;f.v.spores=2},own,f=>[[f.v,'spores',1,2],[f.a,'health',f.a.health,f.a.health+2]]);
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
