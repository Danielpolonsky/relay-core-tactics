import {rulesHeaders} from '../dist/family/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as E from '../dist/engine.js';
import {RankedRoom} from '../dist/ranked-online.js';
import {openAccountCollectionUI} from '../dist/progression/account-ui-session.js';
import content from '../dist/content.json' with {type:'json'};
import {createBot} from '../dist/bot.js';
import {grantMissing,validateCollection} from '../dist/progression/collection.js';
import {stagingProgressionCatalog,releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {compileRelease} from '../dist/progression/release.js';
import design from '../dist/campaign/catalog.private.json' with {type:'json'};
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {createAccountsHandler} from '../server/accounts.mjs';
import {cloudflareStore} from '../server/cloudflare-store.mjs';
import {createRoomsHandler} from '../server/rooms.mjs';
import {LIVE_REWARD_POLICY,newRankedProgress} from '../server/release-economy.mjs';
import {rankedBotSelection,rankedAITraining} from '../server/ranked-ai.mjs';
import {BOT_PROFILES,opponentDeck} from '../dist/bot-opponents.js';
import winPaths from './ultimate-campaign-wins.json' with {type:'json'};

E.configure(content);
const c=stagingProgressionCatalog(),origin='https://relay.test',policy={...LIVE_REWARD_POLICY,status:'private-test'};
const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
function fixture(t,{fallbackIndex=0,clockSeed=null,historicalPlanner=false}={}){
 const dir=mkdtempSync(join(tmpdir(),'relay-authority-')),file=join(dir,'data.sqlite');
 let sqlite,lose=null,at=Date.parse('2026-12-23T16:00:00Z'),uid=0;
 function open(){
  sqlite=new DatabaseSync(file);
  sqlite.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'));
  const db={withSession(mode){assert.equal(mode,'first-primary');return this;},prepare(sql){return{bind(...args){return{async first(){
   const row=sqlite.prepare(sql).get(...args)||null;
   if(row&&lose&&sql.includes('RETURNING')&&args[0]===lose.ns&&args[1]?.startsWith(lose.prefix)){lose=null;throw Error('Synthetic lost response after SQL commit');}
   // CAS UPDATE args = [value,namespace,key,version]
   if(row&&lose&&sql.startsWith('UPDATE')&&args[1]===lose.ns&&args[2]?.startsWith(lose.prefix)){lose=null;throw Error('Synthetic lost response after SQL commit');}
   return row;
  }};}};}};
  const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>at,signupLimit:100});
  const h=createProgressionAuthority({store:cloudflareStore(db,'progression'),accountsHandler:accounts,catalog:historicalPlanner?c.legacyCatalog:c,policy,allowPrivateTest:true,now:()=>at,
   rng:max=>0,journalOptions:{seedFor:s=>s.kind==='ranked-ai'&&clockSeed!==null?clockSeed:s.stageId?seed(s.stageId):seed('squirrels-stash-keepers'),firstFor:()=> 'S',...(historicalPlanner?{bot:createBot()}:{})},
   matchmakerOptions:{idFor:()=>('fixture-'+String(++uid).padStart(10,'0')),coin:()=>0,selectFallback:args=>rankedBotSelection({...args,random:max=>Math.min(fallbackIndex,max-1)})}});
  const rooms=createRoomsHandler(cloudflareStore(db,'rooms'),{now:()=>at,collectionService:h.collectionRoomService});
  return {h,accounts,rooms};
 }
 let app=open();
 t.after(()=>{sqlite.close();rmSync(dir,{recursive:true,force:true});});
 async function request(path,token,body,extra={}){
  const opts={method:body===undefined?'GET':'POST',headers:{...rulesHeaders(),origin,authorization:token?'Bearer '+token:'',...extra},...(body!==undefined?{body:JSON.stringify(body)}:{})};
  const req=new Request(origin+path,opts),handler=path.startsWith('/api/accounts')?app.accounts:path.startsWith('/api/rooms')?app.rooms:app.h.handler;
  const r=await handler(req);return {statusCode:r.status,...await r.json()};
 }
 async function signup(name,decks=[]){
  const r=await request('/api/accounts',null,{op:'signup',username:name,password:'fixture-password',decks});
  assert.equal(r.statusCode,201,JSON.stringify(r));return r.token;
 }
 const profile=token=>request('/api/progression',token);
 const ranked=(token,body)=>request('/api/ranked',token,body);
 const mutate=async(token,command,opts={})=>{
  const p=await profile(token);assert.equal(p.statusCode,200,JSON.stringify(p));
  return request('/api/progression',token,{op:'mutate',command,expectedRevision:p.profile.revision,requestId:'mutation-'+String(++uid).padStart(8,'0'),...opts});
 };
 return {signup,request,profile,ranked,mutate,get h(){return app.h},tick:ms=>at+=ms,
  lose:(prefix,ns='progression')=>{lose={prefix,ns};},
  restart(){sqlite.close();app=open();}};
}
async function owned(f,name,faction='robots'){
 const token=await f.signup(name);const p=await f.profile(token);
 assert.equal(p.statusCode,200,JSON.stringify(p));assert.equal(p.campaign.needsStarter,true);
 const r=await f.mutate(token,{type:'starter',faction});assert.equal(r.statusCode,200,JSON.stringify(r));return token;
}
const deck=id=>E.completeDeck(content.assaultPresets.find(x=>x.id===id));
const rowHas=(p,id)=>Object.hasOwn(p.profile.items,id);
const noSecrets=r=>{const text=JSON.stringify(r);for(const x of ['sealedDrops','authorizationHash','serverSnapshot','tokenHash','commandReceipts','rankedPairs','pairWins'])assert.ok(!text.includes('"'+x+'"'),x);};
const battleMove=(f,token,r,command,seq)=>f.ranked(token,{op:'command',matchId:r.room.id,revision:r.room.revision,requestId:'move-'+String(seq).padStart(8,'0'),command});
test('Release gate does not fabricate missing branch evidence',()=>{
 assert.throws(()=>compileRelease({content,rows:design.rows,rules:design.rules,evidence:null}),/release blocked|combat cases/);
 assert.equal(releaseProgressionCatalog().releaseChecked,true);
});
test('D1 auth enrollment is idempotent, saved decks remain recipes; no client holdings or fake unlock',async t=>{
 const f=fixture(t),d=deck('assault_aliens_easy'),alice=await f.signup('Alice',[d]);
 const [a,b]=await Promise.all([f.profile(alice),f.profile(alice)]);
 assert.equal(a.owner,'alice');assert.deepEqual(a.profile,b.profile);assert.ok(a.campaign.needsStarter);
 assert.equal(a.decks.find(x=>x.id===d.id).owned,false);
 assert.equal((await f.profile('alice.'+'a'.repeat(64))).statusCode,401);
 assert.equal((await f.request('/api/progression',alice,undefined,{origin:'https://evil.test'})).statusCode,403);
 assert.equal((await f.mutate(alice,{type:'starter',faction:'robots',items:{patch:{level:15}}})).statusCode,400);
 const r=await f.mutate(alice,{type:'starter',faction:'robots'},{requestId:'starter-idempotency-1',expectedRevision:0});assert.equal(r.statusCode,200,JSON.stringify(r));
 assert.equal((await f.request('/api/progression',alice,{op:'mutate',command:{type:'starter',faction:'robots'},requestId:'starter-idempotency-1',expectedRevision:0})).statusCode,200);
 assert.equal((await f.request('/api/progression',alice,{op:'mutate',command:{type:'starter',faction:'aliens'},requestId:'starter-idempotency-1',expectedRevision:0})).statusCode,409);
 assert.equal((await f.mutate(alice,{type:'starter',faction:'aliens'})).statusCode,409);
 assert.equal((await f.ranked(alice,{op:'queue',deckId:d.id})).statusCode,409);
 assert.equal((await f.ranked(alice,{op:'start',mode:'campaign',stageId:'aliens-rupture-grove'})).statusCode,409);
 assert.equal((await f.mutate(alice,{type:'upgrade',id:'patch',wildcards:999})).statusCode,409);
 assert.equal((await f.mutate(alice,{type:'claim',grantId:'fake-grant',choiceId:'wisp'})).statusCode,409);
 assert.equal((await f.mutate(alice,{type:'enterArena',arenaId:'rank-entry:mushroom-grotto'})).statusCode,409);
 const p=await f.profile(alice);assert.deepEqual(p.campaign.tracks.filter(x=>x.owned).map(x=>x.faction),['robots']);assert.equal(p.arena.trophies,0);assert.ok(!rowHas(p,'wisp'));assert.ok(p.decks.some(x=>x.id===d.id&&!x.owned));
 assert.equal((await f.request('/api/accounts',alice)).decks.find(x=>x.id===d.id).name,d.name);noSecrets(p);
 f.restart();assert.deepEqual((await f.profile(alice)).profile,p.profile);
});
test('Two signed-in browsers really match; duplicate queue, stale turn, hidden hands, forged result and foreign seat all denied; response-loss retry and D1 restart',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','squirrels'),other=await owned(f,'carol','frost');
 assert.equal((await f.ranked(a,{op:'queue',opponent:'bobby'})).statusCode,400);
 const q=await Promise.all([f.ranked(a,{op:'queue'}),f.ranked(a,{op:'queue'})]);assert.ok(q.every(x=>x.status==='queued'));
 const rB=await f.ranked(b,{op:'queue'});assert.equal(rB.statusCode,200,JSON.stringify(rB));assert.equal(rB.status,'matched');
 const rA=await f.ranked(a);assert.equal(rA.room.id,rB.room.id);assert.notEqual(rA.room.you,rB.room.you);assert.equal(rA.room.progression.cap,4);
 assert.ok(rA.room.state.players[rB.room.you].hand.every(x=>x.includes(':hidden-hand:')));assert.ok(rA.room.state.players[rA.room.you].drawPile.every(x=>x.includes(':hidden-draw:')));
 assert.deepEqual(rA.room.state.rngByTeam,{S:1,N:1});assert.deepEqual(rA.room.state.history,[]);noSecrets(rA);
 assert.equal((await f.ranked(a,{op:'queue'})).room.id,rA.room.id);assert.equal((await f.ranked(a,{op:'cancel'})).statusCode,409);
 const first=rA.room.state.activeTeam===rA.room.you?a:b,second=first===a?b:a,one=first===a?rA:rB;
 assert.equal((await battleMove(f,other,one,{type:'end'},1)).statusCode,403);
 assert.equal((await battleMove(f,second,one,{type:'end'},1)).statusCode,403);
 assert.equal((await battleMove(f,first,one,{type:'concede',team:E.other(one.room.you)},2)).statusCode,403);
 assert.equal((await f.ranked(first,{op:'command',matchId:one.room.id,revision:0,requestId:'move-99999999',command:{type:'end'},winner:'S'})).statusCode,400);
 f.lose('reward-matches/');
 const lost=await battleMove(f,first,one,{type:'end'},3);assert.equal(lost.statusCode,503);
 f.restart();const recovered=await battleMove(f,first,one,{type:'end'},3);assert.equal(recovered.statusCode,200,JSON.stringify(recovered));assert.equal(recovered.room.revision,1);
 assert.equal((await battleMove(f,first,one,{type:'concede'},3)).statusCode,409);
 assert.equal((await battleMove(f,first,one,{type:'end'},4)).statusCode,409);
 const finish=await battleMove(f,second,recovered,{type:'concede'},5);
 assert.equal(finish.statusCode,200,JSON.stringify(finish));assert.equal(finish.room.phase,'ended');assert.equal(finish.reward.receipt.eligible,false);assert.equal(finish.reward.receipt.ranked.change,0);
 const pa=await f.profile(a),pb=await f.profile(b);assert.equal(pa.arena.trophies,0);assert.equal(pb.arena.trophies,0);
 assert.equal((await f.ranked(other,{op:'recover',matchId:one.room.id})).statusCode,403);
 assert.equal((await f.ranked(a,{op:'leave'})).status,'idle');assert.equal((await f.ranked(b,{op:'leave'})).status,'idle');
});
test('Queue expiry and cancellation do not strand seats; ranked idle timeout is canonical, with no fabricated competitive reward',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','squirrels');
 assert.equal((await f.ranked(a,{op:'queue'})).status,'queued');
 f.tick(121000);assert.equal((await f.ranked(a)).status,'idle');
 await f.ranked(a,{op:'queue'});await f.ranked(a,{op:'cancel'});assert.equal((await f.ranked(a)).status,'idle');
 await f.ranked(a,{op:'queue'});const r=await f.ranked(b,{op:'queue'});assert.equal(r.status,'matched');
 f.tick(20*60_000+1000);const retired=await f.ranked(a);assert.equal(retired.room.phase,'ended');assert.equal(retired.room.timedOutSeat,'S');assert.equal((await f.ranked(b)).room.phase,'ended');
 assert.equal((await f.ranked(a,{op:'recover',matchId:r.room.id})).receipt.eligible,false);
 assert.equal(retired.reward.chest,null);
 assert.equal((await f.profile(a)).arena.trophies,0);assert.equal((await f.ranked(a,{op:'leave'})).status,'idle');
 assert.equal((await f.ranked(b,{op:'leave'})).status,'idle');
});
test('Real canonical campaign first and second rival unlock faction in same settlement CAS; replay/durable chest recovery exactly-once',async t=>{
 // Historical golden human command corpus predates the edge policy; retain
 // its original opponent only for exact replay. Current policy has independent
 // complete HTTP campaign and ranked tests in edge-bot-authority.test.mjs.
 E.configure(c.legacyCatalog.content);
 t.after(()=>E.configure(content));
 const f=fixture(t,{historicalPlanner:true}),a=await owned(f,'alice');
 const matches=[];
 for(const win of winPaths[0]){
  let r=await f.ranked(a,{op:'start',mode:'campaign',stageId:win.opponentId,deckId:'assault_robots_easy'});
  assert.equal(r.statusCode,200,JSON.stringify(r));assert.equal(r.room.stageId,win.opponentId);
  let i=0,j=0;const id=r.room.id;
  while(r.room.phase==='playing'&&j<500){
   f.tick(1600);
   if(r.room.state.activeTeam==='S'){
    const cmd=win.commands[i++];assert.ok(cmd,'Recorded legal human strategy exhausted');
    r=await battleMove(f,a,r,cmd,j+10000);
   }else r=await f.ranked(a);
   assert.equal(r.statusCode,200,JSON.stringify(r));j++;
  }
  assert.equal(r.room.phase,'ended');assert.equal(r.room.state.winner,'S');assert.equal(r.rewardPending,false);assert.ok(r.reward.receipt.campaign?.firstClear);
  matches.push(id);
  const previous=await f.profile(a);assert.equal(previous.campaign.tracks.find(t=>t.faction==='squirrels').cleared,matches.length);
  assert.equal(previous.campaign.tracks.find(t=>t.faction==='squirrels').owned,matches.length===2);
  const rival=previous.campaign.tracks.flatMap(track=>track.opponents).find(r=>r.id===win.opponentId);
  assert.equal(rival.researchPaid,r.reward.receipt.eligible);
  const receipt=await f.ranked(a,{op:'recover',matchId:id});assert.deepEqual(receipt.receipt,r.reward.receipt);
  assert.deepEqual((await f.profile(a)).profile,previous.profile);
  if(r.reward.chest){
   f.lose('collections/');
   const open=await f.request('/api/chests',a,{op:'open',chestId:r.reward.chest.id});
   assert.equal(open.statusCode,503);f.restart();
   const after=await f.request('/api/chests',a,{op:'open',chestId:r.reward.chest.id});
   assert.equal(after.statusCode,200,JSON.stringify(after));assert.equal(after.chest.status,'opened');
   const again=await f.request('/api/chests',a,{op:'open',chestId:r.reward.chest.id});assert.deepEqual(again.receipt,after.receipt);noSecrets(again);
  }
  assert.equal((await f.ranked(a,{op:'leave'})).status,'idle');
 }
 const p=await f.profile(a);assert.equal(p.campaign.tracks.find(t=>t.faction==='squirrels').owned,true);assert.ok(p.decks.some(x=>x.id==='assault_squirrels_easy'&&x.owned));assert.equal(p.arena.trophies,0);
});

