import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import C from '../dist/content.json' with {type:'json'};import {circuitSupportBindings as B} from '../dist/progression/circuit-support.js';
E.configure(C);const P=(q,r)=>({q,r}),A='S:patch',T='S:spark',V='S:zip',J='S:volt',N='N:patch',M='N:ram',south=E.completeDeck({characters:['patch','spark','zip','volt'],commonCards:['fac_overcharge','fac_grid','fac_reboot']}),north=E.completeDeck({characters:['patch','zip','spark','ram']});
const go=(s,c)=>{const n=E.apply(s,c);E.invariants(n);assert.deepEqual(n,E.apply(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(c))));return n;},jab=(u,v)=>({type:'basic',action:'jab',actorId:u,targetId:v}),step=(u,...path)=>({type:'basic',action:'step',actorId:u,path}),end={type:'end'};
function fixture(id,on=true){const cd=id.split('.')[0],k=B[id].hook.split('.')[2],tr={level:15,stats:{},evolutions:on?[id]:[],hooks:on?{[B[id].hook]:{}}:{}};
 let s=E.createMatch({south,north,objective:'assault',mapId:'atrium',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{[cd]:tr},N:{}}}});for(const [i,p]of[[A,P(0,0)],[T,P(1,0)],[V,P(1,-1)],[J,P(-1,1)],[N,P(2,-1)],[M,P(0,1)]])s.units[i].position=p;
 const card=Object.keys(s.cardInstances).find(i=>s.cardInstances[i].owner==='S'&&s.cardInstances[i].definitionId===cd);for(const z of ['drawPile','hand','discardPile'])s.players.S[z]=s.players.S[z].filter(x=>x!==card);s.players.S.hand.push(card);s.players.S.energy=6;
 const primary=cd==='fac_grid'?A:T;const o={kind:k,unit:T,peer:V,action:'jab',n:1,dir:P(1,0),status:'spores'},base={type:'play',actorId:A,cardId:card,...cd!=='fac_grid'&&{targetId:primary}};
 if(k==='moveOld'){s.units[T].power=1;s.units[V].health--;}
 if(k==='overflow'){s.units[T].shield=3;s.units[J].position=P(1,1);s.units[V].position=P(1,2);}
 if(k==='shunt'){s.units[T].shield=3;s.units[V].mark={sourceTeam:'N',expiresAfterSourceTurn:4};s.units[V].health--;}
 if(cd==='fac_reboot'){s.units[T].spores=1;
 if(k==='step')s=go(s,step(T,P(1,1)));
 if(k==='passShield'){s.units[A].shield=1;s=go(s,jab(T,N));}
 if(k==='relay')s=go(s,jab(V,N));
 if(k==='last'){s.units[N].position=P(2,-2);s=E.apply(s,step(T,P(2,-1)),{record:false});s=E.apply(s,jab(T,N),{record:false});}
 if(k==='matchCleanse')s.units[V].spores=2;}
 if(k==='pierce')s.units[N].shield=2;
 return{s,cd,k,card,o,cmd:{...base,circuitSupport:o},base};}
