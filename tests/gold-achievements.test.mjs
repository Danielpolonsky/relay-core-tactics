// Gold balances, upgrade costs, old saves and individually claimed achievements.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ECONOMY,DAY,upgradeGold} from '../dist/progression/economy.js';
import {applyCommand,migrateGold,newCollection,validateCollection,viewItem} from '../dist/progression/collection.js';
import {ACHIEVEMENTS,viewAchievements} from '../dist/progression/achievements.js';
import {openProgression} from '../dist/progression/storage.js';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {createAuthoritativeCollectionStore} from '../server/chest-service.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import * as E from '../dist/engine.js';
import {memory,origin} from './chest-ui-qa-harness.mjs';
import {proof,settle,rng,day,launchFixture} from './release-economy-fixture.mjs';
const c=releaseProgressionCatalog(),{content}=c,d={c,content,engine:E};E.configure(content);
const fresh=(f='robots')=>chooseStarter(d,prepareAccountCollection(d),f);
const copyOf=structuredClone,up=(p,id,wildcards=0)=>applyCommand(c,p,{type:'upgrade',id,wildcards});
const claim=(p,id)=>applyCommand(c,p,{type:'achievement',id});
const tier=(p,id)=>viewAchievements(c,p).flatMap(f=>f.tiers).find(t=>t.id===id);
const old=p=>{const q=copyOf(p);delete q.gold;delete q.achievements;return q;};

