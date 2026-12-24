import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import Canon from './progression-bramble-common-canonical.json' with {type:'json'};
import {bindings as common} from '../dist/progression/bramble-common.js';
import {bindings as orders} from '../dist/progression/bramble-orders.js';
import {CHOICE_BINDINGS}from '../dist/progression/implemented.js';
import {compileStagingCatalog}from '../dist/progression/release.js';
import {STAGING_RULES}from '../dist/progression/tuning.js';
import {composeMatch,previewEffectiveBranches}from '../dist/progression/match.js';
E.configure(C);
const rows=Canon.rows.map(row=>({...row,milestones:row.milestones.map(m=>({...m,choices:m.choices.map(e=>({...e,...CHOICE_BINDINGS[e.id]}))}))})),ids=Object.keys({...common,...orders});
const accepts=[...Canon.previouslyAccepted,...ids];assert.equal(ids.length,84);assert.equal(accepts.length,90);
const cat=compileStagingCatalog({rows,content:C,rules:STAGING_RULES,rarities:Object.fromEntries(rows.map(r=>[r.id,r.rarity])),acceptedChoices:accepts});
const north=E.completeDeck({characters:['zip','patch','spark','volt']});
for(const row of rows)test(row.id+' 120 ranked/equalized combinations, actual snapshot copied to game instances',()=>{
 assert.equal(row.ownerId,null);const south=E.completeDeck({characters:['scout','flint','oak','pip'],commonCards:[row.id]});for(let bits=0;bits<8;bits++)for(let cap=1;cap<=15;cap++){
 const choices=row.milestones.map((m,i)=>m.choices[(bits>>i)&1].id),expected=choices.filter((_,i)=>row.milestones[i].level<=cap);
 const p={items:{[row.id]:{level:15,copies:0,unlockedEvolutions:choices}}},base={south,north,profiles:{S:p,N:{items:{}}},allOwned:true},ranked=composeMatch(cat,{...base,kind:'ranked',arenaId:'test',arenaCaps:{test:cap}}),equalized=composeMatch(cat,{...base,kind:'friend-equalized',equalLevel:cap,branchSelections:{S:{[row.id]:Object.fromEntries(row.milestones.filter(m=>m.level<=cap).map((m,i)=>[m.id,choices[i]]))}}});
 for(const rules of [ranked,equalized]){
 const snapshot=rules.teams.S[row.id];assert.deepEqual(snapshot?.evolutions||[],expected);for(const g of row.grows)assert.equal(snapshot?.stats?.[g.path]??g.values[0],g.values[cap-1]);
 if([1,5,10,15].includes(cap)){const state=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:rules});const card=Object.entries(state.cardInstances).find(([k,v])=>v.owner==='S'&&v.definitionId===row.id);assert(card);assert.deepEqual(card[1].training?.evolutions||[],expected);assert.ok(E.invariants(state));}
 }const preview=previewEffectiveBranches(cat,row.id,{profile:p,cap});for(const m of preview.milestones)for(const opt of m.options)assert.equal(opt.eligible,cap>=m.level);
 if(cap<15){const invalid=row.milestones.find(m=>m.level>cap);if(invalid)assert(!composeMatch(cat,{...base,kind:'friend-equalized',equalLevel:cap,branchSelections:{S:{[row.id]:{[invalid.id]:invalid.choices[0].id}}}}).teams.S[row.id]?.evolutions?.includes(invalid.choices[0].id));}
 }
});
