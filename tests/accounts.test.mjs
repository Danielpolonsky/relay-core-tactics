import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountsHandler,cleanDecks} from '../server/accounts.mjs';
import content from '../dist/content.json' with {type:'json'};
const url='http://game.test/.netlify/functions/relay-accounts';
function mockStore(){const entries=new Map();return {entries,async getWithMetadata(key){return entries.has(key)?structuredClone(entries.get(key)):null;},async set(key,value,opts={}){const old=entries.get(key);if(opts.onlyIfNew&&old||opts.onlyIfMatch!==undefined&&old?.etag!==opts.onlyIfMatch)return {modified:false};const etag=String(Number(old?.etag||0)+1);entries.set(key,{data:JSON.parse(value),etag});return {modified:true,etag};}};}
function setup(clock={t:1e12}){
 const store=mockStore();let n=0;const handler=createAccountsHandler(store,{now:()=>clock.t,random:size=>Buffer.alloc(size,++n)});
 async function call(body=null,token=null,headers={}){const r=await handler(new Request(url,{method:body?'POST':'GET',headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})}));return {status:r.status,data:await r.json()};}
 return {store,call,clock};
}
const deck=(i=11)=>({...structuredClone(content.assaultPresets[i]),id:'deck-'+i,updatedAt:5});
test('sign up, read profile, sign in again and sign out',async()=>{
 const {call,store}=setup();
 const up=await call({op:'signup',username:'Daniel_9',password:'correct horse',displayName:'Dan',decks:[deck()],activeDeck:{assault:'deck-11'}});
 assert.equal(up.status,201);assert.match(up.data.token,/^daniel_9\.[a-f0-9]{64}$/);assert.equal(up.data.profile.displayName,'Daniel_9');assert.equal(up.data.profile.decks.length,1);
 const stored=store.entries.get('users/daniel_9').data;assert.ok(!JSON.stringify(stored).includes('correct horse'),'password is never stored');assert.equal(stored.hash.length,128);
 const me=await call(null,up.data.token);assert.equal(me.status,200);assert.equal(me.data.username,'Daniel_9');assert.equal(me.data.activeDeck.assault,'deck-11');
 const login=await call({op:'login',username:'daniel_9',password:'correct horse'});assert.equal(login.status,200);assert.notEqual(login.data.token,up.data.token);
 assert.equal((await call({op:'logout'},login.data.token)).status,200);
 assert.equal((await call(null,login.data.token)).status,401,'signed-out session no longer works');
 assert.equal((await call(null,up.data.token)).status,200,'other device stays signed in');
});
test('logout acknowledges only a presented session and is idempotent after revocation or expiry',async()=>{
 const {call,clock}=setup();
 const {data:{token}}=await call({op:'signup',username:'fixture',password:'fixture-password'});
 const logout={op:'logout'},ack={status:200,data:{ok:true,loggedOut:true}};
 for(const missing of [null,'malformed']){
  const rejected=await call(logout,missing);
  assert.equal(rejected.status,401);
  assert.equal(rejected.data.loggedOut,undefined);
 }
 assert.equal((await call(null,token)).status,200);
 assert.deepEqual(await call(logout,token),ack);
 assert.equal((await call(null,token)).status,401);
 assert.deepEqual(await call(logout,token),ack);
 const login=await call({op:'login',username:'fixture',password:'fixture-password'});
 clock.t+=181*24*60*60*1000;
 assert.equal((await call(null,login.data.token)).status,401);
 assert.deepEqual(await call(logout,login.data.token),ack);
});
test('rejects bad usernames, short passwords, duplicates and wrong passwords',async()=>{
 const {call}=setup();
 assert.equal((await call({op:'signup',username:'a',password:'longenough'})).status,400);
 assert.equal((await call({op:'signup',username:'bad name!',password:'longenough'})).status,400);
 assert.equal((await call({op:'signup',username:'player',password:'short'})).status,400);
 assert.equal((await call({op:'signup',username:'player',password:'longenough'})).status,201);
 assert.equal((await call({op:'signup',username:'PLAYER',password:'longenough'})).status,409,'usernames are case-insensitive');
 const wrong=await call({op:'login',username:'player',password:'nope nope'});assert.equal(wrong.status,401);assert.equal(wrong.data.error,'Wrong username or password.');
 const missing=await call({op:'login',username:'nobody',password:'nope nope'});assert.equal(missing.status,401);assert.equal(missing.data.error,wrong.data.error,'unknown and wrong look the same');
 assert.equal((await call(null,'player.'+'0'.repeat(64))).status,401,'forged tokens fail');
 assert.equal((await call(null,'not-a-token')).status,401);
});
test('locks sign-in after repeated wrong passwords, then recovers',async()=>{
 const {call,clock}=setup();await call({op:'signup',username:'lockme',password:'right password'});
 for(let i=0;i<8;i++)assert.equal((await call({op:'login',username:'lockme',password:'wrong password'})).status,401);
 assert.equal((await call({op:'login',username:'lockme',password:'right password'})).status,429,'locked even with the right password');
 clock.t+=16*60*1000;assert.equal((await call({op:'login',username:'lockme',password:'right password'})).status,200);
});
test('limits new accounts per network per hour',async()=>{
 const {call}=setup(),ip={'x-nf-client-connection-ip':'203.0.113.9'};
 for(let i=0;i<8;i++)assert.equal((await call({op:'signup',username:'user'+i,password:'longenough'},null,ip)).status,201);
 assert.equal((await call({op:'signup',username:'user9',password:'longenough'},null,ip)).status,429);
 assert.equal((await call({op:'signup',username:'user9',password:'longenough'},null,{'x-nf-client-connection-ip':'198.51.100.1'})).status,201);
});
test('saves decks with revisions and reports conflicts',async()=>{
 const {call}=setup();const {data:{token,profile}}=await call({op:'signup',username:'decker',password:'longenough'});
 const saved=await call({op:'save',revision:profile.revision,decks:[deck(11),deck(12)],activeDeck:{assault:'deck-12'},displayName:'<b>Deck</b> Master'},token);
 assert.equal(saved.status,200);assert.equal(saved.data.profile.decks.length,2);assert.equal(saved.data.profile.displayName,'decker');
 const stale=await call({op:'save',revision:profile.revision,decks:[]},token);assert.equal(stale.status,409);assert.equal(stale.data.profile.decks.length,2,'conflict returns the newer profile');
 const forced=await call({op:'save',revision:profile.revision,force:true,decks:[deck(13)]},token);assert.equal(forced.status,200);assert.deepEqual(forced.data.profile.decks.map(d=>d.id),['deck-13']);
});
test('only legal decks are stored and foreign origins are refused',async()=>{
 const bad={...deck(),id:'broken',commonCards:['cmd_dash']},foreign={...deck(5),id:'mixed',characters:[...deck(5).characters.slice(0,3),deck(11).characters[0]]};
 assert.deepEqual(cleanDecks([deck(),bad,foreign,{id:'x'},deck()]).map(d=>d.id),['deck-11'],'invalid, incomplete and duplicate decks dropped');
 assert.equal(cleanDecks([{...content.presets[0],id:'heist-1'}]).length,1,'three-unit Heist decks are kept');
 const {call}=setup();assert.equal((await call({op:'signup',username:'origin',password:'longenough'},null,{origin:'https://evil.example'})).status,403);
 assert.equal((await call({op:'signup',username:'x'.repeat(5),password:'y'.repeat(9),decks:Array.from({length:41},(_,i)=>({...deck(),id:'d'+i}))})).status,400);
});
test('recovery key requires signed-in owner and current password, hashed and returned only once',async()=>{
 const {call,store}=setup(),up=await call({op:'signup',username:'keeper',password:'keeper password',decks:[deck()]});
 assert.equal(up.data.profile.recoveryEnabled,false);
 assert.equal((await call({op:'generateRecovery',password:'keeper password'})).status,401);
 assert.equal((await call({op:'generateRecovery',password:'wrong password'},up.data.token)).status,403);
 const r=await call({op:'generateRecovery',password:'keeper password'},up.data.token);
 assert.equal(r.status,200);assert.match(r.data.recoveryKey,/^[0-9a-f]{8}(?:-[0-9a-f]{8}){7}$/);
 const stored=store.entries.get('users/keeper').data;
 assert.ok(!JSON.stringify(stored).includes(r.data.recoveryKey.replaceAll('-','')));
 assert.equal(stored.recovery.hash.length,64);assert.equal(r.data.profile.recoveryEnabled,true);
 const me=await call(null,up.data.token);assert.equal(me.data.recoveryEnabled,true);assert.ok(!('recoveryKey' in me.data));assert.ok(!('recovery' in me.data));
});
test('reset consumes current key atomically, revokes old sessions, preserves account and rejects replay/wrong owner',async()=>{
 const {call,store}=setup(),p=await call({op:'signup',username:'keeper',password:'keeper password',decks:[deck()],displayName:'Keeper'});
 const other=await call({op:'signup',username:'other',password:'other password'});
 const second=await call({op:'login',username:'keeper',password:'keeper password'});
 const k1=await call({op:'generateRecovery',password:'keeper password'},p.data.token),k2=await call({op:'generateRecovery',password:'keeper password'},p.data.token);
 assert.notEqual(k1.data.recoveryKey,k2.data.recoveryKey);
 const reset=(username,recoveryKey,password='new keeper password')=>call({op:'recoverPassword',username,recoveryKey,password});
 assert.equal((await reset('keeper',k1.data.recoveryKey)).status,401);
 assert.equal((await reset('other',k2.data.recoveryKey)).status,401);
 const attempts=await Promise.all([reset('keeper',k2.data.recoveryKey),reset('keeper',k2.data.recoveryKey)]);
 assert.equal(attempts.filter(x=>x.status===200).length,1);const result=attempts.find(x=>x.status===200);
 assert.equal(result.data.profile.displayName,'keeper');assert.equal(result.data.profile.decks.length,1);
 assert.equal(result.data.profile.recoveryEnabled,false);assert.ok(!store.entries.get('users/keeper').data.recovery);
 assert.equal((await call(null,p.data.token)).status,401);assert.equal((await call(null,second.data.token)).status,401);
 assert.equal((await call(null,other.data.token)).status,200);
 assert.equal((await call(null,result.data.token)).status,200);
 assert.equal((await reset('keeper',k2.data.recoveryKey)).status,401);
 assert.equal((await call({op:'login',username:'keeper',password:'keeper password'})).status,401);
 assert.equal((await call({op:'login',username:'keeper',password:'new keeper password'})).status,200);
});
test('recovery reset attempts are network-rate-limited with identical missing and wrong-key messages',async()=>{
 const {call}=setup(),headers={'x-nf-client-connection-ip':'192.0.2.44'};
 await call({op:'signup',username:'known',password:'known password'});
 const reset=(username)=>call({op:'recoverPassword',username,recoveryKey:'0'.repeat(64),password:'replacement password'},null,headers);
 const a=await reset('known'),b=await reset('missing');assert.equal(a.status,401);assert.equal(b.status,401);assert.equal(a.data.error,b.data.error);
 for(let i=0;i<6;i++)assert.equal((await reset('known')).status,401);
 assert.equal((await reset('known')).status,429);
});
test('legacy account aliases never change the canonical stored public username',async()=>{
 const {call,store}=setup(),up=await call({op:'signup',username:'MyLegacy',password:'legacy password',decks:[deck()]});
 const old=store.entries.get('users/mylegacy');old.data.displayName='Old Alias';store.entries.set('users/mylegacy',old);
 const existing=await call(null,up.data.token);assert.equal(existing.data.username,'MyLegacy');assert.equal(existing.data.displayName,'MyLegacy');assert.equal(existing.data.decks.length,1);
 const login=await call({op:'login',username:'MYLEGACY',password:'legacy password'});assert.equal(login.status,200);assert.equal(login.data.profile.displayName,'MyLegacy');assert.equal(login.data.profile.decks.length,1);
});
test('Google-only account does not permit password auth or recovery configuration',async()=>{
 const {call,store}=setup(),up=await call({op:'signup',username:'GoogleGuy',password:'placeholder fixture'});
 const e=store.entries.get('users/googleguy');delete e.data.hash;delete e.data.salt;e.data.googleSubjectHash='ab'.repeat(32);store.entries.set('users/googleguy',e);
 const existing=await call(null,up.data.token);assert.equal(existing.data.googleOnly,true);assert(!JSON.stringify(existing.data).includes('ab'.repeat(32)));
 assert.equal((await call({op:'login',username:'GoogleGuy',password:'placeholder fixture'})).status,401);
 assert.equal((await call({op:'generateRecovery',password:'placeholder fixture'},up.data.token)).status,403);
 assert.equal((await call({op:'recoverPassword',username:'GoogleGuy',password:'replacement',recoveryKey:'00'.repeat(32)})).status,401);
});
test('training sync is private, versioned separately and never changes decks or progress',async()=>{
 const {call}=setup()
 const a=await call({op:'signup',username:'Training_A',password:'only for QA',decks:[deck()],activeDeck:{assault:'deck-11'}})
 const b=await call({op:'signup',username:'Training_B',password:'also only QA',decks:[],activeDeck:{}})
 const op='training',token=a.data.token
 const training={seen:['battle:1','screen:home'],enabled:true,resetAt:0,preferenceAt:0,runs:{2:{at:123,data:{n:2,v:1,seed:7,events:[{type:'inspect',id:'S:zip'}]}}}}
 assert.equal((await call({op})).status,401)
 assert.deepEqual((await call({op},token)).data,{training:{},version:0})
 assert.equal((await call({op,version:0,training},token)).status,200)
 assert.equal((await call({op,version:0,training},token)).status,409)
 assert.equal((await call({op,version:1,training:{...training,runs:{0:{}}}},token)).status,400)
 assert.deepEqual((await call({op},token)).data,{training,version:1})
 assert.deepEqual((await call({op},b.data.token)).data,{training:{},version:0})
 assert.deepEqual((await call(null,token)).data,a.data.profile)
 const relogin=await call({op:'login',username:'Training_A',password:'only for QA'})
 assert.deepEqual((await call({op},relogin.data.token)).data.training,training)
 // New clients must keep completed attempts and view changes through a relogin.
 const attempts={...training,runs:{1:{at:120,round:1,data:null},2:{...training.runs[2],round:2,viewAt:127}}}
 for(const field of [{round:-1},{round:1.2},{round:'2'},{viewAt:null},{viewAt:2**54}]){
  const invalid={...attempts,runs:{2:{...attempts.runs[2],...field}}}
  assert.equal((await call({op,version:1,training:invalid},token)).status,400)
 }
 assert.equal((await call({op,version:1,training:attempts},token)).status,200)
 assert.equal((await call({op,version:1,training},relogin.data.token)).status,409)
 assert.deepEqual((await call({op},relogin.data.token)).data,{training:attempts,version:2})
 assert.deepEqual((await call({op},b.data.token)).data,{training:{},version:0})
})