test('Competitive ranked game reaches a real win through two authenticated players, awards only canonical trophies/XP, and recovers a lost terminal settlement',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','squirrels');
 const enemy=deck('assault_bramble_stash');
 // QA simulates legitimately acquired cards for the second player; the rank
 // queue itself still validates the real stored collection and authored deck.
 await f.h.collections.transact('bobby',p=>{const out=structuredClone(p);grantMissing(c,out,[...enemy.characters,...enemy.commonCards]);out.revision++;return {profile:validateCollection(out,c)};});
 await f.ranked(b,{op:'queue',deckId:enemy.id});
 let ra=await f.ranked(a,{op:'queue',deckId:'assault_robots_easy'}),rb=await f.ranked(b);
 assert.equal(ra.room.you,'S');assert.equal(rb.room.you,'N');
 const id=ra.room.id,players={S:createBot(),N:createBot()};let steps=0,r=ra;
 // Ranked has its own opening rule. The old Campaign transcript must still
 // replay there, but these players must react to the actual board here.
 assert.equal(ra.room.state.openingRule,'ranked-reply-v1');
 assert.equal(rb.room.state.openingRule,ra.room.state.openingRule);
 for(const view of [ra,rb]){
  const s=view.room.state;
  assert.equal(E.general(s,s.firstTeam).shield,0);
  assert.equal(E.general(s,E.other(s.firstTeam)).shield,1);
 }
 while(r.room.phase==='playing'&&steps<500){
  f.tick(1600);const full=await f.h.journal.serverSnapshot(id),side=full.state.activeTeam;
  if(full.state.globalTurn===2&&full.state.players.N.energy===3)assert.ok(E.openingReply(full.state));
  const command=players[side]({...full.state,difficulty:side==='S'?'easy':'very-easy'});
  assert.ok(command,'Actual legal ranked strategy exhausted');
  if(E.apply(full.state,command).phase==='ended')f.lose('collections/');
  r=await battleMove(f,side==='S'?a:b,r,command,20000+steps++);
  assert.equal(r.statusCode,200,JSON.stringify(r));
 }
 assert.equal(r.room.phase,'ended');assert.equal(r.room.state.winner,'S');
 const proof=await f.h.journal.loadVerifiedMatch(id,'alice');assert.ok(proof.participationActions>=3&&proof.opponentParticipationActions>=2&&proof.contested&&proof.opponentContested);assert.ok(proof.playedCardIds.includes('patch'));
 f.restart();
 ra=await f.ranked(a);rb=await f.ranked(b);
 assert.equal(ra.rewardPending,false);assert.equal(rb.rewardPending,false);
 assert.equal(ra.reward.receipt.ranked.change,30);assert.equal(ra.reward.receipt.generalXP.xpGranted,12);
 assert.equal(rb.reward.receipt.ranked.change,0);assert.equal((await f.profile(a)).arena.trophies,30);
 const before=(await f.profile(a)).profile,rr=await f.ranked(a,{op:'recover',matchId:id});
 assert.deepEqual(rr.receipt,ra.reward.receipt);assert.deepEqual((await f.profile(a)).profile,before);
 assert.ok(ra.reward.chest&&!ra.reward.chest.reveal);noSecrets(ra);
 assert.equal(rb.reward.chest,null);assert.equal((await f.profile(b)).arena.trophies,0);
 assert.equal((await f.ranked(a,{op:'leave'})).status,'idle');assert.equal((await f.ranked(b,{op:'leave'})).status,'idle');
});
test('Rank matchmaker uses locked lower arena cap and rejects capped opponent pairing; queue can match other verified account',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby'),third=await owned(f,'carol');
 await f.h.collections.transact('bobby',p=>{
  const out=structuredClone(p),r=newRankedProgress();r.trophies=500;r.highTrophies=500;r.enteredArenaId='mushroom-grotto';r.entered['mushroom-grotto']={unlockId:'rank-entry:mushroom-grotto',arenaId:'mushroom-grotto',trophies:500,enteredAt:1};
  out.ranked=r;out.items.patch.level=15;out.revision++;return {profile:out};
 });
 await f.h.collections.transact('alice',p=>{const out=structuredClone(p);out.items.patch.level=15;out.revision++;return {profile:out};});
 await f.ranked(a,{op:'queue'});assert.equal((await f.ranked(b,{op:'queue'})).status,'queued');
 f.tick(46_000);const r=await f.ranked(b);assert.equal(r.status,'matched');assert.equal(r.room.arenaId,'lily-pool');
 assert.equal(r.room.state.units['S:patch'].training.level,4);assert.equal(r.room.state.units['N:patch'].training.level,4);
 await battleMove(f,b,r,{type:'concede'},50000);await f.ranked(a,{op:'leave'});await f.ranked(b,{op:'leave'});
 // Synthetic history of already verified pair wins (in server-owned storage only).
 await f.h.collections.transact('alice',p=>{const out=structuredClone(p);out.ranked.pairWins['2026-12-23:bobby']=3;out.revision++;return {profile:out};});
 await f.ranked(a,{op:'queue'});await f.ranked(b,{op:'queue'});f.tick(13_000);
 assert.equal((await f.ranked(b)).status,'queued');
 const q=await f.ranked(third,{op:'queue'});assert.equal(q.status,'matched');assert.equal((await f.ranked(a)).room.id,q.room.id);
 assert.equal((await f.ranked(b)).status,'queued');
});

