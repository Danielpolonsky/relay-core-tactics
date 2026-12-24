import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../../dist/engine.js';
const data=JSON.parse(fs.readFileSync(new URL('../../dist/content.json',import.meta.url)));E.configure(data);
const at=(q,r)=>({q,r}),S='S:',N='N:',normal=['pip','hazel','bramble','scout','oak'];
function fixture(id,additional=[],stats={},lineup=normal,enemy=null,enabled=true,commonCards=[]){
 const owner=id.split('.')[0],ds=E.completeDeck({characters:[owner,...lineup.filter(k=>k!==owner)].slice(0,4),commonCards}),dn=E.completeDeck({characters:enemy||['coil','ram','patch','volt'],commonCards:[]});
 if(!dn.characters.every(k=>E.CH[k]))throw Error('invalid opp');
 const train={stats,evolutions:enabled?[id,...additional]:[],level:15,hooks:Object.fromEntries((enabled?[id,...additional]:[]).map(v=>['brambleCrew.'+v,true]))},s=E.createMatch({objective:'assault',south:ds,north:dn,mapId:'atrium',deploymentMode:'paid',progression:{version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{[owner]:train},N:{}}}});
 const [u,h,z,y]=ds.characters.map(k=>s.units[S+k]),[t,g]=dn.characters.map(k=>s.units[N+k]);
 for(const [v,p] of [[u,at(0,1)],[h,at(1,-1)],[z,at(-1,0)],[y,at(-1,2)],[t,at(0,0)],[g,at(1,-2)]]){v.position=p;v.health=E.unitMaxHealth(v);v.deployments=1;}s.players.S.energy=6;s.players.N.energy=6;
 return {s,u,h,z,y,t,g,id,step:(p={})=>({type:'basic',action:'step',actorId:u.id,path:[at(1,0)],crewEvolution:{id,...p}}),jab:(p={})=>({type:'basic',action:'jab',actorId:u.id,targetId:t.id,crewEvolution:{id,...p}})};
}

export {E,fixture,at};
