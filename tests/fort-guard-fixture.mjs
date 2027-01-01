import assert from 'node:assert/strict';
import {memory, origin} from './chest-ui-qa-harness.mjs';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {rulesHeaders} from '../dist/family/online-rules.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {chooseStarter, prepareAccountCollection} from '../server/collection-lifecycle.mjs';
import {ECONOMY} from '../dist/progression/economy.js';

E.configure(content);
const catalog=releaseProgressionCatalog();
const design={c:catalog,content:catalog.content,engine:E};
const now=()=>Date.UTC(2026,11,31,15);
export const owner='alice';

export async function fixture(){
 const store=memory();
 const accounts=new Map();
 for(const [id,faction] of [[owner,'robots'],['bobby','squirrels']]){
  accounts.set(id,{username:id,decks:[],activeDeck:{}});
  const p=chooseStarter(design,prepareAccountCollection(design),faction);
  p.gold=ECONOMY.pack.cost;
  await open().collections.provisionVerifiedCollection(id,p);
 }
 // Each delivery uses a new authority over the same private in-memory records.
 function open(){
  return createProgressionAuthority({
   store,catalog,now,rng:()=>0,
   accountsHandler:async req=>Response.json(accounts.get(req.headers.get('authorization').slice(7))),
   journalOptions:{seedFor:()=>118,firstFor:()=>'S'},
   matchmakerOptions:{idFor:()=>'guard-match',coin:()=>0}
  });
 }
 async function call(id,path,body){
  const response=await open().handler(new Request(origin+'/api/'+path,{
   method:body?'POST':'GET',headers:{...rulesHeaders(),authorization:'Bearer '+id,origin},
   body:body?JSON.stringify(body):undefined
  }));
  return {status:response.status,data:await response.json()};
 }
 const profile=async()=>{const r=await call(owner,'progression');assert.equal(r.status,200,r.data.error);return r.data;};
 const ranked=(id,body)=>call(id,'ranked?snapshot=1',body);
 return {store,accounts,call,profile,ranked};
}


// Lose the response after the owner's durable settlement. The next read
// returns the receipt without advancing the match or settling it twice.
export async function recoveredResult(){
 const {store,ranked}=await fixture();
 assert.equal((await ranked('bobby',{op:'queue'})).data.status,'queued');
 const {room}=(await ranked(owner,{op:'queue'})).data;
 store.loseAfterCommit('collections/'+owner);
 const result=await ranked(owner,{op:'command',matchId:room.id,revision:room.revision,
  requestId:'guard-concede-01',command:{type:'concede'}});
 assert.equal(result.status,200,result.data.error);
 assert.equal(result.data.rewardPending,true);
 const committed=structuredClone(store.rows.get('collections/'+owner));
 const {data:settled}=await ranked(owner);
 assert.equal(settled.rewardPending,false);
 assert.deepEqual(settled.room,result.data.room);
 assert.deepEqual(store.rows.get('collections/'+owner),committed);
 return {pending:result.data,settled,ranked,store};
}