test('sign out racing a save revokes just that session and keeps the accepted edit',async()=>{
 const {call,store}=setup();
 const credentials={username:'two_tabs',password:'fixture-password'};
 const {data:{token}}=await call({op:'signup',...credentials});
 const other=(await call({op:'login',...credentials})).data.token;
 const set=store.set.bind(store);
 let race=true;
 store.set=async(...args)=>{
  if(race){
   race=false;
   assert.equal((await call({op:'save',revision:1,decks:[deck()]},other)).status,200);
  }
  return set(...args);
 };
 assert.equal((await call({op:'logout'},token)).status,200);
 assert.equal((await call(null,token)).status,401);
 const fresh=await call(null,other);
 assert.equal(fresh.data.revision,2);
 assert.equal(fresh.data.decks[0].id,deck().id);
});

test('stale saves require explicit boolean confirmation to replace newer decks',async()=>{
 const {call}=setup();
 const {data:{token}}=await call({op:'signup',username:'old_device',password:'fixture-password'});
 assert.equal((await call({op:'save',revision:1,decks:[deck()]},token)).status,200);
 const stale={op:'save',revision:1,decks:[],force:'false'};
 assert.equal((await call(stale,token)).status,409);
 assert.equal((await call(null,token)).data.decks.length,1);
 assert.equal((await call({...stale,force:true},token)).status,200);
});

