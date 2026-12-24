import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';
import {TRACKS} from '../dist/progression/campaign.js';
import {BOT_PROFILES,opponentDeck} from '../dist/bot-opponents.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {composeMatch} from '../dist/progression/match.js';
import {authoredDeck,prepareAccountCollection,chooseStarter} from '../server/collection-lifecycle.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {createAccountsHandler} from '../server/accounts.mjs';
import {cloudflareStore} from '../server/cloudflare-store.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createBot} from '../dist/bot.js';
E.configure(C);const c=releaseProgressionCatalog(),d={c,content:C,engine:E};
const setGeneral=deck=>({...deck,generalId:C.generals.find(g=>g.faction===E.factionOf(deck)).id});
const south=setGeneral(authoredDeck(d,'assault_robots_easy'));
const base=chooseStarter(d,prepareAccountCollection(d),'robots');
const starter=(level)=>{const p=structuredClone(base);if(level>1)p.items.patch.level=level;return p;};
const ms=v=>Math.round(v*100)/100;
test('All eight authored campaign rivals and 20 named ranked rivals produce bounded legal deterministic moves with no hidden enemy draw or input mutation',()=>{
 let decisions=0,stats=[],types=new Set();
 const entries=[...TRACKS.flatMap(t=>t.opponents.map(o=>({name:o.id,north:authoredDeck(d,o.deckId),difficulty:o.difficulty,mapId:o.mapId}))),...BOT_PROFILES.map(b=>({name:b.id,north:opponentDeck(b),difficulty:b.difficulty,mapId:'depot',bot:b.id}))];
 for(const [i,o] of entries.entries())for(const level of [1,2]){
  const north=setGeneral(o.north),profile=starter(level),progression=composeMatch(c,{kind:'solo',south,north,profiles:{S:profile}});
  let s=E.createMatch({south,north,mode:'solo',objective:'assault',deploymentMode:'paid',seed:1357+i*91,mapId:o.mapId,difficulty:o.difficulty,firstTeam:'N',progression});if(o.bot){s.botOpponentId=o.bot;s.canonicalRankedAI=true;}
  for(let j=0;j<75&&s.phase==='actions';j++){
   const before=JSON.stringify(s),diag={},t=performance.now(),clock=process.cpuUsage(),command=edgeBotOrder(s,{diagnostics:diag}),cpu=process.cpuUsage(clock);
   stats.push({cpuMs:ms((cpu.user+cpu.system)/1000),wallMs:ms(performance.now()-t)});decisions++;types.add(command.type);
   assert.ok(diag.probes<=EDGE_BOT_PROBES[o.difficulty]);assert.equal(JSON.stringify(s),before);
   if(j%17===0){const obscured=structuredClone(s),enemy=obscured.players[E.other(s.activeTeam)];enemy.drawPile.reverse();enemy.hand.reverse();assert.deepEqual(edgeBotOrder(obscured),command);assert.deepEqual(edgeBotOrder(s),command);}
   const n=E.apply(s,command);E.invariants(n);assert.equal(JSON.stringify(s),before);s=n;
  }
 }
 assert.ok(types.has('play')&&types.has('deploy')&&types.has('basic')&&types.has('end'));
 console.log('Edge CPU sampling',JSON.stringify({decisions,scenarios:entries.length*2,maxCpuMs:Math.max(...stats.map(x=>x.cpuMs)),p95CpuMs:stats.map(x=>x.cpuMs).sort((a,b)=>a-b)[Math.floor(stats.length*.95)],types:[...types]}));
});
function fixture(t,{historical=false}={}){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'));t.after(()=>sql.close());
 const db={withSession(){return this;},prepare(query){return{bind(...args){return{async first(){return sql.prepare(query).get(...args)||null;}};}};}};
 const store=cloudflareStore(db,'progression');let now=Date.parse('2026-12-23T16:00:00Z'),nonce=0;
 const accounts=createAccountsHandler(cloudflareStore(db,'accounts'),{now:()=>now,signupLimit:100});
 const create=(old=false)=>createProgressionAuthority({store,accountsHandler:accounts,catalog:c,now:()=>now,rng:max=>0,journalOptions:{seedFor:()=>1357,firstFor:()=> 'N',replayChunkSize:7,...(old?{bot:createBot()}:{})},matchmakerOptions:{idFor:()=>('edge-fixture-'+String(++nonce).padStart(10,'0')),coin:()=>0}});
 let h=create(historical);
 const req=async(path,token=null,body=null)=>{now+=1600;const r=await (path==='/api/accounts'?accounts:h.handler)(new Request('https://edge-fixture.test'+path,{method:body?'POST':'GET',headers:{origin:'https://edge-fixture.test',...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}));return{code:r.status,...await r.json()};};
 async function own(name='edgeqa'){const r=await req('/api/accounts',null,{op:'signup',username:name,password:'test-fixture-only'});assert.equal(r.code,201);const p=await req('/api/progression',r.token);assert.equal(p.code,200);assert.equal((await req('/api/progression',r.token,{op:'mutate',command:{type:'starter',faction:'robots'},expectedRevision:p.profile.revision,requestId:'edge-starter-'+name})).code,200);return r.token;}
 return {store,req,own,get h(){return h;},restart(){h=create();},advanceTime(n){now+=n;}};
}
test('Modern snapshot read, authenticated AI revision step and concurrent duplicate/restart preserve one canonical order; complete terminal replay chunks settle exactly once',async t=>{
 const f=fixture(t),a=await f.own(),foreign=await f.own('edgeqa2');
 let r=await f.req('/api/ranked',a,{op:'start',mode:'campaign',stageId:'squirrels-stash-keepers',deckId:'assault_robots_easy'});assert.equal(r.code,200,JSON.stringify(r));assert.equal(r.room.state.activeTeam,'N');assert.equal(r.room.aiAdvance,true);
 const id=r.room.id,rev=r.room.revision;
 const snap=await f.req('/api/ranked?snapshot=1',a);assert.equal(snap.room.revision,rev);
 assert.equal((await f.req('/api/ranked',foreign,{op:'advance',matchId:id,revision:rev})).code,403);
 const request={op:'advance',matchId:id,revision:rev};
 const both=await Promise.all([f.req('/api/ranked',a,request),f.req('/api/ranked',a,request)]);assert.ok(both.every(x=>x.code===200&&x.room.revision===rev+1));
 f.restart();r=await f.req('/api/ranked?snapshot=1',a);assert.equal(r.room.revision,rev+1);
 const old=await f.req('/api/ranked',a,request);assert.equal(old.room.revision,rev+1);
 let seq=0;const player=createBot();
 while(r.room.phase==='playing'&&seq<600){
  const full=await f.h.journal.serverSnapshot(id);
  if(full.state.activeTeam==='N')r=await f.req('/api/ranked',a,{op:'advance',matchId:id,revision:r.room.revision});
  else{const cmd=player({...full.state,difficulty:'standard',botOpponentId:null});r=await f.req('/api/ranked',a,{op:'command',matchId:id,revision:r.room.revision,requestId:'edge-command-'+(++seq),command:cmd});}
  assert.equal(r.code,200,JSON.stringify(r));if(full.state.activeTeam==='N')seq++;
 }
 assert.equal(r.room.phase,'ended');const before=await f.req('/api/progression',a);
 let polls=0,hadPending=r.rewardPending;
 while(r.rewardPending&&polls<200){if(polls===2)f.restart();r=await f.req('/api/ranked?snapshot=1',a);assert.equal(r.code,200);polls++;}
 assert.ok(hadPending&&polls>0,'long complete game must exercise durable replay chunks');assert.equal(r.rewardPending,false);assert.ok(r.reward?.receipt);assert.equal(r.room.state.winner,'S','real player planner should defeat authored first campaign rival');
 const after=await f.req('/api/progression',a),again=await f.req('/api/ranked',a,{op:'recover',matchId:id});assert.equal(again.code,200);assert.deepEqual(again.receipt,r.reward.receipt);assert.deepEqual((await f.req('/api/progression',a)).profile,after.profile);assert.equal(after.campaign.tracks.find(t=>t.faction==='squirrels').cleared,1);
 assert.equal((await f.req('/api/ranked',a,{op:'leave'})).status,'idle');
 console.log('Canonical complete first-rival result',JSON.stringify({orders:seq,replayPolls:polls,receipt:!!r.reward.receipt,revision:after.profile.revision,before:before.profile.revision}));
 let burrow=await f.req('/api/ranked',a,{op:'start',mode:'campaign',stageId:'squirrels-burrow-watch',deckId:'assault_robots_easy'});assert.equal(burrow.code,200,JSON.stringify(burrow));assert.equal(burrow.room.stageId,'squirrels-burrow-watch');
 const burrowId=burrow.room.id,player2=createBot();let steps=0;
 while(burrow.room.phase==='playing'&&steps<600){const full=await f.h.journal.serverSnapshot(burrowId);
  if(full.state.activeTeam==='N')burrow=await f.req('/api/ranked',a,{op:'advance',matchId:burrowId,revision:burrow.room.revision});
  else burrow=await f.req('/api/ranked',a,{op:'command',matchId:burrowId,revision:burrow.room.revision,requestId:'burrow-command-'+steps,command:player2({...full.state,difficulty:'standard',botOpponentId:null})});
  assert.equal(burrow.code,200,JSON.stringify(burrow));steps++;
 }
 assert.equal(burrow.room.phase,'ended');let recovery=0;
 while(burrow.rewardPending&&recovery<200){burrow=await f.req('/api/ranked?snapshot=1',a);assert.equal(burrow.code,200);recovery++;}
 assert.equal(burrow.rewardPending,false);assert.equal(burrow.room.state.winner,'S');
 const unlocked=await f.req('/api/progression',a);assert.ok(unlocked.campaign.tracks.find(t=>t.faction==='squirrels').owned);assert.ok(burrow.reward.receipt.campaign.unlockedFaction);
 console.log('Burrow Watch complete real victory and faction unlock',JSON.stringify({orders:steps,replayPolls:recovery,winner:burrow.room.state.winner,unlocked:burrow.reward.receipt.campaign.unlockedFaction}));
});

test('An older persisted Snow Patrol on the AI turn resumes without rewriting its existing journal or forfeiting its account; stale retry is idempotent',async t=>{
 const f=fixture(t,{historical:true}),a=await f.own('oldcampaignqa');
 let r=await f.req('/api/ranked',a,{op:'start',mode:'campaign',stageId:'frost-snow-patrol',deckId:'assault_robots_easy'});assert.equal(r.code,200);const id=r.room.id;
 r=await f.req('/api/ranked',a);assert.equal(r.code,200);const old=await f.h.journal.serverSnapshot(id);assert.ok(old.log.length>0&&old.log[0].serverBot);
 f.restart();const snap=await f.req('/api/ranked?snapshot=1',a);assert.equal(snap.code,200);assert.equal(snap.room.id,id);assert.equal(snap.room.stageId,'frost-snow-patrol');assert.deepEqual(await f.h.journal.serverSnapshot(id),old);
 if(snap.room.state.activeTeam==='N'){
  const op={op:'advance',matchId:id,revision:snap.room.revision};const advance=await f.req('/api/ranked',a,op);assert.equal(advance.code,200);assert.equal(advance.room.revision,snap.room.revision+1);
  const again=await f.req('/api/ranked',a,op);assert.equal(again.room.revision,advance.room.revision);r=again;
 }else{r=snap;}
 const now=await f.h.journal.serverSnapshot(id);assert.deepEqual(now.log.slice(0,old.log.length),old.log);assert.equal(now.initial.contentHash,old.initial.contentHash);
 const finish=await f.req('/api/ranked',a,{op:'command',matchId:id,revision:r.room.revision,requestId:'older-snow-patrol-concede',command:{type:'concede'}});
 assert.equal(finish.code,200);let done=finish;for(let i=0;done.rewardPending&&i<200;i++)done=await f.req('/api/ranked?snapshot=1',a);
 assert.equal(done.rewardPending,false);assert.equal(done.reward.receipt.eligible,false);assert.equal(done.room.state.winner,'N');assert.ok(!(await f.req('/api/progression',a)).campaign.tracks.find(t=>t.faction==='frost').owned);
 assert.equal((await f.req('/api/ranked',a,{op:'leave'})).status,'idle');
});
