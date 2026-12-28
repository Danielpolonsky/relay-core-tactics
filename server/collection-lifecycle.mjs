// Server-owned account enrollment, immutable saved deck recipes and campaign
// unlocks. Device/IndexedDB balances and posted deck lists are never authority.
import {newCollection,applyCommand,validateCollection} from '../dist/progression/collection.js';
import {initializeCampaign,campaignView,grantFaction,TRACKS} from '../dist/progression/campaign.js';
import {createOwnershipPolicy} from '../dist/progression/ownership.js';
import {safeKey,copy} from '../dist/progression/catalog.js';
import {claimReward,buyPack} from './collection-rewards.mjs';
import {arenaOf,opponent,opponentDeck,stageStatus,ARENA_ID} from '../dist/arena.js';
export const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
export const check=(condition,status,message)=>{if(!condition)fail(status,message);};
export const nat=n=>Number.isSafeInteger(n)&&n>=0;
export function strictKeys(o,required,optional=[]){
 return !!o&&typeof o==='object'&&!Array.isArray(o)&&required.every(k=>Object.hasOwn(o,k))&&Object.keys(o).every(k=>required.includes(k)||optional.includes(k));
}
export const AUTH_FINISH_REASONS=new Set(['generalDefeated','crewExhausted','generalTurnCap']);
const factionTrack=f=>TRACKS.find(t=>t.faction===f);
export function authoredDeck({content,engine},id){
 const src=content.assaultPresets.find(x=>x.id===id);
 check(src,400,'Unknown authored crew');
 return engine.completeDeck(copy(src));
}
export function prepareAccountCollection(d){
 return initializeCampaign(d,newCollection(d.c));
}
export function chooseStarter(d,profile,faction){
 check(factionTrack(faction),400,'Choose a known starter faction');
 const p=profile.campaign;
 check(p&&p.version===1,409,'Collection onboarding unavailable');
 if(p.starterFaction===faction)return profile;
 check(p.owned.length===0,409,'Your starter faction is already selected');
 const out=copy(profile);
 grantFaction(d,out,faction);out.campaign.starterFaction=faction;
 out.revision++;return validateCollection(out,d.c);
}
function ownership(d,p){return createOwnershipPolicy({catalog:d.c,engine:d.engine,profile:p,owner:'server'});}
export function deckList(d,profile,account){
 const test=ownership(d,profile),saved=Array.isArray(account.decks)?account.decks:[],all=[],ids=new Set();
 for(const src of d.content.assaultPresets){
  if(ids.has(src.id))continue;
  try{all.push(authoredDeck(d,src.id));ids.add(src.id);}catch{/* bad authored source cannot be selected */}
 }
 // Saved recipes remain unchanged in the account. A colliding user-created
 // ID cannot shadow a real authored starter: use an unambiguous server alias.
 for(const raw of saved){const id=ids.has(raw.id)?'saved:'+raw.id:raw.id;if(ids.has(id)||!safeKey(id))continue;all.push({...raw,id});ids.add(id);}
 // Alternate-mode saved decks stay visible, but ranked/canonical Campaign uses Assault only.
 return all.filter(x=>safeKey(x.id)).map(x=>{
  const e=test.explain(x,{objective:'assault'});
  return {id:x.id,name:x.name,characters:[...x.characters],commonCards:[...x.commonCards],owned:e.allowed,reason:e.reason,missing:e.missing};
 });
}
export function lockedDeck(d,profile,account,id){
 check(profile.campaign?.owned?.length,409,'Choose a Campaign starter first');
 const policy=ownership(d,profile);
 let deck;
 if(id===undefined||id===null) {
  const selected=deckList(d,profile,account).find(x=>x.id==='saved:'+account.activeDeck?.assault&&x.owned)||deckList(d,profile,account).find(x=>x.id===account.activeDeck?.assault&&x.owned);
  deck=selected||policy.defaultDeck('assault');
 }else{
  check(safeKey(id),400,'Invalid saved deck ID');
  deck=deckList(d,profile,account).find(x=>x.id===id);
 }
 check(deck&&policy.canPlay(deck,{objective:'assault'}),409,'Deck unavailable. Choose an unlocked faction with owned cards.');
 // Freeze only the validated recipe. Account profile save cannot edit this snapshot.
 return {id:deck.id,name:deck.name||'My crew',characters:[...deck.characters],commonCards:[...deck.commonCards]};
}
export function campaignEncounter(d,profile,stageId){
 const track=TRACKS.find(t=>t.opponents.some(o=>o.id===stageId)),o=track?.opponents.find(x=>x.id===stageId);
 check(o,400,'Unknown Campaign rival');
 const view=campaignView(d,profile).tracks.find(t=>t.faction===track.faction);
 const v=o.mastery?view.mastery:view.opponents.find(x=>x.id===stageId);
 check(v.status==='ready'||v.status==='cleared',409,'Choose your starter or defeat the preceding rival first');
 return {stageId,deck:authoredDeck(d,o.deckId),difficulty:o.difficulty,mapId:o.mapId};
}
export function arenaEncounter(d,profile,stageId){
 const o=opponent(stageId);
 check(o&&arenaOf(stageId),400,'Unknown arena practice rival');
 const v={version:1,arenaId:ARENA_ID,completed:profile.stageClears};
 check(stageStatus(v,stageId)!=='locked',409,'Defeat the preceding arena rival first');
 return {stageId,deck:d.engine.completeDeck(opponentDeck(d.content,stageId)),difficulty:o.difficulty,mapId:o.mapId};
}
// Called only inside the same collection CAS as a replay-verified result.
// Campaign unlock is separate from chest payout: a genuine authored rival win
// remains a clear even after an otherwise applicable daily chest/reward cap.
export function afterVerifiedSettlement(d,profile,receipt,proof){
 if(proof.kind!=='campaign'||proof.winner!==proof.seat||!AUTH_FINISH_REASONS.has(proof.resultReason)||
    proof.participationActions===0||!proof.contested)return {profile,receipt};
 const p=profile.campaign,track=TRACKS.find(t=>t.opponents.some(o=>o.id===proof.stageId));
 check(track&&p,409,'Unknown verified Campaign rival');
 const i=track.opponents.findIndex(o=>o.id===proof.stageId);
 const own=p.owned.includes(track.faction),mastery=track.opponents[i].mastery;
 if(p.clears.includes(proof.stageId)||own&&!mastery)return {profile,receipt};
 check(mastery?own:p.owned.length>0&&(!i||p.clears.includes(track.opponents[i-1].id)),409,'Campaign stage not unlocked');
 const out=copy(profile);out.campaign.clears.push(proof.stageId);
 if(i===1)grantFaction(d,out,track.faction);
 const clear={runId:proof.matchId,opponentId:proof.stageId,reason:proof.resultReason,won:true,firstClear:true,unlockedFaction:i===1?track.faction:null};
 out.campaign.last=clear;
 const result={...copy(receipt),campaign:clear};
 out.chestLedger.settled[proof.matchId]=result;
 // Same revision as the original atomic reward transaction.
 return {profile:validateCollection(out,d.c),receipt:result};
}
export function collectionOperation(d,p,a,economy,clock){
 check(a&&typeof a.type==='string',400,'Invalid collection command');
 if(a.type==='starter'&&strictKeys(a,['type','faction']))return {profile:chooseStarter(d,p,a.faction)};
 if(a.type==='enterArena'&&strictKeys(a,['type','arenaId'])&&safeKey(a.arenaId)){try{return economy.enterRankedArena(d.c,p,a.arenaId,clock);}catch(e){fail(409,e.message);}}
 if(a.type==='claimMilestone'&&strictKeys(a,['type','milestoneId'])&&safeKey(a.milestoneId)){try{return economy.claimArenaMilestone(d.c,p,a.milestoneId,clock);}catch(e){fail(409,e.message);}}
 if(a.type==='claimReward'&&strictKeys(a,['type','rewardId'])&&safeKey(a.rewardId))return claimReward(d.c,p,a.rewardId,clock.now,clock.rng);
 if(a.type==='buyPack'&&strictKeys(a,['type']))return buyPack(d.c,p,clock.now,clock.rng);
 const valid=a.type==='upgrade'?strictKeys(a,['type','id'],['wildcards'])&&safeKey(a.id)&&(a.wildcards===undefined||nat(a.wildcards)):
  a.type==='evolve'?strictKeys(a,['type','id','evolutionId'])&&safeKey(a.id)&&safeKey(a.evolutionId):
  a.type==='claim'?strictKeys(a,['type','grantId','choiceId'])&&safeKey(a.grantId)&&safeKey(a.choiceId):
  a.type==='exchange'?strictKeys(a,['type','faction','points'])&&safeKey(a.faction)&&nat(a.points)&&a.points>0:
  a.type==='achievement'?strictKeys(a,['type','id'])&&safeKey(a.id):
  a.type==='track'?strictKeys(a,['type','id'])&&(a.id===null||safeKey(a.id)):
  false;
 check(valid,400,'Only valid collection action IDs may be submitted');
 if(a.type==='track'&&a.id===p.tracked)return {profile:p};
 try{return {profile:applyCommand(d.c,p,a)};}catch(e){fail(409,e.message);}
}
