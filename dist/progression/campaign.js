import {guardedBotWorker,emergencyBotOrder,hasDecisionDeadline} from './bot-worker-guard.js';
// Device-local, opt-in onboarding. Campaign is not the Arena ladder or an online grant.
import {copy,has,requireRule as need,safeKey} from './catalog.js';
import {grantMissing,migrateStarters,settleSolo,validateCollection} from './collection.js';
import {composeMatch} from './match.js';
import {createBot} from '../bot.js';
import {FAMILY_KITS,LEGACY_ROSTERS,LEGACY_SIGNATURES,isFamilyContent} from '../family/kits.js';
// Preserve both unlock encounters and their IDs. The optional third match
// belongs to an already-owned faction, including a player's starting crew.
const starterDecks={frost:'assault_frost_hail',aliens:'assault_bloom_signal'};
const route=(faction,first,second,mastery)=>Object.freeze({faction,deckId:starterDecks[faction]||'assault_'+faction+'_easy',opponents:Object.freeze([first,second,mastery].map(
 ([slug,name,portrait,deckId,tip,mapId],i)=>Object.freeze({id:faction+'-'+slug,name,portrait,deckId,tip,
  difficulty:['very-easy','easy','standard'][i],mapId:mapId||['atrium','depot'][i],mastery:i===2})))});
export const TRACKS=Object.freeze([
 route('robots',['repair-shift','The Repair Shift','patch','assault_recovery_team','Separate Patch from a wounded ally before the heal lands.'],
 ['forward-foundry','The Forward Foundry','architect','assault_circuit_foundry','Cut power to the turret by taking out its generator.'],
 ['beacon-watch','The Beacon Watch','relay','assault_circuit_engine','Draw Relay away from the others so its shields cannot spread.','causeway']),
 route('aliens',['spore-nursery','The Spore Nursery','mycel','assault_bloom_colony','Cleanse a Spored host before the colony can consume its Spores.'],
 ['rupture-grove','The Rupture Grove','oracle','assault_bloom_rupture','Break up your formation so Rupture cannot punish a clump.'],
 ['eclipse-garden','The Eclipse Garden','eclipse','assault_bloom_rift','Keep infected crew apart. Eclipse spreads Spores to adjacent allies.','crosscut']),
 route('squirrels',['stash-keepers','The Stash Keepers','nib','assault_bramble_stash','Contest the stash before its crew can turn supplies into a volley.'],
 ['burrow-watch','The Burrow Watch','waykeeper','assault_bramble_paths','Guard the far tunnel exit rather than chasing the first runner.'],
 ['pass-keepers','The Pass Keepers','scout','assault_bramble_ambush','Keep Scout isolated. Scout hits harder when a second rival stands by the target.','narrows']),
 route('frost',['snow-patrol','The Snow Patrol','flurry','assault_rime_control','Save energy to thaw the ally you need next.'],
 ['shatter-watch','The Shatter Watch','hoarfang','assault_rime_shatter','Cleanse Chill before the hunters turn a freeze into a shattering hit.'],
 ['icebound-gate','The Icebound Gate','icicle','assault_frost_hail','Watch the narrow lanes. Thaw a Chilled ally before Icicle closes in.','narrows'])
]);
const byFaction=f=>TRACKS.find(r=>r.faction===f);
// Favor a manageable two-battle path to the first deck unlock. Compare
// both encounters, with the starter going first and second on each seed.
// This recommendation is presentation only. It never determines eligibility.
const firstChallenge=Object.freeze({robots:'frost',aliens:'frost',squirrels:'frost',frost:'squirrels'});
export function firstChallengeFaction(starterFaction){
 return Object.hasOwn(firstChallenge,starterFaction)?firstChallenge[starterFaction]:null;
}
// Clearing a stage and earning its rewards are separate settlement decisions.
// Only the nested campaign record confirms a fresh clear or a deck unlock.
export function campaignWinNote(receipt){
 if(receipt?.kind!=='campaign'||receipt.result!=='win'||receipt.chestId!==null)return '';
 const clear=receipt.campaign;
 const progress=clear?.firstClear===true?(clear.unlockedFaction?'Deck unlocked. ':'Rival cleared. '):'';
 if(receipt.eligible===true&&receipt.chestReason==='daily-chest-cap')return progress+'Daily chest limit reached.';
 if(receipt.eligible!==false)return '';
 switch(receipt.reason){
  case 'insufficient-participation':return progress+'No chest. The battle was too short or had too little combat.';
  case 'campaign-first-clear-only':return 'You already earned this rival’s rewards.';
  case 'daily-match-cap':return progress+'Daily battle reward limit reached.';
  case 'solo-stage-cap':return progress+'Daily reward limit reached for this rival.';
  default:return '';
 }
}
const encounter=id=>{for(const r of TRACKS){const i=r.opponents.findIndex(o=>o.id===id);if(i>=0)return {r,i,o:r.opponents[i]};}throw Error('Unknown Campaign rival');};
const deck=(d,id)=>{const v=d.content.assaultPresets.find(x=>x.id===id);need(v,'Missing Campaign deck: '+id);const out=d.engine.completeDeck(v);out.generalId=d.content.generals.find(g=>g.faction===d.engine.factionOf(out))?.id;return out;};
const roster=(d,f,id=byFaction(f).deckId)=>{const p=deck(d,id);return [...new Set([...p.characters,...p.commonCards])];};
function hasRoster(d,s,f){
 // Family presets changed the authored lineups. Older profiles keep being
 // recognized by the rosters they could actually have owned, nothing newer.
 if(isFamilyContent(d.content))return LEGACY_ROSTERS[f].some(ids=>ids.every(k=>d.c.byId[k]?.collectible&&has(s.items,k)));
 const complete=id=>roster(d,f,id).every(k=>d.c.byId[k]?.collectible&&has(s.items,k));
 return complete()||(Object.hasOwn(starterDecks,f)&&complete('assault_'+f+'_easy'));
}
const checked=x=>{need(Number.isSafeInteger(x)&&x>=0&&x<Number.MAX_SAFE_INTEGER,'Invalid Campaign counter');return x+1;};
const commit=(d,prior,fn)=>{const s=copy(prior);fn(s,s.campaign);s.revision=checked(s.revision);return validateCollection(s,d.c);};
function verify(s){const p=s.campaign;need(p&&p.version===1&&Array.isArray(p.owned)&&Array.isArray(p.clears)&&p.owned.every(byFaction)&&new Set(p.owned).size===p.owned.length&&p.clears.every(id=>encounter(id))&&new Set(p.clears).size===p.clears.length&&(!p.starterFaction||p.owned.includes(p.starterFaction)),'Unreadable Campaign; collection was not altered');
 for(const r of TRACKS){
  if(p.clears.includes(r.opponents[1].id))need(p.owned.includes(r.faction)&&p.clears.includes(r.opponents[0].id),'Incomplete Campaign unlock');
  if(p.clears.includes(r.opponents[2].id))need(p.owned.includes(r.faction),'Mastery requires faction ownership');
 }
 return s;}
