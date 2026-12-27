import test from 'node:test';
import assert from 'node:assert/strict';

async function session(t,local,remote){
 const data=new Map([['relay.account.v1',JSON.stringify({username:'sailor'})],['relay.school.1:sailor',JSON.stringify(local)]]);
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
 }});
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;});
 const school=await import('../dist/training-save.js?test='+encodeURIComponent(t.name));
 const written=[];
 const client={name:'Sailor',signedIn:true,request:async body=>{
  if(body.training===undefined)return {status:200,data:{training:structuredClone(remote),version:written.length}};
  written.push(body);
  remote=structuredClone(body.training);
  return {status:200,data:{version:written.length}};
 }};
 await school.attach(client);
 return {school,written};
}

test('Opening a starter trial with no training history does not initialize a remote save',async t=>{
 const {written,school}=await session(t,{},{});
 await school.sync();
 assert.deepEqual(written,[]);
 assert.equal(school.enabled(),true);
});

test('Seeing the same guides in a different order does not churn the training version',async t=>{
 const remote={seen:['battle:1','screen:campaign'],runs:{},enabled:false,resetAt:0,preferenceAt:10};
 const {written,school}=await session(t,{...remote,seen:[...remote.seen].reverse()},remote);
 assert.deepEqual(written,[]);
 assert.equal(school.completed(1),true);
 assert.equal(school.enabled(),false);
});

test('New training progress uploads once and retains remote runs and preferences',async t=>{
 const run={at:20,data:{n:1,v:1,seed:12,events:[]}};
 const remote={seen:['battle:2'],runs:{1:run},enabled:false,resetAt:0,preferenceAt:10};
 const {written,school}=await session(t,{seen:['battle:3'],runs:{2:{at:21,data:null}}},remote);
 await school.sync();
 assert.equal(written.length,1);
 assert.equal(written[0].version,0);
 assert.deepEqual(new Set(written[0].training.seen),new Set(['battle:2','battle:3']));
 assert.deepEqual(written[0].training.runs,{1:run,2:{at:21,data:null}});
 assert.equal(written[0].training.enabled,false);
 assert.deepEqual(school.checkpoint(1),run.data);
});
