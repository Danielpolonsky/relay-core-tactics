// The full discovery loop: random rolls, thresholds, every reward source,
// server claims, old saves and hostile requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ECONOMY,DAY,periods,rollPool,rollCards,effectiveOdds} from '../dist/progression/economy.js';
import {applyCommand,depositCopies,grantMissing,migrateStarters,normalizePin,validateCollection,viewItem} from '../dist/progression/collection.js';
import {factionKit,grantFaction} from '../dist/progression/campaign.js';
import {advanceRewards,buyPack,claimReward,projectRewards,rewardsDue} from '../server/collection-rewards.mjs';
import {openEarnedChest,projectChestInventory,validateChestLedger} from '../server/chest-economy.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import * as E from '../dist/engine.js';
import {memory,origin} from './chest-ui-qa-harness.mjs';
import {proof,settle,rng,day,launchFixture} from './release-economy-fixture.mjs';
const c=releaseProgressionCatalog(),{content}=c,d={c,content,engine:E};E.configure(content);
const factions=['robots','aliens','squirrels','frost'];
const fresh=(f='robots')=>chooseStarter(d,prepareAccountCollection(d),f);
const started=(f,now=day,random=rng(9))=>{const p=structuredClone(fresh(f));advanceRewards(c,p,now,random);return p;};
const play=(p,over={},random=rng(5))=>settle(p,proof('robots',over),launchFixture,random);

