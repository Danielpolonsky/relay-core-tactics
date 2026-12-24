import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as E from '../dist/engine.js';import {OP_SPEC} from '../dist/progression/operation-bindings.js';
const content=JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const P=(q,r)=>({q,r}),clone=structuredClone;
function fixture(specId,enabled){
 const id=specId.split('.')[0],o=OP_SPEC[specId],cd=E.CA[id],owner=content.characters.find(x=>x.signatureCardIds.includes(id))?.id,faction=owner?E.CH[owner].faction:cd.faction||'robots',fchars=content.characters.filter(x=>x.faction===faction).map(x=>x.id),actor=owner||fchars[0],ids=[actor,...fchars.filter(x=>x!==actor)].slice(0,4);
 const bCard=o.anchor==='friendlyActiveTrailCache'?'build_acorn_cache':o.anchor==='adjacentActiveFriendlyLivingStructure'?'build_spore_organ':o.anchor==='adjacentActiveFriendlyPoweredStructure'?'build_charge_generator':null;
 const deck=E.completeDeck({characters:ids,commonCards:[...(cd.kind==='common'?[id]:[]),...(bCard?[bCard]:[])]});
 const tr={version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{[id]:{level:15,stats:{},hooks:{'spell.operation':enabled?[{id:specId,...o}]:[]},evolutions:enabled?[specId]:[]}},N:{}}};
 const s=E.createMatch({south:deck,objective:'assault',progression:tr}),a=s.units['S:'+actor],v=s.units['S:'+ids[1]],w=s.units['S:'+ids[2]],z=s.units['S:'+ids[3]],r=E.alive(s,'N').find(x=>!x.isGeneral),r2=E.alive(s,'N').find(x=>!x.isGeneral&&x!==r);
 a.position=P(0,0);v.position=P(0,1);w.position=P(-1,1);z.position=P(-2,1);r.position=P(0,-1);r2.position=P(1,-1);const ci=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].definitionId===id&&s.cardInstances[k].owner==='S');
 const unpile=k=>{for(const n of ['drawPile','discardPile','hand'])s.players.S[n]=s.players.S[n].filter(x=>x!==k);};unpile(ci);s.players.S.hand.push(ci);s.players.S.energy=6;
 const cmd={type:'play',actorId:a.id,cardId:ci};if(cd.effect.target==='ally')cmd.targetId=v.id;if(cd.effect.target==='enemy')cmd.targetId=r.id;if(cd.effect.target==='path')cmd.path=[P(-1,0)];if(cd.effect.target==='hex')cmd.hex=P(-1,0);const choice={id:specId};let posExpectation=null;
 const mark=u=>{u.mark={sourceTeam:u.team==='S'?'N':'S',expiresAfterSourceTurn:9};};
 switch(o.family){
 case 'consumeSporeSubset':r.spores=3;choice.amount=1;v.health=2;break;
 case 'splitSinglePayload':if(cd.effect.target==='enemy'){choice.targetId=r2.id;r.health=E.unitMaxHealth(r);r2.health=E.unitMaxHealth(r2);}else{choice.targetId=o.casterSplit?a.id:w.id;v.health=1;w.health=1;}choice.amount=1;break;
 case 'separatePayloadTargets':{const en=cd.effect.target==='enemy',primary=en?r:v,other=en?r2:w;choice.targetId=other.id;if(o.behind)other.position=P(0,-2);const kind=o.types[0];
  if(kind==='thaw'||cd.effect.ops.some(x=>x.type==='thaw')){primary.chill=1;other.chill=1;}if(kind==='heal'||kind==='shield'||o.wounded){other.health=1;primary.health=2;}
  if(kind==='cleanse'){mark(other);mark(primary);}if(kind==='readyMove'){other.basicMoveTurn=s.globalTurn;primary.basicMoveTurn=s.globalTurn;}break;}
 case 'omitOneAreaMember':r.spores=2;r2.spores=1;choice.targetId=r2.id;break;
 case 'moveShieldToCrossed':cmd.path=[v.position,P(0,2)];choice.targetId=v.id;break;
 case 'moveBurstOrigin':{choice.departure=true;if(id==='sig_flurry_pounce'){cmd.path=[P(-1,0),P(-2,1)];z.position=P(-1,2);}else cmd.hex=P(-2,1);z.position=P(-1,2);r.position=P(1,0);r2.position=P(-3,1);w.position=P(-1,0);if(id==='sig_flurry_pounce')w.position=P(1,1);break;}
 case 'retargetAreaCenter':{
  const rad=cd.effect.ops[o.indices[0]].radius||2;v.health=1;w.health=1;a.health=Math.max(1,a.health-2);mark(w);w.position=P(0,rad+1);r.position=P(-1,rad+1);r2.position=P(1,-2);v.position=P(0,1);choice.targetId=v.id;
  if(bCard){const buildId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===bCard);assert.ok(buildId);unpile(buildId);const bd=E.CH[E.CA[bCard].effect.buildingId],bid='S:fixture';v.position=P(1,-1);s.buildings[bid]={id:bid,characterId:bd.id,isBuilding:true,kind:bd.kind,team:'S',position:P(0,1),health:bd.maxHealth,shield:0,spores:0,mark:null,cardId:buildId,readyAtOwnerTurn:0};choice.targetId=bid;}
  break;}
 }
 E.invariants(s);return {s,cmd,choice,a,v,w,r,r2};}

export {fixture,E,OP_SPEC};
