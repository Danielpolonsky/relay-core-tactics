// Server-only wire command grammar. All fields are explicitly enumerated;
// command semantics and legality still belong to the battle engine.
// Gathered from generated/public progression action fixtures, not arbitrary
// client data. Depth/byte/node budgets prevent malicious journal inflation.
import {safeKey} from '../dist/progression/catalog.js';
export const RECORD_BYTE_BUDGET=1_500_000;
const encoder=new TextEncoder();
export const recordBytes=value=>encoder.encode(value).byteLength;
const MAX_BYTES=2048,MAX_DEPTH=6,MAX_NODES=128,MAX_ARRAY=16,MAX_STRING=120;
const rules={
  "mantleOrder|":"type actorId kind plan mantle",
  "basic|hex":"q r",
  "ultimateSignal|":"targetId type",
  "basic|":"mantle hex action actorId bloomSight bloomWatch brambleLookout bramblePass brambleSight circuit circuitSight crewEvolution menderPatientId path railBreach rime rimeCross rimeLane rimeLookout rimeSight royalRoadPath rubbleAdvance sightOrder targetId type",
  "basic|bloomSight":"id source",
  "basic|brambleLookout":"q r",
  "basic|bramblePass":"from to",
  "basic|circuit":"helperId hex id ownerId targetId",
  "basic|circuit.hex":"q r",
  "basic|crewEvolution":"helperId hex id sourceId targetId",
  "basic|crewEvolution.hex":"q r",
  "basic|path[]":"q r",
  "basic|rime":"helperId hex id targetId",
  "basic|rime.hex":"q r",
  "basic|royalRoadPath[]":"q r",
  "bloomOrder|":"actorId choiceId targetId type",
  "brambleRelease|":"actorId type",
  "concede|":"team type",
  "cycle|":"cardId type",
  "construct|":"type actorId hex",
  "construct|hex":"q r",
  "deploy|":"mantle crewEvolution hex type unitId",
  "deploy|crewEvolution":"helperId hex id sourceId targetId",
  "deploy|crewEvolution.hex":"q r",
  "deploy|hex":"q r",
  "end|":"mantle bankMender brambleOrders circuitOrder rimeOrder type",
  "end|brambleOrders[]":"actorId choice",
  "end|brambleOrders[].choice":"helperId hex id sourceId targetId",
  "end|brambleOrders[].choice.hex":"q r",
  "end|circuitOrder":"helperId hex id ownerId targetId",
  "end|circuitOrder.hex":"q r",
  "end|rimeOrder":"actorId choice",
  "end|rimeOrder.choice":"helperId hex id targetId",
  "end|rimeOrder.choice.hex":"q r",
  "general|":"mantle actorId generalEvolution hex hexes path targetId targetIds type",
  "general|generalEvolution":"actorId amount giveRest hex id secondId sourceId targetId unitId",
  "general|generalEvolution.hex":"q r",
  "general|hex":"q r",
  "general|hexes[]":"q r",
  "general|path[]":"q r",
  "nominateMender|":"actorId targetId type",
  "ownedBrambleMove|":"actorId k l p type",
  "ownedBrambleMove|l[]":"q r",
  "ownedBrambleMove|p":"q r",
  "packTransfer|":"actorId targetId type",
  "passiveOrder|":"actorId choiceId targetId type",
  "play|":"mantle actorId bloomCrew bloomField bloomSight bloomSpell bloomWatch bown brambleLookout bramblePass brambleSight brambleSpell burstOrder cardId circuit circuitArea circuitSight circuitSupport circuitVariant coldStripTargetId colonySpell crewEvolution crossfire dash empOrder evacHex evolutionOps fieldRepair formation healSplit hex hexes medicalOriginId mode overload packOrder path pressureDressing purgeOrder railBreach railOrder recipientId returnVisit rime rimeField rimeLane rimeSight rimeSignature scramble shoveOrder sightOrder supplyOrder swapOrder targetId targetIds type",
  "play|bloomCrew":"helperId hex id index sourceId targetId",
  "play|bloomCrew.hex":"q r",
  "play|bloomField":"building dir hex kind peer target",
  "play|bloomField.dir":"q r",
  "play|bloomField.hex":"q r",
  "play|bloomSight":"id source",
  "play|bloomSpell":"anchor axis b cut dir direction give hex hold id index mode p st steps t targetId u v w",
  "play|bloomSpell.axis":"q r",
  "play|bloomSpell.dir":"q r",
  "play|bloomSpell.hex":"q r",
  "play|bloomSpell.p":"q r",
  "play|bloomSpell.steps[]":"q r",
  "play|bown":"b i k l p t v w x",
  "play|bown.l[]":"q r",
  "play|bown.p":"q r",
  "play|bown.x":"q r",
  "play|brambleLookout":"q r",
  "play|bramblePass":"from to",
  "play|brambleSpell":"direction how k p u v w",
  "play|brambleSpell.p":"q r",
  "play|burstOrder":"building hex host kind peer",
  "play|burstOrder.hex":"q r",
  "play|circuit":"helperId hex id ownerId targetId",
  "play|circuit.hex":"q r",
  "play|circuitArea":"dir kind peer unit",
  "play|circuitArea.dir":"q r",
  "play|circuitSupport":"action dir kind n peer status unit",
  "play|circuitSupport.dir":"q r",
  "play|circuitVariant":"dir from hex ignoreAlly k mode n peer phase to via",
  "play|circuitVariant.dir":"q r",
  "play|circuitVariant.hex":"q r",
  "play|colonySpell":"host kind n peer",
  "play|crewEvolution":"helperId hex id sourceId targetId",
  "play|crewEvolution.hex":"q r",
  "play|crossfire":"helperId kind otherId",
  "play|dash":"allyStep clearMark dropShield",
  "play|dash.allyStep":"from hex unitId",
  "play|dash.allyStep.hex":"q r",
  "play|empOrder":"kind skip unitId",
  "play|empOrder.skip":"q r",
  "play|evacHex":"q r",
  "play|evolutionOps[]":"amount departure id targetId",
  "play|fieldRepair":"kind reverse targetId",
  "play|formation":"kind targetId",
  "play|healSplit":"amount targetId",
  "play|hex":"q r",
  "play|hexes[]":"q r",
  "play|overload":"kind targetId",
  "play|packOrder":"k p slot v w",
  "play|packOrder.p":"q r",
  "play|path[]":"q r",
  "play|purgeOrder":"kind status unitId",
  "play|railOrder":"kind via",
  "play|rime":"helperId hex id targetId",
  "play|rime.hex":"q r",
  "play|rimeField":"dir hex id lane origin other reverse status unit via",
  "play|rimeField.hex":"q r",
  "play|rimeField.lane[]":"q r",
  "play|rimeField.origin":"q r",
  "play|rimeSignature":"bottom dir hex id shape unit via",
  "play|rimeSignature.hex":"q r",
  "play|scramble":"kind unitId",
  "play|shoveOrder":"hex kind unitId",
  "play|shoveOrder.hex":"q r",
  "play|supplyOrder":"cache kind n p peer unit",
  "play|supplyOrder.p":"q r",
  "play|swapOrder":"fromId kind",
  "structure|":"mantle action actorId buildingId crewEvolution dischargeAim targetId type",
  "structure|crewEvolution":"helperId hex id sourceId targetId",
  "structure|crewEvolution.hex":"q r",
  "thaw|":"mantle crewEvolution rime targetId type",
  "thaw|crewEvolution":"helperId hex id sourceId targetId",
  "thaw|crewEvolution.hex":"q r",
  "thaw|rime":"id targetId",
  "travel|":"mantle actorId buildingId crewEvolution exitId hex type",
  "travel|crewEvolution":"helperId hex id sourceId targetId",
  "travel|crewEvolution.hex":"q r",
  "travel|hex":"q r",
};
const shape=Object.freeze(Object.fromEntries(Object.entries(rules).map(([path,keys])=>[path,new Set(keys.split(' '))])));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const deny=()=>{throw Object.assign(new Error('Malformed or oversized battle command'),{status:400});};
const idFields=new Set(['actorId','targetId','recipientId','cardId','unitId','buildingId','exitId','menderPatientId','medicalOriginId','coldStripTargetId']);
const coordFields=new Set(['hex','evacHex','brambleLookout','p']);
const routeFields=new Set(['path','hexes','royalRoadPath','l']);
export function validateBattleCommand(input){
 if(!obj(input)||typeof input.type!=='string'||!own(shape,input.type+'|'))deny();
 // Some preexisting UI deployment cards carry display metadata. Strip exactly
 // those two bounded numeric fields so no client-supplied cost enters a receipt.
 let cmd=input;
 if(cmd.type==='deploy'&&(own(cmd,'cost')||own(cmd,'deployments'))){for(const field of ['cost','deployments'])if(own(cmd,field)&&(!Number.isInteger(cmd[field])||cmd[field]<0||cmd[field]>100))deny();cmd={...cmd};delete cmd.cost;delete cmd.deployments;}
 let nodes=0;
 function walk(v,path,depth){if(++nodes>MAX_NODES||depth>MAX_DEPTH)deny();
  if(v===null||typeof v==='boolean')return;
  if(typeof v==='string'){if(recordBytes(v)>MAX_STRING||/[\u0000-\u001f\u007f]/.test(v))deny();return;}
  if(typeof v==='number'){if(!Number.isSafeInteger(v)||Math.abs(v)>1_000_000)deny();return;}
  if(Array.isArray(v)){if(v.length>MAX_ARRAY)deny();for(const it of v)walk(it,path+'[]',depth+1);return;}
  if(!obj(v))deny();const allowed=shape[cmd.type+'|'+path];if(!allowed)deny();
  for(const k of Object.keys(v)){if(!allowed.has(k)||['__proto__','prototype','constructor'].includes(k))deny();const item=v[k];if(!path&&idFields.has(k)&&!(item===null&&k==='targetId')&&!safeKey(item))deny();if(k==='choiceId'&&item!==null&&!safeKey(item))deny();walk(item,path?path+'.'+k:k,depth+1);}
 }
 walk(cmd,'',0);
 if(own(cmd,'mantle')&&(!Array.isArray(cmd.mantle)||!cmd.mantle.length||!cmd.mantle.every(n=>Number.isSafeInteger(n)&&n>=0&&n<256)))deny();
 if(recordBytes(JSON.stringify(cmd))>MAX_BYTES)deny();
 if(cmd.team!==undefined&&!['S','N'].includes(cmd.team))deny();
 if(cmd.mode!==undefined&&cmd.mode!=='printed')deny();
 if(cmd.type==='basic'&&!['step','jab','handoff'].includes(cmd.action)||cmd.type==='structure'&&!['fire','repair','dismantle'].includes(cmd.action))deny();
 // Coordinates are structured objects, never arbitrary large nested values.
 for(const k of coordFields)if(own(cmd,k)){if(!obj(cmd[k])||!Number.isInteger(cmd[k].q)||!Number.isInteger(cmd[k].r)||Math.abs(cmd[k].q)>64||Math.abs(cmd[k].r)>64)deny();}
 for(const k of routeFields)if(own(cmd,k)){if(!Array.isArray(cmd[k])||cmd[k].some(p=>!obj(p)||!Number.isInteger(p.q)||!Number.isInteger(p.r)||Math.abs(p.q)>64||Math.abs(p.r)>64))deny();}
 if(cmd.targetIds!==undefined&&(!Array.isArray(cmd.targetIds)||cmd.targetIds.some(v=>!safeKey(v))))deny();
 return cmd;
}
