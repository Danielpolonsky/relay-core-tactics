// Called by the room server on the authoritative state BEFORE masking its card zones.
// Return only the currently actionable own-deck face preview; never return real draw-instance
// IDs, future cards, hidden opponent state, or a peek for an unactionable/unequipped choice.
// The paid command resolver remains authoritative; it chooses by index, not by card identity.
const scoutChoice='sig_scout_signal.1.a',oracleSpell='sig_oracle_vision.1.a',oracleCrew='oracle.1.a';
const selected=(item,id)=>item?.training?.evolutions?.includes(id)===true;
function legalIndexOptions(cmd,card,actor){
 if(cmd?.type!=='play'||cmd.cardId!==card||cmd.actorId!==actor)return null;
 if(cmd.bown?.k==='drawPick'&&[0,1].includes(cmd.bown.i))return [scoutChoice,cmd.bown.i];
 if(cmd.bloomSpell?.id===oracleSpell&&[0,1].includes(cmd.bloomSpell.index))return [oracleSpell,cmd.bloomSpell.index];
 if(cmd.bloomCrew?.id===oracleCrew&&[0,1].includes(cmd.bloomCrew.index))return [oracleCrew,cmd.bloomCrew.index];
 return null;
}
export function privateDrawPreview(state,seat,legalActions){
 if(!state?.collectionRules||state.phase!=='actions'||!['S','N'].includes(seat)||state.activeTeam!==seat||typeof legalActions!=='function')return null;
 const p=state.players?.[seat];if(!p||!Array.isArray(p.hand)||!Array.isArray(p.drawPile)||p.drawPile.length<2||!(p.energy>0))return null;
 const faces=p.drawPile.slice(0,2).map((id,index)=>{const card=state.cardInstances?.[id];return card?.owner===seat&&typeof card.definitionId==='string'?{index,definitionId:card.definitionId}:null;});
 if(faces.some(face=>!face))return null;
 const seen=new Map();
 for(const cardId of p.hand){
  const card=state.cardInstances[cardId];if(!card||card.owner!==seat)continue;
  const actorName=card.definitionId==='sig_scout_signal'?'scout':card.definitionId==='sig_oracle_vision'?'oracle':null;if(!actorName)continue;
  const actorId=seat+':'+actorName,actor=state.units?.[actorId];if(!actor?.position||actor.health<=0||actor.team!==seat||actor.characterId!==actorName||actor.frozen)continue;
  const candidateIds=actorName==='scout'?(selected(card,scoutChoice)?[scoutChoice]:[]):[...(selected(card,oracleSpell)?[oracleSpell]:[]),...(selected(actor,oracleCrew)?[oracleCrew]:[])];if(!candidateIds.length)continue;
  // A card in hand and an equipped upgrade are not enough: this checks the real target,
  // energy, level/cap, witness and all other application legality conditions.
  const cmds=legalActions(state,{actorId,cardId,includeCrewEvolutions:candidateIds.includes(oracleCrew)});
  for(const cmd of cmds){const option=legalIndexOptions(cmd,cardId,actorId);if(!option||!candidateIds.includes(option[0]))continue;(seen.get(option[0])||seen.set(option[0],new Set()).get(option[0])).add(option[1]);}
 }
 const choices=[...seen.entries()].filter(([,indices])=>indices.has(0)&&indices.has(1)).map(([id])=>id).sort();
 return choices.length?{choiceIds:choices,faces}:null;
}
