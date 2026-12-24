import assert from 'node:assert/strict';import fs from 'node:fs';import * as E from '../../dist/engine.js';
const content=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(content);
const stage=JSON.parse(fs.readFileSync(new URL('../../dist/campaign/catalog.private.json',import.meta.url)));
const id='thorn.1.b',A='S:thorn',V='N:molt',P=(q,r)=>({q,r}),end={type:'end'},order={type:'bloomOrder',actorId:A,choiceId:id},jab={type:'basic',actorId:V,action:'jab',targetId:A};
function fixture(on){
 const south=E.completeDeck({characters:['thorn','brood','vesper','prism'],commonCards:['build_spore_organ']}),north=E.completeDeck({characters:['molt','prism','brood','maw']});
 // At the branch's real gate, Thorn's printed Counterfire is 1. Molt's
 // inherent first-hit Armor prevents that packet completely. Pre-impact
 // shield removal is not damage and therefore bypasses Armor.
 const tr={version:1,rulesId:stage.rules.id,kind:'solo',cap:15,teams:{S:{thorn:{level:4,stats:{'passive.counterDamage':1},hooks:on?{'bespoke.thorn.1.b':{}}:{},evolutions:on?[id]:[]}},N:{}}};
 let s=E.createMatch({south,north,objective:'assault',mapId:'atrium',deploymentMode:'paid',progression:tr});
 for(const [key,pos] of [[A,P(0,0)],[V,P(0,-1)]]){const u=s.units[key];u.position=pos;u.health=E.unitMaxHealth(u);u.deployments=1;u.spores=0;}
 s.units[V].shield=2;s.players.S.energy=6;return s;
}
const probes=[{pool:'units',id:V,field:'shield'},{pool:'units',id:V,field:'health'}];
const cases=[{id,create:fixture,positive:{commands(s,on){if(!on)assert.throws(()=>E.apply(s,order));else assert(E.legalActions(s,{mode:'bloomOrder',actorId:A}).some(c=>c.choiceId===id));return on?[order,end,jab]:[end,jab]},probes,active:[1,4],control:[2,4]},negative:{commands(){return [end,jab]},probes,active:[2,4],control:[2,4]}}];
export default{engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
