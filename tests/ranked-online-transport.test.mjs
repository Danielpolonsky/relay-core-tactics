import test from 'node:test';
import assert from 'node:assert/strict';
import {RankedRoom} from '../dist/ranked-online.js';
const token='fixture-token',account={session:{username:'fixture',token},read(){return this.session;}};
const matched=(revision=0,team='N')=>({status:'matched',room:{id:'reward:'+'a'.repeat(40),revision,phase:'playing',kind:'campaign',you:'S',aiAdvance:true,state:{activeTeam:team}}});
test('Transport reads/resumes first, retries failed AI step by snapshot, and never resends a stale revision',async t=>{
 const calls=[];let revision=0,simulateLoss=true;
 const r=new RankedRoom({account,request:async body=>{calls.push(body);if(!body)return matched(revision);if(body.op==='advance'){assert.equal(body.revision,revision);revision++;if(simulateLoss){simulateLoss=false;throw Object.assign(Error('simulated lost acknowledgement'),{status:503});}return matched(revision,'S');}throw Error('unexpected');}});
 t.after(()=>r.stop());
 await r.resume();assert.equal(r.room.revision,0);await r.poll();assert.equal(r.connectionState,'reconnecting');assert.ok(r.failures>0);
 await r.poll();assert.equal(r.room.revision,1);assert.equal(r.connectionState,'connected');assert.equal(r.failures,0);
 await r.poll();assert.equal(r.room.revision,2);assert.equal(r.room.state.activeTeam,'S');
 assert.deepEqual(calls.map(body=>body?.op||'snapshot'),['snapshot','advance','snapshot','advance']);assert.deepEqual(calls.filter(Boolean).map(x=>x.revision),[0,1]);
});
test('Initial resume failure remains eligible to reconnect without a previous match snapshot',async t=>{
 let failures=1;const room=new RankedRoom({account,request:async()=>{if(failures-- > 0)throw Object.assign(Error('503'),{status:503});return matched();}});t.after(()=>room.stop());
 await assert.rejects(room.resume(),/503/);assert.ok(room.running&&room.timer&&room.failures);
 await room.poll();assert.equal(room.latest.status,'matched');assert.equal(room.failures,0);assert.equal(room.connectionState,'connected');
});
