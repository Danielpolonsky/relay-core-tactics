// A ranked fallback is a real, server-assigned AI from the authored practice
// roster. It is NEVER an account, a fabricated human seat, a persisted bot
// collection, or a selectable ranked opponent.
import {randomInt} from 'node:crypto';
import {BOT_PROFILES,botProfile,opponentDeck} from '../dist/bot-opponents.js';
import {composeMatch} from '../dist/progression/match.js';
import {safeKey,copy} from '../dist/progression/catalog.js';
import {check} from './collection-lifecycle.mjs';
const ids=(engine,deck)=>[...new Set([...deck.characters,...engine.personalCards(deck),...deck.commonCards,...(deck.generalId?[deck.generalId]:[])])];
const day=at=>new Date(at).toISOString().slice(0,10);
const limits=Object.freeze({lily:1,'lily-pool':1,'mushroom-grotto':2,'tool-shed':4,'old-oak':6,'beacon-sound':8});
// Only these tested battlefields are ranked. Adding a practice map must
// never silently opt it into competitive matches.
const maps=Object.freeze(['atrium','depot','crosscut','causeway','narrows']);
export function rankedBattleMap(random=randomInt){
 const mapId=maps[random(maps.length)];
 check(mapId,503,'Ranked battlefield unavailable');
 return mapId;
}
export function rankedBotDifficulty(bot,arena){
 // Keep the server-side workload bounded by the proven Normal search.
 // Easier beginner personalities remain forgiving in Lily Pool; no
 // Very Easy ranked farming or unbounded Nightmare searches on a Worker.
 return arena.cap<=4&&['easy','very-easy'].includes(bot.difficulty)?'easy':'standard';
}
export function rankedBotSelection({profile,arena,now=Date.now(),random=randomInt}){
 check(BOT_PROFILES.length===20&&arena&&safeKey(arena.id),503,'Ranked AI roster unavailable');
 const bucket=day(now),receipts=Object.values(profile.chestLedger?.settled||{}).filter(r=>r.kind==='ranked-ai');
 // Rotate away from recently fought rivals, including completed losses/
 // concessions. This is not dependent on any client-submitted choice.
 const counts=Object.fromEntries(BOT_PROFILES.map(b=>[b.id,0]));
 for(const r of receipts)if(counts[r.opponentBotId]!==undefined&&day(r.settledAt)===bucket)counts[r.opponentBotId]++;
 const wins=profile.ranked?.aiBotWins||{},rewarded=profile.chestLedger?.rankedAiBots||{};
 for(const b of BOT_PROFILES){const key=bucket+':'+b.id;counts[b.id]=Math.max(counts[b.id],wins[key]||0,rewarded[key]||0);}
 const least=Math.min(...Object.values(counts));
 const pool=BOT_PROFILES.filter(b=>counts[b.id]===least),chosen=pool[random(pool.length)];
 check(chosen,503,'Ranked AI opponent unavailable');
 return {botOpponentId:chosen.id,deck:opponentDeck(chosen,'assault'),name:chosen.username,mapId:rankedBattleMap(random),difficulty:rankedBotDifficulty(chosen,arena)};
}
// Verify the immutable ticket's AI identity and authored deck instead of
// trusting even a future caller that accidentally supplies arbitrary bot data.
export function verifyRankedBot(set,arena){
 const bot=botProfile(set.botOpponentId);check(bot,409,'Unknown canonical AI opponent');
 const deck=opponentDeck(bot,'assault');
 check(JSON.stringify(set.decks?.N?.characters)===JSON.stringify(deck.characters)&&JSON.stringify(set.decks?.N?.commonCards)===JSON.stringify(deck.commonCards)&&
  set.names?.N===bot.username&&set.difficulty===rankedBotDifficulty(bot,arena)&&maps.includes(set.mapId),409,'Canonical AI setup differs from its authored rival');
 return bot;
}
export function rankedAITraining(catalog,{engine,south,north,profile,arenaId,arenaCaps}){
 const cap=arenaCaps[arenaId];check(Number.isInteger(cap)&&cap>=1&&cap<=catalog.rules.maxLevel,409,'Missing ranked AI arena cap');
 const humanIds=ids(engine,south),at=id=>Math.min(cap,(profile.generals[id]||profile.items[id])?.level??1);
 // Weight the crew plus General as firmly as the card deck. The server's
 // AI loadout tracks the player's real effective strength, not their raw
 // collection max, and is bounded by the same entered-arena cap.
 const crew=[...south.characters,...(south.generalId?[south.generalId]:[])],actions=humanIds.filter(id=>!crew.includes(id));
 const mean=list=>list.reduce((sum,id)=>sum+at(id),0)/Math.max(1,list.length);
 const level=Math.max(limits[arenaId]??1,Math.min(cap,Math.round(mean(crew)*.6+mean(actions)*.4)));
 // This local object is a deterministic combat LOADOUT ONLY. Do not write
 // it to account/collection storage or advertise it as owned cards/XP.
 // Numeric training scales; branch selection remains conservative/fixed.
 const loadout={items:{},generals:{}};
 for(const id of ids(engine,north)){const row=catalog.byId[id];if(!row?.collectible)continue;
  const dest=row.kind==='general'?loadout.generals:loadout.items;dest[id]={level,unlockedEvolutions:[]};
 }
 // Reuse the same well-tested exact ranked cap resolver for both sides. The
 // second seat's temporary combat numbers are not an authenticated profile.
 const progression=composeMatch(catalog,{kind:'ranked',arenaId,arenaCaps,south,north,profiles:{S:profile,N:loadout}});
 return {level,progression:{...progression,kind:'ranked-ai'}};
}
