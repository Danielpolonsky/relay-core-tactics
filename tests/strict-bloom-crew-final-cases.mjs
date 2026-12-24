import fs from 'node:fs';import assert from 'node:assert/strict';
import {game,E,pt,co,end} from './strict-bloom-completion-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const specs={
 'wisp.1.a':{opts:{coords:{a:[0,0],b:[0,1],v:[-1,0]},cards:['sig_wisp_rift','cmd_dash']},run(f,k){k.move('a',[1,0],[1,-1]);k.cast('a','sig_wisp_rift',[0,0],{});},p:[['v','spores',0,1]]},
 'thorn.1.a':{opts:{coords:{a:[0,0],v:[0,-1],z:[1,-1],w:[-1,0]},cards:['sig_thorn_snare'],prep(f){f.u('z').shield=1}},run(f,k,selected,negative){k.end();k.jab('v','a');k.move('z',negative?[2,-1]:[1,0])},p:[['z','shield',0,1]],auto:true},
 'brood.1.a':{opts:{coords:{a:[0,0],v:[0,-1],b:[1,-1],z:[-1,-1]},cards:['sig_brood_pool','cmd_dash'],prep(f){f.u('v').health=3}},run(f,k,selected){k.jab('a','v');k.jab('b','v');k.cast('a','cmd_dash',null,null,{path:[pt(1,0),pt(1,1)]});const intended={type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_brood_pool'),hex:pt(0,-1)};assert.throws(()=>E.apply(f.s,intended));k.cast('a','sig_brood_pool',selected?[0,-1]:[2,-1],selected?{}:null);k.end();k.move('z',[0,-1]);},p:[['z','spores',2,0]]},
 'vesper.3.a':{opts:{coords:{a:[0,0],v:[0,-1],b:[1,0],h:[0,1],z:[-1,-2],w:[0,2]},rosterN:['wisp'],cards:['sig_vesper_seed','cmd_shove']},run(f,k,selected){k.jab('a','v');k.end();k.move('v',[0,-2],[1,-2]);k.end();k.move('a',[-1,1],[-1,2]);const intended={type:'play',mode:'printed',actorId:f.aliases.a,cardId:f.card('sig_vesper_seed'),targetId:f.aliases.v};assert.throws(()=>E.apply(f.s,intended));k.cast('a','sig_vesper_seed',selected?'v':'w',selected?{}:null);},p:[['v','spores',3,1],['w','spores',0,2]]},
 'leech.2.b':{opts:{rosterN:['ram','spark','patch','coil'],coords:{a:[0,0],v:[0,-1],z:[1,-1]},cards:['cmd_bolt']},run(f,k){k.order();k.jab('a','v');k.cast('a','cmd_bolt','z');},p:[['a','health',5,4]]},
};
function commands(id,on,selected,negative=false){
 const {opts,run}=specs[id],f=game(id,{...opts,on}),cmds=[];
 const add=c=>{cmds.push(c);f.cmd(c);};
 const k={end:()=>add(end),jab:(a,t)=>add({type:'basic',action:'jab',actorId:f.aliases[a],targetId:f.aliases[t]||t}),move:(a,...ps)=>add({type:'basic',action:'step',actorId:f.aliases[a],path:ps.map(co)}),order:t=>{if(selected)add({type:'bloomOrder',actorId:f.aliases.a,choiceId:id,...t&&{targetId:f.aliases[t]||t}})},cast:(a,d,t,arg,raw={})=>{const cardId=f.card(d);add({type:'play',actorId:f.aliases[a],cardId,mode:'printed',...(Array.isArray(t)?{hex:co(t)}:t?{targetId:f.aliases[t]||t}:{}),...selected&&arg&&{bloomCrew:{id,...arg}},...raw})}};
 run(f,k,selected,negative);return cmds;
}
const cases=Object.entries(specs).map(([id,{opts,p,auto}])=>{
 const f=game(id,{...opts,on:false}),probes=p.map(([v,field])=>({pool:'units',id:f.aliases[v],field}));
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>game(id,{...opts,on}).s,positive:{commands:(_s,on)=>commands(id,on,on),probes,active,control},negative:{commands:(_s,on)=>commands(id,on,false,!!auto),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
