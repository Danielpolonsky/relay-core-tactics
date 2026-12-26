// Integration boundary for a future account-backed room handler. Do not enable full collection/ranked
// on a browser-posted profile. Currently it has no effect on the existing Room protocol.
import {composeMatch} from '../dist/progression/match.js';
import {validateCollection} from '../dist/progression/collection.js';
import {ARENA_CAPS} from '../dist/progression/release.js';
import {rankedArena,rankMatchArena} from './release-economy.mjs';
import {requireRule as need} from '../dist/progression/catalog.js';
import {createOwnershipPolicy} from '../dist/progression/ownership.js';
import * as E from '../dist/engine.js';
export async function resolveRoomProgression({catalog,policy,room,loadAccountCollection,arenaCaps=ARENA_CAPS,equalLevel=catalog.rules.maxLevel,strictOwnership=false}){
 if(!policy||policy.kind==='baseline')return null;
 need(room?.players?.S?.deck&&room?.players?.N?.deck,'Both decks must be locked before progression');
 // room, seat IDs, arenaId and policy are *server-owned* state. Public clients may propose branch IDs only.
 const kind=policy.kind;need(['ranked','friend-equalized','friend-collection'].includes(kind),'Invalid online rule');
 const profiles={};if(kind!=='friend-equalized')for(const team of ['S','N']){
  const account=room.players[team].verifiedAccountId;need(account&&loadAccountCollection,'Verified collections required; use equalized play for guests');
  const fromServer=await loadAccountCollection(account);need(fromServer,'Verified collection unavailable; no client fallback');
  profiles[team]=validateCollection(fromServer,catalog);
  if(strictOwnership){const access=createOwnershipPolicy({catalog,engine:E,profile:profiles[team],owner:'server'});need(access.canPlay(room.players[team].deck,{objective:room.objective}),'Choose an unlocked faction and owned cards for collection play');}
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
 const decks={};for(const t of ['S','N']){const d=room.players[t].deck,faction=catalog.source.get(d.characters[0])?.d.faction;
  decks[t]={characters:d.characters,commonCards:d.commonCards,generalId:room.objective==='assault'?catalog.content.generals.find(g=>g.faction===faction)?.id:null};}
 return composeMatch(catalog,{kind,arenaId,arenaCaps,equalLevel,south:decks.S,north:decks.N,profiles,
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
  need(r.ok,'Sign in to Relay for your full collection');const profile=await r.json();need(typeof profile.username==='string'&&profile.username.length<=20,'Relay account unavailable');
  return {verifiedAccountId:profile.username.toLowerCase()};
 }
 return {policy,seat,resolve:(room)=>resolveRoomProgression({catalog,policy:room.progression,room,loadAccountCollection,equalLevel,strictOwnership})};
}
