import test from 'node:test';
import assert from 'node:assert/strict';
import {memory,origin} from './chest-ui-qa-harness.mjs';
import * as engine from '../dist/engine.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {newRankedProgress,RANKED_ARENAS} from '../server/release-economy.mjs';
import {chooseStarter,prepareAccountCollection} from '../server/collection-lifecycle.mjs';
import {poolFor} from '../server/collection-rewards.mjs';

const catalog=releaseProgressionCatalog(),d={c:catalog,content:catalog.content,engine};
engine.configure(d.content);
const owner='alice';
function session(){
 const accountsHandler=async()=>Response.json({username:owner,decks:[],activeDeck:{}});
 const game=createProgressionAuthority({store:memory(),catalog,accountsHandler,rng:()=>0,now:()=>Date.UTC(2026,11,29)});
 async function progression(body){
  const res=await game.handler(new Request(origin+'/api/progression',{method:body?'POST':'GET',
   headers:{origin,authorization:'Bearer local'},body:JSON.stringify(body)}));
  const data=await res.json();
  assert.equal(res.status,200,data.error);
  return data;
 }
 return {collections:game.collections,progression};
}

test('Arena entry previews only cards newly earnable by this account and retries grant each milestone once',async()=>{
 for(const faction of ['robots','aliens','squirrels','frost']){
  const {collections,progression}=session();
  // Start at an earned unlock with every prior milestone still unclaimed.
  const p=chooseStarter(d,prepareAccountCollection(d),faction);
  p.ranked={...newRankedProgress(),rewardFaction:faction,trophies:RANKED_ARENAS[2].threshold,highTrophies:RANKED_ARENAS[2].threshold};
  await collections.provisionVerifiedCollection(owner,p);
  const pool=async()=>poolFor(catalog,await collections.loadAccountCollection(owner)).map(row=>row.id);
  for(const arena of RANKED_ARENAS.slice(1,3)){
   const {profile,arena:{pendingUnlock}}=await progression(),before=new Set(await pool());
   assert.equal(pendingUnlock.arena.id,arena.id);
   const body={op:'mutate',command:{type:'enterArena',arenaId:pendingUnlock.id},
    requestId:'enter-'+arena.id,expectedRevision:profile.revision};
   const first=await progression(body);
   assert.deepEqual(await progression(body),first);
   const after=await progression();
   assert.equal(after.profile.revision,first.revision);
   assert.equal(after.arena.current.id,arena.id);
   assert.equal(after.inventory.chests.length,RANKED_ARENAS.indexOf(arena));
   const added=(await pool()).filter(id=>!before.has(id));
   assert.ok(added.length>0);
   assert.deepEqual(pendingUnlock.cards,added,faction+' entering '+arena.id);
  }
 }
});
