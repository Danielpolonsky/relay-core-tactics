import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {RankedRoom} from '../dist/ranked-online.js';
import {fixture,owner,recoveredResult} from './fort-guard-fixture.mjs';
import {checkSavedBattle,encodeReplay} from '../dist/portable-replay.js';

const account={session:{username:owner,token:'local'},read(){return this.session;}};
test('Ranked reward recovery cannot be undone by an older poll at the same board revision',async t=>{
 const {pending,settled}=await recoveredResult();
 const late=Promise.withResolvers(),answers=[pending,late.promise,settled];
 const client=new RankedRoom({account,request:async()=>answers.shift()});
 t.after(()=>client.stop());
 await client.resume();
 const poll=client.poll();
 await client.resume(); // player taps recovery while a previous check is in flight
 assert.equal(client.latest.rewardPending,false);
 late.resolve(pending);
 await poll;
 assert.equal(client.latest.rewardPending,false);
 assert.deepEqual(client.latest.reward,settled.reward);
});

test('A late resume error cannot mark a reopened ranked view offline',async t=>{
 const {settled}=await recoveredResult();
 const late=Promise.withResolvers(),answers=[late.promise,settled];
 const client=new RankedRoom({account,request:async()=>answers.shift()});
 t.after(()=>client.stop());
 const old=client.resume();
 client.stop();
 await client.resume();
 assert.equal(client.connectionState,'connected');
 late.reject(Error('interrupted old read'));
 await assert.rejects(old);
 assert.equal(client.connectionState,'connected');
 assert.equal(client.failures,0);
});

test('A grant ID must match the displayed gift ID exactly',async()=>{
 const {call,profile,store}=await fixture();
 const before=await profile(),saved=structuredClone(store.rows);
 const body={op:'mutate',requestId:'guard-gift-01',expectedRevision:before.profile.revision,
  command:{type:'claimReward',rewardId:before.rewards.gift.id+':extra'}};
 const response=await call(owner,'progression',body);
 assert.ok([400,409].includes(response.status),JSON.stringify(response));
 assert.deepEqual(store.rows,saved);
});

test('A local save with a damaged active seat cannot be offered for resume',()=>{
 const initial=E.createMatch({objective:'assault',mode:'solo',seed:123});
 const state=E.apply(initial,{type:'end'});
 state.activeTeam=null;
 assert.throws(()=>encodeReplay(initial,state));
 assert.throws(()=>E.apply(state,{type:'end'}));
 assert.throws(()=>checkSavedBattle(initial,state));
});
