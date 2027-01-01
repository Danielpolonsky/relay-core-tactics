import test from 'node:test';
import assert from 'node:assert/strict';
import {account,createAccountsHandler,memory,origin} from './chest-ui-qa-harness.mjs';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
import {rulesHeaders} from '../dist/family/online-rules.js';
import {createRoomsHandler} from '../server/rooms.mjs';
import {createProgressionAuthority} from '../server/progression-authority.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {RANKED_IDLE_MS} from '../server/reward-match-journal.mjs';

E.configure(content);
const epoch=Date.parse('2026-12-23T16:00:00Z'),week=7*24*60*60_000;
async function request(handler,path,token,body,status=200){
 const response=await handler(new Request(origin+'/api/'+path,{
  method:body?'POST':'GET',headers:{...rulesHeaders(),origin,authorization:'Bearer '+token,'content-type':'application/json'},
  body:body?JSON.stringify(body):undefined
 }));
 const data=await response.json();
 assert.equal(response.status,status,data.error||body?.op||path);
 return data;
}

const host='a'.repeat(64),guest='b'.repeat(64),other='c'.repeat(64);
const create={op:'create',mapId:'atrium',deck:content.assaultPresets[0],contentHash:E.CONTENT_HASH};
function friends(){
 const store=memory(),write=store.set;
 let beforeWrite;
 // Pause the first delivery after its read. A second worker commits first.
 store.set=async(...args)=>{
  const run=beforeWrite;beforeWrite=null;
  if(run)await run();
  return write(...args);
 };
 const send=(token,body,status)=>request(createRoomsHandler(store,{now:()=>epoch,random:n=>Buffer.alloc(n,1)}),'rooms',token,body,status);
 return {send,race:fn=>{beforeWrite=fn;}};
}

test('Friend overlapping create retries return the same host seat and lobby',async()=>{
 const {send,race}=friends();
 let committed;
 race(async()=>{committed=await send(host,create,201);});
 const retry=await send(host,create);
 assert.deepEqual(retry,committed);
 assert.equal(retry.you,'S');
 assert.equal(retry.revision,0);
});

test('Friend overlapping join retries resume the saved guest seat, including newer deck edits',async()=>{
 const {send,race}=friends(),{id:roomId}=await send(host,create,201);
 const join={op:'join',roomId,name:'Guest'};
 let committed;
 race(async()=>{
  const joined=await send(guest,join);
  committed=await send(guest,{op:'deck',roomId,revision:joined.revision,deck:create.deck,name:'Ready'});
 });
 const retry=await send(guest,join);
 assert.deepEqual(retry,committed);
 assert.equal(retry.you,'N');
 assert.equal(retry.revision,2);
 assert.equal(retry.players.N.name,'Ready');
 assert.equal(retry.players.S.deck,undefined);
 const started=await send(host,{op:'start',roomId,revision:retry.revision});
 assert.equal(started.phase,'playing');
});

test('Friend a competing guest cannot receive the winning join or take the seat',async()=>{
 const {send,race}=friends(),{id:roomId}=await send(host,create,201);
 const join={op:'join',roomId,name:'Guest'};
 race(()=>send(guest,join));
 await send(other,join,409);
 await send(other,join,409);
 assert.equal((await send(guest,join)).revision,1);
});

