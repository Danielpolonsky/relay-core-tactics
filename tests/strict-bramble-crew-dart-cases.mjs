import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const end={type:'end'},jab=(a,t)=>({type:'basic',actorId:a.id,action:'jab',targetId:t.id}),step=(a,...path)=>({type:'basic',actorId:a.id,action:'step',path});
function prepare(id,on){
 const long=['dart.2.b','dart.3.a'].includes(id),f=fixture(id,[],{},long?['willow','scout','bramble']:undefined,null,on),{s,u,h,z,y,t,g}=f;
 let active,plain;
 if(!long){h.position=at(0,-1);t.position=at(0,0);z.position=at(-2,1);t.shield=1;let c={...f.step({targetId:h.id}),path:[at(1,0),at(1,-1)]},stock={...c};delete stock.crewEvolution;
 const follow=id==='dart.3.b'?[end,jab(t,u)]:[jab(id==='dart.2.a'?h:u,t)];active=[c,...follow];plain=[stock,...follow];
 }else{
 let route,returnHex;if(id==='dart.2.b'){u.position=at(-1,-2);h.position=at(0,-1);z.position=at(0,1);y.position=at(1,1);t.position=at(-2,1);g.position=at(-3,0);route=[at(-2,-1),at(-1,-1)];returnHex=at(-2,-1);}
 else {h.position=at(0,1);u.position=at(-1,1);z.position=at(1,-1);y.position=at(-1,2);t.position=at(0,-1);t.shield=3;route=[at(0,0),at(1,0)];returnHex=at(0,0);}
 const stock=step(u,...route),c={...stock,crewEvolution:{id,targetId:z.id}},cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='sig_willow_trail');
 for(const k of ['hand','drawPile','discardPile'])s.players.S[k]=s.players.S[k].filter(x=>x!==cardId);s.players.S.hand.push(cardId);
 const refresh={type:'play',actorId:h.id,cardId,targetId:u.id},retreat=step(u,returnHex),shooter=id==='dart.3.a'?z:u,hit=jab(shooter,t);
 const follow=[refresh,retreat];
 if(id==='dart.2.b'){const stockState=[stock,...follow].reduce((s,c)=>E.apply(s,c),s);assert.throws(()=>E.apply(stockState,hit));if(on){const n=[c,...follow].reduce((s,c)=>E.apply(s,c),s);assert.ok(E.legalActions(n,{mode:'jab',actorId:u.id}).some(x=>x.targetId===t.id));}}
 active=[c,...follow,hit];plain=[stock,...follow,id==='dart.2.b'?jab(u,g):hit];
 }
 return {...f,active,plain};
}
const specs={
 'dart.1.a':[['u','position',at(1,0),at(1,-1)],['t','health',7,6],['t','shield',0,1]],
 'dart.1.b':[['t','health',7,6],['t','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null]],
 'dart.2.a':[['t','health',6,7],['t','shield',1,0]],
 'dart.2.b':[['t','health',6,7],['g','health',7,6]],
 'dart.3.a':[['t','health',6,7],['t','shield',2,1]],
 'dart.3.b':[['u','position',at(1,0),at(1,-1)]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on);return selected&&on?f.active:f.plain};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);
 return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