export function initializeCampaign(d,s){if(has(s,'campaign'))return migrateStarters(d.c,verify(s));
 // Only recognize complete pre-existing rosters. Similar names, one shared spell or a party of trial units are not ownership.
 const owned=TRACKS.filter(r=>hasRoster(d,s,r.faction)).map(r=>r.faction);
 return migrateStarters(d.c,{...s,campaign:{version:1,starterFaction:null,owned,clears:[],active:null,last:null,sequence:0}});}
// Keep the authored four-person lineup and its neutral orders playable. The
// two reserves are collection options, never substitutions in a saved deck.
const reserves={
 robots:['coil','spark','fac_overcharge','fac_vent'],
 aliens:['mycel','oracle','fac_seed','fac_rupture'],
 squirrels:['flint','scout','fac_forage','fac_pincer'],
 frost:['drift','glaze','fac_rime_frostbite','fac_rime_slide']
};
export function factionKit(content,f){
 if(isFamilyContent(content)){
  const kit=Object.hasOwn(FAMILY_KITS,f)&&FAMILY_KITS[f];need(kit,'Unknown starter faction');
  return {crew:[...kit.crew],orders:[...kit.orders]};
 }
 const t=byFaction(f),preset=t&&content.assaultPresets.find(x=>x.id===t.deckId);
 need(preset&&reserves[f],'Unknown starter faction');
 const [a,b,...orders]=reserves[f];
 return {crew:[...preset.characters,a,b],orders};
}
export function grantFaction(d,s,f){
 const {crew,orders}=factionKit(d.content,f),family=isFamilyContent(d.content);
 // Family presets are authored legal: take their orders as written, without engine completion.
 const preset=family?d.content.assaultPresets.find(x=>x.id===byFaction(f).deckId):deck(d,byFaction(f).deckId);
 need(preset,'Missing Campaign deck: '+byFaction(f).deckId);
 const shared=[...new Set(preset.commonCards)];
 // Neutral crew belong to the family roster of the unlock that brings them.
 const valid=(id,kind)=>d.c.byId[id]?.collectible&&d.c.byId[id].kind===kind&&
  (d.c.byId[id].faction===f||family&&kind==='crew'&&d.c.byId[id].faction==='neutral');
 need(new Set(crew).size===6&&crew.every(id=>valid(id,'crew'))&&new Set(orders).size===2&&
  orders.every(id=>valid(id,'spell')&&d.c.source.get(id)?.d.kind==='common')&&
  shared.every(id=>orders.includes(id)||d.c.byId[id]?.faction==='neutral'),'Invalid faction starter');
 // Family signatures arrive with their crew. The old ones keep Heist playable.
 if(family)need(crew.every(id=>{
  const row=d.c.byId[id],sig='family_'+id;
  return !row.legacy&&row.signatureIds?.includes(sig)&&d.c.byId[sig]?.collectible&&d.c.byId[sig].ownerId===id;
 }),'Incomplete family starter signatures');
 const old=family?crew.flatMap(id=>LEGACY_SIGNATURES[id]||[]).filter(id=>d.c.byId[id]?.collectible):[];
 grantMissing(d.c,s,[...crew,...orders,...shared,...old]);
 if(!s.campaign.owned.includes(f))s.campaign.owned.push(f);
}
function status(p,r,i){
 const o=r.opponents[i],owned=p.owned.includes(r.faction);
 if(p.clears.includes(o.id))return 'cleared';
 if(o.mastery)return owned?'ready':'locked';
 if(owned)return 'owned';
 return !p.owned.length||i>0&&!p.clears.includes(r.opponents[i-1].id)?'locked':'ready';
}
export function campaignView(d,s){verify(s);const p=s.campaign,a=p.active;return {title:'Campaign',needsStarter:p.owned.length===0,starterFaction:p.starterFaction,active:a?{runId:a.runId,opponentId:a.opponentId}:null,
 tracks:TRACKS.map(r=>{
  const rivals=r.opponents.map((o,i)=>({...o,status:status(p,r,i)})),opponents=rivals.filter(o=>!o.mastery);
  return {faction:r.faction,name:d.content.factions.find(f=>f.id===r.faction).name,deckId:r.deckId,deckName:deck(d,r.deckId).name,
   owned:p.owned.includes(r.faction),cleared:opponents.filter(o=>o.status==='cleared').length,total:opponents.length,
   opponents,mastery:rivals.find(o=>o.mastery)};
 })};}
