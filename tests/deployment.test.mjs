import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import {chooseAction,DIFFICULTIES} from '../dist/bot.js';
const C=structuredClone(legacyFixture);E.configure(C);
const end=s=>E.apply(s,{type:'end'}),create=options=>E.createMatch({objective:'assault',deploymentMode:'paid',mode:'local',...options});
const crew=(s,t)=>E.units(s).filter(u=>u.team===t&&!u.isGeneral);
const cheap=(s,t)=>crew(s,t).sort((a,b)=>E.deployCost(s,a)-E.deployCost(s,b))[0];
function battle(){let s=create();s.players.S.energy=6;let a=cheap(s,'S');s=E.apply(s,{type:'deploy',unitId:a.id});s=end(s);s.players.N.energy=6;let b=cheap(s,'N');s=E.apply(s,{type:'deploy',unitId:b.id});s=end(s);s.players.S.energy=6;Object.assign(s.units[a.id],{position:{q:0,r:0}});Object.assign(s.units[b.id],{position:{q:1,r:0},health:1});return {s,a:a.id,b:b.id};}

test('Every crew has an authored deployment cost and every starter has an opening option',()=>{
 assert.equal(C.characters.length,100);for(const c of C.characters)assert.ok(Number.isInteger(c.deploymentCost)&&c.deploymentCost>=1&&c.deploymentCost<=4,c.name+' has a 1–4 energy price');
 for(const d of [...C.presets,...C.assaultPresets])assert.ok(d.characters.some(id=>E.CH[id].deploymentCost<=C.rules.startingEnergy),d.name+' has an affordable opening');
 assert.ok(new Set(C.characters.map(c=>c.deploymentCost)).size>=3);
});
test('Paid matches open with only generals in Assault and crew in reserve in both modes',()=>{
 for(const objective of ['assault','heist'])for(const firstTeam of ['S','N']){const s=create({objective,firstTeam});assert.equal(E.alive(s).length,objective==='assault'?2:0);for(const t of ['S','N'])for(const u of crew(s,t)){assert.equal(u.deployments,0);assert.equal(u.health,0);assert.equal(u.respawnAtOwnerTurn,null);}assert.ok(E.legalActions(s,{mode:'deploy'}).length);E.invariants(s);}
});
test('Deployment spends the individual cost, restores health and leaves spell cards untouched',()=>{
 const s=create(),u=cheap(s,'S'),before=structuredClone(s),hand=[...s.players.S.hand],next=E.apply(s,{type:'deploy',unitId:u.id});assert.equal(next.players.S.energy,s.players.S.energy-E.deployCost(s,u));assert.equal(next.units[u.id].health,E.CH[u.characterId].maxHealth);assert.equal(next.units[u.id].deployments,1);assert.deepEqual(next.players.S.hand,hand);assert.deepEqual(s,before);assert.ok(next.events.some(e=>e.type==='deploy'&&!e.redeployment));E.invariants(next);
});
test('Illegal deployments reject atomically: enemy/general/energy/already alive/off-home/occupied',()=>{
 const s=create(),u=cheap(s,'S');for(const cmd of [{type:'deploy',unitId:cheap(s,'N').id},{type:'deploy',unitId:E.general(s,'S').id},{type:'deploy',unitId:u.id,hex:{q:0,r:0}},{type:'deploy',unitId:u.id,hex:E.general(s,'S').position}]){const before=structuredClone(s);assert.throws(()=>E.apply(s,cmd));assert.deepEqual(s,before);}
 const broke=structuredClone(s);broke.players.S.energy=0;assert.equal(E.canDeploy(broke,broke.units[u.id]),false);assert.throws(()=>E.apply(broke,{type:'deploy',unitId:u.id}),/energy/);
 const living=E.apply(s,{type:'deploy',unitId:u.id});assert.throws(()=>E.apply(living,{type:'deploy',unitId:u.id}),/reserve/);
});
test('Occupied original slots use another free home hex without overlapping',()=>{
 let s=create();s.players.S.energy=6;const [a,b]=crew(s,'S');s=E.apply(s,{type:'deploy',unitId:a.id,hex:b.originalSlot});s.players.S.energy=6;s=E.apply(s,{type:'deploy',unitId:b.id});assert.notDeepEqual(s.units[a.id].position,s.units[b.id].position);E.invariants(s);
});
test('A completely occupied home zone rejects deployment without charging energy',()=>{
 const s=create(),u=cheap(s,'S');s.players.S.energy=6;
 for(const [i,position] of E.deploymentHexes(s,u).entries())s.buildings['blocker:'+i]={id:'blocker:'+i,position:{...position},team:'N',characterId:C.buildings[0].id};
 const before=structuredClone(s);assert.equal(E.canDeploy(s,u),false);assert.deepEqual(E.deploymentHexes(s,u),[]);assert.throws(()=>E.apply(s,{type:'deploy',unitId:u.id}),/free home hex/);assert.deepEqual(s,before);
});
test('An enemy-turn KO becomes eligible exactly at the next owner turn without a free return',()=>{
 let {s,a,b}=battle();const ownerTurns=s.players.N.turnsStarted;s=E.apply(s,{type:'basic',action:'jab',actorId:a,targetId:b});assert.equal(s.units[b].deployAvailableOwnerTurn,ownerTurns+1);s=end(s);assert.equal(s.activeTeam,'N');assert.equal(s.players.N.turnsStarted,ownerTurns+1);assert.equal(s.units[b].position,null);assert.equal(E.canDeploy(s,s.units[b]),true);s=E.apply(s,{type:'deploy',unitId:b});assert.equal(s.units[b].deployments,2);E.invariants(s);
});
test('First KO never returns automatically; one paid redeployment clears statuses; second KO is permanent',()=>{
 let {s,a,b}=battle();s=E.apply(s,{type:'basic',action:'jab',actorId:a,targetId:b});assert.equal(s.units[b].position,null);assert.equal(s.units[b].deployments,1);assert.equal(s.units[b].respawnAtOwnerTurn,null);
 for(let i=0;i<6;i++){s=end(s);assert.equal(s.units[b].position,null);}s=end(s);assert.equal(s.activeTeam,'N');s.players.N.energy=6;Object.assign(s.units[b],{spores:2,chill:2,root:{untilOwnerTurn:99},mark:{sourceTeam:'S'},power:2,evolved:true});const before=s.players.N.energy;s=E.apply(s,{type:'deploy',unitId:b});assert.equal(s.players.N.energy,before-E.deployCost(s,s.units[b]));assert.equal(s.units[b].deployments,2);assert.equal(s.units[b].health,E.CH[s.units[b].characterId].maxHealth);for(const k of ['spores','chill','power'])assert.equal(s.units[b][k],0);for(const k of ['root','mark','frozen','warm'])assert.equal(s.units[b][k],null);assert.equal(s.units[b].evolved,false);
 s=end(s);s.players.S.energy=6;Object.assign(s.units[a],{position:{q:0,r:0},basicJabTurn:null});Object.assign(s.units[b],{position:{q:1,r:0},health:1});s=E.apply(s,{type:'basic',action:'jab',actorId:a,targetId:b});assert.ok(s.events.some(e=>e.type==='ko'&&e.permanent));s=end(s);s.players.N.energy=6;assert.equal(E.canDeploy(s,s.units[b]),false);assert.throws(()=>E.apply(s,{type:'deploy',unitId:b}),/permanently/);for(let i=0;i<8;i++)s=end(s);assert.equal(s.units[b].position,null);E.invariants(s);
});
test('A crew knocked out during its own turn must wait until its next turn to pay for return',()=>{
 let s=create({south:C.assaultPresets.find(d=>d.characters.includes('fuse'))});s.players.S.energy=6;s=E.apply(s,{type:'deploy',unitId:'S:fuse'});Object.assign(s.units['S:fuse'],{position:{q:0,r:0},health:1});s.players.S.energy=6;const cardId='fixture:scatter';s.cardInstances[cardId]={definitionId:'sig_scatterburst',owner:'S'};s.players.S.hand.push(cardId);s=E.apply(s,{type:'play',cardId,actorId:'S:fuse',hex:{q:0,r:0}});assert.equal(E.canDeploy(s,s.units['S:fuse']),false);assert.throws(()=>E.apply(s,{type:'deploy',unitId:'S:fuse'}),/next turn/);s=end(end(s));s.players.S.energy=6;assert.equal(E.canDeploy(s,s.units['S:fuse']),true);E.invariants(s);
});
test('Deployment actions support legal previews and exact replay across saving and turns',()=>{
 let s=create(),initial=structuredClone(s);const actions=E.legalActions(s,{mode:'deploy',withStates:true});assert.ok(actions.length);for(const x of actions){assert.deepEqual(x.state,E.apply(s,x.action,{record:false}));E.invariants(x.state);}s=E.apply(s,actions[0].action);s=end(s);s=E.apply(s,E.legalActions(s,{mode:'deploy'})[0]);s=JSON.parse(JSON.stringify(s));E.invariants(s);let replay=initial;for(const action of s.history)replay=E.apply(replay,action);assert.deepEqual(replay,s);
});
test('All five bot difficulties can deploy from a general-only opening without mutating input',()=>{
 const s=create(),before=structuredClone(s);for(const d of DIFFICULTIES){const action=chooseAction(s,{difficulty:d.id});assert.equal(action.type,'deploy',d.name+' deploys an opening crew');E.invariants(E.apply(s,action));assert.deepEqual(s,before);}
});
test('Permanent crew elimination resolves Heist and both exhausted armies resolve Assault without waiting',()=>{
 for(const objective of ['heist','assault']){let s=create({objective});for(const u of E.units(s).filter(u=>!u.isGeneral&&(objective==='assault'||u.team==='S')))Object.assign(u,{deployments:2});if(objective==='assault')E.general(s,'S').health=10;s=E.apply(s,{type:'cycle',cardId:s.players.S.hand[0]});assert.equal(s.phase,'ended');assert.equal(s.winner,'N');assert.equal(s.resultReason,objective==='assault'?'crewExhausted':'crewEliminated');E.invariants(s);}
});