test('Actual collection friend-room toggle checks each seat owns deck; equalized friends and legacy baseline never earn rewards',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','squirrels');
 const sa='a'.repeat(64),sb='b'.repeat(64);
 const host=await f.request('/api/rooms',sa,{op:'create',contentHash:E.CONTENT_HASH,deck:deck('assault_robots_easy'),mapId:'atrium',objective:'assault',collectionFormat:'friend-collection'},{'x-relay-account-session':a});
 assert.equal(host.statusCode,201,JSON.stringify(host));assert.equal(host.progression.kind,'friend-collection');
 let join=await f.request('/api/rooms',sb,{op:'join',roomId:host.id},{'x-relay-account-session':b});
 assert.equal(join.statusCode,409);assert.equal(join.requiredCollectionFormat,'friend-collection');
 join=await f.request('/api/rooms',sb,{op:'join',roomId:host.id,collectionFormat:'friend-collection'},{'x-relay-account-session':b});
 assert.equal(join.statusCode,200,JSON.stringify(join));
 let p=await f.request('/api/rooms',sb,{op:'deck',roomId:host.id,revision:1,deck:deck('assault_aliens_easy')});
 assert.equal(p.statusCode,200);
 let block=await f.request('/api/rooms',sa,{op:'start',roomId:host.id,revision:2});
 assert.equal(block.statusCode,409);
 p=await f.request('/api/rooms',sb,{op:'deck',roomId:host.id,revision:2,deck:deck('assault_squirrels_easy')});assert.equal(p.statusCode,200);
 const started=await f.request('/api/rooms',sa,{op:'start',roomId:host.id,revision:3});
 assert.equal(started.statusCode,200,JSON.stringify(started));assert.equal(started.phase,'playing');
 const end=await f.request('/api/rooms',sa,{op:'command',roomId:host.id,revision:4,command:{type:'concede'},requestId:'friend-move-00001'});
 assert.equal(end.phase,'ended');assert.equal((await f.profile(a)).arena.trophies,0);assert.equal((await f.profile(a)).inventory.chests.length,0);
 const ea='c'.repeat(64),eb='d'.repeat(64),equal=await f.request('/api/rooms',ea,{op:'create',contentHash:E.CONTENT_HASH,deck:deck('assault_robots_easy'),mapId:'atrium',objective:'assault',collectionFormat:'friend-equalized'});
 await f.request('/api/rooms',eb,{op:'join',roomId:equal.id,collectionFormat:'friend-equalized'});
 await f.request('/api/rooms',eb,{op:'deck',roomId:equal.id,revision:1,deck:deck('assault_robots_easy')});
 const e=await f.request('/api/rooms',ea,{op:'start',roomId:equal.id,revision:2});
 assert.equal(e.statusCode,200,JSON.stringify(e));assert.equal(e.state.collectionRules.cap,15);assert.equal(e.state.units['S:patch'].training.level,e.state.units['N:patch'].training.level);
 const old=await f.request('/api/rooms','e'.repeat(64),{op:'create',contentHash:E.CONTENT_HASH,deck:deck('assault_robots_easy'),mapId:'atrium',objective:'assault'});
 assert.equal(old.statusCode,201);assert.equal(old.progression,undefined);
});
test('Concurrent mutation does not spend twice; lost CAS response recovers exact receipt using revision and request ID',async t=>{
 const f=fixture(t),a=await owned(f,'alice');
 await f.h.collections.transact('alice',p=>{const out=structuredClone(p);out.items.patch.copies=10;out.revision++;return {profile:out};});
 const before=await f.profile(a),payload={op:'mutate',command:{type:'upgrade',id:'patch',wildcards:0},expectedRevision:before.profile.revision,requestId:'upgrade-lost-00001'};
 f.lose('collections/');
 const lost=await f.request('/api/progression',a,payload);assert.equal(lost.statusCode,503);
 f.restart();const rs=await Promise.all([f.request('/api/progression',a,payload),f.request('/api/progression',a,payload)]);assert.ok(rs.every(r=>r.statusCode===200));assert.deepEqual(rs[0].receipt,rs[1].receipt);
 const after=await f.profile(a);assert.equal(after.profile.items.patch.level,before.profile.items.patch.level+1);assert.equal(after.profile.items.patch.copies,before.profile.items.patch.copies-c.rules.costs.common[0]);assert.equal(after.profile.revision,before.profile.revision+1);
 const altered=await f.request('/api/progression',a,{...payload,command:{type:'track',id:'patch'}});assert.equal(altered.statusCode,409);
 const stale=await f.request('/api/progression',a,{...payload,requestId:'upgrade-new-stale'});assert.equal(stale.statusCode,409);
});

