// Calibrates reward-policy progression with the real chest/upgrade/research and
// rank transaction code; simulated match outcomes are not combat telemetry.
// No paid packs, no extra timers, no client-supplied authoritative balances.
import {writeFileSync} from 'node:fs';
import {applyCommand,viewItem} from '../dist/progression/collection.js';
import {claimArenaMilestone,enterRankedArena} from '../server/chest-economy.mjs';
import {projectArenaView,RANKED_ARENAS} from '../server/release-economy.mjs';
import {catalog,content,launchFixture,factions,deck,played,starter,day,proof,settle,open,rng} from './release-economy-fixture.mjs';

const limit=Number(process.env.ECONOMY_MATCHES||180),seedCount=Number(process.env.ECONOMY_SEEDS||3);
if(!Number.isInteger(limit)||limit<1||limit>500||!Number.isInteger(seedCount)||seedCount<1||seedCount>10)throw Error('Unsupported simulation settings');
const results=[],totalSlots={},totalGross={};
const mean=a=>a.reduce((acc,x)=>acc+x,0)/a.length,round=x=>Math.round(x*100)/100;
const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length%2?b[b.length>>1]:(b[(b.length>>1)-1]+b[b.length>>1])/2;};
function train(p,ids){
 let changed=true;
 while(changed){
  changed=false;
  // Spend real copies first across entire owned collection; then put earned
  // faction-neutral exchange units onto the lowest-level active deck card.
  for(const id of Object.keys(p.items).sort((a,b)=>p.items[a].level-p.items[b].level||a.localeCompare(b))){
   const v=viewItem(catalog,p,id);if(v.status==='ready'){p=applyCommand(catalog,p,{type:'upgrade',id});changed=true;}
  }
  for(const id of [...ids].sort((a,b)=>p.items[a].level-p.items[b].level||a.localeCompare(b))){
   const v=viewItem(catalog,p,id);if(v.copiesRequired===null||v.requirements.length||v.copiesOwned>=v.copiesRequired)continue;
   const need=v.copiesRequired-v.copiesOwned;if(need<=v.wildcardsAvailable){p=applyCommand(catalog,p,{type:'upgrade',id,wildcards:need});changed=true;break;}
  }
 }
 for(const id of ids){let v=viewItem(catalog,p,id);for(const m of v.milestones){if(m.selectedId)continue;const e=m.choices.find(e=>e.ready);if(e)p=applyCommand(catalog,p,{type:'evolve',id,evolutionId:e.id});}}
 return p;
}
for(const [fi,faction] of factions.entries())for(const winRate of [.35,.50,.65])for(let seed=1;seed<=seedCount;seed++){
 const random=rng(17713+fi*100003+Math.floor(winRate*1000)*1171+seed*733),d=deck(faction),ids=played(faction),crew=d.characters;
 let p=starter(faction),wins=0,chests=0,targetWins=0,matchesUntilFirstChest=null,matchesUntilFirstEvolution=null,entryTimes={},slots={},gross={};
 let firstCompleteDeckCap4=null,lastCheck;
 const snapshots={};
 for(let n=1;n<=limit;n++){
  // 10 games/day, unique opponents: normal active player, no cap farming.
  const at=day+Math.floor((n-1)/10)*86400000+(n%10)*600000;
  const factionGeneral=content.generals.find(g=>g.faction===faction).id;
  // Research the lowest-level starter crew, including independent gates.
  const target=[...crew].sort((a,b)=>p.items[a].level-p.items[b].level||a.localeCompare(b))[0];
  if(p.tracked!==target)p=applyCommand(catalog,p,{type:'track',id:target});
  const won=random(10000)<10000*winRate;if(won)wins++;
  let result=settle(p,proof(faction,{winner:won?'S':'N',opponentAccount:'rival'+(n%30),startedAt:at-120000,endedAt:at,arenaId:projectArenaView(p,catalog).current.id}),launchFixture,random);
  p=result.profile;
  if(result.receipt.chestId){
   if(matchesUntilFirstChest===null)matchesUntilFirstChest=n;
   chests++;const o=open(p,result.receipt.chestId,at+1);p=o.profile;
   for(const item of o.receipt.cards){slots[item.rarity]=(slots[item.rarity]||0)+1;gross[item.rarity]=(gross[item.rarity]||0)+item.count;}
  }
  targetWins+=result.receipt.research.rewards.reduce((acc,r)=>acc+r.count,0);
  // Claim real earned arena milestones immediately, enter if legitimately earned.
  for(const m of projectArenaView(p,catalog).milestones.filter(m=>m.status==='claimable')){
   const x=claimArenaMilestone(catalog,p,m.id,{now:at+1,rng:random});p=x.profile;
   if(x.receipt.chestId){const o=open(p,x.receipt.chestId,at+2);p=o.profile;for(const item of o.receipt.cards){slots[item.rarity]=(slots[item.rarity]||0)+1;gross[item.rarity]=(gross[item.rarity]||0)+item.count;}}
  }
  const view=projectArenaView(p,catalog);
  if(view.pendingUnlock){const x=enterRankedArena(catalog,p,view.pendingUnlock.id,{now:at+3,rng:random});p=x.profile;entryTimes[x.receipt.arenaId]=n;}
  p=train(p,ids);
  if(matchesUntilFirstEvolution===null&&ids.some(id=>p.items[id].unlockedEvolutions.length>0))matchesUntilFirstEvolution=n;
  if(firstCompleteDeckCap4===null&&ids.every(id=>p.items[id].level>=4))firstCompleteDeckCap4=n;
  if([10,25,50,100,180,limit].includes(n)){
   const cards=ids.map(id=>p.items[id].level),ownedCrew=crew.map(id=>p.items[id].level),spell=ids.filter(id=>catalog.byId[id].kind==='spell').map(id=>p.items[id].level);
   snapshots[n]={wins,trophies:p.ranked?.trophies||0,arena:projectArenaView(p,catalog).current.id,ownedCards: Object.keys(p.items).length,
    activeDeckMeanLevel:round(mean(cards)),activeDeckMinLevel:Math.min(...cards),activeDeckMaxLevel:Math.max(...cards),
    starterCrewMeanLevel:round(mean(ownedCrew)),starterSpellsMeanLevel:round(mean(spell)),generalLevel:p.generals[factionGeneral].level};
  }
 }
 for(const t of Object.keys(slots)){totalSlots[t]=(totalSlots[t]||0)+slots[t];totalGross[t]=(totalGross[t]||0)+gross[t];}
 results.push({faction,winRate,seed,wins,chests,targetResearchCopies:targetWins,matchesUntilFirstChest,matchesUntilFirstEvolution,firstCompleteDeckCap4,entryTimes,snapshots,slots,gross});
 process.stderr.write('.');
}
process.stderr.write('\n');
const summary={simulation:'Synthetic completed outcomes through actual economy transaction and upgrade functions, NOT observed live wins',matchesPerRun:limit,seedsPerFactionWinRate:seedCount,runs:results.length,totalMatches:results.length*limit,totalSlots,totalGross,winRates:{}};
for(const wr of [.35,.50,.65]){const rows=results.filter(x=>x.winRate===wr),stats=(vals)=>({median:median(vals),min:Math.min(...vals),max:Math.max(...vals)});
 summary.winRates[wr]={
  firstChest:stats(rows.map(x=>x.matchesUntilFirstChest)),firstEvolution:stats(rows.map(x=>x.matchesUntilFirstEvolution)),
  completeDeckLevel4:{reached:rows.filter(x=>x.firstCompleteDeckCap4!==null).length,typical:rows.some(x=>x.firstCompleteDeckCap4!==null)?stats(rows.filter(x=>x.firstCompleteDeckCap4!==null).map(x=>x.firstCompleteDeckCap4)):null},
  last:stats(rows.map(x=>x.snapshots[limit].activeDeckMeanLevel)),crewLast:stats(rows.map(x=>x.snapshots[limit].starterCrewMeanLevel)),spellLast:stats(rows.map(x=>x.snapshots[limit].starterSpellsMeanLevel)),
  generalLast:stats(rows.map(x=>x.snapshots[limit].generalLevel)),arenaReached:Object.fromEntries(RANKED_ARENAS.map(a=>[a.id,rows.filter(x=>x.snapshots[limit].arena===a.id).length])),
  milestones:Object.fromEntries([10,25,50,100,180].filter(n=>n<=limit).map(n=>[n,stats(rows.map(x=>x.snapshots[n].activeDeckMeanLevel))]))};
}
const out={summary,runs:results};if(process.env.ECONOMY_OUT)writeFileSync(process.env.ECONOMY_OUT,JSON.stringify(out,null,2));console.log(JSON.stringify(summary,null,2));
