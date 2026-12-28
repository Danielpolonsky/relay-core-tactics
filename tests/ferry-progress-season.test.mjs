// Synthetic match receipts exercise long-term reward policy, never the public
// API. Actual combat and authenticated progression live in the account test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {day,proof,rng} from './release-economy-fixture.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import {LIVE_REWARD_POLICY,projectArenaView,RANKED_ARENAS,RANKED_ARENA_CAPS,rankedArenaForProfile,rankMatchArena} from '../server/release-economy.mjs';
import {createRankedMatchmaker,RANKED_AI_FALLBACK_MS} from '../server/ranked-matchmaker.mjs';
import {createRewardMatchJournal} from '../server/reward-match-journal.mjs';
import {rankedBotSelection} from '../server/ranked-ai.mjs';
import {memory,starter} from './chest-ui-qa-harness.mjs';
import {settleVerifiedReward,openEarnedChest,claimArenaMilestone,enterRankedArena,validateChestLedger} from '../server/chest-economy.mjs';
import {applyCommand,viewItem} from '../dist/progression/collection.js';
import * as E from '../dist/engine.js';
import {edgeBotOrder} from '../server/edge-bot.mjs';

test('ranked reply bonus covers just the second seat’s first turn and old journals stay unchanged',()=>{
 E.configure(releaseProgressionCatalog().content);
 for(const firstTeam of ['S','N']){
  const saved=E.createMatch({firstTeam,objective:'assault',deploymentMode:'paid'});
  const fresh={...structuredClone(saved),openingRule:'ranked-reply-v1'};
  for(const [initial,expected] of [[saved,[2,2,3,3,4,4,5,5,6,6]],[fresh,[2,3,3,3,4,4,5,5,6,6]]]){
   let s=initial;
   for(const [i,n] of expected.entries()){
    assert.equal(E.openingReply(s),initial===fresh&&i===1);
    assert.equal(s.players[s.activeTeam].energy,n);
    assert.equal(E.energyAllowance(s),n);
    E.invariants(s);
    s=E.apply(s,{type:'end'});
   }
   const replay=JSON.parse(JSON.stringify(initial));
   assert.deepEqual(s.history.reduce((p,cmd)=>E.apply(p,cmd),replay),s);
  }
 }
});

test('ranked general shield absorbs one damage, survives serialization and never refreshes from a replay',()=>{
 E.configure(releaseProgressionCatalog().content);
 assert.throws(()=>E.createMatch({rankedOpening:true}),/requires paid assault/);
 for(const firstTeam of ['S','N']){
  const opt={objective:'assault',deploymentMode:'paid',firstTeam};
  const initial=E.createMatch({...opt,rankedOpening:true});
  const defender=E.general(initial,E.other(firstTeam)).id;
  const legacy={...E.createMatch(opt),openingRule:'ranked-reply-v1'};
  assert.equal(E.general(initial,firstTeam).shield,0);
  assert.equal(initial.units[defender].shield,1);
  assert.equal(legacy.units[defender].shield,0);
  const normalized=structuredClone(initial);
  normalized.units[defender].shield=0;
  assert.deepEqual(normalized,legacy,'no draw, event or other changes');
  let s=initial,spent=false;
  while(s.phase!=='ended'&&s.history.length<500){
   const cmd=edgeBotOrder(s),next=E.apply(s,cmd);
   E.invariants(next);
   if(!spent&&next.units[defender].shield===0){
    const unguarded=structuredClone(s);
    unguarded.units[defender].shield=0;
    assert.equal(next.units[defender].health,E.apply(unguarded,cmd).units[defender].health+1);
    spent=true;
    s=JSON.parse(JSON.stringify(next));
    assert.equal(s.units[defender].shield,0);
   }else s=next;
  }
  assert.ok(spent);
  assert.equal(s.phase,'ended');
  assert.equal(initial.units[defender].shield,1);
  assert.deepEqual(s.history.reduce((p,cmd)=>E.apply(p,cmd),JSON.parse(JSON.stringify(initial))),s);
 }
});

