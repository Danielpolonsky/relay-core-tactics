import test from 'node:test';import assert from 'node:assert/strict';
import {openRewardUI} from '../dist/progression/reward-ui-session.js';
import {harness,account,request,catalog,content,E} from './chest-ui-qa-harness.mjs';
import {projectChestInventory} from '../server/chest-economy.mjs';
import {campaignView} from '../dist/progression/campaign.js';
const keys=['version','revision','items','generals','wildcards','tracked','verifiedWins','stamps','earnedDrops','stageClears','receipts','pending'];
async function setup(){
 const h=await harness(),token=await account(h.accountsHandler,'alice'),owner='alice';
 const read=async()=>{const p=await h.collections.loadAccountCollection(owner);return {owner,profile:Object.fromEntries(keys.map(k=>[k,p[k]])),inventory:projectChestInventory(p,catalog),campaign:campaignView({c:catalog,content,engine:E},p),arena:{available:false,canPractice:true,reason:'Private rules not approved'}};};
 const command=async x=>{const r=await request(h.api,token,x);const data=await r.json();if(!r.ok)throw Error(data.error);return data;};
 return {h,read,command,owner,content,catalog};
}
test('combined private UI bridge reads authenticated immutable state and pins exactly one crew without awarding copies or points',async()=>{
 const cfg=await setup(),api=await openRewardUI(cfg),old=api.snapshot();assert.equal(api.researchSnapshot().tracked,'patch');await api.track('ram');assert.equal(api.researchSnapshot().tracked,'ram');assert.equal(api.snapshot().stamps,old.stamps);assert.deepEqual(api.snapshot().items,old.items);
 const leaked=api.snapshot();leaked.stamps=1000;assert.equal(api.snapshot().stamps,old.stamps);assert.equal(api.getArenaView().available,false);assert.equal(api.getArenaView().trophies,null);assert.equal(api.getArenaView().canPractice,true);
 await api.track('sig_patch_up');assert.equal(api.researchSnapshot().tracked,'sig_patch_up');await assert.rejects(api.track('architect'),/Unlock this card/);assert.throws(()=>api.upgrade('patch'),/not enabled/);assert.throws(()=>api.evolve('patch','x'),/not enabled/);assert.throws(()=>api.claim('x','patch'),/not enabled/);
});
test('bridge rejects wrong owner, inconsistent revision or leaked unopened reward before rendering',async()=>{
 const cfg=await setup(),valid=await cfg.read();
 for(const data of [
 {...valid,owner:'bobby'},
 {...valid,inventory:{...valid.inventory,revision:valid.profile.revision+1}},
 {...valid,inventory:{...valid.inventory,research:{...valid.inventory.research,points:999}}},
 {...valid,profile:{...valid.profile,chestLedger:{sealedDrops:[{id:'ram',count:123}]}}},
 {...valid,inventory:{...valid.inventory,chests:[{id:'test',status:'unopened',faction:'robots',type:'circuit',sealedDrops:[{id:'ram',count:123}]}]}}
 ])await assert.rejects(openRewardUI({...cfg,read:async()=>data}));
});
test('bridge preserves only validated explicitly enterable Arena display metadata and neither grants nor mutates Arena state',async()=>{
 const cfg=await setup(),actual=await cfg.read(),given={available:true,current:{id:'lily-pool',name:'Lily Pool'},next:{id:'mushroom-grotto',name:'Mushroom Grotto',cap:6},trophies:500,pendingUnlock:{id:'demo-only',eligible:true,arena:{id:'mushroom-grotto',name:'Mushroom Grotto',cap:6},cards:['wisp']}};
 // Isolated view contract fixture only, no earned trophy/entry receipt or
 // production rule. This verifies transport preserves the explicit receipt.
 const api=await openRewardUI({...cfg,read:async()=>({...actual,arena:given})});const v=api.getArenaView();assert.equal(v.pendingUnlock.eligible,true);assert.equal(v.pendingUnlock.id,'demo-only');assert(!('enterArena'in api));assert.equal(api.snapshot().revision,actual.profile.revision);
});
