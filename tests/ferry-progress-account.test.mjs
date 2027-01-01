// Use the release catalog, real account and progression handlers and current
// server AI. The only stand-ins are the isolated memory store, clock and RNG.
import test from 'node:test';
import assert from 'node:assert/strict';
import {account,memory,origin,createAccountsHandler} from './chest-ui-qa-harness.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {createBot} from '../dist/bot.js';
import {viewItem} from '../dist/progression/collection.js';

test('rewarded solo reserves all five maps and accepts only the player’s own deck choice',async()=>{
 const accountsHandler=createAccountsHandler(memory());
 const token=await account(accountsHandler,'solomaps');
 const catalog=releaseProgressionCatalog();
 for(const [index,map] of catalog.content.maps.entries()){
  const game=createProgressionAuthority({store:memory(),catalog,accountsHandler,
   soloRandom:max=>max===catalog.content.maps.length?index:0});
  const request=async(path,body,expected=200)=>{
   const res=await game.handler(new Request(origin+'/api/'+path,{method:body?'POST':'GET',
    headers:{origin,authorization:'Bearer '+token,'content-type':'application/json'},
    body:body?JSON.stringify(body):undefined}));
   assert.equal(res.status,expected);
   return res.json();
  };
  const {profile}=await request('progression');
  await request('progression',{op:'mutate',command:{type:'starter',faction:'robots'},
   requestId:'choose-starter',expectedRevision:profile.revision});
  const start={op:'start',mode:'solo',deckId:'assault_robots_easy'};
  for(const extra of [{mapId:'atrium'},{firstTeam:'S'},{difficulty:'easy'},{rival:'assault_frost_easy'}])
   await request('ranked',{...start,...extra},400);
  const {room}=await request('ranked',start);
  assert.equal(room.mapId,map.id);
  assert.equal(room.state.mapId,map.id);
  assert.equal(room.state.difficulty,'standard');
  assert.equal((await request('ranked?snapshot=1')).room.mapId,map.id);
 }
});

