import legacyFixture from './legacy-content.mjs';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as E from '../dist/engine.js';
import {createBot} from '../dist/bot.js';
import {compileStagingCatalog} from '../dist/progression/release.js';
import {getRarity} from '../dist/rarity.js';
import {newCollection,grantMissing} from '../dist/progression/collection.js';
import {initializeCampaign,TRACKS} from '../dist/progression/campaign.js';
import {createRewardMatchJournal} from '../server/reward-match-journal.mjs';
import {createAuthoritativeCollectionStore,createChestService,createChestHandler,createRewardedMatchFlow} from '../server/chest-service.mjs';
import {createAccountsHandler} from '../server/accounts.mjs';
import {localStore} from '../server/local-store.mjs';
import {PRIVATE_CHEST_POLICY as policy} from './chest-private-policy.mjs';
const content=structuredClone(legacyFixture),design=JSON.parse(readFileSync(new URL('../dist/campaign/catalog.private.json',import.meta.url)));
E.configure(content);
const catalog=compileStagingCatalog({content,rows:design.rows,rules:design.rules,acceptedChoices:design.acceptedChoices,rarities:Object.fromEntries(design.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
const win=JSON.parse(readFileSync(new URL('./ultimate-campaign-wins.json',import.meta.url)))[0][0];
const starter=f=>E.completeDeck(content.assaultPresets.find(d=>d.id==='assault_'+f+'_easy'));
const encounter=TRACKS.flatMap(t=>t.opponents).find(o=>o.id===win.opponentId);
const opponent=E.completeDeck(content.assaultPresets.find(d=>d.id===encounter.deckId));
const profile=f=>initializeCampaign({content,c:catalog,engine:E},newCollection(catalog,{starters:[...starter(f).characters,...starter(f).commonCards]}));
const seed=id=>Array.from(id).reduce((a,x)=>(Math.imul(a,31)+x.charCodeAt(0))>>>0,431)||1;
function memory(){
 const rows=new Map();let lost=null;
 return {rows,loseAfterCommit(prefix=''){lost=prefix},async getWithMetadata(k){const r=rows.get(k);return r?{data:structuredClone(r.data),etag:String(r.version)}:null;},
  async set(k,body,o={}){const old=rows.get(k);if(o.onlyIfNew&&old||o.onlyIfMatch!==undefined&&String(old?.version)!==o.onlyIfMatch)return {modified:false};
   rows.set(k,{data:JSON.parse(body),version:(old?.version||0)+1});if(lost!==null&&k.startsWith(lost)){lost=null;throw Error('Synthetic lost response after durable commit');}return {modified:true};}};
}
const origin='https://relay.test';
async function account(handler,name){const res=await handler(new Request(origin+'/api/accounts',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({op:'signup',username:name,password:'local-synthetic-test-default'})}));assert.equal(res.status,201);return (await res.json()).token;}
async function request(handler,token,data=null,originOverride=origin){
 return handler(new Request(origin+'/api/chests',{method:data===null?'GET':'POST',headers:{origin:originOverride,authorization:'Bearer '+token,'content-type':'application/json'},...(data===null?{}:{body:JSON.stringify(data)})}));
}
async function harness({store=memory(),privatePolicy=policy}={}){
 let clock=Date.parse('2026-12-23T12:00:00Z'),count=0;
 const now=()=>++clock,collections=createAuthoritativeCollectionStore({store,catalog});
 const p=profile('robots');p.tracked='patch';p.stamps=catalog.rules.stampCost-catalog.rules.stampWin;
 const players=['alice','bobby','carol'];for(const user of players){
  const owned=user==='alice'?p:profile('squirrels');
  if(user==='bobby')grantMissing(catalog,owned,[...opponent.characters,...opponent.commonCards]);
  await collections.provisionVerifiedCollection(user,owned);
 }
 const tickets=new Map();
 const journal=createRewardMatchJournal({store,engine:E,catalog,loadAccountCollection:collections.loadAccountCollection,authorizeStart:ticket=>tickets.has(ticket)?{...tickets.get(ticket),authorizationId:ticket}:null,now,seedFor:s=>s.qaSeed??(s.stageId?seed(s.stageId):431),firstFor:()=> 'S',bot:createBot()});
 const service=createChestService({catalog,collections,journal,policy:privatePolicy,allowPrivateTest:true,now,rng:max=>0});
 const accountsHandler=createAccountsHandler(store,{now,signupLimit:100});
 const api=createChestHandler({service,accountsHandler});
 return {store,collections,journal,service,accountsHandler,api,now,tickets,players,reopen:(policyOverride=privatePolicy)=>createChestService({catalog,collections:createAuthoritativeCollectionStore({store,catalog}),journal,policy:policyOverride,allowPrivateTest:true,now,rng:max=>max-1}) };
}
async function startCampaign(h,ticket='campaign-ticket'){
 h.tickets.set(ticket,{kind:'campaign',stageId:encounter.id,accounts:{S:'alice'},decks:{S:starter('robots'),N:opponent},mapId:encounter.mapId,difficulty:encounter.difficulty});
 return h.journal.begin(ticket);
}
async function realVictory(h,{automatic=false,loseTerminalReward=false}={}){
 const flow=automatic?createRewardedMatchFlow({journal:h.journal,service:h.service}):null;let last=null;
 let r=await startCampaign(h),i=0,commands=0;
 while(r.phase==='actions'&&commands<400){
  const record=await h.journal.serverSnapshot(r.matchId);
  if(record.state.activeTeam==='S'){
   const cmd=win.commands[i++];assert.ok(cmd,'Actual previous test path must remain complete');
   const request={matchId:r.matchId,account:'alice',command:cmd,expectedRevision:r.revision,requestId:'human-step-'+commands};
   if(flow&&loseTerminalReward&&E.apply(record.state,cmd).phase==='ended')h.store.loseAfterCommit('collections/');
   if(flow){last=await flow.submit(request);r=last.match;}else r=await h.journal.submit(request);
  }else if(flow){last=await flow.advanceBot(r.matchId);r=last.match;}else r=await h.journal.advanceBot(r.matchId);
  ++commands;
 }
 assert.equal(r.phase,'ended');const full=await h.journal.serverSnapshot(r.matchId);
 assert.equal(full.state.resultReason,'generalDefeated');assert.equal(full.state.winner,'S');assert.equal(full.initial.history.length,0);assert.equal(full.log.length,commands);assert.ok(full.log.some(x=>x.serverBot)&&full.log.some(x=>!x.serverBot));
 const verified=await h.journal.loadVerifiedMatch(r.matchId,'alice');assert.ok(verified.contested&&verified.participationActions>2&&verified.opponentParticipationActions>2);
 return {r,full,verified,commands,last};
}

// QA ONLY. No deployment route; privately uses real canonical campaign play,
// actual account authentication and the reward store. It does not seed a fake
// chest or fabricate any result, probability or progress state.
export async function prepareAuthoritativeChestQA(){
 const h=await harness(),token=await account(h.accountsHandler,'alice');
 const played=await realVictory(h,{automatic:true});
 assert.equal(played.last.rewardPending,false);
 const reward=played.last.reward;
 return {...h,token,owner:'alice',matchId:played.r.matchId,earned:reward.chest,settlement:reward.receipt,
   getChests:()=>h.service.getChests('alice'),openChest:id=>h.service.openChest('alice',id),
   reopenService:()=>h.reopen(),request:data=>request(h.api,token,data)};
}
export {catalog,content,policy,harness,realVictory,startCampaign,memory,account,request,origin,profile,starter,opponent,win,encounter,E,createRewardedMatchFlow,createAccountsHandler,createAuthoritativeCollectionStore,createChestService,createChestHandler};