test('Each starter kit grants six level 1 crew, their linked actions, two faction orders and the legal basics only',()=>{
 for(const f of factions){
  const p=fresh(f),kit=factionKit(content,f),crew=Object.keys(p.items).filter(id=>c.byId[id].kind==='crew');
  assert.deepEqual(crew.sort(),[...kit.crew].sort());assert.equal(crew.length,6);assert.equal(kit.orders.length,2);
  for(const id of crew)for(const k of c.byId[id].signatureIds)assert.ok(p.items[k],k);
  const orders=Object.keys(p.items).filter(id=>c.byId[id].kind==='spell'&&!c.byId[id].ownerId);
  assert.deepEqual(orders.filter(id=>c.byId[id].faction===f).sort(),[...kit.orders].sort());
  assert.ok(orders.every(id=>[f,'neutral'].includes(c.byId[id].access??c.byId[id].faction)));
  assert.ok(Object.values(p.items).every(x=>x.level===1&&x.copies===0));
 }
});
test('A second faction kit adds its six crew and keeps earlier levels, discovery copies and General XP',()=>{
 const p=structuredClone(fresh());p.items.patch.level=4;p.generals.matriarch.xp=20;p.generals.matriarch.level=2;
 depositCopies(c,p,'cmd_jam',2);grantFaction(d,p,'aliens');
 assert.equal(p.items.patch.level,4);assert.equal(p.generals.matriarch.xp,20);assert.equal(p.discovery.cmd_jam,2);
 assert.equal(factionKit(content,'aliens').crew.filter(id=>p.items[id]?.level===1).length,6);
});
test('Published odds are 50/28/14/6/2 and absent rarities share their weight proportionally',()=>{
 assert.deepEqual(ECONOMY.odds,{common:50,uncommon:28,rare:14,epic:6,legendary:2});
 const pool=['common','uncommon','rare','epic','legendary'].map(rarity=>({rarity}));
 assert.deepEqual(effectiveOdds(pool).map(x=>x.percent),[50,28,14,6,2]);
 assert.deepEqual(effectiveOdds(pool.slice(0,3)).map(x=>x.percent),[54.3,30.4,15.2]);
 assert.deepEqual(effectiveOdds([pool[0],pool[4]]).map(x=>x.percent),[96.2,3.8]);
 assert.throws(()=>rollCards([],3,rng(1)),/No cards/);
 for(const bad of [-1,1.5,1e9,NaN])assert.throws(()=>rollCards(rollPool(c,fresh()),1,()=>bad),/random draw/);
});
test('Rolls match the odds, are uniform inside a rarity, stay in bundle range and are independent within a chest',()=>{
 const pool=rollPool(c,fresh()),odds=effectiveOdds(pool),random=rng(20261228),n=60000,tiers={},cards={};let repeats=0;
 for(let i=0;i<n;i++){
  const chest=rollCards(pool,3,random);if(new Set(chest.map(x=>x.id)).size<3)repeats++;
  for(const x of chest){const {rarity}=c.byId[x.id],[lo,hi]=ECONOMY.copies[rarity];assert.ok(x.count>=lo&&x.count<=hi);tiers[rarity]=(tiers[rarity]||0)+1;cards[x.id]=(cards[x.id]||0)+1;}
 }
 for(const t of odds){
  assert.ok(Math.abs(tiers[t.rarity]/(3*n)*100-t.percent)<.5,t.rarity+' '+tiers[t.rarity]);
  const seen=pool.filter(r=>r.rarity===t.rarity).map(r=>cards[r.id]||0),expected=tiers[t.rarity]/seen.length;
  const chi=seen.reduce((s,x)=>s+(x-expected)**2/expected,0),df=seen.length-1;
  assert.ok(chi<df+5*Math.sqrt(2*df)+5,t.rarity+' not uniform '+chi+' / '+df);
 }
 assert.ok(repeats>0,'one card may be rolled more than once in a chest');
});
test('The pool is unlocked factions plus neutral cards, includes owned cards, and holds linked actions until their owner joins',()=>{
 const p=structuredClone(fresh()),pool=()=>rollPool(c,p).map(r=>r.id);
 assert.ok(pool().every(id=>['robots','neutral'].includes(c.byId[id].access??c.byId[id].faction)));
 assert.ok(pool().includes('patch')&&pool().includes('family_patch')&&pool().includes('architect'));
 const linked=c.byId.architect.signatureIds;assert.ok(linked.length&&linked.every(id=>!pool().includes(id)));
 grantMissing(c,p,['architect']);assert.ok(linked.every(id=>pool().includes(id)));
 grantFaction(d,p,'frost');assert.ok(pool().includes('icicle'));assert.deepEqual(rollPool(c,prepareAccountCollection(d)),[]);
});
test('A 100 crew roster needs no economy change',()=>{
 const rarity=i=>['common','common','common','uncommon','uncommon','rare','rare','epic','epic','legendary'][i%10],byId={};
 for(let i=0;i<100;i++){const id='crew_'+i,faction=factions[i%4];byId[id]={id,kind:'crew',faction,rarity:rarity(i),collectible:true,signatureIds:['act_'+i]};
  byId['act_'+i]={id:'act_'+i,kind:'spell',faction,rarity:rarity(i+3),ownerId:id,collectible:true,signatureIds:[]};}
 const big={byId,playable:Object.keys(byId)},p={campaign:{owned:factions},items:{crew_0:{}}},pool=rollPool(big,p);
 assert.equal(pool.length,101);assert.equal(effectiveOdds(pool).reduce((n,t)=>n+t.cards,0),101);
 assert.deepEqual(effectiveOdds(pool).map(x=>x.percent),[50,28,14,6,2]);
 const seen=new Set(rollCards(pool,10,rng(4)).map(x=>x.id));assert.ok([...seen].every(id=>byId[id]));
});
test('Thresholds are 12, 8, 5, 4 and 3; reaching one unlocks at once, adds linked actions and keeps the remainder',()=>{
 assert.deepEqual(ECONOMY.unlock,{common:12,uncommon:8,rare:5,epic:4,legendary:3});
 const p=structuredClone(fresh());assert.equal(c.byId.architect.rarity,'rare');
 assert.deepEqual(depositCopies(c,p,'architect',4),{unlocked:false,before:0,after:4,required:5});
 assert.ok(!p.items.architect);let v=viewItem(c,p,'architect');assert.equal(v.status,'locked');assert.equal(v.discoveryCopies,4);assert.equal(v.discoveryRequired,5);
 validateCollection(p,c);
 assert.deepEqual(depositCopies(c,p,'architect',3),{unlocked:true,before:4,after:7,required:5});
 assert.equal(p.items.architect.copies,2);assert.equal(p.items.architect.level,1);assert.equal(p.discovery.architect,undefined);
 for(const id of c.byId.architect.signatureIds)assert.deepEqual(p.items[id],{level:1,copies:0,unlockedEvolutions:[]});
 assert.throws(()=>depositCopies(c,p,'family_wisp',4),/crew member first/);
 // No rarity can unlock from a single roll.
 for(const [t,[,most]] of Object.entries(ECONOMY.copies))assert.ok(most<ECONOMY.unlock[t],t);
});
test('Two hits on one card in a single chest can discover it; both receipts show the bar moving',()=>{
 const x=play(structuredClone(fresh())),id=x.receipt.chestId,chest=x.profile.chestLedger.chests[id];
 chest.sealedDrops=[{id:'architect',count:4},{id:'patch',count:7},{id:'architect',count:3}];
 const o=openEarnedChest(c,x.profile,id,{now:day+1}),[a,b,z]=o.receipt.cards;
 assert.deepEqual(a.discovery,{before:0,after:4,required:5});assert.equal(a.recruited,false);assert.equal(a.copiesAdded,0);
 assert.equal(b.copiesAdded,7);assert.equal(b.discovery,undefined);
 assert.equal(z.recruited,true);assert.equal(z.copiesAdded,2);assert.deepEqual(z.actions,c.byId.architect.signatureIds);
});
test('Wildcards, training and surplus never unlock a card',()=>{
 const p=structuredClone(fresh());p.wildcards.robots=9999;p.stamps=2;p.discovery={architect:4};
 for(const a of [{type:'upgrade',id:'architect',wildcards:1},{type:'track',id:'architect'},{type:'exchange',faction:'robots',points:1}])assert.throws(()=>applyCommand(c,p,a));
 let q=applyCommand(c,p,{type:'track',id:'family_patch'});q=applyCommand(c,q,{type:'exchange',faction:'robots',points:4});
 assert.equal(q.wildcards.robots,9999-4*ECONOMY.exchange.unitsPerPoint);assert.equal(q.stamps,0);
 assert.equal(q.items.family_patch.copies,2*c.rules.researchCopies[c.byId.family_patch.rarity]);
 assert.deepEqual(q.discovery,{architect:4});assert.ok(!q.items.architect);
 for(const points of [0,-1,1.5,100,'2'])assert.throws(()=>applyCommand(c,q,{type:'exchange',faction:'robots',points}));
 assert.throws(()=>applyCommand(c,q,{type:'exchange',faction:'aliens',points:1}),/wildcards/);
 q.items.family_patch.level=c.rules.maxLevel;q.items.family_patch.copies=0;
 assert.throws(()=>applyCommand(c,q,{type:'exchange',faction:'robots',points:1}),/every copy/);
 // A round trip through finished cards always loses value.
 const {wildcardUnit,researchCopies,stampCost}=c.rules;
 for(const t of Object.keys(wildcardUnit))assert.ok(wildcardUnit[t]*researchCopies[t]<ECONOMY.exchange.unitsPerPoint*stampCost,t);
});
test('Old saves: unopened chests keep one-copy unlocks, saved choices stay claimable, points survive, nothing is regranted',()=>{
 const x=play(structuredClone(fresh())),p=x.profile,id=x.receipt.chestId,chest=p.chestLedger.chests[id];
 delete chest.rules;delete chest.odds;chest.sealedDrops=[{id:'architect',count:2},{id:'patch',count:6}];
 delete p.rewards;p.tracked='wisp';p.stamps=2;p.pending['research:9']={grantId:'research:9',choices:[{id:'wisp',count:6}]};
 validateChestLedger(p,c);
 const q=normalizePin(migrateStarters(c,p));assert.equal(q.tracked,null);assert.equal(q.stamps,2);assert.deepEqual(q.items,p.items);
 const o=openEarnedChest(c,q,id,{now:day+9});assert.ok(o.profile.items.architect);assert.equal(o.profile.items.architect.copies,1);assert.equal(o.receipt.cards[0].recruited,true);
 const z=applyCommand(c,o.profile,{type:'claim',grantId:'research:9',choiceId:'wisp'});assert.equal(z.items.wisp.copies,5);
 // Discovery copies held when an older grant unlocks the same card are kept.
 const held=structuredClone(q);held.discovery={wisp:7};
 const w=applyCommand(c,held,{type:'claim',grantId:'research:9',choiceId:'wisp'});assert.equal(w.items.wisp.copies,12);assert.deepEqual(w.discovery,{});
 // A later, lower threshold unlocks instead of stranding or rejecting copies.
 const lowered=structuredClone(q);lowered.discovery={architect:9};validateCollection(lowered,c);
 const m=migrateStarters(c,lowered);assert.equal(m.items.architect.copies,4);assert.equal(migrateStarters(c,m),m);
});
test('Each new day offers one gift, one rotating task and one owned-card task; nothing can be rerolled',()=>{
 let p=started('squirrels');const g=p.rewards;
 assert.deepEqual(g.daily.map(q=>q.kind),['daily','card']);assert.ok(p.items[g.daily[1].id]);assert.ok(!c.byId[g.daily[1].id].ownerId);
 assert.equal(rewardsDue(p,day+3600000),false);const before=JSON.stringify(g.daily);advanceRewards(c,p,day+3600000,rng(77));assert.equal(JSON.stringify(p.rewards.daily),before);
 for(let i=1;i<40;i++){const old=p.rewards.daily.map(q=>q.id);assert.ok(rewardsDue(p,day+i*DAY));advanceRewards(c,p,day+i*DAY,rng(i));p.rewards.daily.forEach((q,k)=>assert.notEqual(q.id,old[k]));}
 validateChestLedger(p,c);assert.equal(Object.keys(p.chestLedger.chests).length,0,'an unclaimed gift is not an earned reward');
});
test('A clock moving backwards never repeats a gift, resets a track or changes a challenge',()=>{
 const id='gift:'+periods(day).day,p=claimReward(c,started(),id,day,rng(3)).profile,frozen=JSON.stringify(p.rewards);
 for(const back of [day-1,day-DAY,day-40*DAY]){
  assert.equal(rewardsDue(p,back),false);const q=structuredClone(p);advanceRewards(c,q,back,rng(8));assert.equal(JSON.stringify(q.rewards),frozen);
  assert.throws(()=>claimReward(c,p,'gift:'+periods(back).day,back,rng(1)),/gift/);
 }
});
test('Only verified battles advance tracks; card and action tasks read the accepted log',()=>{
 let p=started();p.rewards.daily=[{kind:'daily',id:'orders',goal:6,progress:0,claimed:false},{kind:'card',id:'patch',goal:2,progress:0,claimed:false}];
 let x=play(p,{cardUses:{patch:1,ram:4},actionTotals:{orders:4,deploys:5,attacks:2}});
 assert.deepEqual(x.receipt.credit,{gold:40,points:2});assert.deepEqual(x.profile.rewards.daily.map(q=>q.progress),[4,1]);
 x=play(x.profile,{winner:'N',cardUses:{patch:9},actionTotals:{orders:9}});assert.deepEqual(x.profile.rewards.daily.map(q=>q.progress),[6,2]);
 assert.equal(x.profile.rewards.weekly.points,3);assert.equal(x.profile.rewards.reputation.robots.points,3);assert.equal(x.profile.gold,100+40+20);
 const frozen=JSON.stringify(x.profile.rewards);
 for(const over of [{contested:false},{resultReason:'concession',winner:'N'},{completedPlayerTurns:1},{startedAt:day-1000}]){const z=play(x.profile,over);assert.equal(z.receipt.eligible,false);assert.equal(JSON.stringify(z.profile.rewards),frozen);}
 const q=proof('robots'),a=settle(x.profile,q);assert.equal(settle(a.profile,q).profile,a.profile,'one battle credits once');
});
test('Every source grants sealed chests or Gold exactly once and rejects early, repeated, foreign and invented claims',()=>{
 let p=started();const t=periods(day),go=id=>{const x=claimReward(c,p,id,day,rng(12));p=validateChestLedger(x.profile,c);return x.receipt;};
 for(const id of ['daily:'+t.day+':daily','daily:'+t.day+':card','week:'+t.week+':0','season:'+t.season+':0','rep:robots:0'])assert.throws(()=>go(id),/first|Earn more/);
 p.rewards.daily.forEach(q=>q.progress=q.goal);p.rewards.weekly.points=12;p.rewards.seasonal.points=20;p.rewards.reputation.robots={points:50,claimed:[]};
 const paid={};for(const id of ['gift:'+t.day,'daily:'+t.day+':daily','daily:'+t.day+':card','week:'+t.week+':0','week:'+t.week+':2','season:'+t.season+':0','season:'+t.season+':1','rep:robots:0','rep:robots:4'])paid[id]=go(id);
 for(const [id,r] of Object.entries(paid)){
  assert.throws(()=>go(id),/already claimed/);
  if(r.rolls){const chest=p.chestLedger.chests[r.chestId];assert.equal(chest.sealedDrops.length,r.rolls);assert.equal(chest.status,'unopened');}else assert.equal(r.chestId,null);
 }
 assert.equal(paid['week:'+t.week+':2'].rolls,3);assert.equal(paid['rep:robots:4'].rolls,3);assert.equal(p.gold,100+30+40+40+100+120);
 for(const id of ['gift','gift:2020-01-01','daily:'+t.day+':__proto__','week:'+t.week+':99','week:'+t.week+':01','week:2020-01-06:0','rep:frost:0','rep:constructor:0','season:'+t.season+':','pack:1',''])assert.throws(()=>go(id),undefined,id);
 const open=projectChestInventory(p,c);assert.ok(!JSON.stringify(open).includes('sealedDrops'));
 assert.ok(open.chests.every(x=>Math.abs(x.odds.reduce((n,o)=>n+o.percent,0)-100)<.3));
});
test('Gold packs cost earned Gold only and use the same three rolls',()=>{
 const p=started();p.gold=ECONOMY.pack.cost*2-1;
 const x=buyPack(c,p,day,rng(2));assert.equal(x.profile.gold,ECONOMY.pack.cost-1);assert.equal(x.profile.chestLedger.chests[x.receipt.chestId].sealedDrops.length,3);
 assert.throws(()=>buyPack(c,x.profile,day,rng(2)),/more Gold/);assert.equal(p.gold,ECONOMY.pack.cost*2-1);
});
test('Finished but unclaimed rewards become chests and Gold when a day, week or season ends',()=>{
 const p=started();p.rewards.daily.forEach(q=>q.progress=q.goal);p.rewards.weekly.points=9;p.rewards.seasonal.points=18;p.rewards.reputation.robots={points:6,claimed:[]};
 const next=structuredClone(p);advanceRewards(c,next,day+DAY,rng(6));
 assert.deepEqual(Object.values(next.chestLedger.chests).map(x=>x.sourceKind).sort(),['card','daily']);assert.equal(next.rewards.weekly.points,9);
 const later=structuredClone(next);advanceRewards(c,later,day+120*DAY,rng(6));
 assert.equal(later.gold,100+80+100+150+120);assert.equal(Object.values(later.chestLedger.chests).filter(x=>x.sourceKind==='season').length,1);
 assert.equal(later.rewards.weekly.points,0);assert.equal(later.rewards.seasonal.points,0);
 assert.deepEqual(later.rewards.reputation.robots,{points:6,claimed:[]},'reputation has no end date');validateChestLedger(later,c);
});
test('Opened reward history is bounded; unopened chests and battle receipts are never removed',()=>{
 let p=started();p.gold=ECONOMY.pack.cost*40;const first=play(p);p=first.profile;
 for(let i=0;i<40;i++)p=buyPack(c,p,day+1,rng(i+1)).profile;
 const packs=Object.values(p.chestLedger.chests).filter(x=>x.sourceKind==='pack').map(x=>x.id);
 for(const [i,id] of packs.slice(0,37).entries())p=openEarnedChest(c,p,id,{now:day+100+i}).profile;
 const left=Object.values(p.chestLedger.chests);assert.equal(left.filter(x=>x.sourceKind==='pack'&&x.status==='opened').length,30);
 assert.equal(left.filter(x=>x.sourceKind==='pack'&&x.status==='unopened').length,3);assert.ok(p.chestLedger.chests[first.receipt.chestId]);
});