test('Gold costs rise with level, cover every level and keep the first evolution within the starting balance',()=>{
 const costs=ECONOMY.gold.upgrade;assert.equal(costs.length,c.rules.maxLevel-1);
 assert.ok(costs.every((n,i)=>Number.isSafeInteger(n)&&n>0&&(!i||n>costs[i-1])));
 const first=c.rules.evolutionLevels[0];assert.ok(costs.slice(0,first-1).reduce((a,b)=>a+b)*3<=ECONOMY.gold.start,'three crew can reach their first evolution before any income');
 assert.ok(costs.slice(0,first-1).reduce((a,b)=>a+b)<=ECONOMY.battle.winGold,'one win pays for a first evolution');
});
test('An upgrade spends copies and Gold together, and a refusal changes neither',()=>{
 const p=copyOf(fresh());assert.equal(p.gold,100);p.items.patch.copies=50;
 const v=viewItem(c,p,'patch');assert.equal(v.goldRequired,10);assert.equal(v.goldOwned,100);assert.equal(v.status,'ready');
 let q=up(p,'patch');assert.equal(q.gold,90);assert.equal(q.items.patch.level,2);assert.equal(p.gold,100);
 q.gold=upgradeGold(2)-1;const before=JSON.stringify(q);
 assert.notEqual(viewItem(c,q,'patch').status,'ready');assert.throws(()=>up(q,'patch'),/Not enough Gold/);assert.equal(JSON.stringify(q),before);
 q.gold++;q=up(q,'patch');assert.equal(q.gold,0);assert.throws(()=>up(q,'patch'),/Not enough Gold/);
 const poor=copyOf(fresh());poor.wildcards.robots=500;poor.gold=0;assert.throws(()=>up(poor,'patch',viewItem(c,poor,'patch').copiesRequired),/Not enough Gold/,'wildcards replace copies, never Gold');
});
test('A balance is always a whole, nonnegative number',()=>{
 for(const gold of [-1,1.5,NaN,'9',null,Infinity]){const p=copyOf(fresh());p.gold=gold;assert.throws(()=>validateCollection(p,c),/Invalid Gold/,String(gold));}
});
test('An old save gets Gold once: the new-player balance or every upgrade its copies already reach',()=>{
 const small=old(fresh());assert.equal(migrateGold(c,small).gold,100);assert.ok(!('gold' in small));
 const big=old(fresh());for(const id of ['patch','pulse','magnetar'].filter(id=>big.items[id]))big.items[id].copies=60;big.revision=7;
 let p=migrateGold(c,big);assert.equal(p.revision,8);assert.ok(p.gold>100);assert.equal(migrateGold(c,p),p);
 for(const id of Object.keys(p.items))while(viewItem(c,p,id).status==='ready')p=up(p,id);
 assert.equal(p.gold,0,'the grant pays exactly for the upgrades that were already ready');
 for(const id of Object.keys(p.items)){const v=viewItem(c,p,id);if(c.byId[id].legacy){assert.equal(v.status,'gated');assert.equal(v.copiesRequired,null);}else assert.ok(v.level===15||v.copiesOwned<v.copiesRequired);}
 const spent=copyOf(p);assert.equal(migrateGold(c,spent).gold,0,'an empty balance is not an old save');
});
test('Server load migrates an old account once even when reads race',async()=>{
 const store=memory(),collections=createAuthoritativeCollectionStore({store,catalog:c}),p=old(fresh());p.verifiedWins=20;
 await store.set('collections/alice',JSON.stringify({version:1,owner:'alice',profile:p}),{onlyIfNew:true});
 const reads=await Promise.all(Array.from({length:6},()=>collections.loadAccountCollection('alice')));
 assert.ok(reads.every(x=>x.gold===100&&x.revision===p.revision+1));
 assert.deepEqual(reads[0].items,p.items);assert.equal(reads[0].verifiedWins,20);
});
test('The device collection follows the same Gold and achievement rules',async()=>{
 let saved=old(newCollection(c,{starters:['patch','volt']}));saved.verifiedWins=5;
 const storage={transact:async(k,fn)=>saved=fn(saved)},g=await openProgression({catalog:c,storage});
 assert.equal(g.snapshot().gold,100);await g.dispatch({type:'achievement',id:'wins:5'});assert.equal(g.snapshot().gold,200);
 await assert.rejects(g.dispatch({type:'achievement',id:'wins:5'}),/already claimed/);assert.equal(saved.gold,200);
 const again=await openProgression({catalog:c,storage});assert.equal(again.snapshot().gold,200);assert.deepEqual(again.snapshot().achievements,['wins:5']);
});
test('Battles pay Gold without limit on repeat days, once per battle',()=>{
 let p=copyOf(fresh());const start=p.gold;
 for(let i=0;i<3;i++){const q=proof('robots',{matchId:'gold-'+i,startedAt:day+i*DAY,endedAt:day+i*DAY+100000});const x=settle(p,q,launchFixture,rng(3));p=x.profile;assert.equal(settle(p,q,launchFixture,rng(3)).profile.gold,p.gold);}
 assert.equal(p.gold,start+3*ECONOMY.battle.winGold);
});
test('Achievements have unique IDs, rising goals and mostly Gold rewards',()=>{
 const p=fresh(),all=viewAchievements(c,p).flatMap(f=>f.tiers);assert.equal(new Set(all.map(t=>t.id)).size,all.length);assert.ok(all.length>=45);
 assert.ok(all.every(t=>t.gold>0));assert.ok(all.filter(t=>t.points).length<all.length/10);
 for(const f of viewAchievements(c,p))assert.ok(f.tiers.every((t,i)=>t.goal>0&&(!i||t.goal>f.tiers[i-1].goal)&&(!i||t.gold>=f.tiers[i-1].gold)),f.id);
 assert.equal(all.filter(t=>t.status==='ready').length,0,'a new account has earned nothing yet');
 for(const kind of ['crew','actions']){const f=viewAchievements(c,p).find(x=>x.id===kind),size=c.playable.filter(id=>c.byId[id].collectible&&c.byId[id].kind===(kind==='crew'?'crew':'spell')).length;assert.equal(f.tiers.at(-1).goal,size);assert.ok(f.tiers.slice(0,-1).every(t=>t.goal<size));}
});
test('Earlier milestones count for an existing player and each reward is claimed alone, once',()=>{
 let p=copyOf(fresh());p.verifiedWins=41;p.items.patch.level=9;p.items.patch.unlockedEvolutions=[c.byId.patch.milestones[0].choices[0].id];
 p.generals.matriarch.xp=45;p.generals.matriarch.level=3;p.stageClears=['a','b'];p=validateCollection(p,c);
 const ready=viewAchievements(c,p).flatMap(f=>f.tiers).filter(t=>t.status==='ready').map(t=>t.id);
 assert.deepEqual(ready.sort(),['wins:1','wins:5','wins:15','wins:40','levels:1','levels:5','evolved:1','master:3','master:5','master:8','general:3','arena:1'].sort());
 let gold=p.gold;for(const id of ready){const pay=tier(p,id).gold;p=claim(p,id);gold+=pay;assert.equal(p.gold,gold);assert.equal(tier(p,id).status,'claimed');assert.throws(()=>claim(p,id),/already claimed/);}
 for(const id of ['wins:100','wins:2','wins','__proto__','constructor','',null,undefined,'wins:NaN'])assert.throws(()=>claim(p,id),undefined,String(id));
 assert.equal(p.gold,gold);
});
test('A Training Point reward trains the pinned card, or waits for the next one',()=>{
 let p=copyOf(fresh());p.verifiedWins=100;p.stamps=1;
 let q=claim(p,'wins:100');assert.equal(q.stamps,4);q=applyCommand(c,q,{type:'track',id:'patch'});
 const pays=c.rules.researchCopies[c.byId.patch.rarity];assert.equal(q.stamps,1);assert.equal(q.items.patch.copies,pays);
 p.tracked='patch';p=claim(p,'wins:100');assert.equal(p.stamps,1);assert.equal(p.items.patch.copies,pays);
});
test('A saved claim survives a retired goal, and a repeated or malformed list is refused',()=>{
 const p=copyOf(fresh());p.achievements=['retired:9'];validateCollection(p,c);
 for(const bad of [['wins:1','wins:1'],[3],{},'wins:1']){p.achievements=bad;assert.throws(()=>validateCollection(p,c),/achievement record/);}
 assert.ok(ACHIEVEMENTS.every(f=>f.tiers.length));
});
test('HTTP: achievement and upgrade races, replays and forged balances pay or spend once',async()=>{
 const store=memory(),accounts=async r=>{const w=r.headers.get('authorization')?.slice(7);return new Response(JSON.stringify(w==='alice'?{username:'alice',decks:[]}:{}),{status:w==='alice'?200:401});};
 const game=createProgressionAuthority({store,catalog:c,accountsHandler:accounts,now:()=>day,rng:rng(4)});
 const call=async body=>{const r=await game.handler(new Request(origin+'/api/progression',{method:body?'POST':'GET',headers:{authorization:'Bearer alice',origin},...(body?{body:JSON.stringify(body)}:{})}));return {status:r.status,data:await r.json()};};
 let seq=0;const view=async()=>(await call()).data,send=async command=>call({op:'mutate',command,expectedRevision:(await view()).profile.revision,requestId:'request-'+(++seq)});
 await send({type:'starter',faction:'robots'});
 await game.collections.transact('alice',p=>{const q=copyOf(p);q.verifiedWins=5;q.items.patch.copies=20;q.gold=10;q.revision++;return {profile:q};});
 let v=await view();assert.equal(v.profile.gold,10);assert.equal(v.achievements.find(f=>f.id==='wins').tiers.filter(t=>t.status==='ready').length,2);
 const at=v.profile.revision,race=(command,n=5)=>Promise.all(Array.from({length:n},(_,i)=>call({op:'mutate',command,expectedRevision:at,requestId:'race-'+command.id+'-'+i})));
 assert.equal((await race({type:'achievement',id:'wins:1'})).filter(x=>x.status===200).length,1);
 v=await view();assert.equal(v.profile.gold,70);
 const body={op:'mutate',command:{type:'upgrade',id:'patch'},expectedRevision:v.profile.revision,requestId:'same-upgrade'};
 assert.ok((await Promise.all([1,2,3].map(()=>call(body)))).every(x=>x.status===200));
 v=await view();assert.equal(v.profile.gold,60);assert.equal(v.profile.items.patch.level,2);
 for(const command of [{type:'achievement',id:'wins:1'},{type:'achievement',id:'wins:15'},{type:'achievement',id:'wins:5',gold:9999},{type:'achievement'},{type:'gold',amount:50},{type:'upgrade',id:'patch',gold:0}])
  assert.ok([400,409].includes((await send(command)).status),JSON.stringify(command));
 assert.equal((await view()).profile.gold,60);
});
