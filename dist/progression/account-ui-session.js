import {displayCatalog} from './battle-ui.js';
// Account collection presentation bridge. The browser may read a projection and submit
// narrow commands, but never imports device holdings, settles local game outcomes, or
// computes its own rewards. All cache entries and operations are tied to the account token.
import {Account} from '../account.js';
import {localSaveId} from '../local-save-id.js';
import * as engine from '../engine.js';
import {compileStagingCatalog} from './release.js';
import {getRarity} from '../rarity.js';
import {validateCollection,viewItem} from './collection.js';
import {createOwnershipPolicy} from './ownership.js';
import {copy,requireRule as need,safeKey} from './catalog.js';
import {readArenaView} from './arena-route-view.js';
import {isAchievementView} from './achievements.js';
import {normalizeChestInventory} from '../chest-ui.js';
const base=new URL('../',import.meta.url);
const nat=v=>Number.isSafeInteger(v)&&v>=0;
const confidential=new Set(['sealedDrops','serverSnapshot','authorizationId','rngByTeam','matchJournal','sessionToken']);
function noSecrets(v){return !v||typeof v!=='object'||Object.entries(v).every(([k,x])=>!confidential.has(k)&&noSecrets(x));}
export async function loadAccountCatalog(){
 const [rawContent,data]=await Promise.all(['content.json','campaign/catalog.private.json'].map(async name=>{
  const r=await fetch(new URL(name,base));if(!r.ok)throw Error('Collection resources need an online connection.');return r.json();
 }));
 const content=engine.configureClient(rawContent);displayCatalog(data);
 const {rows,rules,acceptedChoices}=data;
 const rarities=Object.fromEntries(rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]));
 return {content,catalog:compileStagingCatalog({rows,content,rules,rarities,acceptedChoices}),engine};
}
// The injection points make response validation and token rotation directly testable;
// the production caller always uses the same-origin authenticated endpoints.
export async function openAccountCollectionUI({account=new Account(),loaded=null,request=null,onCampaign=null}={}){
 const owner=account.session?.username?.toLowerCase(),token=account.session?.token;
 need(typeof owner==='string'&&owner&&typeof token==='string'&&token,'Sign in to sync your collection.');
 const {content,catalog,engine:E}=loaded??await loadAccountCatalog();
 const scope='acct:'+owner,listeners=new Set();let latest=null,dead=false,mutationBusy=false;
 const check=()=>{need(!dead&&account.read()?.token===token,'Your account changed. Sign in again.');};
 async function send(path,body=null,headers={}){
  check();
  if(request){const value=await request(path,body,headers);check();return value;}
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
   const r=await fetch(path,{method:body?'POST':'GET',cache:'no-store',headers:{...headers,Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:ctrl.signal});
   const data=await r.json().catch(()=>null);check();if(!r.ok||!data)throw Object.assign(Error(data?.error||'Relay collection service unreachable. Retry when connected.'),{status:r.status});
   return data;
  }catch(e){if(e.name==='AbortError')throw Error('Connection lost. Retry when connected.');throw e;}finally{clearTimeout(timer);}
 }
 function accept(raw){
  check();
  need(raw?.owner===owner&&noSecrets(raw),'Collection response belongs to another account or contains private server data.');
  const {profile,inventory,campaign,arena,ranked,decks,rewards=null,achievements=null}=raw;
  validateCollection(profile,catalog);
  const inv=normalizeChestInventory(inventory);
  need(inv.revision===profile.revision&&inventory?.research?.tracked===profile.tracked&&inventory.research.points===profile.stamps&&inventory.research.goal===catalog.rules.stampCost,'Inconsistent account projection.');
  need(inv.chests.every(c=>c.status==='opened'||!Object.hasOwn(c,'reveal')&&!Object.hasOwn(c,'openedAt')),'Unopened chest leaked.');
  need(campaign&&Array.isArray(campaign.tracks)&&typeof campaign.needsStarter==='boolean','Missing Campaign view.');
  need(rewards===null||rewards.gold===(profile.gold??0)&&Array.isArray(rewards.daily)&&Array.isArray(rewards.odds),'Invalid rewards view.');
  need(achievements===null||isAchievementView(achievements),'Invalid achievements view.');
  if(latest&&profile.revision<latest.profile.revision)return false;
  // Do not turn legacy unowned deck recipes into grants. Policy is derived solely from
  // verified collection holdings and explicit faction unlocks from the authority.
  const localProfile=copy(profile);
  localProfile.campaign={owned:campaign.tracks.filter(t=>t.owned).map(t=>t.faction),starterFaction:campaign.starterFaction??null};
  const av=readArenaView(arena);
  latest=copy({profile:localProfile,inventory,campaign,arena:{...av,pendingUnlock:av.pendingUnlock?{...av.pendingUnlock,eligible:true}:null},ranked:ranked??{status:'idle'},decks:Array.isArray(decks)?decks:[],rewards,achievements});
  return true;
 }
 async function sync(fullInventory){
  check();const before=latest?.profile.revision;
  const headers=fullInventory?{}:{'X-Relay-Inventory':'research'};
  for(let attempt=0;attempt<2;attempt++){
   const raw=await send('/api/progression',null,headers);
   // A newer summary can arrive while chest history is in flight. Never
   // present a partial response as an empty or out-of-date gallery.
   if(fullInventory)need(!raw?.inventory?.partial,'Chest history unavailable. Please retry.');
   if(!accept(raw)&&fullInventory)continue;
   if(latest.profile.revision!==before)for(const cb of listeners){try{cb(copy(latest.profile));}catch{}}
   return copy(fullInventory?raw.inventory:latest.profile);
  }
  throw Error('Your collection changed. Please reload your chests.');
 }
 function refresh(){return sync(false);}
 async function mutate(command){
  check();need(!mutationBusy,'Your last collection action is still saving.');
  // Reuse a request identity when a network response is lost (server side enforces
  // revision and exactly-once), and re-read the projection after any conflict.
  const body={op:'mutate',command:copy(command),expectedRevision:latest.profile.revision,requestId:localSaveId()};
  mutationBusy=true;
  try{
   let result;try{result=await send('/api/progression',body);}catch(e){if(e.status&&e.status<500)throw e;result=await send('/api/progression',body);}
   need(result&&noSecrets(result)&&(!result.owner||result.owner===owner),'Invalid collection mutation response.');
   await refresh();return result;
  }catch(e){try{await refresh();}catch{}throw e;}finally{mutationBusy=false;}
 }
 async function chest(op,fields={}){
  check();need(!mutationBusy,'Your last collection action is still saving.');mutationBusy=true;
  try{const result=await send('/api/chests',{op,...fields});need(result&&noSecrets(result),'Invalid chest response.');await refresh();return result;}finally{mutationBusy=false;}
 }
 const projection=()=>{check();return latest;};
 const policy=()=>createOwnershipPolicy({catalog,engine:E,profile:projection().profile,owner:scope,legacyDeckSnapshot:null});
 const api={
  account,content,catalog,engine:E,scope,authoritative:true,
  subscribe(cb){listeners.add(cb);return()=>listeners.delete(cb);},
  close(){dead=true;listeners.clear();},
  snapshot:()=>copy(projection().profile),view:id=>Object.hasOwn(catalog.byId,id)?viewItem(catalog,projection().profile,id):null,
  policy,refresh,campaign:()=>copy(projection().campaign),researchSnapshot:()=>copy(projection().inventory.research),getArenaView:()=>copy(projection().arena),ranked:()=>copy(projection().ranked),
  getDecks:()=>copy(projection().decks),
  rewardChoices:()=>Object.values(copy(projection().profile.pending)),
  chooseCampaignStarter:faction=>mutate({type:'starter',faction}),
  upgrade:(id,wildcards=0)=>mutate({type:'upgrade',id,wildcards}),
  evolve:(id,evolutionId)=>mutate({type:'evolve',id,evolutionId}),
  track:id=>mutate({type:'track',id}),
  claim:(grantId,choiceId)=>mutate({type:'claim',grantId,choiceId}),
  enterArena:arenaId=>mutate({type:'enterArena',arenaId}),
  claimMilestone:milestoneId=>mutate({type:'claimMilestone',milestoneId}),
  hasRewards:()=>!!(projection().inventory.chests?.length||projection().profile.earnedDrops||projection().rewards?.gift?.available),
  rewards:()=>copy(projection().rewards),achievements:()=>copy(projection().achievements),
  claimReward:rewardId=>mutate({type:'claimReward',rewardId}),buyPack:()=>mutate({type:'buyPack'}),
  exchange:(faction,points=1)=>mutate({type:'exchange',faction,points}),claimAchievement:id=>mutate({type:'achievement',id}),
  toCampaign:onCampaign??((view='')=>{location.href=new URL('campaign/'+(view?'#'+view:''),base);}),
  getChests(){return sync(true);},
  async openChest(id){need(safeKey(id),'Invalid chest ID');return chest('open',{chestId:id});},
  async recoverMatch(id){need(safeKey(id),'Invalid canonical match ID');return chest('settle',{matchId:id});},
  // The explicit local fixed-stat practice mode is never a credentialed reward match.
  practice(options){return E.createMatch(options);}
 };
 await refresh();
 return Object.freeze(api);
}
