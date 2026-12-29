import legacyFixture from './legacy-content.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {renderDecksCatalog,renderCatalogProgress} from '../dist/deck-catalog.js';
import {spellUpgradePlan} from '../dist/progression/catalog-view.js';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {newCollection,viewItem,applyCommand} from '../dist/progression/collection.js';
import {getRarity} from '../dist/rarity.js';
const content=structuredClone(legacyFixture);
const data=JSON.parse(fs.readFileSync(new URL('../dist/campaign/catalog.private.json',import.meta.url)));
const catalog=compileStagingCatalog({rows:data.rows,content,rules:data.rules,acceptedChoices:data.acceptedChoices,rarities:Object.fromEntries(data.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
const patch='sig_patch_up';
const starter=()=>newCollection(catalog,{starters:['patch',patch,'cmd_dash']});
const view=(p,id=patch)=>viewItem(catalog,p,id);
test('actual owned card badge shows level/copy count, correct arrow only when ready, and locked specimen',()=>{
 const p=starter(),v=view(p);assert.equal(v.copiesOwned,0);assert.equal(v.copiesRequired,2);let progress=renderCatalogProgress(v);
 assert.match(progress.html,/Lv 1/);assert.match(progress.html,/0\/2/);assert.doesNotMatch(progress.html,/<svg/);
 p.items[patch].copies=2;progress=renderCatalogProgress(view(p));assert.match(progress.html,/2\/2/);assert.match(progress.html,/<svg/);assert.match(progress.label,/upgrade ready/);
 const locked=view(p,'sig_wisp_rift');assert.equal(locked.status,'locked');assert.match(renderCatalogProgress(locked).html,/Locked/);assert.doesNotMatch(renderCatalogProgress(locked).html,/<svg|Lv 1/);
});
test('catalog only adds badges through optional real callback; does not alter original deck count and tile route',()=>{
 const p=starter(),cards=content.cards.filter(d=>[patch,'cmd_dash','sig_wisp_rift'].includes(d.id));const opts={cards,activeName:'First Steps',activeId:'starter',counts:new Map([[patch,2]]),myDecksHTML:x=>x};
 const baseline=renderDecksCatalog(opts);assert.doesNotMatch(baseline,/dc-progression/);
 const html=renderDecksCatalog({...opts,progressionView:id=>view(p,id)});
 assert.match(html,/data-def-info="sig_patch_up"/);assert.match(html,/dc-progressed/);assert.match(html,/data-progress-status="locked"/);assert.match(html,/×2/);assert.match(html,/0\/2/);
});
test('wildcards never applied silently and exact deficit matches collection command',()=>{
 let p=starter();p.items[patch].copies=1;p.wildcards.robots=2;
 let plan=spellUpgradePlan(view(p));assert.deepEqual(plan,{missing:1,offered:true,gold:10,goldShort:0,wildcards:0,ready:false});
 plan=spellUpgradePlan(view(p),true);assert.equal(plan.wildcards,1);assert.equal(plan.ready,true);
 p=applyCommand(catalog,p,{type:'upgrade',id:patch,wildcards:plan.wildcards});
 assert.equal(view(p).level,2);assert.equal(view(p).copiesOwned,0);assert.equal(p.wildcards.robots,0);assert.equal(p.gold,90);
 p.gold=5;p.items[patch].copies=9;plan=spellUpgradePlan(view(p));assert.equal(plan.ready,false);assert.equal(plan.goldShort,15);
});
test('card evolution gate uses actual paired level and is not a fake catalog milestone',()=>{
 let p=starter();for(let n=1;n<3;n++){p.items[patch].copies=view(p).copiesRequired;p=applyCommand(catalog,p,{type:'upgrade',id:patch});}
 let v=view(p);assert.equal(v.level,3);let c=v.evolutions.find(e=>e.id==='sig_patch_up.1.a');assert.equal(c.ready,false);assert.equal(c.linkedRequirements[0].level,3);assert.equal(c.linkedRequirements[0].currentLevel,1);
 assert.throws(()=>applyCommand(catalog,p,{type:'evolve',id:patch,evolutionId:c.id}));
 for(let n=1;n<3;n++){p.items.patch.copies=view(p,'patch').copiesRequired;p=applyCommand(catalog,p,{type:'upgrade',id:'patch'});}
 c=view(p).evolutions.find(e=>e.id==='sig_patch_up.1.a');assert.equal(c.ready,true);assert.equal(c.linkedRequirements[0].met,true);
 p=applyCommand(catalog,p,{type:'evolve',id:patch,evolutionId:c.id});
 assert.equal(view(p).milestones[0].selectedId,c.id);assert.equal(view(p).evolutions.find(e=>e.id===c.id).active,true);assert.equal(view(p).milestones[1].choices.some(e=>e.ready),false);
 assert.equal(applyCommand(catalog,p,{type:'track',id:patch}).tracked,patch);
 assert.throws(()=>applyCommand(catalog,p,{type:'track',id:'sig_wisp_rift'}),/Unlock this card/);
});