test('release reward policy from first starter to every trophy milestone and permanent mastery',async t=>{
 const c=releaseProgressionCatalog(),d={c,engine:E,content:c.content};
 E.configure(c.content);
 let state=chooseStarter(d,prepareAccountCollection(d),'robots'),oldOak;
 const random=rng(42722),entered=[],claims=[],caps=[];
 const view=()=>projectArenaView(state,c);
 const command=cmd=>state=applyCommand(c,state,cmd);
 command({type:'track',id:'patch'});
 assert.throws(()=>enterRankedArena(c,state,'rank-entry:mushroom-grotto',{now:day,rng:random}));
 const open=(id,now)=>{
  const result=openEarnedChest(c,state,id,{now});
  assert.equal(result.receipt.cards.length,3);
  state=result.profile;
 };
 for(let i=0;i<194;i++){
  // 10 separate opponents per simulated day, well within policy limits.
  const now=day+Math.floor(i/10)*86400000+i%10*600000;
  const arena=view().current;
  if(caps.at(-1)!==arena.cap)caps.push(arena.cap);
  const completed=proof('robots',{arenaId:arena.id,startedAt:now-120000,endedAt:now,opponentAccount:'opponent'+(i%10)});
  const win=settleVerifiedReward(c,state,completed,LIVE_REWARD_POLICY,{rng:random});
  assert.equal(win.receipt.ranked.change,30);
  state=win.profile;
  open(win.receipt.chestId,now+1);
  for(const reward of view().milestones.filter(x=>x.status==='claimable')){
   const claim=claimArenaMilestone(c,state,reward.id,{now:now+2,rng:random});
   state=claim.profile;
   claims.push(reward.id);
   assert.equal(claimArenaMilestone(c,state,reward.id,{now:now+3,rng:random}).profile,state);
   if(claim.receipt.chestId)open(claim.receipt.chestId,now+4);
  }
  const next=view().pendingUnlock;
  if(i===126){
   // A save at the previous last reward retains all twelve claims. A player
   // whose prior high score crossed 4,200 can enter even after a later loss.
   state=validateChestLedger(JSON.parse(JSON.stringify(state)),c);
   assert.equal(view().current.id,'old-oak');
   assert.equal(view().next.threshold,4200);
   assert.equal(view().pendingUnlock,null);
   assert.equal(Object.keys(state.ranked.claims).length,12);
   oldOak=structuredClone(state);
   assert.throws(()=>enterRankedArena(c,state,'rank-entry:beacon-sound',{now,rng:random}),/not earned/);
   const legacy=structuredClone(state);
   legacy.ranked.highTrophies=4400;
   const restored=projectArenaView(validateChestLedger(legacy,c),c);
   assert.equal(restored.current.id,'old-oak');
   assert.equal(restored.pendingUnlock.id,'rank-entry:beacon-sound');
   assert.deepEqual(legacy.ranked.claims,state.ranked.claims);
  }
  if(i===139){
   assert.equal(next.id,'rank-entry:beacon-sound');
   assert.deepEqual(next.cards,[]);
   assert.equal(view().current.id,'old-oak');
   assert.equal(view().trophies,4200);
  }
  if(next){
   const grant=enterRankedArena(c,state,next.id,{now:now+5,rng:random});
   state=grant.profile;
   entered.push([i+1,grant.receipt.arenaId]);
   assert.equal(view().current.id,next.arena.id);
   assert.equal(view().trophies,(i+1)*30);
  }
  while(viewItem(c,state,'patch').status==='ready')command({type:'upgrade',id:'patch'});
  for(const id of ['patch','mechanarch']){
   for(const stage of viewItem(c,state,id).milestones){
    const option=stage.choices.find(x=>x.ready);
    if(!stage.selectedId&&option)command({type:'evolve',id,evolutionId:option.id});
   }
  }
  if(i===1)assert.equal(state.items.patch.unlockedEvolutions.length,1);
 }
 // A real serializable profile round-trip must retain unlocks and receipts.
 state=validateChestLedger(JSON.parse(JSON.stringify(state)),c);
 assert.deepEqual(caps,[4,6,10,15]);
 assert.deepEqual(entered,[[17,'mushroom-grotto'],[40,'tool-shed'],[80,'old-oak'],[140,'beacon-sound']]);
 assert.deepEqual(claims,RANKED_ARENAS.flatMap(a=>a.milestones.map(m=>m.id)));
 assert.equal(state.ranked.claims['beacon-sound-pouch'].wildcardUnits,40);
 assert.equal(state.ranked.claims['beacon-sound-crystals'].wildcardUnits,80);
 // Finished daily, weekly and season rewards also arrive as chests of their own.
 const [earned,delivered]=[true,false].map(battle=>Object.values(state.chestLedger.chests).filter(x=>battle===(!x.sourceKind||x.sourceKind==='arena-milestone')));
 assert.equal(earned.length,199);assert.ok(earned.every(x=>x.status==='opened'));
 assert.ok(delivered.length>0&&delivered.every(x=>x.status==='unopened'));
 assert.equal(view().trophies,5820);
 assert.equal(view().current.id,'beacon-sound');
 assert.equal(view().next,null);
 for(const item of [state.items.patch,state.generals.mechanarch]){
  assert.equal(item.level,15);
  assert.equal(item.unlockedEvolutions.length,3);
 }
 assert.ok(state.wildcards.robots>0);
 await t.test('Beacon Sound opens actual ranked tickets versus humans, The Old Oak and the AI fallback',async()=>{
  for(const [opponent,expected] of [[state,'beacon-sound'],[oldOak,'old-oak'],[null,'beacon-sound']]){
   const profiles={alice:state,bobby:opponent},store=memory();
   const collections={loadAccountCollection:async username=>profiles[username]};
   let time=day+21*86400000;
   const now=()=>time,coin=n=>n===5?3:0;
   const matchmaking=createRankedMatchmaker({store,collections,rankedArenaForProfile,rankMatchArena,
    policy:LIVE_REWARD_POLICY,now,coin,selectFallback:options=>rankedBotSelection({...options,random:coin})});
   const queue=name=>matchmaking.queue(name,{name,deck:starter('robots'),arenaId:rankedArenaForProfile(profiles[name]).id});
   assert.equal((await queue('alice')).status,'queued');
   if(opponent)await queue('bobby');
   time+=opponent?13000:RANKED_AI_FALLBACK_MS;
   const match=await matchmaking.poll('alice');
   assert.equal(match.status,'matched');
   assert.equal(match.kind,opponent?'ranked':'ranked-ai');
   assert.equal(match.arenaId,expected);
   const journal=createRewardMatchJournal({engine:E,catalog:c,store,...collections,now,
    authorizeStart:matchmaking.authorizeStart,arenaCaps:RANKED_ARENA_CAPS});
   await journal.begin(match.ticketId);
   const record=await journal.serverSnapshot(match.matchId);
   assert.equal(record.arenaId,expected);
   assert.equal(record.state.collectionRules.cap,15);
   assert.equal(record.state.mapId,'causeway');
   assert.equal(record.initial.openingRule,'ranked-reply-v1');
   const opener=record.initial.firstTeam;
   assert.equal(E.general(record.initial,opener).shield,0);
   assert.equal(E.general(record.initial,E.other(opener)).shield,1);
   const reply=E.apply(record.initial,{type:'end'});
   assert.equal(reply.players[reply.activeTeam].energy,3);
   if(!opponent)assert.ok(record.botLevel>=8&&record.botLevel<=15);
   E.invariants(record.state);
  }
 });
 t.diagnostic(JSON.stringify({syntheticWins:194,entered,claimed:claims.length,
  uniqueItems:Object.keys(state.items).length,bytes:Buffer.byteLength(JSON.stringify(state))}));
});