test('Unified pool with zero compatible humans waits 25s, then assigns a real named AI, not a fake account; restart and early abandon safe',async t=>{
 const f=fixture(t),a=await owned(f,'alice');
 assert.equal((await f.ranked(a,{op:'queue',botOpponentId:'patch-pilot'})).statusCode,400);
 let q=await f.ranked(a,{op:'queue'});assert.equal(q.status,'queued');assert.equal(q.fallbackAt-q.queuedAt,25_000);
 f.tick(24_999);assert.equal((await f.ranked(a)).status,'queued');f.tick(1);
 const [x,y]=await Promise.all([f.ranked(a),f.ranked(a)]);assert.equal(x.status,'matched');assert.equal(y.room.id,x.room.id);
 assert.equal(x.room.kind,'ranked-ai');assert.equal(x.room.players.N.isAI,true);assert.equal(x.room.players.S.isAI,false);assert.equal(x.room.botOpponentId,BOT_PROFILES[0].id);
 assert.equal(x.room.players.N.name,BOT_PROFILES[0].username);assert.equal(x.room.progression.cap,4);assert.ok(x.room.botLevel<=4);
 const full=await f.h.journal.serverSnapshot(x.room.id);assert.deepEqual(full.participants,{S:'alice',N:null});assert.equal(full.initial.botOpponentId,x.room.botOpponentId);assert.equal(full.initial.canonicalRankedAI,true);
 assert.deepEqual(full.initial.players.N.characterIds,opponentDeck(BOT_PROFILES[0]).characters);
 assert.equal(await f.h.collections.loadAccountCollection(BOT_PROFILES[0].username.toLowerCase()),null);
 assert.equal((await f.request('/api/accounts',null,{op:'login',username:BOT_PROFILES[0].username,password:'fixture-password'})).statusCode,401);
 f.restart();const resume=await f.ranked(a);assert.equal(resume.room.id,x.room.id);assert.equal(resume.room.botOpponentId,x.room.botOpponentId);
 assert.equal((await battleMove(f,a,resume,{type:'concede',team:'N'},60001)).statusCode,403);
 const quit=await battleMove(f,a,resume,{type:'concede',team:'S'},60002);assert.equal(quit.room.phase,'ended');assert.equal(quit.reward.receipt.kind,'ranked-ai');assert.equal(quit.reward.receipt.eligible,false);assert.equal(quit.reward.chest,null);assert.equal(quit.reward.receipt.ranked.change,0);
 const original=await f.profile(a);assert.equal(original.arena.trophies,0);assert.equal(original.inventory.chests.length,0);
 const recovered=await f.ranked(a,{op:'recover',matchId:x.room.id});assert.deepEqual(recovered.receipt,quit.reward.receipt);assert.deepEqual((await f.profile(a)).profile,original.profile);
});
test('At fallback boundary, compatible humans always get priority if queued; concurrent newcomer cannot create a double seat',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','aliens'),d=await owned(f,'third','frost');
 await f.ranked(a,{op:'queue'});f.tick(24_999);
 const human=await f.ranked(b,{op:'queue'});assert.equal(human.room.kind,'ranked');assert.equal((await f.ranked(a)).room.id,human.room.id);
 assert.equal(human.room.players.S.isAI,false);assert.equal(human.room.players.N.isAI,false);
 await battleMove(f,b,human,{type:'concede'},61001);await f.ranked(a,{op:'leave'});await f.ranked(b,{op:'leave'});
 await f.ranked(d,{op:'queue'});f.tick(25_000);
 // Race a fallback poll with a new compatible human queue. Only a single
 // serialized reservation is valid; if the human CAD write wins, both must
 // share the human match. If the timeout wins first, the newcomer waits.
 const [one,two]=await Promise.all([f.ranked(d),f.ranked(a,{op:'queue'})]);
 assert.equal(one.statusCode,200);assert.equal(two.statusCode,200);
 const afterD=await f.ranked(d),afterA=await f.ranked(a);
 if(afterD.room.kind==='ranked'){
  assert.equal(afterA.room.id,afterD.room.id);assert.notEqual(afterA.room.you,afterD.room.you);
 }else{
  assert.equal(afterD.room.kind,'ranked-ai');assert.equal(afterA.status,'queued');assert.equal((await f.h.journal.serverSnapshot(afterD.room.id)).participants.N,null);
 }
});
test('All 20 server roster selections resolve legal distinct decks, explicit AI names, and bounded difficulty/cap',()=>{
 const profile={chestLedger:{settled:{}},ranked:{aiBotWins:{}}},seen=new Set();
 for(let i=0;i<20;i++){
  const r=rankedBotSelection({profile,arena:{id:'lily-pool',cap:4},random:max=>Math.min(i,max-1)});
  assert.ok(!seen.has(r.botOpponentId));seen.add(r.botOpponentId);assert.equal(BOT_PROFILES.find(x=>x.id===r.botOpponentId).username,r.name);
  E.validateDeck(r.deck,{size:4});assert.ok(['easy','standard'].includes(r.difficulty));
 }
 assert.equal(seen.size,20);
});
test('Actual ranked AI match validates human and server-only moves, earns canonical fallback trophies/XP and recovers exact receipt',async t=>{
 const f=fixture(t,{fallbackIndex:1,clockSeed:449}),a=await owned(f,'alice');await f.ranked(a,{op:'queue'});f.tick(25_000);
 let r=await f.ranked(a);assert.equal(r.room.kind,'ranked-ai');assert.equal(r.room.botOpponentId,'patch-pilot');
 const id=r.room.id,player=createBot(),botDifficulty=r.room.botDifficulty;let steps=0;
 while(r.room.phase==='playing'&&steps<500){
  f.tick(1700);const full=await f.h.journal.serverSnapshot(id);
  if(full.state.activeTeam==='N')r=await f.ranked(a);
  else{
   const command=player({...full.state,difficulty:'hard',botOpponentId:null});
   r=await battleMove(f,a,r,command,70000+steps);
  }
  assert.equal(r.statusCode,200,JSON.stringify(r));steps++;
 }
 assert.equal(r.room.phase,'ended');assert.equal(r.room.state.winner,'S','Actual chosen benchmark should produce a competitive human-seat win');
 const full=await f.h.journal.serverSnapshot(id),proof=await f.h.journal.loadVerifiedMatch(id,'alice');
 assert.ok(full.log.some(x=>x.seat==='N'&&x.serverBot===true&&x.actor===null));assert.ok(full.log.some(x=>x.seat==='S'&&x.actor==='alice'&&!x.serverBot));
 assert.equal(proof.kind,'ranked-ai');assert.equal(proof.opponentAccount,null);assert.equal(proof.opponentBotId,'patch-pilot');assert.equal(proof.botDifficulty,botDifficulty);
 assert.ok(proof.contested&&proof.opponentContested&&proof.completedPlayerTurns>=4);
 assert.equal(r.reward.receipt.eligible,true);assert.equal(r.reward.receipt.ranked.change,18);assert.equal(r.reward.receipt.generalXP.xpGranted,12);assert.equal(r.reward.receipt.opponentBotId,'patch-pilot');
 assert.ok(r.reward.chest&&!r.reward.chest.reveal);const before=await f.profile(a);assert.equal(before.arena.trophies,18);
 f.restart();const recovered=await f.ranked(a,{op:'recover',matchId:id});assert.deepEqual(recovered.receipt,r.reward.receipt);assert.deepEqual((await f.profile(a)).profile,before.profile);
});

