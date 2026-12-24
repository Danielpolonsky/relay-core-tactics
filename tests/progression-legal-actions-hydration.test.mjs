import test from 'node:test';import A from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {createSearchState} from '../dist/bot.js';
import {stage} from '../tools/private-progression-checkpoint.mjs';
import {composeMatch} from '../dist/progression/match.js';
const {content,catalog}=stage();E.configure(content);
const j=x=>JSON.parse(JSON.stringify(x));
const preset=f=>E.completeDeck({...content.assaultPresets.find(x=>x.id==='assault_'+f+'_easy'),generalId:content.generals.find(x=>x.faction===f).id});
function fixture(f='frost',n='robots',level=15){const S=preset(f),N=preset(n),p=level?composeMatch(catalog,{kind:'friend-equalized',equalLevel:level,south:S,north:N}):null;return E.createMatch({south:S,north:N,objective:'assault',mapId:'atrium',seed:351,progression:p,deploymentMode:'paid'});}
test('hydration does not freeze or mutate caller training, preserves legacy identity',()=>{
 const legacy=fixture('robots','aliens',0);A.equal(E.prepareSearchSnapshot(legacy),legacy);
 const raw=j(fixture()),before=j(raw),snapshot=E.prepareSearchSnapshot(raw);A.notEqual(snapshot,raw);A.deepEqual(snapshot,raw);A.deepEqual(raw,before);
 const u=Object.values(snapshot.units).find(x=>x.training),prior=raw.units[u.id];A.ok(Object.isFrozen(u.training)&&Object.isFrozen(u.training.hooks)&&Object.isFrozen(u.training.evolutions));A.equal(Object.isFrozen(prior.training),false);A.equal(E.prepareSearchSnapshot(snapshot),snapshot);
});
for(const [f,n] of [['robots','frost'],['frost','aliens'],['aliens','squirrels'],['squirrels','robots']])test(f+' raw and already-frozen match enumerate exactly the same ordered valid successors',()=>{
 const source=fixture(f,n),raw=j(source),prior=j(raw);
 // A genuine legal deployment creates an ordinary battle scenario, not a fabricated upgrade receipt.
 const dep=E.legalActions(source,{mode:'deploy'})[0];const s=dep?E.apply(source,dep,{record:false}):source;s.players.S.energy=6;const mutable=j(s),before=j(mutable),opt={withStates:true,includeCrewEvolutions:true};
 const rows=E.legalActions(mutable,opt);A.deepEqual(rows,E.legalActions(s,opt));A.deepEqual(mutable,before);A.deepEqual(raw,prior);
 for(const x of rows.slice(0,10)){A.deepEqual(x.state,E.apply(mutable,x.action,{record:false}));E.invariants(x.state);}
 if(rows.length>1){const other=j(rows[1].state);rows[0].state.players.S.energy=-99;A.deepEqual(rows[1].state,other);A.deepEqual(mutable,before);}
});
test('custom deployment filter sees original caller references, not an internal clone',()=>{
 let calls=0;const raw=j(fixture('robots','aliens'));const opt={withStates:true,includeCrewEvolutions:true,deployHexes:(s,u,hexes)=>{calls++;A.equal(s,raw);A.equal(s.units[u.id],u);return hexes.slice(0,1);}};const before=j(raw),first=E.legalActions(raw,opt);A.ok(calls>0);A.deepEqual(raw,before);
 const hydrated=E.prepareSearchSnapshot(raw);const second=E.legalActions(hydrated,{...opt,deployHexes:(s,u,h)=>h.slice(0,1)});A.deepEqual(first,second);
});
test('bot only normalizes its privately sampled search snapshot',()=>{
 const state=j(fixture('frost','robots')),before=j(state),s=createSearchState(state);
 A.deepEqual(state,before);A.ok(Object.isFrozen(Object.values(s.units).find(x=>x.training).training));A.equal(Object.isFrozen(Object.values(state.units).find(x=>x.training).training),false);
 const t=s.activeTeam,foe=E.other(t);A.ok(s.players[foe].hand.every(id=>id.startsWith('bot:')));A.ok(s.players[t].hand.every(id=>s.cardInstances[id].definitionId===state.cardInstances[id].definitionId));
});