async function host(){
 const store=memory();let now=day;
 const accounts=async r=>{const t=r.headers.get('authorization')?.slice(7);return ['alice','bobby'].includes(t)?Response.json({username:t,decks:[],activeDeck:{}}):Response.json({error:'no'},{status:401});};
 const game=createProgressionAuthority({store,catalog:c,accountsHandler:accounts,now:()=>now,rng:rng(99)});
 const call=async(who,path,body)=>{const r=await game.handler(new Request(origin+path,{method:body?'POST':'GET',headers:{authorization:'Bearer '+who,origin},...(body?{body:JSON.stringify(body)}:{})}));return {status:r.status,data:await r.json()};};
 let seq=0;const view=async who=>(await call(who,'/api/progression')).data;
 const send=async(who,command,over={})=>call(who,'/api/progression',{op:'mutate',command,expectedRevision:(await view(who)).profile.revision,requestId:'request-'+(++seq),...over});
 return {store,game,call,view,send,tick:ms=>now+=ms};
}
test('HTTP: claim, open, discover, upgrade and train through the real account service',async()=>{
 const h=await host();assert.equal((await h.view('alice')).rewards,null);assert.equal((await h.send('alice',{type:'buyPack'})).status,409);
 assert.equal((await h.send('alice',{type:'starter',faction:'robots'})).status,200);
 let v=await h.view('alice');assert.equal(v.rewards.gift.status,'ready');assert.equal(v.rewards.ready,1);assert.ok(v.rewards.odds.length);
 const claimed=await h.send('alice',{type:'claimReward',rewardId:v.rewards.gift.id});assert.equal(claimed.status,200);
 const {chestId}=claimed.data.receipt,opened=await h.call('alice','/api/chests',{op:'open',chestId});assert.equal(opened.data.receipt.cards.length,1);
 v=await h.view('alice');const got=opened.data.receipt.cards[0];assert.ok(v.profile.items[got.id]||v.profile.discovery[got.id]===got.count);
 assert.equal(v.rewards.gift.status,'claimed');
 // Real upgrade and training commands against granted copies.
 await h.game.collections.transact('alice',p=>{const q=structuredClone(p);depositCopies(c,q,'architect',4);depositCopies(c,q,'architect',4);q.wildcards.robots=80;q.revision++;return {profile:q};});
 assert.equal((await h.send('alice',{type:'upgrade',id:'architect'})).status,200);assert.equal((await h.send('alice',{type:'upgrade',id:'architect'})).status,200);
 v=await h.view('alice');assert.equal(v.profile.items.architect.level,3);const choice=viewItem(c,v.profile,'architect').milestones[0].choices.find(x=>x.ready);
 assert.equal((await h.send('alice',{type:'evolve',id:'architect',evolutionId:choice.id})).status,200);
 assert.equal((await h.send('alice',{type:'track',id:'family_patch'})).status,200);assert.equal((await h.send('alice',{type:'exchange',faction:'robots',points:3})).status,200);
 v=await h.view('alice');assert.equal(v.profile.items.family_patch.copies,c.rules.researchCopies[c.byId.family_patch.rarity]);assert.equal(v.profile.wildcards.robots,80-24);
});
test('HTTP: replayed, concurrent, stale, cross-account and forged reward requests change nothing',async()=>{
 const h=await host();for(const who of ['alice','bobby'])await h.send(who,{type:'starter',faction:'robots'});
 const v=await h.view('alice'),body={op:'mutate',command:{type:'claimReward',rewardId:v.rewards.gift.id},expectedRevision:v.profile.revision,requestId:'same-request'};
 const all=await Promise.all(Array.from({length:6},()=>h.call('alice','/api/progression',body)));
 assert.ok(all.every(x=>x.status===200));assert.equal(new Set(all.map(x=>x.data.receipt.chestId)).size,1);
 const race=await Promise.all(Array.from({length:4},(_,i)=>h.call('alice','/api/progression',{...body,requestId:'other-request-'+i})));assert.ok(race.every(x=>x.status===409));
 const chests=(await h.call('alice','/api/chests')).data.chests;assert.equal(chests.length,1);
 assert.equal((await h.call('bobby','/api/chests',{op:'open',chestId:chests[0].id})).status,404);
 const opens=await Promise.all(Array.from({length:5},()=>h.call('alice','/api/chests',{op:'open',chestId:chests[0].id})));assert.equal(new Set(opens.map(x=>JSON.stringify(x.data.receipt))).size,1);
 const frozen=JSON.stringify((await h.view('alice')).profile);
 for(const command of [{type:'claimReward',rewardId:v.rewards.gift.id},{type:'claimReward',rewardId:v.rewards.gift.id,now:day+DAY},{type:'claimReward',rewardId:'daily:'+v.rewards.day+':daily',progress:99},
  {type:'claimReward'},{type:'buyPack',gold:0},{type:'buyPack',rolls:10},{type:'exchange',faction:'robots',points:-3},{type:'exchange',faction:'__proto__',points:1},{type:'grant',id:'architect'},{type:'track',id:'architect'},{type:'upgrade',id:'architect',wildcards:0}])
  assert.ok([400,409].includes((await h.send('alice',command)).status),JSON.stringify(command));
 assert.equal((await h.call('mallory','/api/progression',body)).status,401);
 assert.equal(JSON.stringify((await h.view('alice')).profile),frozen);
});
test('HTTP: the day changes only with the server clock, once, and yesterday’s finished challenges wait in chests',async()=>{
 const h=await host();await h.send('alice',{type:'starter',faction:'frost'});const v=await h.view('alice');
 await h.game.collections.transact('alice',p=>{const q=structuredClone(p);q.rewards.daily[1].progress=q.rewards.daily[1].goal;q.revision++;return {profile:q};});
 h.tick(DAY);const views=await Promise.all(Array.from({length:5},()=>h.view('alice')));
 assert.equal(new Set(views.map(x=>x.profile.revision)).size,1);assert.equal(new Set(views.map(x=>JSON.stringify(x.rewards.daily))).size,1);
 assert.equal((await h.call('alice','/api/chests')).data.chests.filter(x=>x.sourceKind==='card').length,1);
 const late=await h.send('alice',{type:'claimReward',rewardId:v.rewards.gift.id});assert.equal(late.status,409);assert.match(late.data.error,/new daily gift/);
 assert.equal((await h.send('alice',{type:'claimReward',rewardId:views[0].rewards.gift.id})).status,200);
});
test('HTTP: a lost response after commit still yields one chest on retry',async()=>{
 const h=await host();await h.send('alice',{type:'starter',faction:'robots'});const v=await h.view('alice');
 const body={op:'mutate',command:{type:'claimReward',rewardId:v.rewards.gift.id},expectedRevision:v.profile.revision,requestId:'lost-response'};
 h.store.loseAfterCommit();assert.equal((await h.call('alice','/api/progression',body)).status,503);
 const retry=await h.call('alice','/api/progression',body);assert.equal(retry.status,200);assert.ok(retry.data.receipt.chestId);
 assert.equal((await h.call('alice','/api/chests')).data.chests.length,1);
});
test('Projected view exposes status and odds but no sealed result or ledger',()=>{
 const v=projectRewards(c,started(),day),text=JSON.stringify(v);assert.ok(!/sealed|claim:/.test(text));
 assert.equal(v.endsIn.day,12*3600000);assert.equal(v.weekly.steps.length,3);assert.equal(v.season.steps.length,10);assert.equal(v.reputation[0].steps.length,10);
 assert.ok(!readFileSync(new URL('../dist/progression/economy.js',import.meta.url),'utf8').match(/price|usd|stripe|purchase/i));
});
