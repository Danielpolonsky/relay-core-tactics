import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../../dist/engine.js';import C from '../../dist/content.json' with {type:'json'};import {empBindings as B} from '../../dist/progression/emp-orders.js';
E.configure(C);const deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['cmd_jam']}),P=(q,r)=>({q,r}),A='S:patch',H='S:ram',V='N:patch',W='N:zip',center=P(0,-1);
function start(ids){const s=E.createMatch({south:deck,north:deck,objective:'assault',mapId:'atrium',progression:{version:1,rulesId:'qa',kind:'solo',cap:15,teams:{S:{cmd_jam:{level:15,stats:{},hooks:Object.fromEntries(ids.map(id=>[B[id].hook,{}])),evolutions:ids}},N:{}}}});
 for(const [id,p] of [[A,P(0,0)],[H,P(1,0)],[V,P(1,-1)],[W,P(0,-2)]])s.units[id].position=p;
 for(const id of [H,V,W])s.units[id].shield=3;s.units[V].power=2;s.units[V].mark={sourceTeam:'S',expiresAfterSourceTurn:99};
 const card=Object.values(s.cardInstances).find(c=>c.definitionId==='cmd_jam'&&c.owner==='S').id||Object.keys(s.cardInstances).find(id=>s.cardInstances[id].definitionId==='cmd_jam'&&s.cardInstances[id].owner==='S');const p=s.players.S;for(const k of ['hand','discardPile','drawPile'])p[k]=p[k].filter(i=>i!==card);p.hand.push(card);p.energy=5;return{s,card};}
const opt={exclude:{skip:P(1,-1)},armor:{},ground:{unitId:V},delay:{},spotter:{unitId:H},cut:{unitId:V}};
const cast=({card},k,hex=center)=>({type:'play',actorId:A,cardId:card,hex,...(k?{empOrder:{kind:k,...opt[k]}}:{})});
function run(s,c){const n=E.apply(s,c);E.invariants(n);assert.deepEqual(E.apply(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(c))),n);return n;}
export {E,start,cast,B};