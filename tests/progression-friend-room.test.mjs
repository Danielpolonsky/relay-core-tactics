import {rulesHeaders} from '../dist/family/online-rules.js';
import test from 'node:test';import assert from 'node:assert/strict';import * as E from '../dist/engine.js';import content from '../dist/content.json' with {type:'json'};
import {compileCatalog} from '../dist/progression/catalog.js';import {STAGING_RULES} from '../dist/progression/tuning.js';import {newCollection} from '../dist/progression/collection.js';
import {createRoomsHandler} from '../server/rooms.mjs';import {createCollectionRoomService} from '../server/collection-match-policy.mjs';import {createAccountsHandler} from '../server/accounts.mjs';
E.configure(content);const S='a'.repeat(64),N='b'.repeat(64),V='https://staging.test/api/rooms',deck=E.completeDeck({characters:['patch','ram','zip','coil'],commonCards:['cmd_dash','cmd_guard']});
const row={id:'patch',kind:'crew',rarity:'common',faction:'robots',grows:[{path:'maxHealth',label:'Health',values:Array.from({length:15},(_,i)=>5+Math.floor(i/3))}],evolutions:[{id:'patch.1.a',level:3,name:'Wrench',summary:'Wrench relay',hook:'patch.fieldMedic'}]};
const C=compileCatalog({content,rows:[row],rules:STAGING_RULES,rarities:{patch:'common'},allowedHooks:new Set(['patch.fieldMedic'])});
function mem(){const entries=new Map();return {entries,async getWithMetadata(k){return entries.has(k)?structuredClone(entries.get(k)):null;},async set(k,data,opt={}){const old=entries.get(k);if(opt.onlyIfNew&&old||opt.onlyIfMatch!==undefined&&old?.etag!==opt.onlyIfMatch)return {modified:false};entries.set(k,{data:JSON.parse(data),etag:String(Number(old?.etag||0)+1)});return {modified:true};}};}
const call=async(fn,url,body,headers={})=>{const r=await fn(new Request(url,{method:'POST',body:JSON.stringify(body),headers:{...rulesHeaders(),...headers}}));return {status:r.status,...await r.json()};};
async function fixture(enable=true,random){const rooms=mem(),accounts=mem(),ah=createAccountsHandler(accounts),masks=new Map();const account=async(name,level)=>{const r=await call(ah,V.replace('rooms','accounts'),{op:'signup',username:name,password:'test-fixture-only'});assert.ok(r.token);const profile=newCollection(C,{starters:['patch']});profile.items.patch.level=level;if(level>=3)profile.items.patch.unlockedEvolutions=['patch.1.a'];masks.set(name,profile);return r.token;};
 const service=createCollectionRoomService({catalog:C,accountsHandler:ah,loadAccountCollection:id=>masks.get(id)}),rh=createRoomsHandler(rooms,{random,collectionService:enable?service:undefined});let id;
 return{account,rooms,masks,send:async(token,body,accountSession)=>{const reply=await call(rh,V,{...body,...id&&{roomId:id}},{authorization:'Bearer '+token,...accountSession&&{'x-relay-account-session':accountSession}});if(reply.id)id=reply.id;return reply;},create:{op:'create',contentHash:E.CONTENT_HASH,deck,mapId:'atrium',objective:'assault'}};}
test('real room: opted-in equalized format is disclosed, confirmed by joiner, locks identical stats, and does not reveal hidden hands or account credentials',async()=>{const f=await fixture();let h=await f.send(S,{...f.create,collectionFormat:'friend-equalized'});assert.equal(h.status,201);const declined=await f.send(N,{op:'join'});assert.equal(declined.status,409);assert.equal(declined.requiredCollectionFormat,'friend-equalized');
 assert.equal((await f.send(N,{op:'join',collectionFormat:'friend-equalized'})).status,200);assert.equal((await f.send(N,{op:'deck',revision:1,deck,selectedBranches:{patch:{'patch.1.a':'patch.1.a'}}})).status,200);
 h=await f.send(S,{op:'start',revision:2});assert.equal(h.status,200);assert.equal(h.state.collectionRules.kind,'friend-equalized');assert.equal(h.state.units['S:patch'].training.level,15);assert.deepEqual(h.state.units['S:patch'].training,h.state.units['N:patch'].training);assert.ok(h.state.players.N.hand.every(x=>x.includes('hidden-hand')));assert.ok(!JSON.stringify(h).includes('selectedBranches'));});
