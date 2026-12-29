import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../dist/engine.js';
import {grantMissing,depositCopies,applyCommand,migrateStarters,validateCollection} from '../dist/progression/collection.js';
import {createOwnershipPolicy} from '../dist/progression/ownership.js';
import {prepareAccountCollection,chooseStarter,lockedDeck} from '../server/collection-lifecycle.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {LIVE_REWARD_POLICY,rewardCardAvailable} from '../server/release-economy.mjs';
import {settleVerifiedReward} from '../server/chest-economy.mjs';
import {proof,rng,day} from './release-economy-fixture.mjs';

import {initializeCampaign,campaignView} from '../dist/progression/campaign.js';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {openAccountCollectionUI} from '../dist/progression/account-ui-session.js';
import {memory,origin} from './chest-ui-qa-harness.mjs';
import {app,localMemory} from './progression-campaign-harness.mjs';

const frostId='assault_frost_hail',classicId='assault_frost_easy';
const setup=()=>{
 const c=releaseProgressionCatalog().legacyCatalog,{content}=c;
 engine.configure(content);
 return {c,content,engine};
};
function oldProfile(d){
 const deck=d.content.assaultPresets.find(x=>x.id===classicId),p=prepareAccountCollection(d);
 grantMissing(d.c,p,[...deck.characters,...deck.commonCards]);
 p.campaign.owned.push('frost');p.campaign.starterFaction='frost';
 p.items.snowcap.copies=3;p.items.icicle.level=2;
 p.generals.wintermere.xp=12;p.revision=7;p.tracked='hail';
 return validateCollection(p,d.c);
}
test('Spore Signal keeps all four Bloom crew and exchanges one of two Swaps for Host Rupture',()=>{
 const d=setup(),presets=d.content.assaultPresets;
 const before=presets.find(p=>p.id==='assault_aliens_easy');
 const now=presets.find(p=>p.id==='assault_bloom_signal');
 assert.deepEqual(now.characters,before.characters);
 assert.deepEqual(before.commonCards.slice(-2),['cmd_swap','cmd_swap']);
 assert.deepEqual(now.commonCards,[...before.commonCards.slice(0,-1),'fac_rupture']);
 engine.validateDeck(now,{size:4});
 const profile=chooseStarter(d,prepareAccountCollection(d),'aliens');
 assert.equal(lockedDeck(d,profile,{}).id,now.id);
 assert.equal(migrateStarters(d.c,profile),profile);
 for(const card of [...now.characters,...engine.personalCards(now),...now.commonCards]){
  assert.equal(profile.items[card].level,1);
  assert.equal(profile.items[card].copies,0);
 }
 const old=prepareAccountCollection(d);
 grantMissing(d.c,old,[...before.characters,...before.commonCards]);
 assert.equal(migrateStarters(d.c,old),old,'owning the cards alone cannot claim more');
 old.campaign.owned.push('aliens');
 old.campaign.starterFaction='aliens';
 old.items.leech.level=3;
 old.items.cmd_swap.copies=4;
 const updated=migrateStarters(d.c,old);
 assert.equal(updated.revision,old.revision+1);
 assert.deepEqual(Object.keys(updated.items).filter(k=>!old.items[k]),['fac_rupture']);
 for(const key of Object.keys(old.items))assert.deepEqual(updated.items[key],old.items[key]);
 assert.equal(migrateStarters(d.c,updated),updated);
 assert.equal(lockedDeck(d,updated,{activeDeck:{assault:before.id}}).id,before.id);
 assert.equal(lockedDeck(d,updated,{},now.id).id,now.id);
});
test('Multiple starter updates use one revision and restore only missing cards',()=>{
 const d=setup(),p=oldProfile(d);
 p.campaign.owned.push('aliens');
 grantMissing(d.c,p,['fac_rupture']);
 p.items.fac_rupture.copies=6;
 const after=migrateStarters(d.c,p);
 assert.equal(after.revision,p.revision+1);
 assert.equal(after.items.fac_rupture.copies,6);
 assert.equal(after.items.sig_thorn_barb,undefined);
 assert.equal(after.items.sig_hail_storm.copies,0);
 assert.equal(migrateStarters(d.c,after),after);
});
test('The original Snowcap preset remains playable and the Hail preset matches the tested practice crew',()=>{
 const c=releaseProgressionCatalog().legacyCatalog,{content}=c,d={c,content,engine};
 engine.configure(content);
 const authored=content.assaultPresets.find(p=>p.id==='assault_frost_easy');
 const original=['flurry','rimeguard','snowcap','icicle'];
 assert.deepEqual(authored.characters,original);
 assert.deepEqual(authored.practiceCharacters,['flurry','rimeguard','hail','icicle']);
 assert.deepEqual(content.presets.find(p=>p.id==='frost_easy').characters,original.slice(0,3));
 assert.equal([...content.presets,...content.assaultPresets].filter(d=>d.practiceCharacters).length,1);
 const practice=engine.completeDeck({...authored,characters:authored.practiceCharacters});
 engine.validateDeck(practice,{size:4});
 assert.equal(engine.personalCards(practice).length+practice.commonCards.length,14);
 const match=engine.createMatch({south:practice,objective:'assault',deploymentMode:'paid'});
 assert.equal(match.collectionRules,undefined);
 assert.ok(match.units['S:hail']);
 assert.ok(engine.personalCards(practice).includes('sig_hail_storm'));
 engine.invariants(match);

 const hail=content.assaultPresets.find(x=>x.id===frostId);
 assert.deepEqual(hail.characters,practice.characters);
 assert.deepEqual(hail.commonCards,authored.commonCards);
 assert.deepEqual(content.assaultPresets.slice(-2).map(x=>x.id),[frostId,'assault_bloom_signal']);
 const profile=oldProfile(d);
 const expected=[...new Set([...original,...authored.commonCards,...engine.personalCards(authored)])];
 assert.deepEqual(Object.keys(profile.items).sort(),expected.sort());
 const saved={id:'saved-snowcap',name:'My starter',characters:original,commonCards:[...authored.commonCards]};
 const account={decks:[saved,{...saved,id:'saved-hail',characters:practice.characters}],activeDeck:{assault:saved.id}};
 const originalData=JSON.stringify({profile,account});
 const policy=createOwnershipPolicy({catalog:c,engine,profile,owner:'server'});
 assert.deepEqual(lockedDeck(d,profile,account,authored.id).characters,original);
 assert.deepEqual(lockedDeck(d,profile,account),saved);
 assert.throws(()=>lockedDeck(d,profile,account,'saved-hail'),/unavailable/);
 assert.equal(policy.canPlay(practice),false);
 assert.equal(policy.canPlay(practice,{practice:true}),true);
 assert.equal(policy.canResearch('hail'),true);
 assert.equal(c.byId.hail.rarity,'uncommon');
 assert.equal(c.byId.sig_hail_storm.rarity,'epic');
 assert.equal(rewardCardAvailable(c,profile,'hail'),true);
 assert.equal(rewardCardAvailable(c,profile,'sig_hail_storm'),false);

 // Hail can also be discovered from random copies. Training cannot unlock it.
 assert.throws(()=>applyCommand(c,profile,{type:'track',id:'hail'}),/Unlock this card/);
 const earned=structuredClone(profile);earned.tracked=null;
 depositCopies(c,earned,'hail',5);assert.ok(!earned.items.hail);
 depositCopies(c,earned,'hail',6);assert.equal(earned.items.hail.copies,3);
 assert.ok(earned.items.hail);
 assert.equal(earned.items.sig_hail_storm.copies,0);
 assert.equal(earned.items.sig_hail_storm.level,1);
 assert.deepEqual(lockedDeck(d,earned,account,'saved-hail').characters,practice.characters);
 assert.deepEqual(lockedDeck(d,earned,account),saved);
 assert.equal(JSON.stringify({profile,account}),originalData);
 validateCollection(JSON.parse(JSON.stringify(earned)),c);
});

