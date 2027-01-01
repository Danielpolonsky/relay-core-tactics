// Server-only canonical match authority for future rewarded matchmaking/AI.
// No public endpoint accepts a starting state, a win flag, enemy commands, or
// client collection balances. Only a trusted server matchmaker/AI adapter may
// authorize start; only accepted engine commands populate this persisted log.
import {randomInt,createHash} from 'node:crypto';
import {composeMatch} from '../dist/progression/match.js';
import {validateCollection} from '../dist/progression/collection.js';
import {safeKey,requireRule as need,copy} from '../dist/progression/catalog.js';
import {ARENA_CAPS} from '../dist/progression/release.js';
import {edgeBotOrder} from './edge-bot.mjs';
import {botProfile} from '../dist/bot-opponents.js';
import {rankedAITraining,verifyRankedBot} from './ranked-ai.mjs';
import {validateBattleCommand,RECORD_BYTE_BUDGET,recordBytes} from './battle-command-schema.mjs';
import {CAMPAIGN_IDLE_MS,encodeJournal,verifyJournalVersion,verifyFamilySetup,verifyFamilyLog,replayFamilyCommand,verifyFamilyCheckpoint} from './family-campaign-journal.mjs';
const MODES=new Set(['ranked','ranked-ai','solo','arena','campaign']);
const TEAMS=['S','N'];
// Accept historical records up to the prior limit, but retire new matches
// neutrally before their replay/journal exceeds the conservative budget.
const MAX_COMMANDS=4096,DEFAULT_COMMAND_LIMIT=1024;
export const RANKED_IDLE_MS=20*60_000;
const opposite=t=>t==='S'?'N':'S';
export const accountKey=x=>typeof x==='string'&&/^[a-z0-9_-]{3,20}$/.test(x);
const nat=x=>Number.isSafeInteger(x)&&x>=0;
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
const check=(v,message,status=400)=>{if(!v)fail(message,status);};
const canonical=x=>x===null||typeof x!=='object'?(JSON.stringify(x)??'null'):Array.isArray(x)?'['+x.map(canonical).join(',')+']':'{'+Object.keys(x).filter(k=>x[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';
const digest=x=>createHash('sha256').update(canonical(x)).digest('hex');
const key=id=>'reward-matches/'+id;
export const matchIdFor=authorizationId=>'reward:'+createHash('sha256').update('relay-server-ticket:'+authorizationId).digest('hex').slice(0,40);
const PLAYER_ACTIONS=new Set(['basic','general','play','deploy','construct','structure','travel','thaw']);
const EXTRA_ACTIONS=new Set(['mantleOrder','passiveOrder','bloomOrder','nominateMender','brambleRelease','packTransfer','ownedBrambleMove']);
const COMMAND_TYPES=new Set([...PLAYER_ACTIONS,...EXTRA_ACTIONS,'ultimateSignal','end','cycle','concede']);
const HOSTILE=new Set(['damage','chill','freeze','spore','mark','root']);
// Existing collection participation counts actual accepted core actions, not End
// Turn or hand cycling. Extended branch commands count only with real net energy spend.
const isParticipation=(before,after,cmd,seat)=>PLAYER_ACTIONS.has(cmd.type)||EXTRA_ACTIONS.has(cmd.type)&&before.players[seat].energy>after.players[seat].energy;
const isHostile=(after,seat)=>after.events.some(e=>HOSTILE.has(e.type)&&typeof e.unitId==='string'&&e.unitId.startsWith(opposite(seat)+':')&&
  (!e.sourceId||String(e.sourceId).startsWith(seat+':'))&&(e.type!=='damage'||e.amount>0));
// Challenge credit comes from the accepted command log and locked card identities.
function battleTotals(r,seat){
 const cardUses={},actionTotals={orders:0,deploys:0,attacks:0};
 for(const {seat:by,command:x} of r.log){
  if(by!==seat)continue;
  const id=x.type==='play'?r.initial.cardInstances[x.cardId]?.definitionId:x.type==='deploy'?r.initial.units[x.unitId]?.characterId:null;
  if(id)cardUses[id]=(cardUses[id]||0)+1;
  if(x.type==='play')actionTotals.orders++;else if(x.type==='deploy')actionTotals.deploys++;else if(x.type==='basic'&&x.action==='jab')actionTotals.attacks++;
 }
 return {cardUses,actionTotals};
}
function validRecord(r,engine,id){
 verifyJournalVersion(r,id);
 check(safeKey(r.id)&&MODES.has(r.kind)&&nat(r.revision)&&nat(r.createdAt)&&engine.compatibleContent(r.initial)&&r.initial.contentHash===r.contentHash&&r.state?.contentHash===r.contentHash&&r.state.mapId===r.initial.mapId&&Array.isArray(r.log)&&r.log.length<=MAX_COMMANDS&&r.log.length===r.revision&&/^[a-f0-9]{64}$/.test(r.authorizationHash||'')&&r.receipts&&r.participants&&Array.isArray(r.initial.history)&&r.initial.history.length===0&&r.initial.nextCommandSequence===0,'Invalid authoritative match record',409);
 check(accountKey(r.participants.S)&&(r.kind==='ranked'?accountKey(r.participants.N)&&r.participants.N!==r.participants.S:r.participants.N===null),'Match identity invalid',409);
 check(r.kind==='ranked-ai'?botProfile(r.botOpponentId)&&r.initial.botOpponentId===r.botOpponentId&&r.initial.canonicalRankedAI===true&&nat(r.botLevel)&&r.botLevel>=1:r.botOpponentId===null||r.botOpponentId===undefined,'Invalid AI seat identity',409);
 check(r.initial.mode===(r.kind==='ranked'?'online':'solo')&&r.initial.objective==='assault'&&!r.initial.boardTest&&!r.initial.tutorial&&!r.initial.scene&&!r.initial.replay,'Ineligible match origin',409);
 return r;
}
function ownDeck(c,engine,p,d){
 validateCollection(p,c);engine.validateDeck(d,{size:4});
 const faction=engine.factionOf(d);need(p.campaign?.owned?.includes(faction),'Use an unlocked faction');
 const ids=[...d.characters,...engine.personalCards(d),...d.commonCards];
 need(ids.every(id=>c.byId[id]?.collectible&&Object.hasOwn(p.items,id)),'Deck contains unowned cards');
 const g=c.content.generals.find(x=>x.faction===faction);need(g&&Object.hasOwn(p.generals,g.id),'Missing individual General');
 return {...copy(d),generalId:g.id};
}
// authorizeStart is an INTERNAL, trusted callback. It resolves the authenticated
// ranked queue result or server-authored solo opponent and locked decks. Never
// wire it to an arbitrary request body. Returning no approval fails closed.
export function createRewardMatchJournal({store,engine,catalog,loadAccountCollection,authorizeStart,now=()=>Date.now(),
 seedFor=()=>randomInt(1,0x100000000),firstFor=()=>randomInt(2)?'S':'N',bot=edgeBotOrder,replayChunkSize=0,arenaCaps=ARENA_CAPS,commandLimit=DEFAULT_COMMAND_LIMIT,rowByteBudget=RECORD_BYTE_BUDGET}={}){
 need(store?.getWithMetadata&&store?.set&&engine?.createMatch&&engine?.apply&&catalog&&typeof loadAccountCollection==='function'&&typeof authorizeStart==='function','Authoritative reward services required');
 need(Number.isSafeInteger(replayChunkSize)&&replayChunkSize>=0&&replayChunkSize<=64,'Invalid replay work cap');
 need(Number.isSafeInteger(commandLimit)&&commandLimit>1&&commandLimit<=MAX_COMMANDS&&Number.isSafeInteger(rowByteBudget)&&rowByteBudget>=1024&&rowByteBudget<=RECORD_BYTE_BUDGET,'Invalid journal resource cap');
 const get=async id=>{check(safeKey(id),'Invalid match id');const e=await store.getWithMetadata(key(id),{type:'json'});check(e?.data,'Authoritative match not found',404);return {record:validRecord(e.data,engine,id),etag:e.etag};};
 const receipt=(r)=>({matchId:r.id,revision:r.revision,phase:r.abandonedAt?'abandoned':r.state.phase,endedAt:r.endedAt??null}); // No hidden hand/RNG or reward outcomes leak through this seam.
 async function begin(internalTicket){
  const spec=await authorizeStart(internalTicket);
  check(spec&&MODES.has(spec.kind)&&safeKey(spec.authorizationId),'Match not approved by authoritative matchmaking',403);
  const id=matchIdFor(spec.authorizationId);
  const authorizationHash=digest(spec);
  const existing=await store.getWithMetadata(key(id),{type:'json'});
  if(existing?.data){
   const r=validRecord(existing.data,engine,id);check(r.authorizationHash===authorizationHash,'Match authorization already consumed with different locked setup',409);return receipt(r);
  }
  const {kind}=spec,ranked=kind==='ranked',rankedAI=kind==='ranked-ai';
  const S=spec.accounts?.S,N=ranked?spec.accounts?.N:null;
  check(accountKey(S)&&(!ranked||accountKey(N)&&S!==N),'Verified, distinct player accounts required',403);
  check(spec.decks?.S&&spec.decks?.N&&typeof spec.mapId==='string','Locked match decks required');
  // The store, not a client, supplies levels, holdings and unlocked factions.
  const southProfile=await loadAccountCollection(S);check(southProfile,'Authoritative collection unavailable',409);
  const south=ownDeck(catalog,engine,southProfile,spec.decks.S);
  let northProfile=null,north;
  if(ranked){northProfile=await loadAccountCollection(N);check(northProfile,'Authoritative collection unavailable',409);north=ownDeck(catalog,engine,northProfile,spec.decks.N);}
  else{north=copy(spec.decks.N);engine.validateDeck(north,{size:4});north.generalId=catalog.content.generals.find(g=>g.faction===engine.factionOf(north))?.id;}
  const arenaId=ranked||rankedAI?spec.arenaId:null;
  const stagedId=kind==='arena'||kind==='campaign'?spec.stageId:null;
  check(!stagedId||safeKey(stagedId),'Invalid verified stage');
  check(kind!=='arena'&&kind!=='campaign'||safeKey(stagedId),'Server-confirmed stage required');
  let progression,botLevel=null;
  if(rankedAI){
   const cap=arenaCaps[arenaId];check(Number.isInteger(cap)&&cap>=1,'Invalid ranked AI arena',409);
   verifyRankedBot(spec,{id:arenaId,cap});
   const trained=rankedAITraining(catalog,{engine,south,north,profile:southProfile,arenaId,arenaCaps});progression=trained.progression;botLevel=trained.level;
  }else progression=composeMatch(catalog,{kind:ranked?'ranked':kind==='arena'?'arena':'solo',arenaId,arenaCaps,south,north,profiles:{S:southProfile,...(ranked?{N:northProfile}:{})}});
  const seed=seedFor(spec);check(nat(seed)&&seed>0&&seed<=0xffffffff,'Invalid server seed');
  const firstTeam=firstFor(spec);check(TEAMS.includes(firstTeam),'Invalid server first seat');
  const initial=engine.createMatch({south,north,mapId:spec.mapId,objective:'assault',deploymentMode:'paid',mode:ranked?'online':'solo',difficulty:ranked?'standard':spec.difficulty||'standard',seed,firstTeam,progression,rankedOpening:ranked||rankedAI});

  if(rankedAI){initial.botOpponentId=spec.botOpponentId;initial.canonicalRankedAI=true;}
  engine.invariants(initial);
  const createdAt=now();check(nat(createdAt),'Invalid server clock');
  const family=kind==='campaign'&&(initial.familyVersion!==undefined||engine.C?.familyVersion===1);
  if(family)verifyFamilySetup(initial,engine,catalog,south,north);
  const r={version:family?2:1,id,authorizationHash,kind,stageId:stagedId,arenaId,botOpponentId:rankedAI?spec.botOpponentId:null,botLevel,participants:{S,N},initial,state:initial,contentHash:engine.CONTENT_HASH,createdAt,revision:0,log:[],receipts:{},endedAt:null};
  const encoded=encodeJournal(r);check(recordBytes(encoded)<=rowByteBudget-512,503,'Match setup exceeds storage budget');
  const wrote=await store.set(key(id),encoded,{onlyIfNew:true});
  if(!wrote.modified){const fresh=(await get(id)).record;check(fresh.authorizationHash===authorizationHash,'Match authorization already consumed with different locked setup',409);return receipt(fresh);}
  return receipt(r);
 }
 // Preserve the previous authoritative board/log and all accepted receipts.
 // Resource retirement is neither a win, loss, draw, concession nor timeout.
 async function retireCapacity(id,r,etag,at){
  const next={...r,abandonedAt:at,abandonReason:'resource-limit'};
  const encoded=encodeJournal(next);
  // Always leave room for retirement metadata on new writes. Historical rows
  // could be above today's soft budget, yet still fit the actual D1 row limit.
  check(recordBytes(encoded)<2_000_000,503,'Match storage capacity reached');
  const wrote=await store.set(key(id),encoded,{onlyIfMatch:etag});
  if(!wrote.modified)fail('Concurrent match command; refresh',409);
  return receipt(next);
 }
 async function append(id,seat,actor,command,expectedRevision,requestId,{serverBot=false,loaded=null}={}){
  check(safeKey(requestId)&&requestId.length>=8&&command&&typeof command==='object'&&!Array.isArray(command)&&COMMAND_TYPES.has(command.type),'Invalid command receipt');
  command=validateBattleCommand(command);
  const {record:r,etag}=loaded??await get(id),receiptId=seat+':'+requestId;
  check(TEAMS.includes(seat),'Invalid seat',403);
  check(serverBot?r.kind!=='ranked'&&seat==='N'&&actor===null:r.participants[seat]===actor&&accountKey(actor),'Wrong authenticated match seat',403);
  const cmd=copy(command);if(cmd.type==='concede'){
   check(!serverBot&&(!cmd.team||cmd.team===seat),'May only concede your own seat',403);cmd.team=seat;
  }
  const cmdHash=digest(cmd);
  if(Object.hasOwn(r.receipts,receiptId)){check(r.receipts[receiptId]===cmdHash,'Request id already used for a different move',409);return receipt(r);}
  check(!r.abandonedAt&&r.state.phase==='actions','Match is not active',409);
  check(nat(expectedRevision)&&expectedRevision===r.revision,'Stale match command; refresh',409);
  check(cmd.type==='concede'||r.state.activeTeam===seat,'It is not your turn',403);
  if(r.revision>=commandLimit)return retireCapacity(id,r,etag,Math.max(now(),r.log.at(-1)?.at??r.createdAt));
  let state;try{state=engine.apply(r.state,cmd);engine.invariants(state);}catch(e){fail(e.message||'Illegal game action',400);}
  const observed=now();check(nat(observed),'Invalid server clock');const at=Math.max(observed,r.log.at(-1)?.at??r.createdAt);
  // Also catch an idle boundary crossed while the server was computing a move.
  if(r.version===2&&at-(r.log.at(-1)?.at??r.createdAt)>=CAMPAIGN_IDLE_MS)return retireIdle(id,CAMPAIGN_IDLE_MS);
  const next={...r,revision:r.revision+1,state,log:[...r.log,{seat,actor,serverBot,command:cmd,requestId,at}],receipts:{...r.receipts,[receiptId]:cmdHash},endedAt:state.phase==='ended'?at:null};
  const encoded=encodeJournal(next);
  if(recordBytes(encoded)>rowByteBudget-512||next.revision>=commandLimit&&state.phase==='actions')return retireCapacity(id,r,etag,at);
  const wrote=await store.set(key(id),encoded,{onlyIfMatch:etag});
  if(!wrote.modified){const fresh=(await get(id)).record;
   if(fresh.receipts[receiptId]===cmdHash)return receipt(fresh);
   fail('Concurrent match command; refresh',409);}
  return receipt(next);
 }
 async function submit({matchId,account,command,expectedRevision,requestId}){
  check(typeof requestId==='string'&&!/^server-(?:timeout|bot):/.test(requestId),'Reserved server receipt ID');
  const loaded=await get(matchId),{record:r}=loaded;
  const seat=TEAMS.find(t=>r.participants[t]===account&&accountKey(account));
  check(seat,'Match does not belong to this account',403);
  return append(matchId,seat,account,command,expectedRevision,requestId,{loaded});
 }
 async function advanceBot(matchId,expectedRevision=null){
  const loaded=await get(matchId),{record:r}=loaded;
  if(expectedRevision!==null&&expectedRevision!==r.revision)return receipt(r);
  check(!r.abandonedAt&&r.kind!=='ranked'&&r.participants.N===null&&r.state.activeTeam==='N'&&r.state.phase==='actions','No authoritative AI turn',409);
  // Bot is server-created, never supplied through a client request body.
  const choose=()=>bot(copy(r.state));
  const command=await (r.kind==='campaign'&&r.version===1&&engine.withLegacy?engine.withLegacy(choose):choose());
  return append(matchId,'N',null,command,r.revision,'server-bot:'+r.revision,{serverBot:true,loaded});
 }
 // Replay each *server-recorded* accepted command, including its authenticated
 // side and server-AI provenance; derive winner, spent/hostile actions, time
 // and played General. Never trust an end screenshot or a client outcome.
 async function loadVerifiedMatch(matchId,account){
  const {record:r}=await get(matchId);
  const seat=TEAMS.find(t=>r.participants[t]===account&&accountKey(account));
  check(seat,'Match does not belong to this account',403);
  check(!r.abandonedAt&&r.state.phase==='ended'&&nat(r.endedAt)&&r.endedAt>=r.createdAt&&r.log.length>0,'Match is not complete',409);
  const family=r.version===2;
  const cpKey='reward-verification/'+r.id,binding=family?r.checksum:replayChunkSize?createHash('sha256').update(JSON.stringify({id:r.id,authorizationHash:r.authorizationHash,kind:r.kind,stageId:r.stageId,arenaId:r.arenaId,botOpponentId:r.botOpponentId,botLevel:r.botLevel,participants:r.participants,initial:r.initial,log:r.log,state:r.state,endedAt:r.endedAt})).digest('hex'):null;
  const prior=replayChunkSize?await store.getWithMetadata(cpKey,{type:'json'}):null;
  let s,actions,hostile,last,nextIndex=0,proofHash=null;
  if(prior?.data){
   const cp=prior.data;
   if(family)verifyFamilyCheckpoint(cp,r);
   check(cp.version===r.version&&cp.binding===binding&&nat(cp.index)&&cp.index<=r.log.length&&nat(cp.last)&&cp.actions&&cp.hostile&&cp.state?.contentHash===r.contentHash,'Invalid replay checkpoint',409);
   s=cp.state;actions=cp.actions;hostile=cp.hostile;last=cp.last;nextIndex=cp.index;proofHash=cp.proofHash||null;check(!proofHash||/^[a-f0-9]{64}$/.test(proofHash)&&nextIndex===r.log.length&&s.phase==='ended'&&last===r.endedAt,'Invalid completed replay checkpoint',409);
  }else{
   // Only the first chunk scans all receipt IDs. Later chunks require a
   // checkpoint bound to the same full journal, including server times.
   if(family)verifyFamilyLog(r);
   s=copy(r.initial);engine.invariants(s);actions={S:0,N:0};hostile={S:false,N:false};last=r.createdAt;}
  const endIndex=replayChunkSize?Math.min(r.log.length,nextIndex+replayChunkSize):r.log.length;
  for(;nextIndex<endIndex;nextIndex++){
   const log=r.log[nextIndex];
   check(TEAMS.includes(log.seat)&&nat(log.at)&&log.at>=last&&log.at<=r.endedAt,'Invalid accepted match log',409);
   const isBot=r.kind!=='ranked'&&log.seat==='N',timedOut=log.serverTimeout===true;
   if(timedOut)check(['ranked','ranked-ai'].includes(r.kind)&&log.serverBot===false&&log.actor===null&&log.command.type==='concede'&&log.command.team===log.seat&&
    (r.kind==='ranked-ai'?log.seat==='S':s.activeTeam===log.seat)&&log.at-last>=RANKED_IDLE_MS&&log===r.log.at(-1),'Invalid server timeout provenance',409);
   else check(isBot?log.serverBot===true&&log.actor===null:log.serverBot===false&&log.actor===r.participants[log.seat]&&accountKey(log.actor),'Invalid authenticated command source',409);
   check(log.command.type==='concede'?log.command.team===log.seat&&!isBot:s.activeTeam===log.seat,'Invalid authenticated acting seat',409);
   const next=family?replayFamilyCommand(r,log,s,last,engine,digest):engine.apply(s,log.command);
   engine.invariants(next);
   if(isParticipation(s,next,log.command,log.seat))actions[log.seat]++;
   hostile[log.seat]||=isHostile(next,log.seat);s=next;last=log.at;
  }
  if(nextIndex===r.log.length&&(!proofHash||family)){
   check(s.phase==='ended'&&digest(s)===digest(r.state)&&last===r.endedAt,'Canonical result mismatch',409);
   const verified=digest({...(family?{version:r.version,createdAt:r.createdAt,actions,hostile}:{}),id:r.id,authorizationHash:r.authorizationHash,kind:r.kind,stageId:r.stageId,arenaId:r.arenaId,...(r.kind==='ranked-ai'?{botOpponentId:r.botOpponentId,botLevel:r.botLevel}:{}),participants:r.participants,initial:r.initial,log:r.log,result:r.state});
   check(!proofHash||verified===proofHash,'Canonical proof mismatch',409);
   proofHash=verified;
  }
  if(replayChunkSize&&(!prior?.data||prior.data.index!==nextIndex||prior.data.proofHash!==proofHash)){
   const cp={version:r.version,binding,index:nextIndex,state:s,actions,hostile,last,proofHash};
   const written=await store.set(cpKey,encodeJournal(cp),prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true});
   if(!written.modified)fail('Battle saved; reward verification continues. Retry shortly.',503);
  }
  // Never award from a partial proof. A later poll/recover continues at the
  // accepted prefix; retries are safe even if the checkpoint commit response was lost.
  if(!proofHash)fail('Battle saved; reward verification continues. Retry shortly.',503);

  const g=Object.values(r.initial.units).find(u=>u.team===seat&&u.isGeneral);
  check(g&&catalog.byId[g.characterId]?.kind==='general','Missing actual played General',409);
  return {matchId:r.id,kind:r.kind,stageId:r.stageId,arenaId:r.arenaId,seat,account,opponentAccount:r.participants[opposite(seat)],opponentBotId:r.kind==='ranked-ai'?r.botOpponentId:null,botDifficulty:r.kind==='ranked-ai'?r.initial.difficulty:null,botLevel:r.kind==='ranked-ai'?r.botLevel:null,
   startedAt:r.createdAt,endedAt:r.endedAt,completedPlayerTurns:s.completedPlayerTurns,winner:s.winner,resultReason:s.resultReason,
   participationActions:actions[seat],opponentParticipationActions:actions[opposite(seat)],contested:hostile[seat],opponentContested:hostile[opposite(seat)],
   playedCardIds:[...new Set([...r.initial.players[seat].characterIds,...Object.values(r.initial.cardInstances).filter(v=>v.owner===seat).map(v=>v.definitionId)])],
   ...battleTotals(r,seat),generalId:g.characterId,faction:r.initial.players[seat].faction,opponentFaction:r.initial.players[opposite(seat)].faction,proofHash};
 }
 // Server-side caller may feed the existing privacy-preserving room projection.
 // Never pass this internal full state directly to an authenticated client.
 async function serverSnapshot(id){return copy((await get(id)).record);}
 async function findSnapshot(id){try{return await serverSnapshot(id);}catch(e){if(e.status===404)return null;throw e;}}
 // Internal expiry only. A ranked player cannot avoid the cost of a real
 // loss by disconnecting: the actual inactive seat is timed out after the
 // fixed window. This has explicit server provenance and is replay-checked,
 // never forged as a client command. Qualification still requires real play.
 // A ranked AI's turn is driven by the authenticated browser, so only the
 // human seat can be timed out in that mode. Ordinary solo abandonment
 // does not fabricate any win or rewards.
 async function retireIdle(id,windowMs){
  check(nat(windowMs)&&windowMs>0,'Invalid idle timeout');
  const {record:r,etag}=await get(id);
  if(r.abandonedAt||r.state.phase==='ended')return receipt(r);
  const at=now(),last=r.log.at(-1)?.at??r.createdAt,ranked=['ranked','ranked-ai'].includes(r.kind);
  if(at-last<(ranked?RANKED_IDLE_MS:windowMs))return receipt(r);
  let next={...r,abandonedAt:at};
  if(ranked&&r.revision<commandLimit){
   const seat=r.kind==='ranked-ai'?'S':r.state.activeTeam,command={type:'concede',team:seat},requestId='server-timeout:'+r.revision;
   const state=engine.apply(r.state,command);engine.invariants(state);
   check(state.phase==='ended','Timeout concession did not end the match',409);
   next={...r,revision:r.revision+1,state,log:[...r.log,{seat,actor:null,serverBot:false,serverTimeout:true,command,requestId,at}],
    receipts:{...r.receipts,[seat+':'+requestId]:digest(command)},endedAt:at,timedOutSeat:seat};
  }
  const encoded=encodeJournal(next);
  if(ranked&&(r.revision>=commandLimit||recordBytes(encoded)>rowByteBudget-512))return retireCapacity(id,r,etag,at);
  const done=await store.set(key(id),encoded,{onlyIfMatch:etag});
  return receipt(done.modified?next:(await get(id)).record);
 }
 const exists=async id=>safeKey(id)&&!!(await store.getWithMetadata(key(id),{type:'json'}))?.data;
 return {begin,submit,advanceBot,loadVerifiedMatch,serverSnapshot,findSnapshot,retireIdle,exists};
}
