// Device-local deck access. A saved deck is a recipe, not a proof of owning the cards.
// The server response caller owns authentication; this module never reads localStorage, accepts
// a browser-posted balance as online authority, makes purchases, or changes a collection.
import {migrateDeck} from '../family/legacy.js';
import {copy,has,obj,requireRule as need,safeKey} from './catalog.js';
import {TRACKS} from './campaign.js';
import {accessFaction,canTrain,isLegacy} from './family-economy.js';

const accountScope=owner=>typeof owner==='string'&&/^acct:[a-z0-9_-]{3,20}$/.test(owner);
const snapshotSource='verified-account-before-local-import';
const sizeFor=objective=>objective==='assault'?4:objective==='heist'?3:null;
const exactKey=d=>JSON.stringify([d.id,d.characters,d.commonCards]);

function legalDeck(engine,d,size=null){
 if(!obj(d)||!Array.isArray(d.characters)||!Array.isArray(d.commonCards)||
    !d.characters.every(safeKey)||!d.commonCards.every(safeKey))return false;
 try{
  engine.validateDeck(d,{size});
  if(d.generalId&&d.generalId!==engine.C.generals.find(g=>g.faction===engine.factionOf(d))?.id)return false;
  return true;
 }catch{return false;}
}
function exactDecks(engine,decks){
 const out=[],seen=new Set();
 for(const d of decks){
  // Do not complete a partial old recipe: the missing cards are not established legacy ownership.
  if(!safeKey(d?.id)||seen.has(d.id))continue;
  // Seal the verified recipe itself. Neither completing nor substituting a
  // deck can establish historical ownership of an additional card.
  if(!legalDeck(engine,d)&&!(engine.C?.familyVersion===1&&engine.withLegacy(()=>legalDeck(engine,d))))continue;
  seen.add(d.id);out.push({id:d.id,name:typeof d.name==='string'?d.name.slice(0,32):'Saved deck',
   characters:[...d.characters],commonCards:[...d.commonCards]});
 }
 return out;
}
const emptyLegacy=owner=>({version:1,owner,source:snapshotSource,decks:[]});

// This is intentionally only called on the existing account's authenticated server profile,
// BEFORE local deck imports/merge or any normal save. Never pass an unscoped browser deck list,
// a newly created account's signup payload, or an account profile modified after this rollout.
export function freezeVerifiedLegacyDecks({owner,profile,engine}){
 need(accountScope(owner)&&typeof profile?.username==='string'&&
   'acct:'+profile.username.toLowerCase()===owner&&Array.isArray(profile.decks),
   'Verify the original Relay account before recovering its historical decks');
 return {...emptyLegacy(owner),decks:exactDecks(engine,profile.decks)};
}
function verifiedRecord(engine,owner,record){
 if(!record)return emptyLegacy(owner);
 need(obj(record)&&record.version===1&&record.owner===owner&&record.source===snapshotSource&&Array.isArray(record.decks),
   'Legacy deck snapshot belongs to another collection or cannot be verified');
 // A guest never receives a grandfather exception based on the old shared device storage.
 need(accountScope(owner)||record.decks.length===0,'Unscoped device decks are practice only');
 return {...emptyLegacy(owner),decks:exactDecks(engine,record.decks)};
}
// Use once, inside the same device collection transaction that initializes the namespace. The
// explicit firstOpen flag must be derived from the database record's absence, not a UI setting.
// Existing device collections keep actual holdings; they do not import a later account deck list.
export function sealLegacyDeckSnapshot(collection,{owner,engine,snapshot=null,firstOpen=false}){
 need(safeKey(owner)&&obj(collection),'Invalid collection namespace');
 if(has(collection,'legacyDeckSnapshot')){
  verifiedRecord(engine,owner,collection.legacyDeckSnapshot);
  return collection;
 }
 const sealed=firstOpen&&accountScope(owner)?verifiedRecord(engine,owner,snapshot):emptyLegacy(owner);
 return {...collection,legacyDeckSnapshot:sealed};
}

