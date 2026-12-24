import fs from 'node:fs';
import {setup,E,pt,jab,end} from './strict-bloom-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const mark={sourceTeam:'S',expiresAfterSourceTurn:2};
function prepare(id,on){
 const f=setup(id,on),{s,a,v,z,w}=f;let target;
 if(id==='stalker.1.b')v.spores=3;if(id==='eclipse.2.b')v.spores=z.spores=w.spores=3;
 if(id==='vesper.3.b'){v.spores=3;z.spores=1;target=z.id;}if(id==='oracle.2.b')v.spores=1;
 const order={type:'bloomOrder',actorId:a.id,choiceId:id,...target&&{targetId:target}};
 return {...f,order,hit:jab(a,v)};
}
const cases=[];
for(const [id,v] of [['stalker.1.b','v'],['eclipse.2.b','v'],['vesper.3.b','z']]){
 const f=prepare(id,false),probes=[{pool:'units',id:f[v].id,field:'mark'}];
 cases.push({id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>{const f=prepare(id,on);return on?[f.order,f.hit]:[f.hit]},probes,active:[mark],control:[null]},negative:{commands:()=>[prepare(id,false).hit],probes,active:[null],control:[null]}});
}
{
 const id='oracle.2.b',f=prepare(id,false),stock=f.s.players.S.drawPile,swapped=[stock[1],stock[0],...stock.slice(2)],probes=[{pool:'players',id:'S',field:'drawPile'}];
 cases.push({id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>{const f=prepare(id,on);return on?[f.order,f.hit]:[f.hit]},probes,active:[swapped],control:[stock]},negative:{commands:()=>[prepare(id,false).hit],probes,active:[stock],control:[stock]}});
}
{
 const id='carapace.3.a';
 function f(on){const f=setup('carapace.1.a',true);f.v.position=pt(-1,1);if(on)f.a.training={...f.a.training,hooks:{...f.a.training.hooks,'bespoke.carapace.3.a':{}},evolutions:[...f.a.training.evolutions,id]};return f;}
 const create=on=>f(on).s,probes=[{pool:'units',id:f(false).b.id,field:'shield'}];
 const order=(on,armed)=>{const {a,b,v}=f(on);return [...armed?[{type:'bloomOrder',actorId:a.id,choiceId:'carapace.1.a',targetId:b.id}]:[],end,jab(v,b),end]};
 cases.push({id,create,positive:{commands:(_s,on)=>order(on,true),probes,active:[1],control:[0]},negative:{commands:(_s,on)=>order(on,false),probes,active:[0],control:[0]}});
}
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
