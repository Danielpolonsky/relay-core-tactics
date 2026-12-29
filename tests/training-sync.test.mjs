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

test('Only the readiness marker or a win from battle two onward grants graduation',async t=>{
 const {school}=await session(t,{seen:['battle:1','skip:2','skip:invitation']},{});
 assert.equal(school.graduated(),false);
 for(const key of ['battle:2','battle:3','battle:4','training:ready']){
  localStorage.setItem('relay.school.1:sailor',JSON.stringify({seen:[key]}));
  assert.equal(school.graduated(),true,key);
 }
});

test('Graduation and the playable v2 checkpoint retry in one write without awarding a win',async t=>{
 const before={v:2,n:2,seed:12,events:[{type:'deploy'},{type:'end'}]};
 const after={...before,events:[...before.events,{type:'play'}]};
 const remote={seen:['battle:1','screen:campaign'],runs:{2:{at:20,data:before}}};
 const {school,written}=await session(t,{},remote);
 const write=localStorage.setItem,attempts=[];
 localStorage.setItem=(key,value)=>{
  attempts.push(JSON.parse(value));
  if(attempts.length===1)throw new Error('full');
  write(key,value);
 };
 const save=()=>school.saveRun(2,after,school.baseOf(before),false,true);
 assert.equal(save(),false);
 assert.deepEqual(school.checkpoint(2),before);
 assert.equal(school.graduated(),false);
 assert.equal(save(),true);
 assert.equal(save(),true);
 assert.equal(attempts.length,2);
 for(const attempt of attempts){
  assert.deepEqual(attempt.runs[2].data,after);
  assert.deepEqual(attempt.seen,['battle:1','screen:campaign','training:ready']);
 }
 school.setTips(true,true);
 assert.equal(school.graduated(),true);
 assert.equal(school.completed(2),false);
 await school.sync();
 await school.sync();
 assert.equal(written.length,1);
 assert.deepEqual(written[0].training.seen,['battle:1','training:ready']);
 assert.deepEqual(written[0].training.runs[2].data,after);
});

test('Stale saves cannot graduate, but an identical checkpoint can acquire graduation without changing its timestamp',async t=>{
 const data={v:2,n:2,seed:12,events:[{type:'deploy'}]};
 const run={at:20,data};
 const {school}=await session(t,{runs:{2:run}},{});
 const stale={...data,v:1};
 assert.equal(school.saveRun(2,stale,school.baseOf(stale),false,true),null);
 assert.equal(school.saveRun(2,null,school.baseOf(stale),false,true),null);
 assert.equal(school.graduated(),false);
 assert.equal(school.saveRun(2,data,school.baseOf(data),false,true),true);
 assert.equal(school.graduated(),true);
 assert.deepEqual(JSON.parse(localStorage.getItem('relay.school.1:sailor')).runs[2],run);
});

