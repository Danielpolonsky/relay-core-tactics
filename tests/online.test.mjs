import {rulesHeaders} from '../dist/family/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomsHandler,playerView} from '../server/rooms.mjs';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
E.configure(content);
const S='a'.repeat(64),N='b'.repeat(64),X='c'.repeat(64),url='http://game.test/.netlify/functions/relay-rooms';
function mockStore(){const entries=new Map();return {entries,async getWithMetadata(key){return entries.has(key)?structuredClone(entries.get(key)):null;},async set(key,value,opts={}){const old=entries.get(key);if(opts.onlyIfNew&&old||opts.onlyIfMatch!==undefined&&old?.etag!==opts.onlyIfMatch)return {modified:false};const etag=String(Number(old?.etag||0)+1);entries.set(key,{data:JSON.parse(value),etag});return {modified:true,etag};}};}
async function setup({objective='assault',start=true,clock}={}){
 const store=mockStore(),handler=createRoomsHandler(store,{random:n=>Buffer.alloc(n,1),...(clock?{now:clock}:{})});
 async function call(token,body=null,extra={}){const request=new Request(url+(body?'':'?room='+roomId),{method:body?'POST':'GET',headers:{...rulesHeaders(),Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify({...body,...(roomId?{roomId}:{})})}:{})});const result=await handler(request);return {status:result.status,data:await result.json()};}
 let roomId;const deck=(objective==='assault'?content.assaultPresets:content.presets)[0],create={op:'create',objective,mapId:'atrium',deck,name:'Host',contentHash:E.CONTENT_HASH};
 const host=await call(S,create);assert.equal(host.status,201);roomId=host.data.id;
 if(start){await call(N,{op:'join',name:'Guest'});await call(N,{op:'deck',revision:1,deck});const result=await call(S,{op:'start',revision:2});assert.equal(result.status,200);}
 return {store,handler,call,roomId,deck,create,get room(){return store.entries.get('rooms/'+roomId).data;}};
}
test('friend lobby uses validated decks, distinct seats and random first turn',async()=>{const x=await setup();assert.equal(x.room.phase,'playing');assert.equal(x.room.state.mode,'online');assert.equal(x.room.state.activeTeam,'S');assert.equal(Object.keys(x.room.state.units).length,10);assert(E.invariants(x.room.state));});
test('Core Heist also starts with three crew and fourteen cards',async()=>{const x=await setup({objective:'heist'});assert.equal(Object.keys(x.room.state.units).length,6);assert.equal(x.room.state.players.S.hand.length+x.room.state.players.S.drawPile.length,14);});
test('create and join retries keep the same seat and revision',async()=>{const x=await setup({start:false});assert.equal((await x.call(S,x.create)).data.id,x.roomId);await x.call(N,{op:'join'});assert.equal((await x.call(N,{op:'join'})).data.revision,1);assert.equal((await x.call(X,{op:'join'})).status,409);});
test('uninvited browsers cannot read, move or start a room',async()=>{const x=await setup();for(const body of [null,{op:'start',revision:3},{op:'command',revision:3,requestId:'intruder-request-1',command:{type:'end'}}])assert.equal((await x.call(X,body)).status,403);});
test('only host can start and both decks must be ready',async()=>{const x=await setup({start:false});assert.equal((await x.call(S,{op:'start',revision:0})).status,409);await x.call(N,{op:'join'});assert.equal((await x.call(N,{op:'start',revision:1})).status,403);assert.equal(x.room.state,null);});
test('illegal decks and invalid cards are rejected without changing the room',async()=>{const x=await setup({start:false});const before=structuredClone(x.room);assert.equal((await x.call(S,{op:'deck',revision:0,deck:{characters:['coil'],commonCards:[]}})).status,400);assert.deepEqual(x.room,before);});
test('out-of-turn actions and malformed commands do not change authoritative state',async()=>{const x=await setup(),before=structuredClone(x.room);assert.equal((await x.call(N,{op:'command',revision:3,requestId:'out-of-turn-0001',command:{type:'end'}})).status,403);assert.equal((await x.call(S,{op:'command',revision:3,requestId:'bad-command-0001',command:{type:'cheat',energy:99}})).status,400);assert.deepEqual(x.room,before);});
test('authoritative engine rejects occupied or out-of-range moves',async()=>{const x=await setup(),before=structuredClone(x.room);const command={type:'basic',action:'step',actorId:'S:'+x.deck.characters[0],path:[{q:0,r:-4}]};assert.equal((await x.call(S,{op:'command',revision:3,requestId:'illegal-move-001',command})).status,400);assert.deepEqual(x.room,before);});
test('a duplicate move retry applies once even after the turn changes',async()=>{const x=await setup(),body={op:'command',revision:3,requestId:'retry-end-turn-01',command:{type:'end'}};const first=await x.call(S,body),again=await x.call(S,body);assert.equal(first.status,200);assert.equal(again.status,200);assert.equal(x.room.state.history.length,1);assert.equal(x.room.revision,4);assert.equal(again.data.state.activeTeam,'N');});
test('competing requests from two tabs cannot both consume a turn',async()=>{const x=await setup();const results=await Promise.all(['one','two'].map(id=>x.call(S,{op:'command',revision:3,requestId:'simultaneous-'+id+'-0001',command:{type:'end'}})));assert.equal(results.filter(r=>r.status===200).length,1);assert.equal(x.room.state.history.length,1);});
test('old revisions return a conflict rather than overwrite a newer board',async()=>{const x=await setup();await x.call(S,{op:'command',revision:3,requestId:'current-request-01',command:{type:'end'}});assert.equal((await x.call(N,{op:'command',revision:3,requestId:'stale-request-001',command:{type:'end'}})).status,409);assert.equal(x.room.revision,4);});
test('concession belongs to the requesting seat even when it is not their turn',async()=>{const x=await setup();const r=await x.call(N,{op:'command',revision:3,requestId:'concession-guest-1',command:{type:'concede'}});assert.equal(r.data.phase,'ended');assert.equal(r.data.state.winner,'S');assert.equal(r.data.state.resultReason,'concession');});
test('concession remains valid while a reconnecting browser is one board update behind',async()=>{const x=await setup();await x.call(S,{op:'command',revision:3,requestId:'advance-before-concede',command:{type:'end'}});const r=await x.call(N,{op:'command',revision:3,requestId:'stale-concession-01',command:{type:'concede'}});assert.equal(r.status,200);assert.equal(r.data.state.winner,'S');assert.equal(r.data.revision,5);});
for(const objective of ['assault','heist'])for(const stale of [false,true])for(const seat of ['S','N']){
 test(`friend ${objective} ${seat} concedes at ${stale?'stale':'current'} revision, dropped reply retries with exact replay`,async()=>{
  const x=await setup({objective}),initial=structuredClone(x.room.state);
  assert.equal(initial.activeTeam,'S');
  const end={op:'command',revision:x.room.revision,requestId:'advance-to-north-turn',command:{type:'end'}};
  assert.equal((await x.call(S,end)).status,200);
  assert.equal(x.room.state.activeTeam,'N');
  const token=seat==='S'?S:N;
  const body={op:'command',revision:stale?end.revision:x.room.revision,requestId:'concede-dropped-reply',command:{type:'concede'}};
  const post=()=>new Request(url,{method:'POST',headers:{...rulesHeaders(),Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...body,roomId:x.roomId})});
  // The write succeeded but the sender lost the response. Reconnect to a new handler.
  await x.handler(post());
  const saved=structuredClone(x.store.entries.get('rooms/'+x.roomId));
  const retry=await createRoomsHandler(x.store)(post());
  assert.equal(retry.status,200);
  assert.deepEqual(x.store.entries.get('rooms/'+x.roomId),saved);
  assert.equal(x.room.revision,end.revision+2);
  const state=x.room.state;
  assert.deepEqual(state.history,[end.command,{type:'concede',team:seat}]);
  const replay=state.history.reduce((s,command)=>E.apply(s,command),initial);
  assert.equal(replay.activeTeam,'N');
  for(const result of [state,(await retry.json()).state,(await x.call(seat==='S'?N:S)).data.state]){
   assert.equal(result.phase,'ended');
   assert.equal(result.winner,E.other(seat));
   assert.equal(result.resultReason,'concession');
   assert.equal(result.activeTeam,replay.activeTeam);
  }
  assert.deepEqual(state,JSON.parse(JSON.stringify(replay)));
 });
}
test('players only receive their own hand; deck order, RNG, tokens and opponent deck stay private',async()=>{const x=await setup();const r=(await x.call(S)).data;assert.equal(r.state.players.S.hand.length,5);assert.equal(r.state.players.N.hand.length,5);assert(r.state.players.N.hand.every(id=>id.includes('hidden')));assert.equal(r.players.N.deck,undefined);assert.deepEqual(r.state.history,[]);assert.notDeepEqual(r.state.rngByTeam,x.room.state.rngByTeam);const text=JSON.stringify(r);for(const id of [...x.room.state.players.N.hand,...x.room.state.players.N.drawPile,...x.room.state.players.S.drawPile])assert(!Object.hasOwn(r.state.cardInstances,id));assert(!text.includes(x.room.players.S.tokenHash));assert(!text.includes(S));});
test('redacted state supports reserve deployments and legal own previews',async()=>{const x=await setup();const s=(await x.call(S)).data.state,actions=E.legalActions(s,{mode:'deploy'});assert(actions.length>0);assert.doesNotThrow(()=>E.apply(s,actions[0],{record:false}));assert.equal(E.alive(s).length,2);});

