import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../../dist/engine.js';import C from '../../dist/content.json' with {type:'json'};import {circuitSupportBindings as B} from '../../dist/progression/circuit-support.js';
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
export {E,fixture};