test('Tip resets on either device retain graduation and never extend a v2 run from a v1 prefix',async t=>{
 const v2={v:2,n:2,seed:12,events:[]};
 const v1={...v2,v:1,events:[{type:'next'}]};
 const legacy={at:10,data:{...v1,n:1}};
 const older={seen:['training:ready','screen:campaign'],runs:{1:legacy,2:{at:10,data:v1}}};
 const reset={seen:['battle:1'],resetAt:30,runs:{2:{at:20,data:v2}}};
 for(const [local,remote] of [[older,reset],[reset,older]]){
  const {school,written}=await session(t,local,remote);
  assert.equal(school.graduated(),true);
  assert.deepEqual(new Set(school.seen()),new Set(['battle:1','training:ready']));
  assert.deepEqual(school.checkpoint(1),legacy.data);
  assert.deepEqual(school.checkpoint(2),v2);
  assert.deepEqual(written[0].training.runs,{1:legacy,2:reset.runs[2]});
 }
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

test('A stale tab cannot restore old orders and a view change keeps the order timestamp',async t=>{
 const old={v:1,n:1,seed:12,events:[{type:'next'}],handView:'crew',threat:false};
 const newer={...old,events:[{type:'next'},{type:'end'}]};
 const run={at:20,data:newer};
 const {school}=await session(t,{runs:{1:run}},{});
 const base=school.progress(old);
 school.saveRun(1,old,base);
 school.saveRun(1,{...old,handView:'actions'},base);
 assert.deepEqual(school.checkpoint(1),newer);
 school.saveRun(1,{...newer,handView:'actions'},school.progress(newer));
 const saved=JSON.parse(localStorage.getItem('relay.school.1:sailor')).runs[1];
 assert.equal(saved.at,20);
 assert.equal(saved.data.handView,'actions');
 school.saveRun(1,null);
 school.saveRun(1,old,base);
 assert.equal(school.checkpoint(1),null);
});

test('A later view choice merges only when both saves hold the same orders',async t=>{
 const data={v:1,n:1,seed:12,events:[],handView:'crew',threat:false},view={...data,handView:'actions'};
 const local={runs:{1:{at:20,data:view,viewAt:30},2:{at:20,data:{...view,n:2},viewAt:90}}};
 const played={...data,n:2,events:[{type:'end'}]};
 const {school}=await session(t,local,{seen:[],runs:{1:{at:20,data},2:{at:40,data:played}},enabled:true,resetAt:0,preferenceAt:0});
 assert.equal(school.checkpoint(1).handView,'actions');
 assert.deepEqual(school.checkpoint(2),played);
});

test('An identical order acknowledges the new base, including when only the hand differs',async t=>{
 const old={v:1,n:1,seed:12,events:[],handView:'crew'};
 const next={...old,events:[{type:'next'}]};
 const {school}=await session(t,{runs:{1:{at:20,data:next}}},{});
 const base=school.progress(old);
 assert.equal(school.saveRun(1,next,base),true);
 assert.equal(school.saveRun(1,{...next,handView:'actions'},base),true);
 assert.equal(JSON.parse(localStorage.getItem('relay.school.1:sailor')).runs[1].at,20);
});

test('A stale order and an old result cannot replace another checkpoint or revive a win',async t=>{
 const old={v:1,n:1,seed:12,events:[]};
 const newer={...old,events:[{type:'next'},{type:'next'}]};
 const {school}=await session(t,{runs:{1:{at:20,data:newer}}},{});
 const base=school.progress(old);
 const move={...old,events:[{type:'next'}]};
 assert.equal(school.saveRun(1,move,base),null);
 assert.equal(school.saveRun(1,null,base,true),null);
 assert.deepEqual(school.checkpoint(1),newer);
 assert.equal(school.completed(1),false);
 assert.equal(school.saveRun(1,null,school.progress(newer),true),true);
 assert.equal(school.saveRun(1,move,base),null);
 assert.equal(school.checkpoint(1),null);
 assert.equal(school.saveRun(1,old,null),true);
 assert.deepEqual(school.checkpoint(1),old);
 assert.equal(school.completed(1),true);
});

test('A refused win keeps the playable checkpoint and retries both fields in one write',async t=>{
 const run={v:1,n:1,seed:12,events:[{type:'next'}]};
 const {school}=await session(t,{seen:['battle:2'],runs:{1:{at:20,data:run}}},{});
 const write=localStorage.setItem,attempts=[];
 localStorage.setItem=(key,value)=>{
  attempts.push(JSON.parse(value));
  if(attempts.length===1)throw new Error('full');
  write(key,value);
 };
 const base=school.progress(run);
 assert.equal(school.saveRun(1,null,base,true),false);
 assert.deepEqual(school.checkpoint(1),run);
 assert.equal(school.completed(1),false);
 assert.equal(school.saveRun(1,null,base,true),true);
 assert.equal(school.saveRun(1,null,base,true),true);
 assert.equal(attempts.length,2);
 for(const attempt of attempts){
  assert.equal(attempt.runs[1].data,null);
  assert.deepEqual(attempt.seen,['battle:2','battle:1']);
 }
});

test('Storage read failure cannot erase unrelated progress or acknowledge a write',async t=>{
 const run={v:1,n:1,seed:12,events:[]};
 const {school}=await session(t,{seen:['battle:2'],runs:{1:{at:20,data:run}}},{});
 const read=localStorage.getItem;
 localStorage.getItem=key=>{if(key.startsWith('relay.school.'))throw new Error('blocked');return read(key);};
 assert.equal(school.saveRun(1,run,school.progress(run)),false);
 school.mark('tip:test');
 await school.sync();
 localStorage.getItem=read;
 assert.deepEqual(school.checkpoint(1),run);
 assert.deepEqual(school.seen(),['battle:2']);
});

test('Offline orders lose to a clear, while a deliberate replay survives the next merge',async t=>{
 const data={v:1,n:1,seed:12,events:[{type:'next'}]};
 const {school,written}=await session(t,{runs:{1:{at:100,data}}},{seen:['battle:1'],runs:{1:{at:20,data:null,round:1}}});
 assert.equal(school.checkpoint(1),null);
 assert.equal(written.length,0);
 assert.equal(school.saveRun(1,{...data,events:[]},null),true);
 await school.sync();
 assert.equal(written.length,1);
 assert.deepEqual(written[0].training.runs[1].data.events,[]);
 assert.equal(school.completed(1),true);
});

test('A later timestamp cannot shorten a matching sequence, but Restart can',async t=>{
 const short={v:1,n:1,seed:12,events:[{type:'next'}]};
 const long={...short,events:[...short.events,{type:'end'}]};
 const {school,written}=await session(t,{runs:{1:{at:100,data:short}}},{runs:{1:{at:20,data:long}}});
 assert.deepEqual(school.checkpoint(1),long);
 assert.equal(written.length,0);
 const restart={...short,events:[]};
 assert.equal(school.saveRun(1,restart,school.progress(long)),true);
 await school.sync();
 assert.deepEqual(written[0].training.runs[1].data,restart);
});

test('Undo survives sync with the previous longer order list on another device',async t=>{
 const before={v:1,n:4,seed:21,events:[{type:'next'},{type:'deploy',unitId:'S:zip',hex:{q:-1,r:3}}]};
 const shorter={...before,events:before.events.slice(0,1)};
 const remote={runs:{4:{at:200,data:before}}};
 const {school,written}=await session(t,remote,remote);
 assert.equal(school.saveRun(4,shorter,school.progress(before)),true);
 await school.sync();
 assert.equal(written.length,1);
 assert.deepEqual(school.checkpoint(4),shorter);
 assert.equal(written[0].training.runs[4].round,1);
});

for(const offlineWin of [false,true])test('Win and concurrent Restart both survive when '+(offlineWin?'win':'restart')+' syncs last',async t=>{
 const progress={n:1,v:1,seed:22,events:[{type:'next'}]}
 const win={seen:['battle:1'],runs:{1:{at:200,round:1,data:null}}}
 const restart={runs:{1:{at:100,round:1,data:progress}}}
 const {school,written}=await session(t,offlineWin?win:restart,offlineWin?restart:win)
 assert.equal(school.completed(1),true)
 assert.deepEqual(school.checkpoint(1),progress)
 await school.sync()
 assert.equal(written.length,1)
 assert.deepEqual(written[0].training.runs,restart.runs)
 // Finishing this attempt still clears the saved orders, even on a replay.
 assert.equal(school.saveRun(1,null,school.baseOf(progress),true),true)
 await school.sync()
 await school.sync()
 assert.equal(written.length,2)
 assert.equal(written[1].training.runs[1].round,2)
 assert.equal(school.checkpoint(1),null)
 assert.equal(school.completed(1),true)
})

test('a second signup cannot import guest wins or graduation, and sign-out preserves guest training',async t=>{
 const guest='relay.school.1:guest:',record=JSON.stringify({seen:['battle:4','training:ready','screen:campaign']})
 const storage=new Map([[guest,record]])
 const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)
 }})
 t.after(()=>{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete globalThis.localStorage})
 const school=await import('../dist/training-save.js?shared-phone')
 const signup=async name=>{
  storage.set('relay.account.v1',JSON.stringify({username:name}))
  await school.attach({signedIn:true,name,request:async()=>({status:503})},true)
 }
 await signup('Alpha')
 assert.equal(school.completed(4),true)
 assert.ok(school.seen().includes('training:ready'))
 storage.delete('relay.account.v1')
 await school.attach(null)
 assert.equal(school.completed(4),true)
 await signup('Bravo')
 assert.equal(school.completed(4),false)
 assert.equal(school.graduated(),false)
 assert.deepEqual(school.seen(),[])
 assert.equal(storage.get(guest),record)
})
