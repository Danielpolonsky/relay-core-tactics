import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {bloomFactionBindings as B} from '../dist/progression/bloom-faction.js';
E.configure(C);const P=(q,r)=>({q,r}),A='S:mycel',F='S:wisp',G='S:leech',T='N:patch',V='N:zip';
const south=E.completeDeck({characters:['mycel','leech','wisp','vesper'],commonCards:['fac_seed','fac_exchange','cmd_shove']}),north=E.completeDeck({characters:['patch','zip','ram','spark']});
function f(id,enabled=true){const card=id.split('.')[0],k=B[id].hook.split('.')[2],s=E.createMatch({south,north,objective:'assault',mapId:'atrium',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{[card]:{level:15,stats:{},evolutions:enabled?[id]:[],hooks:enabled?{[B[id].hook]:{}}:{}}},N:{}}}});for(const [who,pos]of [[A,P(0,0)],[T,P(1,-1)],[V,P(0,-1)],[F,P(1,0)],[G,P(0,1)]])s.units[who].position=pos;
 s.units[F].health=2;s.units[G].health=2;s.units[G].spores=1;s.units[T].spores=k==='graft'?3:k==='tilt'?2:1;s.units[V].spores=1;if(k==='tilt')s.units[T].mark={sourceTeam:'S',expiresAfterSourceTurn:99};
 if(k==='host'||k==='toll')s.units[G].position=P(1,-2);
 const find=code=>Object.keys(s.cardInstances).find(i=>s.cardInstances[i].owner==='S'&&s.cardInstances[i].definitionId===code),ci=find(card),shove=find('cmd_shove'),p=s.players.S;for(const b of [ci,shove]){for(const z of ['hand','drawPile','discardPile'])p[z]=p[z].filter(x=>x!==b);p.hand.push(b);}p.energy=6;
 const base={type:'play',actorId:A,cardId:ci,targetId:card==='fac_seed'?T:F};const o={kind:k,...['graft','tilt'].includes(k)&&{peer:V},...card==='fac_exchange'&&{peer:G,host:T,n:1}};
 return{s,base,c:{...base,colonySpell:o},ci,shove,k};}
function go(s,c){const n=E.apply(s,c);E.invariants(n);assert.deepEqual(n,E.apply(JSON.parse(JSON.stringify(s)),c));return n;}
for(const[id,{hook}]of Object.entries(B))test(id+' '+hook+' changes a real paid cast with a conserved original budget',()=>{const {s,base,c,shove,k,ci}=f(id),r=go(s,c),plain=go(s,base);assert.equal(r.players.S.energy,plain.players.S.energy);assert.throws(()=>go(f(id,false).s,c));assert.throws(()=>go(s,{...c,evolutionOps:[{id:'fac_seed.1.a',amount:1,targetId:V}]}));assert.ok(E.legalActions(s,{cardId:ci,actorId:A}).some(x=>x.colonySpell?.kind===k));assert.throws(()=>go(r,c));const t=r.units[T],v=r.units[V],ff=r.units[F],g=r.units[G];
 if(k==='tag'){assert.equal(t.spores,2);assert.ok(t.mark);assert.equal(plain.units[T].spores,3);}
 if(k==='graft'){assert.equal(t.spores,2);assert.equal(v.spores,2);assert.equal(t.spores+v.spores,s.units[T].spores+s.units[V].spores);}
 if(k==='tilt'){assert.equal(t.spores,3);assert.equal(v.spores,2);assert.equal(t.mark,null);const q=structuredClone(s);q.units[T].mark=null;assert.throws(()=>go(q,c));}
 if(k==='incubate'){assert.equal(t.spores,2);const jab=go(r,{type:'basic',action:'jab',actorId:A,targetId:T});assert.equal(jab.units[T].spores,3);assert.equal(jab.units[T].seedPatient,undefined);const end=go(go(r,{type:'end'}),{type:'end'});assert.equal(end.units[T].seedPatient,undefined);}
 if(k==='bury'){assert.equal(t.spores,1);assert.ok(t.buriedSeed);const pushed=go(r,{type:'play',actorId:A,targetId:T,cardId:shove}),opp=go(pushed,{type:'end'}),back=go(opp,{type:'basic',actorId:T,action:'step',path:[P(1,-1)]});assert.deepEqual(pushed.seedFields[0].hex,P(1,-1));assert.equal(back.units[T].spores,3);assert.equal(back.seedFields.length,0);assert.equal(go(opp,{type:'end'}).seedFields.length,0);}
 if(k==='split'){assert.equal(ff.shield,1);assert.equal(g.shield,1);assert.equal(ff.health,3);assert.throws(()=>go(s,{...c,colonySpell:{...c.colonySpell,n:2}}));}
 if(k==='host'){assert.equal(ff.shield,0);assert.equal(g.shield,2);assert.equal(ff.health,3);}
 if(k==='twoPatients'){assert.equal(ff.shield,2);assert.equal(ff.health,2);assert.equal(g.health,3);}
 if(k==='cleanSpore'){assert.equal(ff.shield,2);assert.equal(g.spores,0);assert.equal(ff.health,2);}
 if(k==='toll'){assert.equal(ff.shield,1);assert.equal(g.spores,0);assert.equal(t.spores,1);assert.equal(ff.health,3);}
 if(k==='bank'){assert.equal(ff.shield,0);assert.equal(ff.sporeGuard.n,2);const op=go(r,{type:'end'});const hit=go(op,{type:'basic',actorId:T,targetId:F,action:'jab'});assert.equal(hit.units[F].sporeGuard,undefined);assert.ok(hit.events.some(e=>e.type==='shield'&&e.unitId===F&&e.amount===2));assert.equal(go(op,{type:'end'}).units[F].sporeGuard,undefined);}
});