test('real room: two account-backed full-collection seats use independent server records, not submitted levels; accounts/secrets are not exposed in room',async()=>{const f=await fixture(),hs=await f.account('foxtest',12),ns=await f.account('birchtest',3);const p={collectionFormat:'friend-collection'};assert.equal((await f.send(S,{...f.create,...p,claimedLevel:15})).status,400);assert.equal((await f.send(S,{...f.create,...p},hs)).status,201);
 assert.equal((await f.send(N,{op:'join',...p,verifiedAccountId:'foxtest'})).status,400);await f.send(N,{op:'join',...p},ns);await f.send(N,{op:'deck',revision:1,deck});let h=await f.send(S,{op:'start',revision:2,progression:{level:15}});assert.equal(h.status,200);assert.equal(h.state.units['S:patch'].training.level,12);assert.equal(h.state.units['N:patch'].training.level,3);
 let txt=JSON.stringify(h);assert.ok(!txt.includes('verifiedAccountId')&&!txt.includes(hs)&&!txt.includes(ns));assert.ok(!JSON.stringify([...f.rooms.entries.values()]).includes(hs));f.masks.get('foxtest').items.patch.level=15;assert.equal(h.state.units['S:patch'].training.level,12);});
test('existing room service remains baseline by default; a private-room client cannot start ranked',async()=>{const f=await fixture(false);assert.equal((await f.send(S,{...f.create,collectionFormat:'friend-collection'})).status,400);let r=await f.send(S,f.create);assert.equal(r.status,201);assert.equal(r.progression,undefined);const k=await fixture();assert.equal((await k.send(S,{...k.create,collectionFormat:'ranked'})).status,400);});
test('equalized collection room uses the same bounded canonical command and authenticated concession rules',async()=>{
 const f=await fixture(),format={collectionFormat:'friend-equalized'};
 await f.send(S,{...f.create,...format});await f.send(N,{op:'join',...format});await f.send(N,{op:'deck',revision:1,deck});
 const h=await f.send(S,{op:'start',revision:2});assert.equal(h.status,200);
 const row=[...f.rooms.entries.values()][0],before=structuredClone(row),seat=row.data.state.activeTeam,token=seat==='S'?S:N,other=seat==='S'?'N':'S';
 const invalid=await f.send(token,{op:'command',revision:3,requestId:'forged-collection-concede',command:{type:'concede',team:other}});assert.equal(invalid.status,403);assert.deepEqual([...f.rooms.entries.values()][0],before);
 const cmd=E.legalActions(row.data.state,{mode:'deploy'})[0];assert.ok(cmd);
 const ok=await f.send(token,{op:'command',revision:3,requestId:'valid-collection-deploy',command:cmd});assert.equal(ok.status,200);assert.equal(ok.revision,4);assert.ok(ok.state.units[cmd.unitId].position);
});

// All-mode ultimate checks
import {edgeBotOrder} from '../server/edge-bot.mjs'
for(const collectionFormat of [undefined,'friend-equalized','friend-collection'])test('friend ultimates are authoritative across reconnect and duplicate delivery '+(collectionFormat||'fixed'),async()=>{
 const f=await fixture(true,n=>Buffer.alloc(n,5)),opts={collectionFormat}
 const full=collectionFormat==='friend-collection'
 const first=full?await f.account('southcrew',12):undefined,second=full?await f.account('northcrew',3):undefined
 await f.send(S,{...f.create,...opts},first);await f.send(N,{op:'join',...opts},second)
 await f.send(N,{op:'deck',revision:1,deck})
 const opened=await f.send(S,{op:'start',revision:2})
 assert.equal(opened.status,200)
 const snapshot=()=>[...f.rooms.entries.values()][0].data
 assert.ok(snapshot().state.ultimates)
 let count=0
 while(count<280&&snapshot().phase==='playing'){
  const {state,revision}=snapshot(),seat=state.activeTeam,token=seat==='S'?S:N,other=token===S?N:S
  const due=E.ultimateTargets(state)
  const command=due.length?{type:'ultimateSignal',targetId:due[0].id}:edgeBotOrder(state)
  const msg={op:'command',revision,requestId:'ultimate-test-order-'+count++,command}
  if(due.length){
   assert.equal((await f.send(other,msg)).status,403)
   assert.equal((await f.send(token,{...msg,command:{...command,charge:6}})).status,400)
   assert.equal(snapshot().revision,revision)
  }
  const r=await f.send(token,msg)
  assert.equal(r.status,200,JSON.stringify([command,r.error]))
  if(due.length){
   assert.equal((await f.send(token,msg)).revision,r.revision)
   const reconnect=await f.send(other,{op:'get'})
   assert.equal(reconnect.state.ultimates[seat].pending.id,command.targetId)
   assert.ok(reconnect.state.players[seat].hand.every(id=>id.includes(':hidden-hand:')))
   assert.deepEqual(reconnect.state.history,[])
   const repeat=await f.send(token,{...msg,revision:r.revision,requestId:'ultimate-repeat-0001'})
   assert.equal(repeat.status,400)
   assert.equal(snapshot().revision,r.revision)
   return
  }
 }
 assert.fail('No ultimate was earned')
})
