import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as E from '../dist/engine.js';import {PASSIVE_SPEC} from '../dist/progression/passive-bindings.js';
const c=structuredClone(legacyFixture);E.configure(c);const P=(q,r)=>({q,r});
function setup(id){
 const o=PASSIVE_SPEC[id],who=id.split('.')[0],f=E.CH[who].faction,list=c.characters.filter(x=>x.faction===f&&x.id!==who).map(x=>x.id),nm=who==='snowcap'?'sig_snowcap_cocoa':who==='meltwick'?'sig_meltwick_trail':'cmd_guard',d=E.completeDeck({characters:[who,...list.slice(0,3)],commonCards:['cmd_guard',...(E.CA[nm].kind==='common'&&nm!=='cmd_guard'?[nm]:[])]});
 const p={version:1,rulesId:'passive-qa',kind:'solo',cap:15,teams:{S:{[who]:{level:15,evolutions:[id],stats:o.sourcePassive==='icebreaker'?{'passive.bonusDamage':2}:{},hooks:{'crew.passiveTrade':[{id,...o}]}}},N:{}}};
 const s=E.createMatch({objective:'assault',south:d,progression:p}),u=s.units['S:'+who],v=s.units['S:'+d.characters[1]],w=s.units['S:'+d.characters[2]],e=E.alive(s,'N').find(x=>!x.isGeneral&&E.CH[x.characterId].passive?.type!=='armor');
 u.position=P(0,0);v.position=P(0,1);w.position=P(-1,2);e.position=P(0,-1);const mark=(x,team='N')=>{x.mark={sourceTeam:team,expiresAfterSourceTurn:99};};
 const idInHand=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].definitionId===nm&&s.cardInstances[k].owner==='S');for(const k of ['hand','drawPile','discardPile'])s.players.S[k]=s.players.S[k].filter(x=>x!==idInHand);s.players.S.hand.push(idInHand);s.players.S.energy=5;
 let ops=[],rec;const end={type:'end'},enemyJab={type:'basic',action:'jab',actorId:e.id,targetId:u.id},jab={type:'basic',action:'jab',actorId:u.id,targetId:e.id},cast={type:'play',actorId:u.id,cardId:idInHand};
 switch(o.sourcePassive){case 'shieldShare':mark(v);ops=[cast];if(o.operation==='transferGrantedShield')rec=w.id;break;
 case 'shieldStart':u.spores=1;ops=[end,end];break;case 'runnerShield':mark(u);ops=[{type:'basic',action:'step',actorId:u.id,path:[P(-1,0)]}];break;
 case 'counterfire':ops=[end,enemyJab];if(who==='spark'){if(o.operation==='removeMark'){mark(u);u.shield=3;}else e.shield=2;}break;
 case 'icebreaker':e.chill=1;e.shield=3;ops=[jab];break;case 'frostMender':v.health=Math.max(1,v.health-2);mark(v);v.chill=1;ops=[{...cast,targetId:v.id}];break;
 case 'thawShield':u.chill=1;ops=[{type:'thaw',targetId:u.id}];rec=who==='whiteout'?e.id:v.id;break;
 case 'frostTouch':e.warm={untilOwnerTurn:55};ops=[jab];if(who==='hail')rec=v.id;break;
 case 'armor':u.chill=2;ops=[end,enemyJab];break;}
 return{s,u,v,w,e,ops,arm:{type:'passiveOrder',actorId:u.id,choiceId:id,...rec&&{targetId:rec}}};
}
const view=s=>Object.fromEntries(E.units(s).map(u=>[u.id,[u.health,u.mark,u.shield,u.spores,u.chill,u.position]]));
for(const id of Object.keys(PASSIVE_SPEC))test(id+' spends only the matching real printed passive opportunity and is off until armed',()=>{
 const f=setup(id),{s,u,v,w,e,ops,arm}=f;
 assert.ok(E.legalActions(s,{mode:'passiveOrder',actorId:u.id}).some(a=>a.choiceId===id));const active=E.apply(s,arm);assert.throws(()=>E.apply(active,arm));
 const ordinary=ops.reduce((m,c)=>E.apply(m,c),s);let r=active,spent=0;for(const cmd of ops){const next=E.apply(r,cmd);assert.deepEqual(next,E.apply(JSON.parse(JSON.stringify(r)),cmd));E.invariants(next);spent+=next.events.filter(x=>x.type==='passiveOrderSpent'&&x.choiceId===id).length;r=next;}
 assert.equal(spent,1,id+' must use actual named opportunity');assert.notDeepEqual(view(r),view(ordinary),'No board effect');assert.equal(r.units[u.id].passiveIntent,undefined);
 const dis=structuredClone(s);dis.units[u.id].training.hooks={};dis.units[u.id].training.evolutions=[];assert.throws(()=>E.apply(dis,arm));assert.deepEqual(view(ordinary),view(ops.reduce((m,c)=>E.apply(m,c),dis)),'Unequipped ordinary behavior');
 // Other casts / moves do not spend an order intended for a different printed opportunity.
 if(oSafe(id)){const alt={type:'basic',action:'step',actorId:v.id,path:[P(1,1)]};const ignored=E.apply(active,alt);assert.equal(ignored.units[u.id].passiveIntent.id,id);}
});
function oSafe(id){return PASSIVE_SPEC[id].sourcePassive!=='runnerShield';}