function pick(d,s,f){need(byFaction(f),'Unknown starter faction');const p=s.campaign;if(p.starterFaction===f)return s;
 need(!p.owned.length,'A starter or legacy roster already exists');return commit(d,s,(n,v)=>{grantFaction(d,n,f);v.starterFaction=f;});}
const nonce=()=>{const a=new Uint32Array(4);globalThis.crypto.getRandomValues(a);return Array.from(a,n=>n.toString(16).padStart(8,'0')).join('');};
// Authored openings recur on retries, so players can learn each challenge.
const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
function start(d,s,id,south){const {o,r,i}=encounter(id),p=s.campaign;
 need(!p.active,'Finish or abandon the active Campaign match first');need(['ready','cleared'].includes(status(p,r,i)),'Choose your starter or clear the preceding rival first');
 const a=south?d.engine.completeDeck(copy(south)):deck(d,byFaction(p.starterFaction||p.owned[0]).deckId),b=deck(d,o.deckId),f=d.engine.factionOf(a);
 need(p.owned.includes(f),'Use an unlocked faction in Campaign');need([...a.characters,...a.commonCards].every(x=>s.items[x]),'Campaign deck includes an unowned card');
 a.generalId=d.content.generals.find(g=>g.faction===f)?.id;
 const progression=composeMatch(d.c,{kind:'solo',south:a,north:b,profiles:{S:s}}),runId='cmp:'+nonce();
 const initial=d.engine.createMatch({south:a,north:b,objective:'assault',mode:'solo',deploymentMode:'paid',difficulty:o.difficulty,mapId:o.mapId,firstTeam:'S',seed:seed(id),progression});
 initial.campaignRun={runId,opponentId:id};return commit(d,s,(n,v)=>{v.sequence=checked(v.sequence);v.active={runId,opponentId:id,initial,state:initial};});}