test('A disconnected ranked-AI player cannot evade a loss by abandoning on the AI turn; no reward is fabricated',async t=>{
 const f=fixture(t),a=await owned(f,'alice');
 await f.h.collections.transact('alice',p=>{const out=structuredClone(p);out.ranked=newRankedProgress();out.ranked.trophies=30;out.ranked.highTrophies=30;out.revision++;return {profile:out};});
 await f.ranked(a,{op:'queue'});f.tick(25_000);const r=await f.ranked(a);
 assert.equal(r.room.kind,'ranked-ai');
 const turn=await battleMove(f,a,r,{type:'end'},80001);assert.equal(turn.room.state.activeTeam,'N');
 f.tick(20*60_000+1);const expired=await f.ranked(a);
 assert.equal(expired.room.timedOutSeat,'S');assert.equal(expired.room.state.winner,'N');assert.equal(expired.reward.receipt.eligible,false);assert.equal(expired.reward.receipt.ranked.change,-8);assert.equal(expired.reward.chest,null);
 assert.equal((await f.profile(a)).arena.trophies,22);
 const recovered=await f.ranked(a,{op:'recover',matchId:r.room.id});assert.deepEqual(recovered.receipt,expired.reward.receipt);assert.equal((await f.profile(a)).arena.trophies,22);
});
test('AI loadout numbers use actual effective card levels and shared arena cap, not fake player profile',async t=>{
 const f=fixture(t),a=await owned(f,'alice');await f.h.collections.transact('alice',p=>{
  const out=structuredClone(p);for(const x of Object.values(out.items))x.level=15;out.revision++;return {profile:out};
 });
 await f.ranked(a,{op:'queue'});f.tick(25_000);const r=await f.ranked(a);assert.equal(r.room.kind,'ranked-ai');
 const fstate=await f.h.journal.serverSnapshot(r.room.id);
 assert.equal(r.room.botLevel,4);assert.equal(r.room.state.collectionRules.cap,4);assert.equal(fstate.initial.collectionRules.kind,'ranked-ai');
 for(const u of Object.values(fstate.initial.units).filter(u=>!u.isGeneral))assert.equal(u.training.level,4);
 for(const card of Object.values(fstate.initial.cardInstances))assert.equal(card.training.level,4);
});

