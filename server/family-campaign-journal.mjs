// Family Campaign only. The server owns both D1 rows. Checksums detect damaged
// storage and stale checkpoints, while account/ticket authentication, the
// native reducer and the collection CAS remain the authorities.
import {createHash} from 'node:crypto';
import {safeKey} from '../dist/progression/catalog.js';
import {validateBattleCommand} from './battle-command-schema.mjs';

export const CAMPAIGN_IDLE_MS=24*60*60_000;
const requireValid=(ok,message='Invalid family campaign journal')=>{
 if(!ok)throw Object.assign(new Error(message),{status:409});
};
const sum=row=>createHash('sha256').update(JSON.stringify({...row,checksum:undefined})).digest('hex');

// Existing journals and checkpoints keep their original serialized form.
export function encodeJournal(row){
 return JSON.stringify(row.version===2?{...row,checksum:sum(row)}:row);
}

export function verifyJournalVersion(r,id){
 if(r?.version===1){
  requireValid(r.checksum===undefined&&(r.kind!=='campaign'||
   r.initial?.familyVersion===undefined&&r.state?.familyVersion===undefined));
  return;
 }
 requireValid(r?.version===2&&r.kind==='campaign'&&r.id===id&&safeKey(r.stageId)&&
  r.initial?.familyVersion===1&&r.state?.familyVersion===1&&
  r.initial.deploymentMode==='paid'&&r.initial.phase==='actions'&&
  r.state.nextCommandSequence===r.revision&&Array.isArray(r.state.history)&&r.state.history.length===r.revision&&
  (r.state.phase==='actions'?r.endedAt===null:r.state.phase==='ended'&&Number.isSafeInteger(r.endedAt))&&
  r.timedOutSeat===undefined&&r.checksum===sum(r));
}

// Do not let deck completion silently substitute an order, change a General
// or turn an old reserve into an active crew member after ownership locking.
export function verifyFamilySetup(initial,engine,catalog,south,north){
 requireValid(initial.familyVersion===1&&initial.contentHash===engine.CONTENT_HASH);
 for(const [seat,deck] of [['S',south],['N',north]]){
  const p=initial.players[seat],units=Object.values(initial.units).filter(u=>u.team===seat);
  const faction=engine.factionOf(deck),crew=deck.characters.map(id=>engine.CH[id]);
  const signatures=engine.personalCards(deck);
  const cards=Object.values(initial.cardInstances).filter(c=>c.owner===seat).map(c=>c.definitionId);
  requireValid(p.characterIds.length===4&&crew.length===4&&new Set(deck.characters).size===4&&
   crew.filter(u=>u.faction==='neutral').length<=2&&
   crew.every((u,i)=>u.active===true&&!u.legacy&&(u.faction===faction||u.faction==='neutral')&&
    p.characterIds[i]===u.id&&units.some(v=>!v.isGeneral&&v.characterId===u.id&&v.familyVersion===1)&&
    u.signatureCardIds.length===1&&u.signatureCardIds[0]===signatures[i]&&
    engine.CA[signatures[i]]?.actor===u.id&&!engine.CA[signatures[i]].legacy&&
    catalog.byId[signatures[i]]?.ownerId===u.id&&catalog.byId[signatures[i]].collectible&&
    catalog.source.get(u.id)?.d.signatureCardIds?.[0]===signatures[i])&&
   p.faction===faction&&units.length===5&&units.some(u=>u.isGeneral&&u.characterId===deck.generalId)&&
   signatures.length===4&&deck.commonCards.length===10&&cards.length===14&&
   JSON.stringify(cards.sort())===JSON.stringify([...signatures,...deck.commonCards].sort()),
   'Family lineup does not match its locked deck');
 }
}

export function verifyFamilyLog(r){
 const ids=new Set();
 for(const [i,entry] of r.log.entries()){
  const id=entry?.requestId,bot=entry?.seat==='N',key=entry?.seat+':'+id;
  requireValid(safeKey(id)&&id.length>=8&&!ids.has(key)&&entry.command&&
   (bot?id==='server-bot:'+i:!/^server-(?:timeout|bot):/.test(id))&&
   entry.serverTimeout===undefined&&Object.hasOwn(r.receipts,key),
   'Invalid family command receipt');
  ids.add(key);
 }
 requireValid(Object.keys(r.receipts).length===ids.size,'Unexpected family command receipt');
}

export function replayFamilyCommand(r,entry,state,last,engine,digest){
 const {command,seat,requestId,at}=entry;
 requireValid(at-last<CAMPAIGN_IDLE_MS&&state.phase==='actions','Expired family campaign turn');
 try{
  const accepted=validateBattleCommand(command);
  requireValid(accepted===command&&r.receipts[seat+':'+requestId]===digest(command));
  return engine.apply(state,accepted);
 }catch{
  requireValid(false,'Invalid family campaign command');
 }
}

export function verifyFamilyCheckpoint(cp,r){
 requireValid(cp.version===2&&cp.checksum===sum(cp)&&cp.binding===r.checksum&&
  cp.state?.familyVersion===1&&cp.state.nextCommandSequence===cp.index&&
  cp.state.history?.length===cp.index&&cp.state.mapId===r.initial.mapId&&
  cp.index>0&&cp.index<=r.log.length&&r.log[cp.index-1]?.at===cp.last&&
  (cp.index===r.log.length?cp.state.phase==='ended'&&!!cp.proofHash:cp.state.phase==='actions'&&cp.proofHash===null)&&
  ['S','N'].every(t=>Number.isSafeInteger(cp.actions?.[t])&&cp.actions[t]>=0&&
   cp.actions[t]<=cp.index&&typeof cp.hostile?.[t]==='boolean'),
  'Invalid family replay checkpoint');
}
