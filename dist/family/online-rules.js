// A client advertises the catalog it loaded. The room still chooses the
// rules, including when an updated client resumes a pre-update match.
import * as E from '../engine.js';

export const rulesHeader='X-Relay-Rules';
export const currentRules=()=>E.C?.familyVersion===1?'1:'+E.CONTENT_HASH:undefined;
export const rulesHeaders=()=>currentRules()?{[rulesHeader]:currentRules()}:{};
export const refreshMessage='The game was updated. Refresh and reconnect to your match.';
export function requireCurrentClient(request){
 const rules=currentRules();
 if(rules&&request.headers.get(rulesHeader)!==rules)throw Object.assign(Error(refreshMessage),{status:412});
}
export function compatibleRoom(room){
 if(!room||!E.compatibleContent(room)||!['assault','heist'].includes(room.objective))return false;
 if(room.familyVersion!==undefined&&(room.familyVersion!==1||room.objective!=='assault'))return false;
 const s=room.state;
 return s?((room.phase==='playing'&&s.phase==='actions')||(room.phase==='ended'&&s.phase==='ended'))&&s.familyVersion===room.familyVersion&&s.mapId===room.mapId&&
  s.objective===room.objective&&s.contentHash===room.contentHash&&E.compatibleContent(s):room.phase==='lobby';
}
export function checkSnapshot(room,previous){
 if(!compatibleRoom(room)||previous&&previous.id===room.id&&(
  previous.you!==room.you||previous.familyVersion!==room.familyVersion||
  previous.mapId!==room.mapId||previous.objective!==room.objective||
  previous.contentHash!==room.contentHash&&previous.state
 ))throw Object.assign(Error(refreshMessage),{status:412});
 return room;
}

// Room snapshots omit local deck IDs. Compare the ordered recipe instead.
export const friendDeckKey=deck=>deck&&JSON.stringify([deck.characters,deck.commonCards]);

// Run only synchronous deck checks under the room's catalog. Never change
// the engine view across an await, even for an old lobby on a current client.
export function friendChoices(room,candidates,canUse=()=>true){
 const legacy=E.C.familyVersion===1&&(room.objective==='heist'||room.familyVersion===undefined);
 const presets=legacy&&room.objective==='assault'?E.C.legacy?.assaultPresets:null;
 const choose=()=>{
  const list=presets?[...presets,...candidates]:candidates;
  const seen=new Set();
  return list.filter(d=>{
   try{
    E.validateDeck(d,{size:room.objective==='assault'?4:3});
    if(!canUse(d))return false;
    const key=friendDeckKey(d);
    if(seen.has(key))return false;
    seen.add(key);return true;
   }catch{return false;}
  });
 };
 return legacy?E.withLegacy(choose):E.withMatchRules(room,choose);
}
