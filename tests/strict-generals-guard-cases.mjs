import fs from 'node:fs';
import {E,fixture,hex} from './strict-generals-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const end={type:'end'};
// In building guard cases, Protocol stock cannot target a building at all, so the paid ordinary
// cast protects the same nearby allied crew instead. Both timelines execute the same enemy shot,
// with building HP (not target selection metadata) proving the guard and the foregone crew shield.
// Saturated host is the concrete distinction between immediate and delayed infection on legal move.
function prepare(id,on){
 let f=fixture(id,on),{s,t,g,h,a,other}=f,{generalEvolution,...plain}=f.action;
 if(id==='matriarch.2.b'){s.units[t].spores=3;s.units[t].shield=1;}
 let bld=id==='matriarch.3.b'?other:t;
 if(id.endsWith('3.b')){
 s.units[h].position=E.dirs.map(d=>E.add(s.buildings[bld].position,d)).find(p=>E.free(s,p)||E.eq(p,s.units[h].position));
 if(id==='mechanarch.3.b')plain.targetId=a;
 }
 const follow=[end,id==='matriarch.2.b'?{type:'basic',action:'step',actorId:t,path:[hex(1,1)]}:{type:'basic',action:'jab',actorId:h,targetId:bld}];
 return {...f,bld,active:[f.action,...follow],plain:[plain,...follow]};
}
const specs={
 'matriarch.2.b':[['units','t','shield',1,0]],
 'matriarch.3.b':[['buildings','bld','health',4,3]],
 'mechanarch.3.b':[['units','a','shield',0,3],['buildings','bld','health',4,3]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false);
 const probes=p.map(([pool,v,field])=>({pool,id:f[v],field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.plain};
 const active=p.map(x=>x[3]),control=p.map(x=>x[4]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