test('Fresh Frost unlocks get exactly the new crew, signatures and common orders',()=>{
 const d=setup(),p=chooseStarter(d,prepareAccountCollection(d),'frost');
 const deck=lockedDeck(d,p,{});
 assert.equal(deck.id,frostId);
 assert.deepEqual(deck.characters,['flurry','rimeguard','hail','icicle']);
 const expected=[...new Set([...deck.characters,...engine.personalCards(deck),...deck.commonCards,
  'drift','sig_drift_skate','glaze','sig_glaze_polish','fac_rime_frostbite','fac_rime_slide'])];
 assert.deepEqual(Object.keys(p.items).sort(),expected.sort());
 assert.ok(!p.items.snowcap);
 assert.equal(p.items.sig_hail_storm.level,1);
 assert.equal(p.items.hail.copies,0);
 assert.equal(chooseStarter(d,p,'frost'),p);
 assert.throws(()=>chooseStarter(d,p,'robots'),/already selected/);
 assert.equal(migrateStarters(d.c,p),p);
 const track=campaignView(d,p).tracks.find(x=>x.faction==='frost');
 assert.equal(track.deckId,frostId);
 assert.equal(track.owned,true);
});
test('A Frost unlock adds only missing items and never re-awards earned Hail copies or changes selected decks',()=>{
 const d=setup(),old=oldProfile(d),before=structuredClone(old);
 const classic=d.content.assaultPresets.find(x=>x.id===classicId);
 const custom={id:'saved-snowcap',name:'Cold Snap',characters:[...classic.characters],commonCards:[...classic.commonCards]};
 const account={decks:[custom],activeDeck:{assault:custom.id}},saved=structuredClone(account);
 const p=migrateStarters(d.c,old);
 assert.deepEqual(old,before);
 const added=Object.keys(p.items).filter(id=>!old.items[id]).sort();
 assert.deepEqual(added,['hail','sig_hail_storm']);
 for(const id of added)assert.deepEqual(p.items[id],{level:1,copies:0,unlockedEvolutions:[]});
 const expected=structuredClone(old);
 grantMissing(d.c,expected,['hail']);expected.revision++;
 assert.deepEqual(p,expected);
 assert.deepEqual(lockedDeck(d,p,account),custom);
 assert.equal(lockedDeck(d,p,account,frostId).id,frostId);
 assert.equal(lockedDeck(d,p,account,classicId).id,classicId);
 assert.deepEqual(account,saved);
 p.items.hail.copies=4;p.items.hail.level=2;p.items.sig_hail_storm.copies=2;
 assert.equal(migrateStarters(d.c,p),p);
 const absent=structuredClone(p);delete absent.items.sig_hail_storm;
 const restored=migrateStarters(d.c,absent);
 assert.deepEqual(restored.items.hail,p.items.hail);
 assert.equal(restored.items.sig_hail_storm.copies,0);
 assert.equal(migrateStarters(d.c,restored),restored);
 const unlocked=structuredClone(old);
 unlocked.campaign.starterFaction='robots';unlocked.campaign.owned.unshift('robots');
 assert.ok(migrateStarters(d.c,unlocked).items.hail);
});
test('No starter or other faction receives the Hail grant from saved recipes or a research pin',()=>{
 const d=setup(),empty=prepareAccountCollection(d);
 for(const faction of [null,'robots','aliens','squirrels']){
  const before=faction?chooseStarter(d,empty,faction):empty;
  before.tracked='hail';
  const profile=migrateStarters(d.c,before);
  assert.equal(profile,before);assert.ok(!profile.items.hail);assert.ok(!profile.items.sig_hail_storm);
  assert.throws(()=>lockedDeck(d,profile,{decks:[d.content.assaultPresets.find(x=>x.id===frostId)]},frostId));
 }
 const partial=oldProfile(d);delete partial.campaign;delete partial.items.flurry;
 assert.deepEqual(initializeCampaign(d,partial).campaign.owned,[]);
 assert.ok(!initializeCampaign(d,partial).items.hail);
});
test('Device migration recognizes a complete pre-Campaign Snowcap save and persists once across reopen',async()=>{
 const d=setup(),old=oldProfile(d);delete old.campaign;
 const db=localMemory();db.data.set('v1:guest',old);
 const first=await app(db);
 assert.deepEqual(first.snapshot().campaign.owned,['frost']);
 assert.deepEqual(first.ownershipPolicy().defaultDeck('assault').characters,['flurry','rimeguard','hail','icicle']);
 const migrated=first.snapshot();
 assert.equal(migrated.revision,8);assert.equal(migrated.items.snowcap.copies,3);
 assert.equal(migrated.items.sig_hail_storm.copies,0);first.close();
 const second=await app(db);assert.deepEqual(second.snapshot(),migrated);second.close();
});
test('Concurrent hosted reads commit one Frost migration and the UI exposes both owned recipes',async()=>{
 const d=setup(),old=oldProfile(d),store=memory(),owner='icekeeper';
 const legacy=d.content.assaultPresets.find(x=>x.id===classicId);
 const account={username:owner,decks:[],activeDeck:{assault:legacy.id}};
 const game=createProgressionAuthority({store,catalog:d.c,accountsHandler:async()=>Response.json(account)});
 const key='collections/'+owner;
 await store.set(key,JSON.stringify({version:1,owner,profile:old}),{onlyIfNew:true});
 const request=async path=>{
  const response=await game.handler(new Request(origin+path,{headers:{authorization:'Bearer local-fixture',origin}}));
  assert.equal(response.status,200);return response.json();
 };
 const [a,b]=await Promise.all([request('/api/progression'),request('/api/progression')]);
 assert.deepEqual(a.profile,b.profile);
 // One write for the Hail update and one that starts today's challenges.
 assert.equal(a.profile.revision,9);assert.deepEqual(a.rewards.daily,b.rewards.daily);
 assert.equal(store.rows.get(key).version,3);
 assert.equal(store.rows.get(key).data.profile.items.hail.copies,0);
 const session={username:owner,token:'local-fixture'};
 const ui=await openAccountCollectionUI({account:{session,read:()=>session},loaded:{catalog:d.c,engine,content:d.content},request});
 assert.equal(ui.campaign().tracks.find(x=>x.faction==='frost').deckId,frostId);
 for(const id of [classicId,frostId])assert.ok(ui.getDecks().some(x=>x.id===id&&x.owned));
 assert.ok(ui.policy().canBuild('hail'));
 assert.equal(ui.snapshot().items.sig_hail_storm.level,1);
 await ui.refresh();assert.equal(store.rows.get(key).version,3);
 assert.equal(lockedDeck(d,ui.snapshot(),account).id,classicId);ui.close();
});