test('accounts keep graduation and every checkpoint version across legacy tip resets',async()=>{
 const {call}=setup()
 const {data:{token}}=await call({op:'signup',username:'Short_Training',password:'only for QA',decks:[],activeDeck:{}})
 const op='training'
 const old={at:10,data:{v:1,n:1,seed:12,events:[{type:'next'}]}}
 const current={at:20,round:1,data:{v:2,n:2,seed:12,events:[{type:'deploy'}]}}
 const firstAttempt={at:30,data:{v:3,n:3,seed:13,events:[]}}
 const runs={1:old,2:current,3:firstAttempt}
 const training={runs,seen:['training:ready','screen:campaign'],resetAt:0,preferenceAt:0,enabled:true}
 for(const v of [0,5,'2']){
  const invalid={...training,runs:{2:{...current,data:{...current.data,v}}}}
  assert.equal((await call({op,version:0,training:invalid},token)).status,400)
 }
 assert.equal((await call({op,version:0,training},token)).status,200)
 assert.deepEqual((await call({op},token)).data,{training,version:1})
 // A different script cannot inherit an attempt even with matching opening orders.
 // The older client also omitted a v2 checkpoint with no round counter.
 const stale={at:40,data:{...current.data,v:1,events:[...current.data.events,{type:'next'}]}}
 const reset={...training,runs:{1:old,2:stale},seen:[],resetAt:40,preferenceAt:40}
 assert.equal((await call({op,version:1,training:reset},token)).status,200)
 assert.deepEqual((await call({op},token)).data,{training:{...reset,runs,seen:['training:ready']},version:2})
})