function settle(d,s,a,end){const {r,i,o}=encounter(a.opponentId),p=s.campaign;const won=end.winner==='S'&&end.resultReason!=='concession',first=won&&!p.clears.includes(o.id);
 let n=s;if(first){need(status(p,r,i)==='ready','Campaign clear no longer available');
 // Reuse the ordinary win/General XP and research logic once per authored rival.
 const run={runId:a.runId,stageId:'solo'};n=settleSolo(d.c,n,{run,initial:{...a.initial,cabinetRun:run},commands:end.history,engine:d.engine});}
 return commit(d,n,(n,v)=>{if(first){v.clears.push(o.id);if(i===1)grantFaction(d,n,r.faction);}
 v.active=null;v.last={runId:a.runId,opponentId:o.id,reason:end.resultReason,won,firstClear:first,unlockedFaction:first&&i===1?r.faction:null};});}
// A real worker computes search outside the IDB transaction; an expired/stale move never writes.
function campaignAI(content,E){const main=createBot();let worker,seq=0;const wait=new Map();
 const stop=()=>{worker?.terminate();worker=null;for(const x of wait.values())x.reject(Error('Campaign AI interrupted. Retry this turn.'));wait.clear();};
 return {close:stop,async next(state){if(typeof Worker!=='function')return hasDecisionDeadline(state)?emergencyBotOrder(state,E):main(state);
 if(!worker){worker=guardedBotWorker(()=>new Worker(new URL('../bot-worker.js',import.meta.url),{type:'module'}),{fallback:s=>emergencyBotOrder(s,E)});worker.onerror=stop;
 worker.onmessage=({data})=>{const x=wait.get(data.ticket);if(!x)return;wait.delete(data.ticket);if(data.error)x.reject(Error(data.error));else x.resolve(data.action);};}
 const ticket=++seq;return new Promise((resolve,reject)=>{wait.set(ticket,{resolve,reject});try{worker.postMessage({ticket,state,content});}catch(e){wait.delete(ticket);reject(e);}});}};}
export function campaignAdapter(d,{snapshot,save}){const ai=campaignAI(d.content,d.engine),active=()=>snapshot().campaign.active;
 return {campaign:()=>campaignView(d,snapshot()),chooseCampaignStarter:async f=>campaignView(d,await save(s=>pick(d,s,f))),
 async startCampaign(id,{south}={}){const s=await save(s=>start(d,s,id,south)),a=s.campaign.active;return {runId:a.runId,initial:a.initial};},
 resumeCampaign:()=>{const a=active();return a?{runId:a.runId,initial:a.initial,state:a.state}:null;},
 async campaignTurn(runId,action,{expectedSequence}={}){const seen=active();need(safeKey(runId)&&seen?.runId===runId,'No such active Campaign match');
 const seq=expectedSequence??seen.state.nextCommandSequence;need(seq===seen.state.nextCommandSequence,'Stale Campaign turn; refresh');
 const human=seen.state.activeTeam==='S';need(human?!!action:action===undefined,'Only the AI can play the northern seat');
 if(human&&action.type==='concede')need(!action.team||action.team==='S','You can concede only your own seat');
 const cmd=human?copy(action):await ai.next(seen.state);let next;
 const out=await save(s=>{const a=s.campaign.active;need(a?.runId===runId&&a.state.nextCommandSequence===seq,'Stale Campaign turn; refresh');
 next=d.engine.apply(a.state,cmd);if(next.phase==='ended')return settle(d,s,a,next);
 return commit(d,s,(n,v)=>{v.active.state=next;});});
 return {state:copy(next),finished:next.phase==='ended',result:next.phase==='ended'?out.campaign.last:null};},
 async abandonCampaign(runId){const s=await save(s=>{need(s.campaign.active?.runId===runId,'No such active Campaign match');
 return commit(d,s,(n,v)=>{v.last={runId,opponentId:v.active.opponentId,won:false,reason:'abandoned',firstClear:false,unlockedFaction:null};v.active=null;});});return campaignView(d,s);},
 closeCampaign:ai.close};}
