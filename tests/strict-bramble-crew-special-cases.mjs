import fs from 'node:fs';import assert from 'node:assert/strict';
import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const end={type:'end'},jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id}),step=(u,...path)=>({type:'basic',actorId:u.id,action:'step',path});
function cast(s,a,def,t){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);for(const k of ['hand','drawPile','discardPile'])s.players[a.team][k]=s.players[a.team][k].filter(v=>v!==i);s.players[a.team].hand.push(i);return {type:'play',actorId:a.id,cardId:i,targetId:t.id};}
function prepare(id,on){
 const roster=id==='bramble.2.b'?['scout','dart','flint']:id==='scout.3.b'?['pip','dart','flint']:undefined,enemy=id==='bramble.1.a'?['spark','ram','patch','volt']:null,f=fixture(id,[],{},roster,enemy,on),{s,u,h,z,y,t,g}=f;let active,plain,follow,preActive,prePlain,alternate,target;
 if(['flint.1.b','scout.2.a'].includes(id)){h.position=at(1,0);z.position=at(-1,1);if(id==='scout.2.a')u.bramble={lookout:{id:h.id,until:s.globalTurn}};const c=f.jab({helperId:h.id,targetId:z.id,hex:at(1,1)}),stock={...c};delete stock.crewEvolution;active=[c];plain=[stock];follow=jab(h,t);}
 if(id==='tuck.2.a'){t.health=1;t.shield=1;h.health=1;y.position=at(-2,2);u.power=2;const c=f.jab({}),stock={...c};delete stock.crewEvolution;const follow=[end,end,step(u,at(0,1)),step(h,at(0,0))];active=[c,...follow];plain=[stock,...follow];}
 if(id==='bramble.1.a'){h.position=at(1,0);z.position=at(-1,1);const follow=[jab(t,u),end,jab(h,t)];active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id,targetId:h.id}}]},...follow];plain=[end,...follow];}
 if(id==='bramble.3.a'){h.position=at(1,0);z.position=at(-1,1);const stock=cast(s,u,E.CH[u.characterId].signatureCardIds[0],h),follow=[end,jab(t,h)];active=[{...stock,crewEvolution:{id,targetId:h.id}},...follow];plain=[stock,...follow];}
 if(id==='bramble.2.b'){u.position=at(-1,-1);h.position=at(-2,-1);z.position=at(1,0);y.position=at(0,1);t.position=at(-2,1);g.position=at(-1,-2);preActive=prePlain=[end,jab(g,u),end];target={...jab(h,t),brambleSight:u.id};alternate=jab(h,g);}
 if(id==='scout.1.a'){u.position=at(-2,-1);h.position=at(-1,-1);t.position=at(-1,-2);g.position=at(-2,1);z.position=at(1,0);y.position=at(0,1);const first=f.jab({helperId:h.id}),stock={...first};delete stock.crewEvolution;const c=cast(s,u,'sig_scout_signal',g);preActive=[first];prePlain=[stock];target={...c,crewEvolution:{id}};alternate={...c,targetId:t.id};}
 if(id==='scout.3.b'){u.position=at(-1,-3);h.position=at(0,-3);z.position=at(-2,-1);y.position=at(1,1);t.position=at(-1,-2);g.position=at(-2,1);const first=f.jab({helperId:h.id}),stock={...first};delete stock.crewEvolution;const c=cast(s,u,'sig_scout_signal',t);preActive=[first,{...c,crewEvolution:{id,targetId:z.id}}];prePlain=[stock,c];target=jab(z,g);alternate=jab(z,t);}
 if(target){const st=prePlain.reduce((s,c)=>E.apply(s,c),s),raw={...target};delete raw.brambleSight;delete raw.crewEvolution;
 // Bramble 2b's passive peg is automatically earned when equipped; without opting into it
 // ordinary raw Jab still rejects. Scout alternatives require actual prior selected order.
 assert.throws(()=>E.apply(st,raw));if(!on)assert.throws(()=>E.apply(st,target));active=[...preActive,target];plain=[...prePlain,alternate];}
 return {...f,active,plain,follow};
}
const specs={
 'flint.1.b':[['t','health',6,5]],
 'scout.2.a':[['t','health',6,5]],
 'tuck.2.a':[['h','shield',2,1]],
 'bramble.1.a':[['h','health',3,2]],
 'bramble.3.a':[['h','shield',1,0]],
 'bramble.2.b':[['t','health',6,7],['g','health',7,5]],
 'scout.1.a':[['g','mark',{sourceTeam:'S',expiresAfterSourceTurn:2},null],['t','mark',null,{sourceTeam:'S',expiresAfterSourceTurn:2}]],
 'scout.3.b':[['g','health',6,7],['t','health',5,4]],
};
const cases=Object.entries(specs).map(([id,p])=>{
 const f=prepare(id,false),probes=p.map(([v,field])=>({pool:'units',id:f[v].id,field}));
 const commands=(on,selected)=>{const f=prepare(id,on),cmds=selected&&on?f.active:f.plain;if(selected&&on&&f.follow){
 const stock=prepare(id,false),a=cmds.reduce((s,c)=>E.apply(s,c),f.s),b=stock.plain.reduce((s,c)=>E.apply(s,c),stock.s),x=E.apply(a,f.follow),y=E.apply(b,stock.follow);
 // The helper's actual paid hit delivers one previously banked damage point. Final enemy
 // health equals ordinary total, while positive probe after the first Jab proves defer timing.
 assert.equal(a.units[f.t.id].health-x.units[f.t.id].health,b.units[f.t.id].health-y.units[f.t.id].health+1);E.invariants(x);assert.deepEqual(x,E.apply(JSON.parse(JSON.stringify(a)),f.follow));
 }
 return cmds;};
 const active=p.map(x=>x[2]),control=p.map(x=>x[3]);return {id,create:on=>prepare(id,on).s,positive:{commands:(_s,on)=>commands(on,true),probes,active,control},negative:{commands:(_s,on)=>commands(on,false),probes,active:control,control}};
});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
