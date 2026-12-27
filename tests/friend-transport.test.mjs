import test from 'node:test';
import assert from 'node:assert/strict';
import {FriendRoom} from '../dist/online.js';

const key='relay.online.v1';
const snapshot=(revision=3)=>({id:'fixture',you:'S',revision,phase:'playing'});
function setup(t){
 const entries=new Map(),storage={
  getItem:k=>entries.get(k)??null,
  setItem:(k,v)=>entries.set(k,v),
  removeItem:k=>entries.delete(k)
 };
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
 t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage;});
 const save=s=>storage.setItem(key,JSON.stringify(s));
 save({roomId:'fixture',team:'S',token:'player-one',pending:null});
 function open(){
  const r=new FriendRoom();
  r.session=r.saved();r.room=snapshot();r.running=true;r.queue=()=>{};
  r.request=async()=>snapshot();
  return r;
 }
 return {save,storage,open};
}
test('A delayed friend snapshot cannot drop the other tab’s pending move',async t=>{
 const {open}=setup(t),a=open(),b=open();
 const late=Promise.withResolvers();b.request=()=>late.promise;
 const reading=b.resume();
 a.request=async()=>{throw Error('link down')};
 await assert.rejects(a.command({type:'end'}),/retry/i);
 const pending=a.saved().pending;
 late.resolve(snapshot());await reading;
 assert.deepEqual(b.saved().pending,pending);
 await assert.rejects(b.command({type:'end'}),/sync|pending|waiting/i);
 assert.deepEqual(a.saved().pending,pending);
 const resumed=open();
 resumed.request=async body=>{assert.deepEqual(body,pending);return snapshot(4)};
 await resumed.flush();assert.equal(resumed.saved().pending,null);
});
for(const status of [200,409])test('An older '+status+' response cannot clear the next order in the same seat',async t=>{
 const {open}=setup(t),a=open(),late=Promise.withResolvers();
 a.request=body=>body?late.promise:Promise.resolve(snapshot(4));
 const first=a.command({type:'cycle',cardId:'S:c1'});
 const b=open();b.request=async()=>snapshot(4);
 await b.flush();
 b.request=async()=>{throw Error('link down')};
 await assert.rejects(b.command({type:'end'}),/retry/i);
 const expected=b.saved().pending;
 assert.equal(expected.revision,4);
 if(status===200){late.resolve(snapshot(4));await first;}
 else{late.reject(Object.assign(Error('late conflict'),{status}));await assert.rejects(first,/late conflict/);}
 assert.deepEqual(b.saved().pending,expected);
 assert.equal(a.session.pending,null);
});
test('A stopped room cannot clear another room’s pending command or render its old result',async t=>{
 const {save,open}=setup(t),room=open(),late=Promise.withResolvers(),calls=[];
 room.request=()=>late.promise;room.changed=r=>calls.push(r);
 const old=room.command({type:'end'});
 room.stop();
 const next={roomId:'replacement',team:'N',token:'player-two',pending:{requestId:'new-order'}};
 save(next);room.session=structuredClone(next);
 late.resolve(snapshot(4));await old;
 assert.deepEqual(room.saved(),next);assert.deepEqual(room.session,next);
 assert.deepEqual(calls,[]);
});
test('A storage failure does not leave an invisible order for the next poll to send',async t=>{
 const {open,storage}=setup(t),room=open(),sent=[];
 room.request=async body=>{if(body)sent.push(body);return snapshot()};
 storage.setItem=()=>{throw new DOMException('full','QuotaExceededError')};
 await assert.rejects(room.command({type:'end'}));
 assert.equal(room.session.pending,null);
 assert.equal(room.saved().pending,null);
 await room.poll();assert.deepEqual(sent,[]);
});
test('A stale friend tab cannot submit into or erase a replacement room',async t=>{
 const {open,save}=setup(t),a=open(),sent=[];
 a.request=async body=>{if(body)sent.push(body);return snapshot(4)};
 const next={roomId:'replacement',team:'N',token:'player-two',pending:null};
 save(next);
 await a.poll();assert.deepEqual(a.saved(),next);
 await assert.rejects(a.command({type:'end'}));
 a.leave();assert.deepEqual(a.saved(),next);assert.deepEqual(sent,[]);
});
test('A failed replacement join or create preserves the prior seat and its offline order',async t=>{
 const {open}=setup(t),a=open(),b=open();
 a.request=async()=>{throw Error('offline')};
 await assert.rejects(a.command({type:'end'}));
 const before=a.saved();
 b.request=async()=>{throw Object.assign(Error('unavailable'),{status:404})};
 for(const replace of [()=>b.join('0000000000000000','Player'),()=>b.create({name:'Player'})]){
  await assert.rejects(replace(),/unavailable/);
  const saved=a.saved();
  assert.equal(saved.token,before.token);assert.equal(saved.roomId,before.roomId);
  assert.deepEqual(saved.pending,before.pending);
 }
 a.request=async()=>snapshot(4);await a.poll();
 assert.equal(a.room.revision,4);assert.equal(a.saved().pending,null);
});
test('A lost replacement join reply retains the same seat token for retry',async t=>{
 const {open}=setup(t),room=open(),id='0123456789ABCDEF';
 let token;
 room.request=async()=>{token=room.session.token;throw Error('offline')};
 await assert.rejects(room.join(id,'Player'),/offline/);
 const retry=open();
 retry.request=async()=>({...snapshot(),id,you:'N'});
 await retry.join(id,'Player');
 assert.deepEqual(retry.saved(),{roomId:id,team:'N',token,pending:null});
});
for(const status of [200,409])for(const failure of ['read','write'])test('Storage '+failure+' failure after '+status+' retries cleanup alone',async t=>{
 const {open,storage}=setup(t),a=open(),sent=[];
 const method=failure==='read'?'getItem':'setItem',original=storage[method];
 a.request=async body=>{
  if(body){
   sent.push(body);
   storage[method]=()=>{throw Error('denied')};
   if(status===409)throw Object.assign(Error('conflict'),{status});
  }
  return snapshot(4);
 };
 if(status===409)await assert.rejects(a.command({type:'concede'}),/conflict/);
 else await a.command({type:'end'});
 assert.equal(a.session.pending,null);assert.equal(a.room.revision,4);
 await a.poll();storage[method]=original;
 await a.poll();assert.equal(sent.length,1);assert.equal(a.saved().pending,null);
});
test('A stale tab cannot send a move already resolved elsewhere',async t=>{
 const {open}=setup(t),a=open();
 a.request=async()=>{throw Error('offline')};
 await assert.rejects(a.command({type:'end'}),/retry/);
 const b=open();b.request=async()=>snapshot(4);await b.flush();
 let sent=0;a.request=async body=>{if(body)sent++;return snapshot(4)};
 await a.poll();assert.equal(sent,0);assert.equal(a.room.revision,4);assert.equal(a.session.pending,null);
});
test('An uncertain concession needs a new confirmation, even across a reload',async t=>{
 const {open,save}=setup(t),a=open();
 let retained;
 a.request=async()=>{retained=a.saved();throw Error('offline')};
 await assert.rejects(a.command({type:'concede'}),/unconfirmed/);
 assert.equal(a.session.pending,null);
 save(retained);
 const b=open();let sent=0;
 b.request=async body=>{if(body)sent++;return snapshot(4)};
 await b.poll();assert.equal(sent,0);assert.equal(b.saved().pending,null);assert.equal(b.room.revision,4);
});
test('An obsolete join failure does not cancel the replacement room',async t=>{
 const {open}=setup(t),r=open(),late=Promise.withResolvers();
 r.request=()=>late.promise;
 const first=r.join('1234567890ABCDEF','Player');
 r.request=async()=>({...snapshot(),id:'0123456789ABCDEF',you:'N'});
 await r.join('0123456789ABCDEF','Player');
 late.reject(Object.assign(Error('obsolete'),{status:404}));
 await first;
 assert.equal(r.room.id,'0123456789ABCDEF');assert.equal(r.saved().roomId,r.room.id);
});
test('A damaged saved room does not block creating a new seat',async t=>{
 const {open,storage}=setup(t),r=open();
 storage.setItem(key,'{');
 await r.create({name:'Player'});
 assert.equal(r.saved().roomId,'fixture');
});
test('A queued claim cannot submit a tap from before a seat or board change',async t=>{
 const {open}=setup(t),descriptor=Object.getOwnPropertyDescriptor(globalThis,'window');
 t.after(()=>{if(descriptor)Object.defineProperty(globalThis,'window',descriptor);else delete globalThis.window;});
 for(const action of ['stop','update']){
  const wait=Promise.withResolvers(),r=open();
  Object.defineProperty(globalThis,'window',{configurable:true,value:{navigator:{locks:{request:(k,fn)=>wait.promise.then(fn)}}}});
  const sent=[];r.request=async body=>{sent.push(body);return snapshot(5)};
  const moving=r.command({type:'end'});
  if(action==='stop')r.stop();else r.accept(snapshot(4));
  wait.resolve();
  await assert.rejects(moving,/room changed/i);
  assert.deepEqual(sent,[]);assert.equal(r.saved().pending,null);
 }
});
