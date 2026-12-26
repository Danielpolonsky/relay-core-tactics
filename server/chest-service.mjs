// Server reward service and HTTP adapter. The release-gated authoritative host
// authenticates each account and replays canonical matches. No client-posted currency/result.
import {randomInt} from 'node:crypto';
import {applyCommand,migrateStarters,validateCollection} from '../dist/progression/collection.js';
import {copy,safeKey,requireRule as need} from '../dist/progression/catalog.js';
import {accountKey} from './reward-match-journal.mjs';
import {validateChestLedger,validateRewardPolicy,settleVerifiedReward,openEarnedChest,projectChestInventory,projectChest,projectResearch} from './chest-economy.mjs';
const key=owner=>'collections/'+owner;
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const check=(condition,status,message)=>{if(!condition)fail(status,message);};
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function normalizeLegacyPin(profile,catalog){
 // Prior private collections could pin spells. Same migration as device
 // storage.js: retire only that pin, keep all earned points/pending choices.
 if(profile.tracked&&catalog.byId[profile.tracked]?.kind!=='crew'){
  need(Number.isSafeInteger(profile.revision+1),'Collection revision overflow');
  return {...copy(profile),tracked:null,revision:profile.revision+1};
 }
 return profile;
}
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'}});
// Shared canonical collection record, whole reward/transformation in one CAS.
// This is the same strongly consistent store interface as current rooms/accounts.
// Browser IndexedDB is never accepted as an authoritative profile.
export function createAuthoritativeCollectionStore({store,catalog,maxRetries=12}={}){
 need(store?.set&&store?.getWithMetadata&&catalog,'Missing authoritative collection store');
 const load=async owner=>{
  check(accountKey(owner),401,'Verified account required');
  const e=await store.getWithMetadata(key(owner),{type:'json'});
  if(!e?.data)return null;
  check(e.data.version===1&&e.data.owner===owner,409,'Collection record identity mismatch');
  validateChestLedger(e.data.profile,catalog);
  const normalized=normalizeLegacyPin(e.data.profile,catalog),profile=migrateStarters(catalog,normalized);
  return {profile,etag:e.etag,migrated:profile!==e.data.profile,starterUpdate:profile!==normalized};
 };
 const collections={
  // Server-side migration/first enrollment only. Public chest HTTP adapter has
  // no operation capable of importing a profile or granting a starter.
  async provisionVerifiedCollection(owner,profile){
   check(accountKey(owner),401,'Verified account required');validateCollection(profile,catalog);validateChestLedger(profile,catalog);profile=normalizeLegacyPin(profile,catalog);
   const e=await load(owner);if(e)return copy(e.profile);
   const result=await store.set(key(owner),JSON.stringify({version:1,owner,profile:copy(profile)}),{onlyIfNew:true});
   if(!result.modified){const other=await load(owner);check(other,409,'Collection creation changed; retry');return copy(other.profile);}
   return copy(profile);
  },
  async loadAccountCollection(owner){
   const e=await load(owner);
   // Persist the upgrade through the normal compare-and-set path. A concurrent
   // first read rechecks the latest revision, so it cannot duplicate a grant
   // or overwrite a choice, a reward, or an in-progress battle.
   if(e?.starterUpdate)return (await collections.transact(owner,profile=>({profile}))).profile;
   return e?copy(e.profile):null;
  },
  async transact(owner,fn){
   for(let i=0;i<maxRetries;i++){
    const old=await load(owner);check(old,409,'Authoritative collection unavailable. Use fixed-stat practice until signed-in progression is enabled.');
    const result=fn(old.profile);
    need(result&&result.profile,'Missing authoritative transaction result');validateChestLedger(result.profile,catalog);
    if(result.profile===old.profile&&!old.migrated)return {...result,profile:copy(result.profile)};
    check(result.profile.revision>old.profile.revision||old.migrated&&result.profile.revision===old.profile.revision,409,'Collection transaction did not advance revision');
    const wrote=await store.set(key(owner),JSON.stringify({version:1,owner,profile:result.profile}),{onlyIfMatch:old.etag});
    if(wrote.modified)return {...result,profile:copy(result.profile)};
   }
   fail(409,'Concurrent collection update; refresh and retry');
  }
 };
 return collections;
}
// Caller obtains a trustworthy canonical journal in server code. Unapproved
// policy fails closed; the explicit allowPrivateTest flag is for isolated QA only.
export function createChestService({catalog,collections,journal,policy,allowPrivateTest=false,now=()=>Date.now(),rng=randomInt,afterSettlement=x=>x,canTrack=()=>true}={}){
 need(collections?.transact&&collections?.loadAccountCollection&&journal?.loadVerifiedMatch,'Missing reward authority');
 const approved=validateRewardPolicy(policy,catalog,{allowPrivateTest});
 async function load(owner){const p=await collections.loadAccountCollection(owner);check(p,409,'Authoritative collection unavailable');return p;}
 return {
  async getChests(owner){return projectChestInventory(await load(owner),catalog);},
  async getResearch(owner){return projectResearch(await load(owner),catalog);},
  // Internal match settlement or authenticated recovery from a canonical match
  // ID. The server fetches the stored complete match, replays its accepted log
  // and verifies the account's actual participation. No posted outcome fields.
  async settleMatch(owner,matchId){
   check(accountKey(owner)&&safeKey(matchId),400,'Valid authenticated match id required');
   // Retry from durable settlement receipt, even if original match journal was
   // archived/expired. Owner profile is authoritative; never double-roll.
   const already=await load(owner);
   if(own(already.chestLedger?.settled||{},matchId)){
    const prior=already.chestLedger.settled[matchId];return {receipt:copy(prior),chest:projectChest(prior.chestId?already.chestLedger.chests[prior.chestId]:null),revision:already.revision};
   }
   const proof=await journal.loadVerifiedMatch(matchId,owner);
   check(proof?.account===owner&&proof.matchId===matchId,403,'Verified match owner mismatch');
   const x=await collections.transact(owner,p=>{const result=settleVerifiedReward(catalog,p,proof,approved,{rng});return result.profile===p?result:afterSettlement({...result,proof});});
   return {receipt:x.receipt,chest:projectChest(x.receipt.chestId?x.profile.chestLedger.chests[x.receipt.chestId]:null),revision:x.profile.revision};
  },
  async openChest(owner,id){
   const x=await collections.transact(owner,p=>openEarnedChest(catalog,p,id,{now:now()}));
   return {chest:x.chest,receipt:x.receipt,revision:x.profile.revision};
  },
  // Same one crew pin, same underlying research points; ordinary pin updates
  // cannot consume points, grant copies, advance a match, or reroll rewards.
  async setResearchTarget(owner,id){
   const x=await collections.transact(owner,p=>{
    check(id===null||safeKey(id)&&catalog.byId[id]?.kind==='crew'&&catalog.byId[id].collectible,400,'Only crew may be pinned');
    check(id===null||canTrack(p,id),409,'This crew is not available for research in your arena');
    if(p.tracked===id)return {profile:p};
    return {profile:applyCommand(catalog,p,{type:'track',id})};
   });
   return {revision:x.profile.revision,research:projectResearch(x.profile,catalog)};
  }
 };
}
// Adapter uses the existing account handler to verify the normal session. It
// never parses passwords/session hashes itself. The host enables it only after the catalog/policy gate.
export function createChestHandler({service,accountsHandler}={}){
 need(service&&typeof accountsHandler==='function','Missing authenticated chest handler');
 return async request=>{
  try{
   const url=new URL(request.url);check(['GET','POST'].includes(request.method),405,'Use GET or POST');
   check(!request.headers.get('origin')||request.headers.get('origin')===url.origin,403,'Use Relay from its own site');
   const auth=request.headers.get('authorization');check(auth&&auth.length<=180,401,'Sign in to Relay');
   const verifier=await accountsHandler(new Request(new URL('/api/accounts',url),{headers:{authorization:auth}}));
   check(verifier.ok,401,'Sign in to Relay');
   const account=(await verifier.json()).username?.toLowerCase();check(accountKey(account),401,'Verified account unavailable');
   if(request.method==='GET')return response(await service.getChests(account));
   const raw=await request.text();check(raw.length<=2048,413,'Request too large');
   let data;try{data=JSON.parse(raw)}catch{fail(400,'Invalid JSON')}
   check(data&&typeof data==='object'&&!Array.isArray(data),400,'Invalid request');
   // Only strict ID commands, so adding a fake profile, result, rarity,
   // entitlement, seed or outcome to the request is rejected, not ignored.
   const keys=Object.keys(data).sort().join(',');
   if(data.op==='open'&&keys==='chestId,op'&&safeKey(data.chestId))return response(await service.openChest(account,data.chestId));
   if(data.op==='settle'&&keys==='matchId,op'&&safeKey(data.matchId))return response(await service.settleMatch(account,data.matchId));
   if(data.op==='track'&&keys==='crewId,op'&&(data.crewId===null||safeKey(data.crewId)))return response(await service.setResearchTarget(account,data.crewId));
   fail(400,'Only an earned chest ID, authoritative match ID or crew pin may be submitted');
  }catch(e){return response({error:e.status?e.message:'Reward service unavailable. Refresh and try again.'},e.status||503);}
 };
}

