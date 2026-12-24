import fs from 'node:fs';import assert from 'node:assert/strict';import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url))),end={type:'end'},step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path}),jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id});
function take(s,a,id){const card=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===id);assert(card,id);for(const z of ['hand','drawPile','discardPile'])s.players[a.team][z]=s.players[a.team][z].filter(x=>x!==card);s.players[a.team].hand.push(card);return card;}
function cast(s,a,id,t){return {type:'play',mode:'printed',actorId:a.id,cardId:take(s,a,id),...t&&{targetId:t.id}};}
function go(s,c){let text=JSON.stringify(s),r=E.apply(s,c);assert.deepEqual(r,E.apply(JSON.parse(text),c));assert.equal(JSON.stringify(s),text);E.invariants(r);return r;}
function setup(id,on){
 const lineup=id==='kingnut.2.b'?['pip','scout','bramble']:id==='kingnut.3.b'?['pip','scout','bramble']:id==='maple.3.a'?['pip','scout','bramble']:id==='nib.3.b'?['pip','scout','bramble']:id==='oak.3.a'?['pip','scout','bramble']:['pip','scout','bramble'];
 let f=fixture(id,[],{},lineup,null,on),{s,u,h,z,y,t,g}=f;let seq=[],ordinary=[];const use=(c,extra={})=>({...c,crewEvolution:{id,...extra}});
 if(id==='kingnut.2.b'){
   // Scout's normal range 2, crate at (-2,0) obstructs shot to RAM.
   u.position=at(-1,-1);h.position=at(0,0);z.position=at(-2,-1);y.position=at(1,0);t.position=at(-1,0);t.health=1;g.position=at(-2,1);
   let initial=jab(u,t),follow=jab(z,g),stock=jab(z,u); // stock replaced below with second legal enemy or a paid movement
   assert(!E.los(s,z.position,g.position));assert(E.dist(z.position,g.position)<=E.CH[z.characterId].jabRange);assert(E.los(s,t.position,g.position));
   seq=[use(initial,{targetId:z.id}),follow];ordinary=[initial,step(z,at(-1,-2))];
   f.rejectAfter={prefix:[initial],cmd:follow};
 }else if(id==='kingnut.3.b'){
   u.position=at(0,2);h.position=at(1,0);z.position=at(-1,2);y.position=at(-2,2);t.position=at(1,-1);
   const paid=jab(h,t),order=cast(s,u,'sig_kingnut_decree',h),move=step(z,at(0,1));
   seq=[paid,order,{...move,bramblePass:{from:h.id,to:z.id}}];ordinary=[paid,order,move];
 }else if(id==='maple.3.a'){
   u.position=at(0,0);h.position=at(0,-1);z.position=at(1,0);y.position=at(-1,2);t.position=at(1,-1);g.position=at(2,-2);
   const trade=cast(s,u,'sig_maple_trade',t),shove=cast(s,u,'cmd_shove',t),move=step(u,at(0,-1),at(0,0));
   seq=[use(trade),shove,move];ordinary=[trade,shove,step(u,at(2,-1))];f.rejectAfter={prefix:[trade,shove],cmd:move};
 }else if(id==='nib.3.b'){
   h.position=at(1,0);z.position=at(-1,1);g.position=at(-1,-1);const initial=jab(u,t),follow=jab(z,g);
   seq=[use(initial,{helperId:h.id,targetId:z.id}),follow];ordinary=[initial,follow];
 }else if(id==='oak.3.a'){
   h.position=at(1,0);z.position=at(-1,1);t.position=at(1,-1);g.position=at(2,-2);
   const shelter=cast(s,u,'sig_oak_shelter'),hit=jab(t,h);
   seq=[use(shelter,{targetId:h.id}),end,hit];ordinary=[shelter,end,hit];
 }else if(id==='scrapper.1.a'){
   h.position=at(1,0);z.position=at(-1,1);const initial=jab(u,t),follow=jab(h,t);
   seq=[use(initial,{helperId:h.id}),follow];ordinary=[initial,follow];
 }
 return {...f,seq,ordinary};
}
const specs={
 'kingnut.2.b':[['t','health',0,0],['g','health',6,7],['z','position',at(-2,-1),at(-1,-2)]],
 'kingnut.3.b':[['h','power',0,1],['z','power',1,null],['z','position',at(0,1),at(0,1)]],
 'maple.3.a':[['u','position',at(0,0),at(2,-1)]],
 'nib.3.b':[['t','health',6,5],['g','health',5,6]],
 'oak.3.a':[['h','shield',1,0]],
 'scrapper.1.a':[['t','health',2,3]]
};
function commands(id,on,yes){let f=setup(id,on);if(!(on&&yes)&&f.rejectAfter){let r=f.s;for(const c of f.rejectAfter.prefix)r=go(r,c);assert.throws(()=>E.apply(r,f.rejectAfter.cmd));}return on&&yes?f.seq:f.ordinary;}
const cases=Object.entries(specs).map(([id,p])=>{const f=setup(id,false);return {id,create:on=>setup(id,on).s,
positive:{commands:(_s,on)=>commands(id,on,true),probes:p.map(([k,field])=>({pool:'units',id:f[k].id,field})),active:p.map(v=>v[2]),control:p.map(v=>v[3])},
negative:{commands:(_s,on)=>commands(id,on,false),probes:p.map(([k,field])=>({pool:'units',id:f[k].id,field})),active:p.map(v=>v[3]),control:p.map(v=>v[3])}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