// Some mobile browsers expose getRandomValues but no randomUUID.
for(const action of ['starter','battle'])test('Without randomUUID a player can save a '+action+' choice exactly once',async t=>{
 const f=fixture(t),username='maple';
 const token=action==='starter'?await f.signup(username):await owned(f,username);
 const account={session:{username,token},read(){return this.session;}};
 const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:crypto.getRandomValues.bind(crypto)}});
 t.after(()=>Object.defineProperty(globalThis,'crypto',original));
 const ids=[];
 const send=async(path,body)=>{
  const r=await f.request(path,token,body??undefined);
  assert.equal(r.statusCode,200,r.error);
  if(body?.requestId){
   ids.push(body.requestId);
   if(ids.length===1)throw Error('lost acknowledgement');
  }
  return r;
 };
 if(action==='starter'){
  const ui=await openAccountCollectionUI({account,loaded:{content,catalog:c,engine:E},request:send});
  t.after(()=>ui.close());
  await ui.chooseCampaignStarter('robots');
  // The subsequent inventory refresh may also advance daily rewards.
  const saved=await f.h.collections.loadAccountCollection(username);
  assert.equal(saved.commandReceipts.filter(x=>x.id===ids[0]).length,1);
  assert.equal(ui.snapshot().revision,saved.revision);
  assert.equal(ui.campaign().needsStarter,false);
 }else{
  const client=new RankedRoom({account,request:body=>send('/api/ranked',body)});
  t.after(()=>client.stop());
  await client.start({mode:'solo'});
  const before=client.room.revision;
  await assert.rejects(client.command({type:'end'}),/retry/);
  await client.poll();
  assert.equal(client.room.revision,before+1);
  assert.equal(client.session.pending,null);
 }
 assert.match(ids[0],/^[0-9a-f-]{36}$/);
 assert.deepEqual(ids,[ids[0],ids[0]]);
});

