import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as E from '../dist/engine.js';import {CONDITIONAL_TAGS} from '../dist/progression/numbers.js';
const content=structuredClone(legacyFixture);E.configure(content);
const P=(q,r)=>({q,r}),org=P(0,0),north=P(0,-1),se=P(0,1),left=P(-1,0);
const form=(id,gate,enabled,trigger)=>{
 const cd=E.CA[id],isG=id==='matriarch',owner=content.characters.find(x=>(x.signatureCardIds||[]).includes(id))?.id;
 const faction=owner?E.CH[owner].faction:cd?.faction||E.CH[id]?.faction||'robots',choices=content.characters.filter(c=>c.faction===faction).map(u=>u.id);
 const actor=owner||choices[0],ids=[actor,...choices.filter(x=>x!==actor)].slice(0,4),deck=E.completeDeck({characters:ids,commonCards:cd?.kind==='common'?[id]:[]});
 const tr={version:1,rulesId:'scope-test',kind:'solo',cap:15,teams:{S:{[id]:{level:15,stats:enabled?{['progression.'+gate]:1}:{},hooks:{},evolutions:[]}},N:{}}};
 const m=E.createMatch({south:deck,progression:tr,objective:'assault'}),a=m.units['S:'+(isG?id:actor)],v=m.units['S:'+ids[1]],w=m.units['S:'+ids[2]],r=E.alive(m,'N').find(x=>!x.isGeneral),r2=E.alive(m,'N').find(x=>!x.isGeneral&&x!==r);
 if(!isG)a.position=org;v.position=se;w.position=P(-1,1);r.position=north;r2.position=P(1,-1);if(isG)r.position=E.cells(m).find(p=>E.dist(p,a.position)===1&&E.free(m,p));
 const ci=Object.keys(m.cardInstances).find(k=>m.cardInstances[k].owner==='S'&&m.cardInstances[k].definitionId===id);
 if(ci){for(const pile of ['drawPile','hand','discardPile'])m.players.S[pile]=m.players.S[pile].filter(k=>k!==ci);m.players.S.hand.push(ci);}
 m.players.S.energy=6;const cmd=isG?{type:'general',actorId:a.id,targetId:r.id}:{type:'play',actorId:a.id,cardId:ci};
 let observed=a.id,dir=1;
 switch(gate){
 case 'guardOnIsolatedMark':cmd.targetIds=trigger?[r.id]:[r.id,r2.id];break;
 case 'guardOnAllyCross':cmd.path=trigger?[se,P(0,2)]:[left];break;
 case 'guardOnShortMove':if(trigger)cmd.path=[left];else if(id==='cmd_dash')cmd.path=[left,P(-2,1),P(-3,2)];else{cmd.path=[left,P(-2,1),P(-3,2)];}break;
 case 'guardOnSuccessfulPush':cmd.targetId=r.id;if(!trigger)a.shield=3;break;
 case 'shieldOnAllySwap':cmd.targetId=v.id;v.shield=trigger?1:3;if(!trigger)a.shield=3;break;
 case 'guardOnCompletedSwap':if(id==='sig_maple_trade'){cmd.targetId=r.id;if(!trigger)a.shield=3;}else{cmd.targetId=v.id;observed=v.id;if(trigger)v.health--;}break;
 case 'stripOnMarkedTarget':cmd.targetId=r.id;r.shield=2;if(trigger)r.mark={sourceTeam:'S',expiresAfterSourceTurn:9};observed=r.id;dir=-1;break;
 case 'guardOnVent':if(!trigger)r2.position=P(1,-2);break;
 case 'shieldOnCleanse':cmd.targetId=v.id;observed=v.id;if(trigger)v.mark={sourceTeam:'N',expiresAfterSourceTurn:9};break;
 case 'stripOnRoot':cmd.targetId=r.id;r.shield=2;r.spores=1;if(!trigger)r.root={untilOwnerTurn:7};observed=r.id;dir=-1;break;
 case 'guardOnDoubleRefresh':cmd.targetId=v.id;v.basicMoveTurn=m.globalTurn;if(trigger)v.basicJabTurn=m.globalTurn;observed=v.id;break;
 case 'guardOnActualThaw':if(id==='sig_drift_froststep'){cmd.hex=left;if(trigger)a.chill=1;}else{cmd.targetId=v.id;observed=v.id;if(trigger)v.chill=1;}break;
 case 'stripOnSaturatedSpore':cmd.targetId=r.id;r.spores=trigger?3:2;r.shield=2;observed=r.id;dir=-1;break;
 case 'stripShieldOnCold':{r.shield=2;r2.shield=2;if(trigger){r.chill=1;r2.chill=1;}const t=cd.effect.target;if(t==='enemy')cmd.targetId=r.id;if(t==='hex')cmd.hex=left;if(t==='path')cmd.path=[left];if(trigger)cmd.coldStripTargetId=r.id;observed=r.id;dir=-1;break;}
 }
 E.invariants(m);const result=E.apply(m,cmd);E.invariants(result);assert.deepEqual(result,E.apply(JSON.parse(JSON.stringify(m)),cmd));return {result,quantity:result.units[observed].shield,dir};
};
for(const [gate,ids] of Object.entries(CONDITIONAL_TAGS))for(const id of ids)test(id+': '+gate+' uses its actual paid action, never a global buff',()=>{
 for(const trigger of [true,false]){const on=form(id,gate,true,trigger),off=form(id,gate,false,trigger);assert.equal(on.quantity-off.quantity,trigger?on.dir:0,gate+' '+trigger);
  if(gate==='stripShieldOnCold')assert.equal(Object.values(on.result.units).reduce((n,u)=>n+u.shield,0)-Object.values(off.result.units).reduce((n,u)=>n+u.shield,0),trigger?-1:0);}
});