for(const [id]of Object.entries(B))test(id+' actual field transfer, budget and paid command; locked control and deterministic replay',()=>{const {s,cd,k,card,cmd,base}=fixture(id),r=go(s,cmd),p=go(s,base),t=r.units[T],v=r.units[V],a=r.units[A];assert.equal(r.players.S.energy,p.players.S.energy);assert.equal(r.players.S.hand.length,p.players.S.hand.length);assert.throws(()=>go(fixture(id,false).s,cmd));assert.ok(E.legalActions(s,{actorId:A,cardId:card}).some(x=>x.circuitSupport?.kind===k),id+' has a selectable legal program');
 if(k==='transfer'){assert.ok(t.handoffPower);const m=go(r,step(T,P(1,1)));assert.equal(m.units[T].power,0);assert.equal(m.units[V].power,1);assert.equal(m.units[T].handoffPower,undefined);}
 if(k==='shieldPeer'){assert.equal(t.power||0,0);assert.equal(v.shield,s.units[V].shield+1);}
 if(k==='counter'){assert.equal(t.power||0,0);assert.ok(t.counterCharge);const n=go(r,end),attack=go(n,jab(N,T));assert.equal(attack.units[N].health,n.units[N].health-2);assert.equal(attack.units[T].counterCharge,undefined);assert.equal(attack.events.filter(e=>e.type==='counterfire').length,1);assert.equal(go(n,end).units[T].counterCharge,undefined);assert.throws(()=>go(s,{...cmd,targetId:V}));}
 if(k==='moveOld'){assert.equal(t.power,0);assert.equal(v.power,1);assert.equal(s.units[T].power,1);}
 if(k==='settle'){assert.equal(t.power,1);assert.equal(go(r,end).units[T].shield,t.shield+1);const j=go(r,jab(T,N));assert.equal(j.units[T].settlePower,undefined);assert.equal(go(j,end).units[T].shield,t.shield);}
 if(k==='pierce'){assert.ok(t.pierceCharge);const j=go(r,jab(T,N));assert.equal(j.units[N].health,s.units[N].health-1);assert.equal(j.units[T].pierceCharge,undefined);assert.ok(j.units[N].shield>0);}
 if(k==='row'){assert.equal(a.shield,2);assert.equal(t.shield,2);assert.equal(v.shield,0);}
 if(k==='split'){assert.equal(t.shield+v.shield,2);assert.equal(a.shield,0);assert.throws(()=>go(s,{...cmd,circuitSupport:{...cmd.circuitSupport,n:0}}));}
 if(k==='reserve'){assert.equal(t.shield,0);assert.ok(t.gridGuard);assert.equal(a.shield,2);const n=go(r,end),j=go(n,jab(N,T));assert.equal(j.units[T].health,t.health);assert.equal(j.units[T].gridGuard,undefined);}
 if(k==='overflow'){assert.equal(t.shield,3);assert.equal(v.shield,1);assert.equal(p.units[V].shield,0);}
 if(k==='shunt'){assert.equal(t.shield,3);assert.equal(v.mark,null);assert.ok(p.units[V].mark);}
 if(k==='step'){assert.equal(t.spores,0);assert.equal(t.basicMoveTurn,null);assert.equal(t.extraMoveReadiedTurn,r.globalTurn);}
 if(k==='passShield'){assert.equal(t.spores,1);assert.equal(a.shield,0);assert.equal(t.shield,1);assert.equal(t.basicJabTurn,null);}
 if(k==='relay'){assert.equal(t.spores,0);assert.equal(v.basicJabTurn,null);assert.equal(v.extraJabReadiedTurn,r.globalTurn);}
 if(k==='last'){assert.equal(t.spores,0);assert.equal(t.basicMoveTurn,r.globalTurn);assert.equal(t.basicJabTurn,null);assert.equal(t.extraJabReadiedTurn,r.globalTurn);assert.equal(s.history.filter(x=>x.type==='basic').length,0);}
 if(k==='bank'){assert.equal(t.spores,0);assert.ok(t.resetBank);const j=go(r,jab(T,N));assert.equal(j.units[T].resetBank,undefined);assert.equal(j.units[T].basicJabTurn,null);const twice=go(j,jab(T,N));assert.equal(twice.units[T].basicJabTurn,r.globalTurn);assert.throws(()=>go(twice,jab(T,N)));}
 if(k==='matchCleanse'){assert.equal(t.spores,0);assert.equal(v.spores,0);assert.ok(p.units[V].spores);}
});
import {layouts as canonicalLayouts} from './progression-circuit-support-layout.mjs';import {CHOICE_BINDINGS} from '../dist/progression/implemented.js';
const layouts=canonicalLayouts.map(r=>({...r,milestones:r.milestones.map(m=>({...m,choices:m.choices.map(e=>({...e,...CHOICE_BINDINGS[e.id]}))}))}));
import {compileStagingCatalog} from '../dist/progression/release.js';import {STAGING_RULES} from '../dist/progression/tuning.js';import {composeMatch} from '../dist/progression/match.js';
const accepted=layouts.flatMap(r=>r.milestones.flatMap(m=>m.choices.map(x=>x.id))),cat=compileStagingCatalog({rows:layouts,content:C,rules:STAGING_RULES,rarities:Object.fromEntries(layouts.map(x=>[x.id,x.rarity])),acceptedChoices:accepted});
for(const row of layouts)test(row.id+' all 8 builds at 15 arena caps and equalized selections, with canonical growing numbers',()=>{for(let bits=0;bits<8;bits++)for(let cap=1;cap<=15;cap++){const picks=row.milestones.map((m,i)=>m.choices[(bits>>i)&1].id),allowed=picks.filter((_,i)=>row.milestones[i].level<=cap),sel={level:15,copies:0,unlockedEvolutions:picks},opts={south:E.completeDeck({characters:row.faction==='squirrels'?['scout','flint','oak','pip']:['patch','spark','zip','volt'],commonCards:[row.id]}),north,profiles:{S:{items:{[row.id]:sel}},N:{items:{}}},allOwned:true},snap=composeMatch(cat,{...opts,kind:'ranked',arenaId:'test',arenaCaps:{test:cap}}).teams.S[row.id],eq=composeMatch(cat,{...opts,kind:'friend-equalized',equalLevel:cap,branchSelections:{S:{[row.id]:Object.fromEntries(row.milestones.filter(m=>m.level<=cap).map((m,i)=>[m.id,picks[i]]))}}}).teams.S[row.id];assert.deepEqual(snap?.evolutions??[],allowed);assert.deepEqual(eq?.evolutions??[],allowed);for(const g of row.grows)assert.equal(snap?.stats?.[g.path]??g.values[0],g.values[cap-1]);}});