for(const [mode,stageId] of [['campaign','squirrels-stash-keepers'],['arena','fence-runners'],['solo',undefined]]){
 test(mode+' preserves exactly one move across a client and database restart on either side of commit',async t=>{
  const f=fixture(t),token=await owned(f,'RelayRetry');
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),entries=new Map();
  const storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k)};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
  t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
  const account={session:{username:'relayretry',token},read(){return this.session;}};
  let failure=null;
  const attempts=[];
  const open=()=>{
   const client=new RankedRoom({account,request:async body=>{
    if(body?.op==='command'){
     attempts.push(structuredClone(body));
     if(failure==='before')throw Error('request interrupted');
    }
    const r=body?await f.ranked(token,body):await f.request('/api/ranked?snapshot=1',token);
    if(r.statusCode!==200)throw Object.assign(Error(r.error||'unexpected response'),{status:r.statusCode});
    if(body?.op==='command'&&failure==='after')throw Error('reply interrupted');
    return r;
   }});
   client.pollLater=()=>{};t.after(()=>client.stop());
   return client;
  };
  let client=open();
  await client.start({mode,stageId});
  assert.equal(client.room.kind,mode);
  const id=client.room.id,initial=await f.h.journal.serverSnapshot(id);
  const deploy=E.legalActions(initial.state,{mode:'deploy'})[0];
  assert.ok(deploy);assert.equal(deploy.type,'deploy');
  for(const [when,command] of [['before',deploy],['after',{type:'end'}]]){
   const revision=client.room.revision;
   failure=when;
   await assert.rejects(client.command(command),/retry/i);
   assert.equal((await f.h.journal.serverSnapshot(id)).revision,revision+Number(when==='after'));
   const pending=structuredClone(client.session.pending);
   client.stop();f.restart();failure=null;
   client=open();
   assert.deepEqual(client.session.pending,pending);
   await client.resume();
   assert.deepEqual(attempts.splice(0),[pending,pending]);
   assert.equal(client.room.id,id);assert.equal(client.room.revision,revision+1);
   assert.equal(client.session.pending,null);assert.equal(storage.getItem(client.key),null);
   const full=await f.h.journal.serverSnapshot(id);
   assert.equal(full.state.history.length,revision+1);
   assert.equal(full.state.history.at(-1).type,command.type);
   assert.equal(full.state.activeTeam,when==='before'?'S':'N');
  }
 });
}

