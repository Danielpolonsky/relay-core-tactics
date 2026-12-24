import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as E from '../dist/engine.js';import * as BL from '../dist/progression/bloom-crew.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const pt=(q,r)=>({q,r}),copy=structuredClone, end={type:'end'}, jab=(u,v)=>({type:'basic',action:'jab',actorId:u.id,targetId:v.id});
const use=(s,cmd)=>{const before=JSON.stringify(s),out=E.apply(s,cmd);assert.equal(JSON.stringify(s),before);assert.deepEqual(out,E.apply(JSON.parse(before),cmd));E.invariants(out);return out;};
function setup(id,enabled=true){
 const name=id.split('.')[0],roster=[...new Set([name,'brood','vesper','prism','oracle','wisp'])].slice(0,4),south=E.completeDeck({characters:roster,commonCards:['build_spore_organ']}),north=E.completeDeck({characters:['brood','prism','leech','maw']});
 const tr={version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{[name]:{level:15,stats:{},hooks:enabled?{['bespoke.'+id]:{}}:{},evolutions:enabled?[id]:[]}},N:{}}};
 let s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:tr});
 const a=s.units['S:'+name],b=s.units['S:'+roster[1]],h=s.units['S:'+roster[2]],v=s.units['N:maw'],z=s.units['N:prism'],w=s.units['N:brood'];
 for(const [x,q,r] of [[a,0,0],[b,0,1],[h,1,0],[v,0,-1],[z,1,-1],[w,-1,0]]){x.position=pt(q,r);x.health=E.unitMaxHealth(x);x.deployments=1;x.spores=0;}s.players.S.energy=6;
 return {s,a,b,h,v,z,w,id};
}
function organ(f,pos=pt(-1,1)){const b={...E.CH.spore_organ,id:'S:test-organ',characterId:'spore_organ',team:'S',position:pos,health:E.CH.spore_organ.maxHealth-1,readyAtOwnerTurn:0,shield:0,spores:0,deployments:1,kind:'organ',isBuilding:true};b.cardId=Object.keys(f.s.cardInstances).find(k=>f.s.cardInstances[k].definitionId==='build_spore_organ'&&f.s.cardInstances[k].owner==='S');for(const zone of ['hand','drawPile','discardPile'])f.s.players.S[zone]=f.s.players.S[zone].filter(k=>k!==b.cardId);f.s.buildings[b.id]=b;return b;}

export {setup,organ,E,pt,jab,end};