test('online deployment charges the server-authored price once and cannot alter the life limit',async()=>{const x=await setup(),s=x.room.state,action=E.legalActions(s,{mode:'deploy'})[0],cost=E.deployCost(s,s.units[action.unitId]),energy=s.players.S.energy;const body={op:'command',revision:3,requestId:'deploy-retry-request-1',command:{...action,deployments:99,cost:0}};const first=await x.call(S,body),retry=await x.call(S,body);assert.equal(first.status,200);assert.equal(retry.status,200);assert.equal(x.room.state.players.S.energy,energy-cost);assert.equal(x.room.state.units[action.unitId].deployments,1);assert.equal(x.room.revision,4);assert.ok(first.data.state.units[action.unitId].position);E.invariants(x.room.state);});
test('reconnecting to a fresh service instance reads the same persisted game',async()=>{const x=await setup();await x.call(S,{op:'command',revision:3,requestId:'persist-request-01',command:{type:'end'}});const other=createRoomsHandler(x.store);const response=await other(new Request(url+'?room='+x.roomId,{headers:{...rulesHeaders(),Authorization:'Bearer '+N}}));const r=await response.json();assert.equal(r.state.activeTeam,'N');assert.equal(r.revision,4);});
test('room expiry, wrong rules version and cross-origin writes have clear failures',async()=>{let now=1000;const x=await setup({clock:()=>now});assert.equal((await x.call(S,{op:'command',revision:3,requestId:'cross-origin-0001',command:{type:'end'}},{Origin:'https://other.test'})).status,403);x.room.contentHash='old';assert.equal((await x.call(S)).status,409);x.room.contentHash=E.CONTENT_HASH;now+=8*24*60*60*1000;assert.equal((await x.call(S)).status,410);});
test('API health is public, while malformed tokens and oversized requests are rejected',async()=>{const x=await setup();const health=await x.handler(new Request(url+'?health=1'));assert.equal((await health.json()).contentHash,E.CONTENT_HASH);assert.equal((await x.call('bad')).status,401);const response=await x.handler(new Request(url,{method:'POST',headers:{...rulesHeaders(),Authorization:'Bearer '+S},body:'x'.repeat(33000)}));assert.equal(response.status,413);});