import {edgeBotOrder} from '../server/edge-bot.mjs'
test('ranked ultimate announcement survives a lost response and a database restart without a second spend',async t=>{
 const f=fixture(t),a=await owned(f,'alice'),b=await owned(f,'bobby','squirrels')
 await f.ranked(a,{op:'queue'});const joined=await f.ranked(b,{op:'queue'})
 let r=await f.ranked(a)
 const id=r.room.id,players={[r.room.you]:a,[joined.room.you]:b}
 for(let i=0;i<240&&r.room.phase==='playing';i++){
  const {state}=await f.h.journal.serverSnapshot(id),seat=state.activeTeam,token=players[seat]
  const target=E.ultimateTargets(state)[0]
  f.tick(1800)
  if(target){
   const cmd={type:'ultimateSignal',targetId:target.id}
   const wrong=await battleMove(f,players[E.other(seat)],r,cmd,90000+i)
   assert.equal(wrong.statusCode,403)
   const forged=await battleMove(f,token,r,{...cmd,charge:6},91000+i)
   assert.equal(forged.statusCode,400)
   const sent=await battleMove(f,token,r,cmd,92000+i)
   assert.equal(sent.statusCode,200,JSON.stringify(sent.error))
   f.restart()
   const retry=await battleMove(f,token,r,cmd,92000+i)
   assert.equal(retry.statusCode,200)
   assert.equal(retry.room.revision,sent.room.revision)
   const peer=await f.ranked(players[E.other(seat)])
   noSecrets(peer)
   assert.equal(peer.room.state.ultimates[seat].pending.id,target.id)
   assert.ok(peer.room.state.players[seat].hand.every(id=>id.includes(':hidden-hand:')))
   assert.equal((await battleMove(f,token,retry,cmd,93000+i)).statusCode,400)
   return
  }
  r=await battleMove(f,token,r,edgeBotOrder(state),90000+i)
  assert.equal(r.statusCode,200,JSON.stringify(r.error))
 }
 assert.fail('No charged general in the ranked fixture')
})