test('Ranked reconnect respects the last turn deadline and retires settled results before a rematch',async()=>{
 let at=epoch,serial=0;
 const now=()=>at,store=memory(),accountsHandler=createAccountsHandler(memory(),{now});
 const catalog=releaseProgressionCatalog();
 const open=()=>createProgressionAuthority({store,catalog,accountsHandler,now,rng:()=>0,
  journalOptions:{seedFor:()=>1357,firstFor:()=>'S'},
  matchmakerOptions:{idFor:()=>'lifecycle-ticket-'+(++serial),coin:()=>0}}).handler;
 let handler=open();
 const ranked=(token,body,status)=>request(handler,'ranked?snapshot=1',token,body,status);
 const profile=token=>request(handler,'progression',token);
 async function player(name){
  const token=await account(accountsHandler,name);
  await request(handler,'progression',token,{op:'mutate',requestId:'choose-starter',
   expectedRevision:(await profile(token)).profile.revision,command:{type:'starter',faction:'robots'}});
  return token;
 }
 const north=await player('alice'),south=await player('bobby');
 assert.equal((await ranked(north,{op:'queue'})).status,'queued');
 const {room}=await ranked(south,{op:'queue'});
 assert.equal(room.you,'S');
 await ranked(north,{op:'leave'},409);
 at+=RANKED_IDLE_MS-1;
 const move={op:'command',matchId:room.id,revision:room.revision,requestId:'end-first-turn',command:{type:'end'}};
 const turn=await ranked(south,move);
 assert.equal(turn.room.state.activeTeam,'N');
 at+=RANKED_IDLE_MS-1;
 handler=open();
 assert.equal((await ranked(north)).room.phase,'playing');
 at++;
 const result=await ranked(north);
 assert.equal(result.room.timedOutSeat,'N');
 assert.equal(result.room.state.winner,'S');
 assert.equal(result.rewardPending,false);
 at+=week-1;
 assert.equal((await ranked(south)).room.phase,'ended');
 at++;
 handler=open();
 assert.equal((await profile(north)).ranked.status,'idle');
 assert.equal((await ranked(south)).status,'idle');
 assert.equal((await ranked(north,{op:'queue'})).status,'queued');
 const rematch=await ranked(south,{op:'queue'});
 assert.notEqual(rematch.room.id,room.id);
 await ranked(south,move,403);
 assert.equal((await ranked(south)).room.revision,0);
});

test('Friend • both seats can construct once, reconnect and retry without duplicates or a card handle',async()=>{
 const {send}=friends();
 const deck={characters:['hazel','waykeeper','pip','tuck'],commonCards:['build_briar_fence',...create.deck.commonCards.slice(1)]};
 const {id:roomId}=await send(host,{...create,deck},201);
 const joined=await send(guest,{op:'join',roomId});
 const ready=await send(guest,{op:'deck',roomId,deck,revision:joined.revision});
 let view=await send(host,{op:'start',roomId,revision:ready.revision});
 const seat={S:host,N:guest},read=t=>send(seat[t],{op:'get',roomId});
 let n=0;
 const order=command=>({roomId,op:'command',requestId:'fort-friend-order-'+(++n),revision:view.revision,command});
 const play=async(t,cmd)=>{view=await send(seat[t],order(cmd));};
 const used=new Set();
 for(let i=0;i<12&&used.size<2;i++){
  const t=view.state.activeTeam,other=E.other(t),id=t+':waykeeper';
  view=await read(t);
  if(!view.state.units[id].position){
   const deploy=E.legalActions(view.state,{mode:'deploy',actorId:id}).find(a=>a.unitId===id);
   if(deploy)await play(t,deploy);
  }
  const build=E.legalActions(view.state,{mode:'construct',actorId:id})[0];
  if(build){
   const msg=order(build);
   await send(seat[other],msg,403);
   const before=view.state.players[t].energy;
   await play(t,build);
   const accepted=view;
   const same={...msg,requestId:'fort-friend-order-'+n};
   assert.deepEqual(await send(seat[t],same),accepted);
   const rejoined=await read(other);
   assert.equal(rejoined.revision,accepted.revision);
   const [b]=E.structures(rejoined.state,t);
   assert.equal(b.builderId,id);
   assert.equal(b.cardId,null);
   assert.equal(rejoined.state.players[t].energy,before-E.CH.decoy_drey.energy);
   assert.deepEqual(rejoined.state.buildings,accepted.state.buildings);
   await send(seat[t],msg,409);
   await send(seat[t],order(build),400);
   used.add(t);
  }
  await play(t,{type:'end'});
 }
 assert.equal(used.size,2);
});
