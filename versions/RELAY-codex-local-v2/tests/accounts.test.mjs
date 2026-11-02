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
 assert.equal(up.status,201);assert.match(up.data.token,/^daniel_9\.[a-f0-9]{64}$/);assert.equal(up.data.profile.displayName,'Dan');assert.equal(up.data.profile.decks.length,1);
 const stored=store.entries.get('users/daniel_9').data;assert.ok(!JSON.stringify(stored).includes('correct horse'),'password is never stored');assert.equal(stored.hash.length,128);
 const me=await call(null,up.data.token);assert.equal(me.status,200);assert.equal(me.data.username,'Daniel_9');assert.equal(me.data.activeDeck.assault,'deck-11');
 const login=await call({op:'login',username:'daniel_9',password:'correct horse'});assert.equal(login.status,200);assert.notEqual(login.data.token,up.data.token);
 assert.equal((await call({op:'logout'},login.data.token)).status,200);
 assert.equal((await call(null,login.data.token)).status,401,'signed-out session no longer works');
 assert.equal((await call(null,up.data.token)).status,200,'other device stays signed in');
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
 assert.equal(saved.status,200);assert.equal(saved.data.profile.decks.length,2);assert.equal(saved.data.profile.displayName,'bDeck/b Master');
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
