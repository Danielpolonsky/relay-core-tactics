// Five exact Patch crew branches; actual paid orders and material heal outcomes.
// Literal expectations use printed Lv1 numerical budget, isolating the branch.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
E.configure(C);
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const A='S:patch',R='S:ram',Z='S:zip',N='N:ram',P=(q,r)=>({q,r}),end={type:'end'};
const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['build_relay_pylon','cmd_dash']});
const hooks={'patch.1.a':'patch.fieldMedic','patch.2.a':'patch.menderTriageTarget','patch.2.b':'patch.reserveMenderOnMove','patch.3.a':'patch.longLead','patch.3.b':'patch.nightShift'};
function setup(id,on,{shield=false}={}){
 const t={level:15,stats:{},hooks:on?{[hooks[id]]:true}:{},evolutions:on?[id]:[]};
 const s=E.createMatch({objective:'assault',south:deck,north:deck,mapId:'atrium',firstTeam:'S',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{patch:t},N:{}}}});
 const u=s.units;
 u[A].position=P(-1,1);u[R].position=P(0,1);u[R].health=1;
 u[Z].position=P(-1,2);u[Z].health=3;
 if(id==='patch.1.a'||id==='patch.3.a'){u[A].position=P(-2,1);u[R].position=P(-1,1);u[Z].position=P(2,1);u[Z].health=1;}
 if(id==='patch.2.b'){u[A].position=P(-1,0);u[Z].position=P(-1,2);}
 if(id==='patch.3.b'){u[R].health=7;u[R].shield=shield?3:0;u[N].position=P(1,1);}
 const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='sig_patch_up');
 for(const k of ['drawPile','discardPile','hand'])s.players.S[k]=s.players.S[k].filter(v=>v!==cardId);s.players.S.hand.push(cardId);s.players.S.energy=5;
 E.invariants(s);return {s,cardId};
}
const probes=(...a)=>a.map(([id,field])=>({pool:'units',id,field}));
function spec(id,control,variant,positive,negative,{negCreate}={}){
 return {id,create:on=>setup(id,on).s,positive:{commands:(s,on)=>on?variant(s):control(s),probes:positive[0],active:positive[1],control:positive[2]},negative:{commands:(s,on)=>negative[0](s,on),probes:negative[1],active:negative[2],control:negative[2]}};
}
const heal=(s,targetId,origin)=>({type:'play',actorId:A,cardId:setup('patch.1.a',false).cardId,targetId,...(origin?{medicalOriginId:origin}:{})});
const cases=[];
for(const id of ['patch.1.a','patch.3.a']){
 const castStock=s=>{if(!s.units[A].training?.evolutions?.length){const after=E.apply(E.apply(s,end),end);assert.throws(()=>E.apply(after,heal(s,Z)));}return [end,end,heal(s,R)]},castAlt=s=>{
  const after=E.apply(E.apply(s,end),end);assert.ok(E.los(after,after.units[R].position,after.units[Z].position));
  return [end,end,heal(s,Z,R)];
 };
 const p=id==='patch.3.a'?probes([Z,'health'],[R,'health'],[A,'menderSocket']):probes([Z,'health'],[R,'health']);
 const active=id==='patch.3.a'?[3,2,{patient:Z,turn:3,depth:1}]:[3,2],base=id==='patch.3.a'?[1,4,null]:[1,4];
 cases.push(spec(id,castStock,castAlt,[p,active,base],[castStock,probes([R,'health'],[Z,'health']),[4,1]]));
}
const nom={type:'nominateMender',actorId:A,targetId:Z},move={type:'basic',action:'step',actorId:A,path:[P(-1,1)]};
cases.push(spec('patch.2.a',()=>[end,end],s=>{assert.ok(E.legalActions(s,{mode:'nominateMender'}).some(x=>x.targetId===Z));return [nom,end,end]},[probes([R,'health'],[Z,'health']),[1,4],[2,3]],[()=>[end,end],probes([R,'health'],[Z,'health']),[2,3]]));
cases.push(spec('patch.2.b',()=>[move,end,end],s=>{assert.ok(E.legalActions(s,{mode:'step',actorId:A}).some(x=>x.menderPatientId===Z&&JSON.stringify(x.path)===JSON.stringify(move.path)));return [{...move,menderPatientId:Z},end,end]},[probes([R,'health'],[Z,'health']),[1,4],[2,3]],[()=>[move,end,end],probes([R,'health'],[Z,'health']),[2,3]]));
const jab={type:'basic',action:'jab',actorId:N,targetId:R},bank={type:'end',bankMender:true};
cases.push(spec('patch.3.b',()=>[end,jab],()=>[bank,jab],[probes([R,'health']),[5],[4]],[()=>[end,jab],probes([R,'health']),[4]]));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
