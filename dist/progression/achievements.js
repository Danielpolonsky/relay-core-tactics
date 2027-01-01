// Lifetime achievements. Progress is always read from facts the collection
// already stores, so an existing player's earlier milestones count at once and
// no counter can drift. The saved profile keeps only the IDs already claimed.
// PRIVATE DEFAULTS. An ID names its goal. Never reuse an ID for a different goal.
import {campaignRivalCount} from './campaign-tracks.js';
import {evolutionCount} from './family-save.js';
import {has,obj,safeKey,requireRule as need} from './catalog.js';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const items=(c,s,kind)=>Object.entries(s.items).filter(([id])=>has(c.byId,id)&&(!kind||c.byId[id].kind===kind));
const levels=s=>[...Object.values(s.items)].map(i=>i.level);
// A family signature replaces one release signature of the same crew. The pair
// is one order, whichever of the two cards a save holds or has trained.
const replaced=(c,s,id)=>{const old=has(c.byId,id)&&c.byId[id].replaces;return old&&has(s.items,old)?s.items[old]:null;};
const orders=(c,s)=>items(c,s,'spell').filter(([id])=>!replaced(c,s,id)).length;
const upgrades=(c,s)=>Object.entries(s.items).reduce((n,[id,i])=>n+Math.max(0,i.level-(replaced(c,s,id)?.level??1)),0);
// 'all' means every card that can still be found. Reserves count toward the
// numbered goals, and never stand in for a missing active card.
const found=(c,s,kind)=>c.playable.filter(id=>c.byId[id].kind===kind&&has(s.items,id)).length;
const collectible=(c,kind)=>c.playable.filter(id=>c.byId[id]?.collectible&&c.byId[id].kind===kind).length;
// [goal, gold, training points]. A goal of 'all' follows the live catalog.
const family=(id,name,icon,text,read,tiers,total,complete=read)=>Object.freeze({id,name,icon,text,read,total,complete,tiers:Object.freeze(tiers.map(([goal,gold,points=0])=>Object.freeze({goal,gold,points})))});
export const ACHIEVEMENTS=Object.freeze([
 family('wins','Battle tested','battle',n=>n===1?'Win a battle':'Win '+n+' battles',(c,s)=>s.verifiedWins,
  [[1,60],[5,100],[15,150],[40,250],[100,400,3],[250,700],[500,1200]]),
 family('crew','Full harbor','crew',(n,all)=>all?'Unlock every crew member':'Unlock '+n+' crew',(c,s)=>items(c,s,'crew').length,
  [[8,60],[12,100],[20,150],[30,250],[45,400,3],[70,700],['all',1500]],c=>collectible(c,'crew'),(c,s)=>found(c,s,'crew')),
 family('actions','Deep pockets','cards',(n,all)=>all?'Unlock every action card':'Unlock '+n+' action cards',(c,s)=>orders(c,s),
  [[20,60],[30,100],[50,150],[75,250],[100,400],['all',1500]],c=>collectible(c,'spell'),(c,s)=>found(c,s,'spell')),
 family('levels','Hard at work','training',n=>n===1?'Upgrade a card':'Upgrade cards '+n+' times',(c,s)=>upgrades(c,s),
  [[1,60],[5,80],[15,150],[40,250],[100,400,3],[250,700],[600,1200]]),
 family('evolved','New shapes','evolution',n=>n===1?'Choose an evolution':'Choose '+n+' evolutions',evolutionCount,
  [[1,100],[5,150],[15,250],[40,500],[100,1000]]),
 family('master','Old hands','level',n=>'Reach level '+n+' on any card',(c,s)=>Math.max(0,...levels(s)),
  [[3,60],[5,100],[8,200],[12,400],[15,800]]),
 family('general','Captain’s chair','general',n=>'Reach General level '+n,(c,s)=>Math.max(1,...Object.values(s.generals).map(g=>g.level)),
  [[3,80],[5,120],[8,200],[12,400],[15,800]]),
 family('factions','Every flag','faction',n=>'Unlock '+n+' factions',(c,s)=>s.campaign?.owned?.length||0,
  [[2,150],[3,250],[4,400]]),
 family('rivals','Rival waters','rival',(n,all)=>all?'Defeat every available Campaign rival':n===1?'Defeat a Campaign rival':'Defeat '+n+' Campaign rivals',(c,s)=>s.campaign?.clears?.length||0,
  [[1,60],[3,120],[6,250],['all',500]],(c,s)=>campaignRivalCount(s.campaign)),
 family('arena','Lights on the route','arena',n=>n===1?'Clear an Arena rival':'Clear '+n+' Arena rivals',(c,s)=>s.stageClears.length,
  [[1,60],[5,150],[10,300],[15,500]]),
 family('trophies','High tide','trophy',n=>'Reach '+n+' trophies',(c,s)=>s.ranked?.highTrophies||0,
  [[120,80],[500,200],[1200,350],[2400,600],[4200,1000]]),
 family('trained','Steady hands','training',n=>n===1?'Finish a training goal':'Finish '+n+' training goals',(c,s)=>s.earnedDrops,
  [[1,60],[10,150],[40,300],[120,600]])
]);
const keyOf=(f,t)=>f.id+':'+t.goal;
export function validateAchievements(list){
 if(list===undefined)return;
 // Unknown IDs stay valid. A retired goal must never lock a saved collection.
 need(Array.isArray(list)&&list.length<=1000&&list.every(safeKey)&&new Set(list).size===list.length,'Invalid achievement record');
}
export function viewAchievements(c,s){
 const claimed=new Set(s.achievements||[]);
 // Preserve any prior claim when replacing the fixed twelve-rival goal.
 if(claimed.has('rivals:12'))claimed.add('rivals:all');
 return ACHIEVEMENTS.map(f=>{
  const progress=f.read(c,s),total=f.total?.(c,s)??Infinity;need(nat(progress),'Invalid achievement progress: '+f.id);
  // A roster smaller than an authored goal uses only the final 'all' tier.
  const tiers=f.tiers.filter(t=>t.goal==='all'||t.goal<total).map(t=>{
   const all=t.goal==='all',goal=all?total:t.goal,id=keyOf(f,t),reached=all?f.complete(c,s):progress;
   return {id,goal,progress:Math.min(reached,goal),text:f.text(goal,all),gold:t.gold,points:t.points,status:claimed.has(id)?'claimed':reached>=goal?'ready':'locked'};
  });
  return {id:f.id,name:f.name,icon:f.icon,progress,tiers};
 });
}
export function readyAchievement(c,s,id){
 need(safeKey(id),'Unknown achievement');
 const t=viewAchievements(c,s).flatMap(f=>f.tiers).find(t=>t.id===id);
 need(t,'Unknown achievement');need(t.status!=='claimed','This achievement is already claimed');need(t.status==='ready','Finish this achievement first');
 return t;
}
export const achievementCount=list=>(list||[]).flatMap(f=>f.tiers).filter(t=>t.status==='ready').length;
export const isAchievementView=list=>Array.isArray(list)&&list.every(f=>obj(f)&&safeKey(f.id)&&Array.isArray(f.tiers)&&f.tiers.every(t=>safeKey(t.id)&&nat(t.goal)&&nat(t.progress)&&nat(t.gold)&&nat(t.points)&&['claimed','ready','locked'].includes(t.status)));
