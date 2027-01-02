// Real hosted collection + ranked/Campaign authority. No fixture commands,
// client-posted balances, seeds, opponents, trophies or winner flags.
// Both HTTP hosts provide a strongly consistent record store and verified
// accounts handler. A release catalog/policy must pass the existing gate.
import {createHash,randomInt} from 'node:crypto';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {campaignView,TRACKS} from '../dist/progression/campaign.js';
import {viewAchievements} from '../dist/progression/achievements.js';
import {safeKey,copy,requireRule as need} from '../dist/progression/catalog.js';
import {createChestService,createChestHandler,createAuthoritativeCollectionStore} from './chest-service.mjs';
import {createRewardMatchJournal,accountKey} from './reward-match-journal.mjs';
import {createRankedMatchmaker,RANKED_AI_FALLBACK_MS,SEARCH_CLOSED} from './ranked-matchmaker.mjs';
import {rankedBattleMap,rankedBotSelection} from './ranked-ai.mjs';
import {createCollectionRoomService} from './collection-match-policy.mjs';
import {currentRules,requireCurrentClient,compatibleRoom,refreshMessage} from '../dist/family/online-rules.js';
import {playerView} from './rooms.mjs';
import {projectChestInventory,projectResearch,enterRankedArena,claimArenaMilestone} from './chest-economy.mjs';
import {rewardsDue,advanceRewards,projectRewards} from './collection-rewards.mjs';
import {LIVE_REWARD_POLICY,RANKED_ARENA_CAPS,rankedArenaForProfile,rankMatchArena,projectArenaView} from './release-economy.mjs';
import {check,fail,strictKeys,nat,prepareAccountCollection,lockedDeck,deckList,collectionOperation,authoredDeck,campaignEncounter,arenaEncounter,afterVerifiedSettlement} from './collection-lifecycle.mjs';
E.configure(content);
const BODY_LIMIT=32_768, MUTATION_HISTORY=96;
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
const canon=x=>x===null||typeof x!=='object'?JSON.stringify(x):Array.isArray(x)?'['+x.map(canon).join(',')+']':'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canon(x[k])).join(',')+'}';
const digest=x=>createHash('sha256').update(canon(x)).digest('hex');
const matchToken=id=>typeof id==='string'&&/^reward:[a-f0-9]{40}$/.test(id);
const requestToken=id=>safeKey(id)&&id.length>=8&&id.length<=100;
const profileFields=['version','revision','items','discovery','generals','wildcards','gold','achievements','tracked','verifiedWins','stamps','earnedDrops','stageClears','receipts','pending','campaign'];
const mutationTypes=new Set(['starter','upgrade','evolve','claim','track','enterArena','claimMilestone','claimReward','buyPack','exchange','achievement']);
async function verifiedAccount(request,accounts){
 const url=new URL(request.url);
 check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'Use Relay from its own site');
 const auth=request.headers.get('authorization');
 check(typeof auth==='string'&&auth.length<=180,401,'Sign in to Relay');
 const r=await accounts(new Request(new URL('/api/accounts',url),{headers:{authorization:auth}}));
 // A failed lookup says nothing about the session. Clients drop a saved move on 401.
 check(r.status<500,503,'Account service unavailable. Retry.');check(r.ok,401,'Sign in to Relay');const profile=await r.json(),owner=profile.username?.toLowerCase();
 check(accountKey(owner),401,'Verified account unavailable');return {owner,account:profile};
}
async function parse(request){
 const body=await request.text();check(body.length<=BODY_LIMIT,413,'Request too large');
 let x;try{x=JSON.parse(body);}catch{fail(400,'Invalid JSON');}
 check(x&&typeof x==='object'&&!Array.isArray(x),400,'Invalid request');return x;
}
const queuedView=x=>({status:'queued',...(x.search===undefined?{}:{search:x.search}),arenaId:x.arenaId,queuedAt:x.queuedAt,fallbackAt:x.queuedAt+RANKED_AI_FALLBACK_MS,expiresAt:x.expiresAt});
const activeView=x=>({status:x.status==='abandoned'?'abandoned':'matched',kind:x.kind,stageId:x.stageId,arenaId:x.arenaId,botOpponentId:x.botOpponentId??null,matchId:x.matchId,phase:x.status==='ended'?'ended':x.status==='abandoned'?'abandoned':'playing'});
function safeProfile(p){
 const out=Object.fromEntries(profileFields.filter(k=>Object.hasOwn(p,k)).map(k=>[k,p[k]]));
 if(p.ranked)out.ranked={trophies:p.ranked.trophies,enteredArenaId:p.ranked.enteredArenaId};
 // Only aggregate server-settled canonical games; no opponent private receipts or local practice claims.
 const ranked=Object.values(p.chestLedger?.settled||{}).filter(r=>r&&['ranked','ranked-ai'].includes(r.kind));
 out.rankedRecord={wins:ranked.filter(r=>r.result==='win').length,losses:ranked.filter(r=>r.result==='loss').length,draws:ranked.filter(r=>r.result==='draw').length};
 return copy(out);
}
export function createProgressionAuthority({store,accountsHandler,catalog,policy=LIVE_REWARD_POLICY,allowPrivateTest=false,
 now=()=>Date.now(),journalOptions={},matchmakerOptions={},rng=randomInt,soloRandom=randomInt}={}){
 need(catalog?.byId&&store&&accountsHandler,'Missing authoritative services');
 const content=catalog.content;
 const d={c:catalog,content,engine:E},collections=createAuthoritativeCollectionStore({store,catalog});
 const isRanked=x=>x?.kind==='ranked'||x?.kind==='ranked-ai';
 function checkRankedSnapshot(full){
  if(!isRanked(full))return;
  check(full.initial.familyVersion===full.state.familyVersion&&compatibleRoom({
   familyVersion:full.initial.familyVersion,objective:'assault',mapId:full.initial.mapId,
   contentHash:full.contentHash,state:full.state,phase:full.state.phase==='ended'?'ended':'playing'
  }),409,refreshMessage);
 }
 const queue=createRankedMatchmaker({rulesStamp:currentRules(),store,collections,rankedArenaForProfile,rankMatchArena,policy,now,selectFallback:rankedBotSelection,...matchmakerOptions});
 const journal=createRewardMatchJournal({store,engine:E,catalog,loadAccountCollection:collections.loadAccountCollection,authorizeStart:queue.authorizeStart,arenaCaps:RANKED_ARENA_CAPS,now,...journalOptions});
 queue.setJournal(journal);
 const service=createChestService({catalog,collections,journal,policy,allowPrivateTest,now,rng,
  afterSettlement:({profile,receipt,proof})=>afterVerifiedSettlement(d,profile,receipt,proof)});
 const chestHandler=createChestHandler({service,accountsHandler});
 const collectionRoomService=createCollectionRoomService({catalog,accountsHandler,loadAccountCollection:collections.loadAccountCollection,strictOwnership:true});
 const economy={enterRankedArena,claimArenaMilestone};
 async function enroll(owner){
  let p=await collections.loadAccountCollection(owner);
  if(!p)p=await collections.provisionVerifiedCollection(owner,prepareAccountCollection(d));
  return p;
 }
 async function projection(owner,account,researchOnly=false){
  let p=await enroll(owner);
  // A new UTC day starts once, on the first account read or battle after midnight.
  if(rewardsDue(p,now()))p=(await collections.transact(owner,prior=>{
   if(!rewardsDue(prior,now()))return {profile:prior};
   const next=copy(prior);advanceRewards(catalog,next,now(),rng);next.revision++;return {profile:next};
  })).profile;
  const entry=await queue.getEntry(owner);const pub=safeProfile(p);
  if(entry?.status==='matched'&&entry.kind==='campaign'){
   pub.campaign.active={runId:entry.matchId,opponentId:entry.stageId};
  }else pub.campaign.active=null;
  // A routine deck or research refresh need not resend every opened reward.
  // Older clients and explicit chest reads keep the complete projection.
  const inventory=researchOnly?{revision:p.revision,chests:[],partial:true,research:projectResearch(p,catalog)}:projectChestInventory(p,catalog);
  // A capped first clear may still have Research available. Expose only
  // whether each rival has paid, never the private reward ledger.
  const campaign=campaignView(d,pub);
  for(const track of campaign.tracks)for(const rival of [...track.opponents,track.mastery].filter(Boolean)){
   rival.researchPaid=p.chestLedger?.campaignClears?.[rival.id]===true;
  }
  return {owner,profile:pub,inventory,campaign,
   arena:projectArenaView(p,catalog),rewards:projectRewards(catalog,p,now()),achievements:viewAchievements(catalog,p),decks:deckList(d,p,account),
   ranked:entry&&entry.status!=='changing-arena'?(entry.status==='queued'?queuedView(entry):activeView(entry)):{status:'idle'}};
 }
 async function mutate(owner,data){
  check(strictKeys(data,['op','command','expectedRevision','requestId'])&&data.op==='mutate'&&nat(data.expectedRevision)&&requestToken(data.requestId)&&
   mutationTypes.has(data.command?.type),400,'Invalid collection transaction');
  await enroll(owner);
  // Entering a higher arena while a ranked seat has been reserved would change
  // the floor/cap mid-match. Explicitly require leaving the current match first.
  const arenaLock=data.command.type==='enterArena';
  if(arenaLock){await clearFinished(owner);await queue.lockArenaEntry(owner,data.requestId);}
  const hash=digest({expectedRevision:data.expectedRevision,command:data.command});
  try{const tx=await collections.transact(owner,p=>{
   const history=Array.isArray(p.commandReceipts)?p.commandReceipts:[],prior=history.find(x=>x.id===data.requestId);
   if(prior){check(prior.hash===hash,409,'Request ID already used for a different change');return {profile:p,receipt:copy(prior.receipt)};}
   check(p.revision===data.expectedRevision,409,'Collection changed; refresh before trying again');
   const out=collectionOperation(d,p,data.command,economy,{now:now(),rng});
   const profile=copy(out.profile);
   if(profile.revision===p.revision)profile.revision++;
   const receipt=out.receipt??{type:data.command.type,id:data.command.id??data.command.faction};
   profile.commandReceipts=[...history,{id:data.requestId,hash,receipt:copy(receipt)}].slice(-MUTATION_HISTORY);
   return {profile,receipt};
  });
  return {revision:tx.profile.revision,requestId:data.requestId,receipt:tx.receipt};
  }finally{if(arenaLock)await queue.unlockArenaEntry(owner,data.requestId);}
 }
 async function settleAndNote(owner,id){
  const r=await service.settleMatch(owner,id);await queue.noteSettlement(owner,id);return r;
 }
 async function readRoom(owner,entry,ticket,full=null){
  full??=await journal.serverSnapshot(entry.matchId);
  checkRankedSnapshot(full);
  const seat=Object.keys(full.participants).find(k=>full.participants[k]===owner);
  check(seat,403,'Match does not belong to this account');
  if(full.abandonedAt){await queue.mark(ticket,'abandoned');return {status:'abandoned',kind:full.kind,matchId:full.id};}
  // Journal contains the locked deck snapshots and hidden state. Reuse the
  // existing evolved friend-room privacy projection; never expose full journal.
  const room=playerView({id:full.id,revision:full.revision,phase:full.state.phase==='ended'?'ended':'playing',
   objective:'assault',mapId:full.initial.mapId,expiresAt:(full.log.at(-1)?.at??full.createdAt)+queue.windowFor(ticket),contentHash:full.contentHash,
   players:{S:{name:ticket.spec.names.S,deck:ticket.spec.decks.S},N:{name:ticket.spec.names.N,deck:ticket.spec.decks.N}},state:full.state,
   progression:{kind:full.kind}},seat);
  room.kind=full.kind;room.stageId=full.stageId??null;room.arenaId=full.arenaId??null;room.timedOutSeat=full.timedOutSeat??null;
  room.progression.cap=['ranked','ranked-ai'].includes(full.kind)?RANKED_ARENA_CAPS[full.arenaId]:catalog.rules.maxLevel;
  room.botOpponentId=full.kind==='ranked-ai'?full.botOpponentId:null;room.botDifficulty=full.kind==='ranked-ai'?full.initial.difficulty:null;room.botLevel=full.kind==='ranked-ai'?full.botLevel:null;
  room.players.S.isAI=false;room.players.N.isAI=full.kind!=='ranked';room.aiAdvance=full.kind!=='ranked';
  let reward=null,rewardPending=false;
  if(room.phase==='ended'){
   await queue.mark(ticket,'ended',full.endedAt);
   const owners=Object.values(full.participants).filter(accountKey);
   const results=await Promise.allSettled(owners.map(x=>settleAndNote(x,full.id)));
   const mine=results[owners.indexOf(owner)];
   if(mine.status==='fulfilled')reward=mine.value;else rewardPending=true;
  }
  return {status:'matched',room,reward,rewardPending};
 }
 async function assigned(owner,entry,{advance=false}={}){
  if(!entry||entry.status==='changing-arena')return {status:'idle'};
  if(entry.status==='queued')return queuedView(entry);
  if(entry.status==='abandoned')return {status:'abandoned',kind:entry.kind,matchId:entry.matchId};
  const ticket=await queue.ticketById(entry.ticketId);
  check(ticket&&ticket.matchId===entry.matchId,409,'Match ticket expired');
  if(entry.status==='matched'){
   const expired=await queue.expire(ticket);
   if(expired?.phase==='abandoned')return {status:'abandoned',kind:entry.kind,matchId:entry.matchId};
  }
  const locked=await queue.getEntry(owner);
  check(queue.activeFor(locked,ticket)&&locked.status!=='queued',409,'Match reservation changed; refresh');
  if(locked.status==='abandoned')return {status:'abandoned',kind:entry.kind,matchId:entry.matchId};
  let full=await journal.findSnapshot(entry.matchId);
  // A saved journal pins its own rules. A paired ticket that never started
  // cannot safely create a new game using a different catalog's recipes.
  if(!full&&entry.status==='matched'&&isRanked(entry)&&ticket.spec.rulesStamp!==currentRules()){
   await queue.mark(ticket,'abandoned');
   return {status:'abandoned',kind:entry.kind,matchId:entry.matchId};
  }
  if(!full&&entry.status==='matched'){await journal.begin(ticket.id);full=await journal.serverSnapshot(entry.matchId);}
  check(full,404,'Authoritative match not found');
  checkRankedSnapshot(full);
  if(advance&&full.kind!=='ranked'&&!full.abandonedAt&&full.state.phase==='actions'&&full.state.activeTeam==='N'){
   try{await journal.advanceBot(full.id,full.revision);}catch(e){if(e.status!==409)throw e;}
   full=await journal.serverSnapshot(entry.matchId);
  }
  return readRoom(owner,entry,ticket,full);
 }
 async function leave(owner){
  const x=await queue.getEntry(owner);if(!x)return {status:'idle'};
  if(x.status==='abandoned'){await queue.release(owner,x.matchId);return {status:'idle'};}
  const r=await assigned(owner,x);
  check(r.room?.phase==='ended',409,'Finish or concede your current match before leaving');
  check(!r.rewardPending,503,'Battle saved, but settlement is pending. Retry shortly.');
  await queue.release(owner,x.matchId);return {status:'idle'};
 }
 async function clearFinished(owner){
  const x=await queue.getEntry(owner);
  if(!x||x.status==='queued')return;
  if(x.status==='ended'||x.status==='abandoned')await leave(owner);
 }
 // Only an account with nothing to play gets a number for its next search.
 async function searchable(owner,view){return ['idle','abandoned'].includes(view.status)?{...view,search:await queue.nextSearch(owner)}:view;}
 async function beginQueue(owner,account,data){
  // A closed search changes nothing, not even a finished result still on the list.
  if(data.search!==undefined&&!await queue.canSearch(owner,data.search)){
   const now=await queue.getEntry(owner);check(now,409,SEARCH_CLOSED);return assigned(owner,now);
  }
  await clearFinished(owner);
  const p=await enroll(owner),a=rankedArenaForProfile(p);
  const old=await queue.getEntry(owner);
  if(old&&old.status!=='queued'){check(old.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return assigned(owner,old);}
  const deck=lockedDeck(d,p,account,data.deckId);
  await queue.reap(settleAndNote);return assigned(owner,await queue.queue(owner,{deck,name:account.username,arenaId:a.id,search:data.search}));
 }
 async function beginSolo(owner,account,data){
  await clearFinished(owner);
  const p=await enroll(owner);
  const existing=await queue.getEntry(owner);
  if(existing&&existing.status!=='queued'){check(existing.status!=='changing-arena',409,'Arena entry is changing; retry shortly');return assigned(owner,existing);}
  check(!existing,409,'Cancel your ranked search first');
  const south=lockedDeck(d,p,account,data.deckId),kind=data.mode;
  let o;
  if(kind==='campaign')o=campaignEncounter(d,p,data.stageId);
  else if(kind==='arena')o=arenaEncounter(d,p,data.stageId);
  else{
   const faction=E.factionOf(south),opponents=content.assaultPresets.filter(x=>x.faction!==faction&&TRACKS.some(t=>t.deckId===x.id));
   check(opponents.length,503,'Solo opponent unavailable');
   const chosen=opponents[soloRandom(opponents.length)];
   o={deck:authoredDeck(d,chosen.id),mapId:rankedBattleMap(soloRandom),difficulty:'standard'};
  }
  const spec={kind,stageId:o.stageId??null,accounts:{S:owner,N:null},decks:{S:south,N:o.deck},names:{S:account.username,N:o.deck.name||'Relay AI'},mapId:o.mapId,difficulty:o.difficulty};
  await queue.reap(settleAndNote);
  return assigned(owner,await queue.startSolo(owner,spec));
 }
 async function command(owner,data,request){
  check(strictKeys(data,['op','matchId','revision','requestId','command'])&&matchToken(data.matchId)&&nat(data.revision)&&requestToken(data.requestId)&&
   data.command&&typeof data.command==='object'&&!Array.isArray(data.command),400,'Invalid battle command');
  const x=await queue.getEntry(owner);
  check(x&&x.matchId===data.matchId&&['matched','ended'].includes(x.status),403,'No active match belongs to this account');
  const ticket=await queue.ticketById(x.ticketId);check(ticket,409,'Match ticket unavailable');
  if(isRanked(x)){
   requireCurrentClient(request);
   checkRankedSnapshot(await journal.serverSnapshot(x.matchId));
  }
  const idle=await queue.expire(ticket);
  if(idle?.phase==='abandoned')return {status:'abandoned',kind:x.kind,matchId:x.matchId};
  // One atomic journal CAS accepts only legal moves for this actual account
  // and seat. Matches never accept client-published board/result states.
  await journal.submit({matchId:data.matchId,account:owner,command:data.command,expectedRevision:data.revision,requestId:data.requestId});
  return readRoom(owner,x,ticket);
 }
 async function ranked(request,owner,account){
  if(request.method==='GET'){
   await enroll(owner);
   // A read-only snapshot must not execute a planner or unrelated players'
   // settlement work. Old clients still progress via a bounded single order.
   const entry=await queue.getEntry(owner);
   if(entry?.status==='queued'||isRanked(entry))requireCurrentClient(request);
   const current=entry?.status==='queued'?await queue.poll(owner):entry;
   return searchable(owner,await assigned(owner,current,{advance:new URL(request.url).searchParams.get('snapshot')!=='1'}));
  }
  const a=await parse(request);
  if(a.op==='queue'||a.op==='cancel'||a.op==='leave'&&isRanked(await queue.getEntry(owner)))requireCurrentClient(request);
  if(a.op==='queue'&&strictKeys(a,['op'],['deckId','search'])&&(a.deckId===undefined||safeKey(a.deckId))&&(a.search===undefined||nat(a.search)))return beginQueue(owner,account,a);
  if(a.op==='start'&&strictKeys(a,['op','mode'],['deckId','stageId'])&&['solo','campaign','arena'].includes(a.mode)&&
   (a.deckId===undefined||safeKey(a.deckId))&&(a.mode==='solo'?a.stageId===undefined:safeKey(a.stageId)))return beginSolo(owner,account,a);
  if(a.op==='cancel'&&strictKeys(a,['op'],['search'])&&(a.search===undefined||nat(a.search)))return searchable(owner,await assigned(owner,await queue.cancel(owner,a.search)));
  if(a.op==='leave'&&strictKeys(a,['op']))return leave(owner);
  if(a.op==='command')return command(owner,a,request);
  if(a.op==='advance'&&strictKeys(a,['op','matchId','revision'])&&matchToken(a.matchId)&&nat(a.revision)){
   const x=await queue.getEntry(owner);check(x&&x.matchId===a.matchId&&['matched','ended'].includes(x.status),403,'No active match belongs to this account');
   const ticket=await queue.ticketById(x.ticketId);check(ticket,409,'Match ticket unavailable');
   if(isRanked(x))requireCurrentClient(request);
   const expired=await queue.expire(ticket);
   if(expired?.phase==='abandoned')return {status:'abandoned',kind:x.kind,matchId:x.matchId};
   const full=await journal.serverSnapshot(x.matchId);
   checkRankedSnapshot(full);
   check(full.kind!=='ranked'&&full.participants.S===owner,403,'Only your assigned AI may be advanced');
   if(!full.abandonedAt&&full.state.phase==='actions'&&full.state.activeTeam==='N'&&full.revision===a.revision){
    try{await journal.advanceBot(full.id,a.revision);}catch(e){if(e.status!==409)throw e;}
    return readRoom(owner,x,ticket);
   }
   return readRoom(owner,x,ticket,full);
  }
  if(a.op==='recover'&&strictKeys(a,['op','matchId'])&&matchToken(a.matchId)){await enroll(owner);return settleAndNote(owner,a.matchId);}
  fail(400,'Only authenticated queue, start, move, leave or recovery requests are allowed');
 }
 async function handler(request){
  try{
   check(['GET','POST'].includes(request.method),405,'Use GET or POST');
   const path=new URL(request.url).pathname,{owner,account}=await verifiedAccount(request,accountsHandler);
   if(path==='/api/chests'){await enroll(owner);return chestHandler(request);}
   if(path==='/api/progression')return response(request.method==='GET'?await projection(owner,account,request.headers.get('x-relay-inventory')==='research'):await mutate(owner,await parse(request)));
   if(path==='/api/ranked')return response(await ranked(request,owner,account));
   return response({error:'Not found.'},404);
  }catch(e){
   if(!e.status)console.error('Progression service:',e.message);
   return response({error:e.status?e.message:'Progression service temporarily unavailable. Retry.'},e.status||503);
  }
 }
 return {handler,collections,journal,queue,service,collectionRoomService};
}
