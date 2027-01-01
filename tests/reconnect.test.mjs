import test from 'node:test';
import assert from 'node:assert/strict';
import {FriendRoom} from '../dist/online.js';
import {RankedRoom} from '../dist/ranked-online.js';

const account={session:{username:'fixture',token:'mock'},read(){return this.session}};
const room=revision=>({id:'1234567890ABCDEF',phase:'playing',you:'S',revision,state:{activeTeam:'S'}});
const match=rev=>({status:'matched',room:room(rev)});
function open(t,Class,...steps){
 const events=[],calls=[],store=new Map();
 const mocks={location:{protocol:'https:'},document:{hidden:false},
 localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
 fetch:async(url,opts)=>{
  calls.push(JSON.parse(opts.body??'null'));
  const step=steps.shift();
  if(!step)throw Error('Unexpected request');
  return typeof step==='function'?step(opts):Response.json(step);
 }};
 for(const [k,value] of Object.entries(mocks)){
  const old=Object.getOwnPropertyDescriptor(globalThis,k);
  Object.defineProperty(globalThis,k,{configurable:true,value});
  t.after(()=>{if(old)Object.defineProperty(globalThis,k,old);else delete globalThis[k]});
 }
 const r=new Class({account,connection:s=>events.push(s)});
 t.after(()=>r.stop());
 return {r,calls,events};
}
const denied=status=>()=>Response.json({error:'room unavailable'},{status});
test('A Friend move survives an offline retry without browser randomUUID',async t=>{
 const {r,calls}=open(t,FriendRoom,room(3),denied(503),room(4));
 const original=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:crypto.getRandomValues.bind(crypto)}});
 t.after(()=>Object.defineProperty(globalThis,'crypto',original));
 await r.join(room(3).id,'test');
 await assert.rejects(r.command({type:'end'}),/retry/);
 await r.poll();
 assert.match(calls[1].requestId,/^[0-9a-f-]{36}$/);
 assert.deepEqual(calls[1],calls[2]);
 assert.equal(r.room.revision,4);
 assert.equal(r.saved().pending,null);
});
for(const status of [401,403,404,410])test('Friend terminal snapshot '+status+' leaves no false reconnect indicator',async t=>{
 const {r,events}=open(t,FriendRoom,room(3),denied(status));
 await r.join(room(3).id,'test');await r.poll();
 assert.equal(r.running,false);assert.equal(events.at(-1),'expired');
});
test('Friend temporary outage recovers and delayed read cannot overwrite a newer move',async t=>{
 const late=Promise.withResolvers();
 const {r,events}=open(t,FriendRoom,room(3),denied(503),()=>late.promise,room(4));
 await r.join(room(3).id,'test');await r.poll();assert.equal(events.at(-1),'reconnecting');
 const read=r.poll();await r.command({type:'end'});late.resolve(Response.json(room(3)));await read;
 assert.equal(r.room.revision,4);assert.equal(events.at(-1),'connected');
});
test('Ranked delayed poll failure after stop and resume cannot mark the new view offline',async t=>{
 const late=Promise.withResolvers();
 const {r}=open(t,RankedRoom,match(3),()=>late.promise,match(4));
 await r.resume();const poll=r.poll();r.stop();await r.resume();
 late.reject(TypeError('offline'));await poll;
 assert.equal(r.room.revision,4);assert.equal(r.connectionState,'connected');assert.equal(r.failures,0);
});
for(const stage of ['headers','body'])test('Ranked timeout awaiting '+stage+' keeps the request ID until acknowledged',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const {r,calls}=open(t,RankedRoom,match(3),({signal})=>{
  const stalled=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
  return stage==='headers'?stalled:{ok:true,status:200,json:()=>stalled};
 },match(4));
 await r.resume();const command=r.command({type:'end'});
 await new Promise(resolve=>setImmediate(resolve));t.mock.timers.tick(15000);
 const error=await command.catch(e=>e);
 assert.equal(r.savedOrder()?.requestId,calls[1].requestId);assert.match(error.message,/kept for retry/);
 await r.poll();assert.deepEqual(calls[2],calls[1]);assert.equal(r.savedOrder(),null);
});