test('fresh account earns, spends and retains a crew evolution, general XP and a second faction across restarts',async()=>{
 const store=memory(),catalog=releaseProgressionCatalog();
 let now=Date.parse('2026-12-23T16:00:00Z'),serial=0;
 const accountsHandler=createAccountsHandler(memory(),{now:()=>now});
 const token=await account(accountsHandler,'ferryqa');
 const draw=1357;
 const open=()=>createProgressionAuthority({store,catalog,accountsHandler,now:()=>now,rng:()=>0,
  journalOptions:{seedFor:()=>draw,firstFor:()=> 'N'}});
 let game=open();
 async function call(path,body,expected=200){
  now+=1600;
  const res=await game.handler(new Request(origin+'/api/'+path,{method:body?'POST':'GET',
   headers:{origin,authorization:'Bearer '+token,'content-type':'application/json'},
   body:body?JSON.stringify(body):undefined}));
  const data=await res.json();
  assert.equal(res.status,expected,path+' '+(data.error||body?.op));
  return data;
 }
 const read=()=>call('progression');
 const mutate=async(command,status)=>call('progression',{op:'mutate',command,
  requestId:'ferry-mutation-'+(++serial),expectedRevision:(await read()).profile.revision},status);
 const ranked=body=>call('ranked',body);
 assert.equal((await read()).campaign.needsStarter,true);
 await mutate({type:'starter',faction:'robots'});
 await mutate({type:'track',id:'patch'});
 await mutate({type:'upgrade',id:'patch'},409);
 const stages=['squirrels-stash-keepers','squirrels-burrow-watch'];
 const start=stageId=>({op:'start',mode:'campaign',stageId,deckId:'assault_robots_easy'});
 await call('ranked',start(stages[1]),409);
 // On the same draw, hold back for nine turns of Burrow Watch. Replay
 // that defeat and retry with the browser planner. The rival, difficulty,
 // first seat and board stay identical across attempts.
 for(const [index,stage] of [stages[0],stages[1],stages[1]].entries()){
  const before=await read();
  let match=await ranked(start(stage));
  const matchId=match.room.id,player=index===1?edgeBotOrder:createBot();
  for(let n=0;n<600&&match.room.phase==='playing';n++){
   const revision=match.room.revision;
   if(match.room.state.activeTeam==='N')match=await ranked({op:'advance',matchId,revision});
   else{
    // The bot's search uses the acting seat's visible cards only.
    const {state}=await game.journal.serverSnapshot(matchId);
    // Allow a real opponent to build a lead. The previous fixture assumed
    // a particular bot would always lose after changes to its legal moves.
    const command=index===1&&state.players.S.turnsStarted<=9?{type:'end'}:player({...state,difficulty:'standard',botOpponentId:null});
    match=await ranked({op:'command',matchId,revision,requestId:'ferry-order-'+n,command});
   }
  }
  assert.equal(match.room.phase,'ended');
  assert.equal(match.room.state.winner,index===1?'N':'S');
  for(let n=0;n<100&&match.rewardPending;n++)match=await call('ranked?snapshot=1');
  assert.equal(match.rewardPending,false);
  if(index===1){
   const loss=match.reward.receipt,after=await read();
   assert.equal(loss.result,'loss');
   assert.equal(loss.chestId,null);
   assert.equal(loss.eligible,false);
   assert.equal(loss.generalXP.xpGranted,0);
   assert.equal(loss.research.pointsEarned,0);
   assert.deepEqual(after.campaign.tracks,before.campaign.tracks);
   assert.deepEqual(after.inventory.chests,before.inventory.chests);
   assert.equal(after.campaign.tracks.find(t=>t.faction==='squirrels').owned,false);
   game=open();
   assert.deepEqual((await ranked({op:'recover',matchId})).receipt,loss);
   assert.deepEqual((await read()).profile,after.profile);
   await ranked({op:'leave'});
   continue;
  }
  assert.ok(match.reward.receipt.campaign.firstClear);
  const id=match.reward.chest.id;
  const reveal=await call('chests',{op:'open',chestId:id});
  assert.equal(reveal.receipt.cards.length,3);
  const settled=await read();
  assert.equal(settled.campaign.tracks.find(t=>t.faction==='squirrels').owned,index===2);
  game=open();
  assert.deepEqual((await call('chests',{op:'open',chestId:id})).receipt,reveal.receipt);
  assert.deepEqual((await ranked({op:'recover',matchId})).receipt,match.reward.receipt);
  assert.deepEqual((await read()).profile,settled.profile);
  await ranked({op:'leave'});
 }
 const {profile:earned,decks}=await read();
 assert.ok(decks.some(d=>d.id==='assault_squirrels_easy'&&d.owned));
 assert.equal(earned.generals.mechanarch.level,2);
 assert.equal(earned.generals.mechanarch.xp,24);
 assert.ok(earned.items.patch.copies>=6);
 await mutate({type:'upgrade',id:'patch'});
 await mutate({type:'upgrade',id:'patch'});
 const upgraded=(await read()).profile;
 assert.equal(upgraded.items.patch.copies,earned.items.patch.copies-5);
 const choice=viewItem(catalog,upgraded,'patch').milestones[0].choices.find(x=>x.ready);
 await mutate({type:'evolve',id:'patch',evolutionId:choice.id});
 game=open();
 const restored=(await read()).profile;
 assert.deepEqual(restored.items.patch.unlockedEvolutions,[choice.id]);
 const next=await ranked(start('frost-snow-patrol'));
 const units=next.room.state.units;
 assert.equal(units['S:mechanarch'].training.level,2);
 assert.equal(units['S:patch'].training.level,3);
 assert.deepEqual(units['S:patch'].training.evolutions,[choice.id]);
});
