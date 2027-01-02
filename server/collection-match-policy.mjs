// Integration boundary for a future account-backed room handler. Do not enable full collection/ranked
// on a browser-posted profile. Currently it has no effect on the existing Room protocol.
import {composeMatch} from '../dist/progression/match.js';
import {validateCollection} from '../dist/progression/collection.js';
import {ARENA_CAPS} from '../dist/progression/release.js';
import {rankedArena,rankMatchArena} from './release-economy.mjs';
import {requireRule as need} from '../dist/progression/catalog.js';
import {createOwnershipPolicy} from '../dist/progression/ownership.js';
import * as E from '../dist/engine.js';
// A failed read is temporary. Rooms must not report it as a rejected seat.
const unavailable=message=>Object.assign(Error(message),{status:503});
export async function resolveRoomProgression({catalog,policy,room,loadAccountCollection,arenaCaps=ARENA_CAPS,equalLevel=catalog.rules.maxLevel,strictOwnership=false}){
 if(!policy||policy.kind==='baseline')return null;
 need(room?.players?.S?.deck&&room?.players?.N?.deck,'Both decks must be locked before progression');
 // room, seat IDs, arenaId and policy are *server-owned* state. Public clients may propose branch IDs only.
 const kind=policy.kind;need(['ranked','friend-equalized','friend-collection'].includes(kind),'Invalid online rule');
 const legacy=E.C?.familyVersion===1&&room.familyVersion===undefined;
 const rules=run=>legacy?E.withLegacy(run):run();
 const profiles={};if(kind!=='friend-equalized')for(const team of ['S','N']){
  const account=room.players[team].verifiedAccountId;need(account&&loadAccountCollection,'Verified collections required; use equalized play for guests');
  let fromServer;try{fromServer=await loadAccountCollection(account);}catch(err){throw err.status?err:unavailable('Collection unavailable. Retry.');}need(fromServer,'Verified collection unavailable; no client fallback');
  profiles[team]=validateCollection(fromServer,catalog);
  if(strictOwnership)rules(()=>{const access=createOwnershipPolicy({catalog,engine:E,profile:profiles[team],owner:'server'});need(access.canPlay(room.players[team].deck,{objective:room.objective}),'Choose an unlocked faction and owned cards for collection play');});
 }
 // The matchmaker, not a client, optionally supplies a trusted arena for each seat.
 // If players belong to different arenas, both use the lower cap. Fail closed on incomplete metadata.
 let arenaId=policy.arenaId;
 if(kind==='ranked'&&(['S','N'].some(t=>room.players[t].rankedArenaId!==undefined))){
  const ids=['S','N'].map(t=>room.players[t].rankedArenaId);
  need(ids.every(id=>Object.hasOwn(arenaCaps,id)&&Number.isSafeInteger(arenaCaps[id])&&arenaCaps[id]>0),'Both verified seat arenas are required');
  arenaId=arenaCaps[ids[0]]===arenaCaps[ids[1]]&&ids.every(rankedArena)
   ?rankMatchArena(...ids).id:ids[arenaCaps[ids[0]]<=arenaCaps[ids[1]]?0:1];
 }
 const decks={};for(const t of ['S','N']){const d=room.players[t].deck,faction=rules(()=>E.factionOf(d));
  decks[t]={characters:d.characters,commonCards:d.commonCards,generalId:room.objective==='assault'?catalog.content.generals.find(g=>g.faction===faction)?.id:null};}
 // composeMatch looks up linked signatures in the progression source.
 // Pin those links to the original crew definitions for an old lobby or Heist.
 let view=catalog;
 if(legacy){
  const source=new Map(catalog.source);
  for(const id of [...decks.S.characters,...decks.N.characters])source.set(id,{...source.get(id),d:rules(()=>E.CH[id])});
  view={...catalog,source};
  // Heist ownership lets a newly earned crew member play its old printed
  // order. Supply only the baseline level in a match-local view. Never write
  // an inventory item, replace an earned level or infer shared-card access.
  if(room.objective==='heist'&&catalog.familyVersion===1&&kind==='friend-collection'){
   for(const t of ['S','N']){
    const items={...profiles[t].items};
    for(const id of decks[t].characters)if(Object.hasOwn(items,id)){
     for(const order of source.get(id).d.signatureCardIds||[]){
      const row=catalog.byId[order];
      if(row?.legacy&&row.ownerId===id&&!Object.hasOwn(items,order))items[order]={level:1,unlockedEvolutions:[]};
     }
    }
    profiles[t]={...profiles[t],items};
   }
  }
 }
 return composeMatch(view,{kind,arenaId,arenaCaps,equalLevel,south:decks.S,north:decks.N,profiles,
  branchSelections:kind==='friend-equalized'?{S:room.players.S.selectedBranches||{},N:room.players.N.selectedBranches||{}}:{}});
}

// The room seat token remains in Authorization; an opt-in full-collection room may also receive the
// user's existing Relay session. Validate through the ordinary account handler, do not parse/reimplement credentials.
// The service has no access to client-submitted balances and never stores the account session in room data.
export function createCollectionRoomService({catalog,accountsHandler,loadAccountCollection,equalLevel=catalog.rules.maxLevel,strictOwnership=false}){
 const policy=(kind)=>{need(['baseline','friend-equalized','friend-collection'].includes(kind),'Choose a supported friend format');return {kind};};
 async function seat(request,kind,requested={}){
  if(kind==='baseline')return {};
  if(kind==='friend-equalized'){
   need(requested&&typeof requested==='object'&&!Array.isArray(requested)&&Object.keys(requested).length<=32,'Invalid branch selection');
   const result={};for(const [key,rows] of Object.entries(requested)){const row=catalog.byId[key];need(row?.collectible&&rows&&typeof rows==='object'&&!Array.isArray(rows)&&Object.keys(rows).length<=3,'Unknown choice or card');
    const prefs={};for(const [milestone,id] of Object.entries(rows)){const m=row.milestones.find(x=>x.id===milestone);need(m?.choices.some(x=>x.id===id&&!x.disabled),'Unknown or unavailable evolution');prefs[milestone]=id;}result[key]=prefs;}
   return {selectedBranches:result};
  }
  need(kind==='friend-collection'&&accountsHandler&&loadAccountCollection,'Full collection is unavailable');
  const session=request.headers.get('x-relay-account-session');need(session&&session.length<=180,'Sign in to Relay for your full collection');
  const r=await accountsHandler(new Request(new URL('/api/accounts',request.url),{headers:{authorization:'Bearer '+session}}));
  if(r.status>=500)throw unavailable('Account service unavailable. Retry.');
  need(r.ok,'Sign in to Relay for your full collection');const profile=await r.json();need(typeof profile.username==='string'&&profile.username.length<=20,'Relay account unavailable');
  return {verifiedAccountId:profile.username.toLowerCase()};
 }
 return {policy,seat,resolve:(room)=>resolveRoomProgression({catalog,policy:room.progression,room,loadAccountCollection,equalLevel,strictOwnership})};
}
