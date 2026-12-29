// Collection economy: discovery, random rolls and earned reward tracks.
// PRIVATE DEFAULTS. Every tunable number for the unlock loop is in this file, so
// a balance pass never edits the card catalog. Card pools are derived from the
// catalog at runtime. Adding crew or orders needs no change here.
import {TIERS,has,obj,safeKey,requireRule as need} from './catalog.js';
import {accessFaction,canDrop} from './family-economy.js';
const freeze=x=>{for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);return Object.freeze(x);};
export const DAY=86400000;
export const ECONOMY=freeze({
 id:'collection-draft-2',
 // Gold is earned only by playing.
 // Upgrade cost by target level, from level 2. The same for every rarity, so
 // the rarity curve stays in copies. Two upgrades (30 Gold) reach level 3.
 gold:{start:100,upgrade:[10,20,30,40,50,60,80,90,100,120,130,140,160,170]},
 odds:{common:50,uncommon:28,rare:14,epic:6,legendary:2},
 copies:{common:[6,9],uncommon:[4,6],rare:[2,4],epic:[1,3],legendary:[1,2]},
 // Copies needed to discover a card. Any extra copies become upgrade copies.
 unlock:{common:12,uncommon:8,rare:5,epic:4,legendary:3},
 chestRolls:3,giftRolls:1,challengeRolls:1,firstClearRolls:1,
 // Battle credit. The same two numbers feed weekly, faction and season tracks.
 battle:{win:2,loss:1,winGold:40,lossGold:20},
 giftGold:30,challengeGold:40,
 pack:{cost:400,rolls:3},
 // Surplus on finished cards already becomes faction wildcards. Eight units buy
 // One Research Point. Three points pay copies worth twelve units, so this
 // conversion always costs more than spending wildcards directly.
 exchange:{unitsPerPoint:8},
 daily:[
  {id:'win',metric:'wins',goal:1,label:'Win a battle'},
  {id:'battles',metric:'battles',goal:2,label:'Finish 2 battles'},
  {id:'orders',metric:'orders',goal:6,label:'Play 6 action cards'},
  {id:'deploys',metric:'deploys',goal:5,label:'Deploy crew 5 times'},
  {id:'attacks',metric:'attacks',goal:6,label:'Make 6 basic attacks'}
 ],
 cardGoal:2,
 weekly:[{at:4,gold:100},{at:8,gold:150},{at:12,rolls:3}],
 reputation:[{at:6,rolls:1},{at:14,rolls:1},{at:24,rolls:1},{at:36,rolls:1},{at:50,rolls:3},
  {at:66,rolls:1},{at:84,rolls:1},{at:104,rolls:1},{at:126,rolls:1},{at:150,rolls:3}],
 season:[{at:8,gold:120},{at:18,rolls:1},{at:28,gold:120},{at:38,rolls:1},{at:48,gold:160},
  {at:58,rolls:1},{at:68,gold:160},{at:78,rolls:1},{at:88,gold:240},{at:100,rolls:3}]
});
export const REWARD_SOURCES=freeze({
 gift:'Daily gift',daily:'Daily challenge',card:'Card challenge',week:'Weekly milestone',rep:'Faction reputation',
 season:'Season reward',pack:'Gold pack','first-clear':'Arena first clear'
});
const nat=n=>Number.isSafeInteger(n)&&n>=0;
export const unlockCost=row=>ECONOMY.unlock[row.rarity];
export const upgradeGold=level=>ECONOMY.gold.upgrade[level-1]??ECONOMY.gold.upgrade.at(-1);
// UTC calendar only, always from the server's clock.
export function periods(ms){
 need(nat(ms)&&ms<=8640000000000000,'Invalid reward clock');
 const d=new Date(ms),day=d.toISOString().slice(0,10),start=Date.parse(day+'T00:00:00Z');
 const monday=start-(d.getUTCDay()+6)%7*DAY,q=Math.floor(d.getUTCMonth()/3),year=d.getUTCFullYear();
 return {day,week:new Date(monday).toISOString().slice(0,10),season:year+'-Q'+(q+1),
  dayEnds:start+DAY,weekEnds:monday+7*DAY,seasonEnds:Date.UTC(year,q*3+3,1)};
}
export const seasonName=id=>({1:'Winter',2:'Spring',3:'Summer',4:'Autumn'})[id.slice(-1)]+' season';
// A roll can find anything from an unlocked faction or the neutral set. Personal
// actions arrive with their owner, then join the pool for upgrade copies.
// Reserve cards never enter it. Neutral crew are open to every faction.
export function rollPool(c,profile,available=()=>true){
 const owned=new Set(profile.campaign?.owned||[]);
 if(c.familyVersion)for(const f of owned)if(!c.content.generals.some(g=>g.faction===f))owned.delete(f);
 if(!owned.size)return [];
 return c.playable.map(id=>c.byId[id]).filter(r=>r&&r.collectible&&(r.kind==='crew'||r.kind==='spell')&&
  (accessFaction(r)==='neutral'||owned.has(accessFaction(r)))&&(!r.ownerId||has(profile.items,r.ownerId))&&canDrop(r,has(profile.items,r.id))&&available(r.id))
  .sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
}
// Dropping an absent tier and rolling against the remaining weight is the same
// as sharing its odds proportionally between the tiers that are present.
export function effectiveOdds(pool,odds=ECONOMY.odds){
 const tiers=TIERS.filter(t=>odds[t]>0).map(rarity=>({rarity,weight:odds[rarity],cards:pool.filter(r=>r.rarity===rarity).length})).filter(t=>t.cards);
 const total=tiers.reduce((n,t)=>n+t.weight,0);
 return tiers.map(t=>({...t,percent:Math.round(t.weight/total*1000)/10}));
}
export function rollCards(pool,rolls,rng,{odds=ECONOMY.odds,copies=ECONOMY.copies}={}){
 need(pool.length&&nat(rolls)&&rolls>0&&rolls<=10,'No cards are available to roll');
 const pick=max=>{const n=rng(max);need(nat(n)&&n<max,'Invalid private random draw');return n;};
 const tiers=effectiveOdds(pool,odds),total=tiers.reduce((n,t)=>n+t.weight,0);
 return Array.from({length:rolls},()=>{
  let left=pick(total),i=0;while(left>=tiers[i].weight)left-=tiers[i++].weight;
  const group=pool.filter(r=>r.rarity===tiers[i].rarity),card=group[pick(group.length)],[lo,hi]=copies[card.rarity];
  return {id:card.id,count:lo+pick(hi-lo+1)};
 });
}
export function validateDiscovery(d,c){
 if(d===undefined)return;
 need(obj(d),'Invalid discovery progress');
 for(const [id,n] of Object.entries(d)){
  const r=has(c.byId,id)&&c.byId[id];
  need(safeKey(id)&&r&&r.collectible&&(r.kind==='crew'||r.kind==='spell')&&!r.ownerId&&nat(n)&&n>0,'Invalid discovery progress: '+id);
 }
}