test('accounts keep a checkpoint from each of the three opening battles',async()=>{
 const {call}=setup()
 const {data:{token}}=await call({op:'signup',username:'Opening_Battles',password:'only for QA',decks:[],activeDeck:{}})
 const runs=Object.fromEntries([1,2,3].map(n=>[n,{at:10*n,round:0,data:{v:4,n,seed:12,events:[{type:'end'}]}}]))
 const training={runs,seen:['battle:1'],resetAt:0,preferenceAt:0,enabled:true}
 assert.equal((await call({op:'training',version:0,training},token)).status,200)
 assert.deepEqual((await call({op:'training'},token)).data,{training,version:1})
})

test('legacy training clients can extend a restarted lesson without resurrecting a cleared attempt',async()=>{
 const {call}=setup()
 const a=await call({op:'signup',username:'Mixed_Training',password:'only for QA',decks:[],activeDeck:{}})
 const op='training',token=a.data.token
 const read=async()=> (await call({op},token)).data
 const save=async(run,seen=[],version=null)=>{
  const r=await call({op,version:version??(await read()).version,training:{seen,runs:{1:run},enabled:true,resetAt:0,preferenceAt:0}},token)
  assert.equal(r.status,200)
  return read()
 }
 // First Strike, seed 21, through Zip's step and jab.
 const events=[{"type":"next","id":"S:volt"},{"type":"next","id":"S:volt"},{"type":"inspect","id":"S:zip"},{"type":"next","id":"S:volt"},{"type":"next","id":"S:volt"},{"type":"next","id":"S:volt"},{"type":"next","id":"S:volt"},{"type":"basic","action":"step","actorId":"S:zip","path":[{"q":1,"r":-2},{"q":2,"r":-3}]},{"type":"next","id":"S:volt"},{"type":"basic","action":"jab","actorId":"S:zip","targetId":"N:matriarch"}]
 const checkpoint=(count,seed=21)=>({n:1,v:1,seed,events:events.slice(0,count)})
 const start={round:1,at:20,data:checkpoint(8)}
 const restarted=await save(start)
 // Make each competing line longer than the saved prefix so the length
 // check alone cannot accidentally make the seed or history checks pass.
 // Both paths are legal. One lands Zip on (1,-3) instead of (2,-3).
 const divergent=structuredClone(checkpoint(10))
 divergent.events[7].path[1].q=1
 for(const run of [
  {at:31,data:checkpoint(10,22)},
  {at:32,data:divergent},
  {at:33,round:0,data:checkpoint(10)},
  {at:20,data:checkpoint(10)},
  {at:19,data:checkpoint(10)}
 ]){
  assert.deepEqual(await save(run),restarted,'only a later legacy continuation may inherit the current attempt')
 }
 const continued=await save({at:30,data:checkpoint(10)})
 assert.deepEqual(continued.training.runs[1],{round:1,at:30,data:checkpoint(10)})
 for(const data of [checkpoint(8),checkpoint(10),null]){
  const rejected=await save({at:40,data})
  assert.deepEqual(rejected,continued,'an obsolete device must not roll back progress or churn revisions')
 }
 // A first win can belong to another device's pre-restart lesson.
 // Keep its credit, but require an advanced round to clear this progress.
 const ambiguous=await save({at:50,data:null},['battle:1'])
 assert.deepEqual(ambiguous.training.seen,['battle:1'])
 assert.deepEqual(ambiguous.training.runs,continued.training.runs)
 assert.deepEqual(await save({at:55,round:1,data:null},['battle:1']),ambiguous)
 assert.deepEqual(await save({at:60,data:null},['battle:1']),ambiguous)
 const win=await save({at:65,round:2,data:null},['battle:1'])
 assert.deepEqual(win.training.runs[1],{round:2,at:65,data:null})
 const stale=await save({at:1000,data:checkpoint(10)})
 assert.deepEqual(stale,win,'later offline orders cannot undo a completed attempt')
 const replay=await save({round:2,at:66,data:checkpoint(1,22)},['battle:1'])
 assert.equal(replay.training.runs[1].data.seed,22,'a new client can still deliberately replay the battle')
 assert.deepEqual(await save({round:1,at:2000,data:checkpoint(10,22)}),replay,'explicitly obsolete attempts cannot override a replay')
 assert.deepEqual(await save({at:2001,data:null},['battle:1']),replay,'a previous completion is not proof of a new win')
 assert.equal((await call({op,version:win.version,training:win.training},token)).status,409)
})