// Internal server flow seam: automatically settle on the accepted terminal
// command, then return the *authenticated seat's* reward only. A failed award
// cannot roll back an actual battle or leak the other seat's reward. Recovery
// calls the same idempotent canonical match settlement after refresh/restart.
export function createRewardedMatchFlow({journal,service}={}){
 need(journal?.submit&&journal?.advanceBot&&journal?.serverSnapshot&&service?.settleMatch,'Missing authoritative match flow');
 async function finish(match,account){
  if(match.phase!=='ended')return {match,reward:null,rewardPending:false};
  const full=await journal.serverSnapshot(match.matchId);
  const owners=Object.values(full.participants).filter(accountKey);
  check(owners.includes(account),403,'Match does not belong to this account');
  const settlements=await Promise.allSettled(owners.map(owner=>service.settleMatch(owner,match.matchId)));
  const ownResult=settlements[owners.indexOf(account)];
  return {match,reward:ownResult.status==='fulfilled'?ownResult.value:null,rewardPending:ownResult.status!=='fulfilled'};
 }
 return {
  async submit({matchId,account,command,expectedRevision,requestId}){
   const match=await journal.submit({matchId,account,command,expectedRevision,requestId});
   return finish(match,account);
  },
  async advanceBot(matchId){
   const match=await journal.advanceBot(matchId);
   const owner=(await journal.serverSnapshot(matchId)).participants.S;
   return finish(match,owner);
  },
  async recover(account,matchId){return service.settleMatch(account,matchId);}
 };
}