test('online Thaw uses the authoritative cold rules and rejects enemy targets',async()=>{
 const x=await setup(),id='S:'+x.deck.characters[0],enemy='N:'+x.deck.characters[0];
 for(const target of [id,enemy])Object.assign(x.room.state.units[target],{position:{...x.room.state.units[target].originalSlot},health:E.CH[x.room.state.units[target].characterId].maxHealth,deployments:1,chill:0,frozen:{untilOwnerTurn:x.room.state.players[target[0]].turnsStarted+1},warm:null});
 const energy=x.room.state.players.S.energy;
 assert.equal((await x.call(S,{op:'command',revision:3,requestId:'enemy-thaw-request',command:{type:'thaw',targetId:enemy}})).status,400);
 const r=await x.call(S,{op:'command',revision:3,requestId:'friendly-thaw-request',command:{type:'thaw',targetId:id}});
 assert.equal(r.status,200);assert.equal(r.data.state.players.S.energy,energy-1);assert.equal(E.frozen(r.data.state,r.data.state.units[id]),false);assert.ok(E.warmed(r.data.state,r.data.state.units[id]));
});
test('friend command rejects opposite-seat concession and injected history payload without mutation',async()=>{
 const x=await setup(),before=structuredClone(x.room);
 for(const [token,command,status] of [[S,{type:'concede',team:'N'},403],[N,{type:'concede',team:'S'},403],[S,{type:'end',ignored:'x'.repeat(16000)},400]]){
  const r=await x.call(token,{op:'command',revision:3,requestId:'malicious-friend-01',command});assert.equal(r.status,status);assert.deepEqual(x.room,before);
 }
 const done=await x.call(N,{op:'command',revision:3,requestId:'genuine-concession',command:{type:'concede',team:'N'}});
 assert.equal(done.status,200);assert.equal(done.data.state.winner,'S');
});
