// Synthetic outcomes only. No account service, disk profiles or API calls.
import assert from 'node:assert/strict';
import * as engine from '../dist/engine.js';
import {TRACKS,firstChallengeFaction} from '../dist/progression/campaign.js';
import {applyCommand,viewItem} from '../dist/progression/collection.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {chooseStarter,prepareAccountCollection,authoredDeck,afterVerifiedSettlement} from '../server/collection-lifecycle.mjs';
import {LIVE_REWARD_POLICY,projectArenaView} from '../server/release-economy.mjs';
import {settleVerifiedReward,openEarnedChest,claimArenaMilestone,enterRankedArena,validateChestLedger} from '../server/chest-economy.mjs';
import {day,proof,rng} from '../tests/release-economy-fixture.mjs';

const c=releaseProgressionCatalog(),d={c,engine,content:c.content};
engine.configure(c.content);
const limit=Number(process.argv[2]||60), repetitions=Number(process.argv[3]||1);
assert.ok([limit,repetitions].every(n=>Number.isSafeInteger(n)&&n>0));
const at=n=>day+Math.floor((n-1)/10)*86400000+(n-1)%10*600000;
function journey({faction,deckId},seed,rate,mode){
 const deck=authoredDeck(d,deckId),crew=deck.characters;
 const ids=[...new Set([...crew,...engine.personalCards(deck),...deck.commonCards])];
 const generalId=c.content.generals.find(g=>g.faction===faction).id;
 const outcomes=rng(seed),random=rng(seed+84721);
 let p=chooseStarter(d,prepareAccountCollection(d),faction);
 const target=crew[0],initial=Object.keys(p.items).length;
 const command=a=>{p=applyCommand(c,p,a);};
 const view=()=>projectArenaView(p,c);
 const challenge=TRACKS.find(t=>t.faction===firstChallengeFaction(faction));
 const campaign=mode==='campaign';
 if(mode!=='none')command({type:'track',id:target});
 const row={mode,faction,seed,rate,target,wins:0,chests:0,research:0,points:0,drought:0,first:{},arenas:{}};
 let dry=0;
 for(let n=1;n<=limit;n++){
  const now=at(n),won=outcomes(10000)<10000*rate;
  const q=proof(faction,{playedCardIds:ids,startedAt:now-120000,endedAt:now,winner:won?'S':'N',
   ...campaign?{kind:'campaign',arenaId:null,opponentFaction:challenge.faction,opponentAccount:null,stageId:challenge.opponents[row.wins].id}:
    {arenaId:view().current.id,opponentAccount:'peer'+n}});
  const result=settleVerifiedReward(c,p,q,LIVE_REWARD_POLICY,{rng:random});
  const {receipt}=result;
  p=afterVerifiedSettlement(d,result.profile,receipt,q).profile;
  assert.equal(receipt.eligible,!campaign||won);
  if(won)row.wins++;
  row.points+=receipt.research.pointsEarned;
  if(receipt.research.rewards.length){row.first.research??=n;row.research++;}
  function open(id,time){
   if(!id)return;
   p=openEarnedChest(c,p,id,{now:time}).profile;
   row.first.chest??=n;
   row.chests++;
  }
  open(receipt.chestId,now+1);
  row.drought=Math.max(row.drought,receipt.chestId?(dry=0):++dry);
  if(campaign){
   if(!won)assert.equal(receipt.research.pointsEarned,0);
   if(p.campaign.owned.includes(challenge.faction)){row.first.faction=n;break;}
   continue;
  }
  for(const m of view().milestones.filter(m=>m.status==='claimable')){
   const grant=claimArenaMilestone(c,p,m.id,{now:now+2,rng:random});
   p=grant.profile;
   open(grant.receipt.chestId,now+3);
  }
  const next=view().pendingUnlock;
  if(next){
   const grant=enterRankedArena(c,p,next.id,{now:now+4,rng:random});
   p=grant.profile;
   row.arenas[grant.receipt.arenaId]=n;
  }
  // Spend natural copies on the starter. Bank all wildcards.
  for(const id of ids){
   while(viewItem(c,p,id).status==='ready'){
    command({type:'upgrade',id});
    row.first.upgrade??=n;
   }
  }
  for(const id of [...crew,generalId]){
   for(const m of viewItem(c,p,id).milestones){
    const choice=m.choices.find(x=>x.ready);
    if(m.selectedId||!choice)continue;
    command({type:'evolve',id,evolutionId:choice.id});
    if(id===generalId)row.first.general??=n;
    else {row.first.crew??=n;if(id===target)row.first.target??=n;}
   }
  }
  if(Object.keys(p.items).length>initial)row.first.newItem??=n;
  if(ids.every(id=>p.items[id].level>=4))row.first.deck4??=n;
 }
 validateChestLedger(p,c);
 if(campaign){assert.equal(row.wins,p.campaign.clears.length);return row;}
 if(mode==='none')assert.equal(row.points,0);
 return {...row,trophies:view().trophies,targetLevel:p.items[target].level,
  generalLevel:p.generals[generalId].level,newItems:Object.keys(p.items).length-initial,
  crewLevels:crew.map(id=>p.items[id].level)};
}
for(const [i,t] of TRACKS.entries())for(let j=1;j<=repetitions;j++)for(const rate of [.35,.50,.65]){
 const seed=41281+911*i+10007*j;
 const runs=['none','pin','campaign'].map(mode=>journey(t,seed,rate,mode));
 for(const key of ['wins','trophies','chests'])assert.equal(runs[0][key],runs[1][key]);
 for(const row of runs)console.log(JSON.stringify(row));
}
