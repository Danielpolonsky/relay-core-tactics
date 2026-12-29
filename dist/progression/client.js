// Explicit opt-in source integration for Collection Play. Existing app.js calls nothing here unless enabled.
// Staging can pass a prevalidated limited catalog; release must call compileRelease and cannot bypass its checks.
import {composeMatch,previewEffectiveBranches} from './match.js';
import {openProgression} from './storage.js';
import {grandfatherDecks} from './collection.js';
import {compileRelease} from './release.js';
import {initializeCampaign,campaignAdapter} from './campaign.js';
import {STAGING_RULES} from './tuning.js';
import {validRun,stageStatus,opponent} from '../arena.js';
import {TIERS,requireRule as need} from './catalog.js';
import {getRarity} from '../rarity.js';
import {createOwnershipPolicy,freezeVerifiedLegacyDecks,sealLegacyDeckSnapshot} from './ownership.js';
export async function createCabinet({content,rows,rules=STAGING_RULES,virtual={},accountScope='guest',verifiedAccountProfile=null,legacyDeckSnapshot=null,db,engine,evidence,familyEvidence,stagingCatalog=null}){
 const rarities=Object.fromEntries([...content.characters,...content.generals,...content.buildings].map(d=>[d.id,getRarity('unit',d.id)]).concat(content.cards.map(d=>[d.id,getRarity('card',d.id)])));
 const c=stagingCatalog||compileRelease({content,rows,rules,rarities,virtual,evidence,familyEvidence});
 // Only an authenticated pre-import account profile can recover exact historical recipes. The
 // old shared device deck list intentionally grants nothing. Preserve existing collection data.
 const legacy=verifiedAccountProfile?freezeVerifiedLegacyDecks({owner:accountScope,profile:verifiedAccountProfile,engine}):legacyDeckSnapshot;
 if(legacy)need(legacy.owner===accountScope&&legacy.version===1&&legacy.source==='verified-account-before-local-import'&&Array.isArray(legacy.decks),'Wrong legacy collection owner or unavailable verified snapshot');
 // Freeze and validate before any IDs can be granted, then seal even an empty migration record.
 // A sealed or existing cabinet is never re-granted from a later synchronized deck list.
 const checked=sealLegacyDeckSnapshot({}, {owner:accountScope,engine,snapshot:legacy,firstOpen:true}).legacyDeckSnapshot;
 const d={c,content,engine};
 const cabinet=await openProgression({catalog:c,owner:accountScope,storage:db,starters:grandfatherDecks(c,checked.decks),initialize:(s,{firstOpen})=>initializeCampaign(d,sealLegacyDeckSnapshot(s,{owner:accountScope,engine,snapshot:checked,firstOpen})),extension:x=>campaignAdapter(d,x)});
 const policy=()=>createOwnershipPolicy({catalog:c,engine,profile:cabinet.snapshot(),owner:accountScope});
 return {...cabinet,ownershipPolicy:policy,previewArenaItem:(id,cap)=>previewEffectiveBranches(c,id,{profile:cabinet.snapshot(),cap}),
  createTrainingMatch({south,north,objective='assault',...args},{train=false,arenaRun=null,runId=null}={}){
   // Normal rules stay exactly the same for tutorials, replays, friend rooms and unmodified Quick Play.
   if(!train)return engine.createMatch({south,north,objective,...args});
   need(!args.mode||args.mode==='solo','Collection requires an explicit solo or arena match');need(!arenaRun||validRun(arenaRun),'Invalid arena run');
   const contentDecks=objective==='assault'?content.assaultPresets:content.presets;
   const prep=(t,team)=>{const fallback=contentDecks.find(d=>d.recommended&&d.faction===(team==='S'?'robots':'aliens'))||contentDecks[team==='S'?0:1];
     const d=engine.completeDeck(t||fallback),faction=engine.factionOf(d);if(objective==='assault')d.generalId=content.generals.find(g=>g.faction===faction)?.id;return d;};
   const selected=south||policy().defaultDeck(objective);
   need(selected&&policy().canPlay(selected,{objective}),'Deck unavailable: choose an unlocked faction and owned cards');
   // Unlike the old sandbox path, do not fill missing south slots with arbitrary neutral cards.
   const a=structuredClone(selected);if(objective==='assault')a.generalId=content.generals.find(g=>g.faction===engine.factionOf(a))?.id;
   const b=prep(north,'N'),progression=composeMatch(c,{kind:arenaRun?'arena':'solo',south:a,north:b,profiles:{S:cabinet.snapshot()}});
   const match=engine.createMatch({...args,objective,south:a,north:b,progression});
   // Bound to this local collection namespace for resume/settlement; never a server credential.
   match.localCollectionRun={scope:accountScope,deckId:a.id||null};
   if(arenaRun)match.arenaRun=structuredClone(arenaRun);else{need(runId,'Supply a stable new run ID before saving');match.cabinetRun={runId,stageId:'solo'};}return match;},
  async finish({initial,log,previousArenaProgress=null,replay=false,tutorial=false,scene=false}){
   need(!initial?.campaignRun,'Campaign results are committed only by campaignTurn');
   need(!replay&&!tutorial&&!scene&&!initial.boardTest&&initial.mode==='solo','Only own played matches grant rewards');
   const run=initial.arenaRun||initial.cabinetRun;need(run,'No progression run');
   need(initial.localCollectionRun?.scope===accountScope,'This battle belongs to a different collection');
   const commonCards=Object.values(initial.cardInstances||{}).filter(v=>v.owner==='S'&&engine.CA[v.definitionId]?.kind==='common').map(v=>v.definitionId);
   const played={id:initial.localCollectionRun.deckId,characters:[...initial.players.S.characterIds],commonCards};
   // Settlement checks the immutable played recipe under the original
   // rules. The replay itself still goes through the engine's version gate.
   const allowed=()=>policy().canPlay(played,{objective:initial.objective});
   need(initial.familyVersion===undefined&&engine.C.familyVersion===1?engine.withLegacy(allowed):allowed(),'This battle used a deck outside your collection');
   const p=cabinet.snapshot(),faction=initial.players.S.faction;
   const favorite=c.playable.filter(k=>c.byId[k].faction===faction||c.byId[k].faction==='neutral'),others=c.playable.filter(k=>!favorite.includes(k));const researchPool=[...favorite,...others];
   const base={engine,run,initial,commands:log,researchPool};
   if(!initial.arenaRun)return cabinet.settleSolo(base);
   const foe=opponent(run.stageId),recruits=c.playable.filter(k=>c.byId[k].kind==='crew'&&c.byId[k].faction===foe?.faction).sort((a,b)=>Number(!!p.items[a])-Number(!!p.items[b])||TIERS.indexOf(c.byId[a].rarity)-TIERS.indexOf(c.byId[b].rarity)||a.localeCompare(b,'en')).slice(0,3);
   return cabinet.settle({...base,runValid:validRun,stageEligible:id=>stageStatus(previousArenaProgress,id)!=='locked',firstClearChoices:recruits.map(id=>({id,count:1}))});}
 };
}