export function createOwnershipPolicy({catalog,engine,profile,owner='guest',legacyDeckSnapshot=profile?.legacyDeckSnapshot??null}){
 need(safeKey(owner)&&catalog?.byId&&engine?.validateDeck,'Invalid ownership policy');
 // Read a current cabinet snapshot on construction (rebuild after refreshing/claiming/upgrading).
 // A frozen, same-owner historical exception permits only that exact recipe; it grants nothing.
 const record=verifiedRecord(engine,owner,legacyDeckSnapshot);
 const legacy=new Set(record.decks.map(exactKey));
 const factions=new Set((Array.isArray(profile?.campaign?.owned)?profile.campaign.owned:[])
   .filter(f=>TRACKS.some(t=>t.faction===f)));
 const canUseFaction=f=>factions.has(f);
 const owns=id=>{const r=has(catalog.byId,id)&&catalog.byId[id];return !!r?.collectible&&
   (r.kind==='general'?canUseFaction(r.faction)&&!!profile?.generals&&has(profile.generals,id):!!profile?.items&&has(profile.items,id));};
 // A newly earned crew can use its original order in Heist. Keep that exception
 // local to the legacy deck check. It never creates a collectible or a reward.
 const hasPersonal=(id,heist)=>owns(id)||!!(heist&&isLegacy(catalog.byId[id])&&catalog.byId[id].ownerId&&owns(catalog.byId[id].ownerId));
 const buildable=(id,heist)=>{const row=has(catalog.byId,id)&&catalog.byId[id];
  if(!owns(id)||!(row.kind==='crew'||row.kind==='spell'&&catalog.source.get(id)?.d.kind==='common')||isLegacy(row)&&!heist)return false;
  const faction=heist?row.faction:accessFaction(row);
  return faction==='neutral'?factions.size>0:canUseFaction(faction);
 };
 const canBuild=id=>buildable(id,false);
 // Crew-only research may recruit a not-yet-owned crew member. Its faction remains locked for
 // deck building until the Campaign unlock. Claimed spell copies are ordinary earned rewards.
 const canResearch=id=>!!(has(catalog.byId,id)&&catalog.byId[id].collectible&&catalog.byId[id].kind==='crew'&&!isLegacy(catalog.byId[id])&&(!owns(id)||canTrain(catalog.byId[id])));
 function explain(deck,{practice=false,objective=null}={}){
  const size=objective===null&&catalog.familyVersion===1&&deck?.characters?.length===3?3:sizeFor(objective);
  if(objective!==null&&!size||!legalDeck(engine,deck,size))return {allowed:false,reason:'invalid-deck',missing:[]};
  if(practice)return {allowed:true,reason:'practice',missing:[]};
  if(!profile?.campaign||!profile?.items)return {allowed:false,reason:'collection-unavailable',missing:[]};
  const f=engine.factionOf(deck),grandfather=legacy.has(exactKey(deck));
  const ids=[...new Set([...deck.characters,...engine.personalCards(deck),...deck.commonCards])];
  const missing=ids.filter(id=>!hasPersonal(id,size===3));
  if(deck.characters.length===4){const g=catalog.content.generals.find(g=>g.faction===f);
   if(!g||!catalog.byId[g.id]?.collectible||!profile.generals||!has(profile.generals,g.id))missing.push(g?.id||'general');}
  if(missing.length)return {allowed:false,reason:'unowned-cards',missing};
  if(!canUseFaction(f)&&!grandfather)return {allowed:false,reason:factions.size?'locked-faction':'pick-starter',missing:[]};
  // Grandfathered recipes on a previously locked faction are only available on the deck itself;
  // do not unlock the faction's General, starter deck, edits or newly authored variants.
  return {allowed:true,reason:canUseFaction(f)?'owned':'legacy-exact',missing:[]};
 }
 const canPlay=(deck,options)=>explain(deck,options).allowed;
 const filter=(decks,options)=>Array.isArray(decks)?decks.filter(d=>canPlay(d,options)):[];
 function defaultDeck(objective='assault'){
  const size=sizeFor(objective);if(!size)return null;
  const presets=objective==='assault'?catalog.content.assaultPresets:catalog.content.presets;
  // Prefer the player's chosen starter, not the old robot fallback. All authored presets still
  // pass real ownership: a recommended deck cannot silently acquire or use a missing card.
  const preferred=[profile?.campaign?.starterFaction,...factions].filter(Boolean);
  const completed=d=>{try{return engine.completeDeck(d);}catch{return null;}};
  const candidates=[
   ...preferred.flatMap(f=>presets.filter(p=>p.faction===f&&p.id===(objective==='assault'?TRACKS.find(t=>t.faction===f)?.deckId:f+'_easy'))),
   ...presets.filter(d=>canUseFaction(d.faction)),
   ...record.decks.filter(d=>d.characters.length===size)
    .map(d=>engine.C?.familyVersion===1?migrateDeck(engine,d,{owns}):d).filter(Boolean)
  ];
  for(const d of candidates){const x=legalDeck(engine,d,size)?d:completed(d);if(x&&canPlay(x,{objective}))return copy(x);}
  // Derive a legal roster for the alternate mode from cards already earned. A fresh Frost
  // collection has only 5 common definitions (=10 legal slots); its 3-crew deck needs 11.
  // Return null if no legal deck exists, rather than silently introducing an extra free card.
  for(const f of [...new Set(preferred)]){
   if(!canUseFaction(f))continue;
   const starter=catalog.content.assaultPresets.find(d=>d.id===TRACKS.find(t=>t.faction===f)?.deckId);
   // Heist keeps the release roster. Assault may add up to two neutral crew;
   // the engine's deck validation enforces that limit.
   const heist=objective==='heist',crewOf=x=>catalog.content.characters.filter(u=>(heist?catalog.byId[u.id]?.faction:u.faction)===x).map(u=>u.id);
   const personal=id=>engine.personalCards({characters:[id]});
   const ids=[...new Set([...(starter?.characters||[]),...crewOf(f),...(catalog.familyVersion&&!heist?crewOf('neutral'):[])])]
    .filter(id=>{
     if(!buildable(id,heist))return false;
     const faction=heist?catalog.byId[id].faction:accessFaction(catalog.byId[id]);
     if(faction!==f&&faction!=='neutral')return false;
     const cards=heist&&catalog.familyVersion?engine.withLegacy(()=>personal(id)):personal(id);
     return cards.every(k=>hasPersonal(k,heist));
    });
   const shared=[...new Set([...(starter?.commonCards||[]),...catalog.content.cards.filter(d=>d.kind==='common'&&(!d.faction||d.faction===f)).map(d=>d.id)])]
    .filter(id=>canBuild(id));
   if(!heist&&catalog.familyVersion&&(shared.length<5||ids.filter(id=>accessFaction(catalog.byId[id])===f).length<2))continue;
   function choose(at,crew){
    if(crew.length===size){
     const slots=engine.commonSlots({characters:crew});
     if(slots<0||slots>shared.length*2)return null;
     const d={id:'owned_'+objective+'_'+f,name:(catalog.content.factions.find(x=>x.id===f)?.name||f)+' starter',faction:f,
      characters:[...crew],commonCards:shared.flatMap(id=>[id,id]).slice(0,slots)};
     return canPlay(d,{objective})?d:null;
    }
    for(let i=at;i<=ids.length-(size-crew.length);i++){const d=choose(i+1,[...crew,ids[i]]);if(d)return d;}
    return null;
   }
   const d=choose(0,[]);if(d)return d;
  }
  return null;
 }
 return Object.freeze({owns,canUseFaction,canBuild,canResearch,canPlay,explain,filter,defaultDeck});
}

