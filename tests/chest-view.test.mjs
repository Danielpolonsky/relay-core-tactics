import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHEST_ART_FILES,chestType,normalizeChestInventory,receiptFor,rewardDetails,rewardCopyText} from '../dist/chest-ui.js';
const chest=(id,type,faction,status='unopened',extra={})=>({id,type,faction,status,name:type+' Chest',...extra});
test('all four actual faction design mappings preserve independent type/faction',()=>{
 assert.deepEqual(['robots','aliens','squirrels','frost'].map(faction=>chestType({faction})),['circuit','bloom','bramblefolk','rimebound']);
 assert.equal(chestType({type:'bloom',faction:'robots'}),'bloom');
 assert.equal(chestType({type:'unsupported'}),null);
});
test('inventory only reflects authoritative real IDs, rejects duplicates and invalid states',()=>{
 const a=chest('chest:1','circuit','robots'),b=chest('chest:2','bloom','aliens','opened');
 const input={revision:4,chests:[a,b]},serialized=JSON.stringify(input);
 assert.deepEqual(normalizeChestInventory(input),input);assert.equal(JSON.stringify(input),serialized);
 assert.deepEqual(normalizeChestInventory({revision:0,chests:[]}),{revision:0,chests:[]});
 assert.throws(()=>normalizeChestInventory({revision:1,chests:[a,a]}));
 assert.throws(()=>normalizeChestInventory({chests:[chest('bad','unknown','unknown')]}));
 assert.throws(()=>normalizeChestInventory({chests:[chest('__proto__','bloom','aliens')]}));
 assert.throws(()=>normalizeChestInventory({chests:[chest('abc','bloom','aliens','waiting')]}));
});
test('reveal uses immutable receipt and valid real counts; unopened has no synthetic result',()=>{
 const c=chest('chest:real','circuit','robots');
 const r={chestId:c.id,cards:[{id:'build_relay_pylon',count:3,copiesAdded:2,recruited:true,wildcardsAdded:0}],generalXP:{generalId:'mechanarch',xpGranted:12,alreadyAwarded:true}};
 assert.equal(receiptFor(c),null);assert.deepEqual(receiptFor({...c,status:'opened',reveal:r}),r);
 assert.deepEqual(receiptFor({...c,status:'opened'},{receipt:r}),r);
 assert.equal(receiptFor(c,{receipt:{...r,chestId:'chest:other'}}),null);
 assert.equal(receiptFor(c,{receipt:{...r,cards:[{id:'fake',count:0}]}}),null);
 assert.equal(receiptFor(c,{receipt:{...r,cards:[{id:'__proto__',count:1}]}}),null);
 assert.equal(receiptFor(c,{receipt:{...r,generalXP:{generalId:'mechanarch',xpGranted:-1}}}),null);
});
test('gross copies, unlock and surplus are separately described, no implied extra XP',()=>{
 assert.equal(rewardCopyText({count:1}),'+1 copy');assert.equal(rewardCopyText({count:3}),'+3 copies');
 assert.equal(rewardDetails({count:3,copiesAdded:3,wildcardsAdded:0}),'');
 assert.equal(rewardDetails({count:6,recruited:true,copiesAdded:5,wildcardsAdded:0}),'New card unlocked · 5 extra upgrade copies');
 assert.equal(rewardDetails({count:3,copiesAdded:1,wildcardsAdded:2}),'1 upgrade copy · +2 faction wildcards');
});
test('all required original-sourced and alternate chest assets exist with valid WebP',()=>{
 assert.equal(new Set(CHEST_ART_FILES).size,CHEST_ART_FILES.length);
 for(const p of CHEST_ART_FILES){const b=readFileSync(new URL('../dist/'+p,import.meta.url));assert.equal(b.subarray(0,4).toString(),'RIFF',p);assert.equal(b.subarray(8,12).toString(),'WEBP',p);}
});
