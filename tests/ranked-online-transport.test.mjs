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

test('Conceding during an AI response waits for the updated revision and sends exactly once',async t=>{
 const calls=[],step=Promise.withResolvers()
 const r=new RankedRoom({account,request:async body=>{
  if(!body)return matched()
  calls.push([body.op,body.revision])
  if(body.op==='advance')return step.promise
  assert.equal(body.command.type,'concede')
  const done=matched(2);done.room.phase='ended';return done
 }})
 t.after(()=>r.stop());await r.resume()
 const active=r.poll(),first=r.command({type:'concede'}),second=r.command({type:'concede'}).catch(e=>e)
 await r.poll()
 assert.deepEqual(calls,[['advance',0]])
 step.resolve(matched(1))
 await Promise.all([active,first,second])
 assert.deepEqual(calls,[['advance',0],['command',1]])
 assert.equal(r.room.phase,'ended');assert.equal(r.session.pending,null)
})
test('A delayed concession cannot carry to another match or follow a finishing blow',async t=>{
 for(const change of ['ended','closed','replaced','lost']){
  const step=Promise.withResolvers(),calls=[]
  const r=new RankedRoom({account,request:async body=>{
   if(!body&&calls.length&&change==='lost')throw Error('offline')
   if(!body)return matched()
   calls.push(body.op);return step.promise
  }})
  t.after(()=>r.stop());await r.resume()
  const poll=r.poll(),result=r.command({type:'concede'}).catch(e=>e)
  const next=matched(1)
  if(change==='closed')r.stop()
  if(change==='ended')next.room.phase='ended'
  if(change==='replaced')next.room.id='reward:'+'b'.repeat(40)
  if(change==='lost')step.reject(Error('connection lost'))
  else step.resolve(next)
  const [,response]=await Promise.all([poll,result])
  if(change==='ended')assert.equal(response.room.phase,'ended')
  else assert.ok(response instanceof Error)
  assert.deepEqual(calls,['advance']);assert.equal(r.session.pending,null);r.stop()
 }
})
test('Initial resume failure remains eligible to reconnect without a previous match snapshot',async t=>{
 let failures=1;const room=new RankedRoom({account,request:async()=>{if(failures-- > 0)throw Object.assign(Error('503'),{status:503});return matched();}});t.after(()=>room.stop());
 await assert.rejects(room.resume(),/503/);assert.ok(room.running&&room.timer&&room.failures);
 await room.poll();assert.equal(room.latest.status,'matched');assert.equal(room.failures,0);assert.equal(room.connectionState,'connected');
});

test('A missed AI acknowledgement is refreshed before conceding',async t=>{
 const step=Promise.withResolvers(),calls=[];let advanced=false
 const r=new RankedRoom({account,request:async body=>{
  if(!body)return matched(advanced?1:0)
  calls.push([body.op,body.revision])
  if(body.op==='advance'){advanced=true;return step.promise}
  const done=matched(2);done.room.phase='ended';return done
 }})
 t.after(()=>r.stop());await r.resume()
 const poll=r.poll(),result=r.command({type:'concede'})
 step.reject(Error('lost reply'))
 await Promise.all([poll,result])
 assert.deepEqual(calls,[['advance',0],['command',1]])
 assert.equal(r.room.phase,'ended')
})
test('A confirmed ranked concession can follow an opponent move, never another match or a stale play',async t=>{
 for(const reason of ['opponent','changed','finished','ordinary','same']){
  let revision=0;const calls=[]
  const r=new RankedRoom({account,request:async body=>{
   const v=matched(revision);v.room.kind='ranked';v.room.aiAdvance=false
   if(!body){
    if(reason==='changed'&&calls.length)v.room.id='reward:'+'b'.repeat(40)
    if(reason==='finished'&&calls.length)v.room.phase='ended'
    return v
   }
   calls.push(structuredClone(body))
   if(calls.length===1){
    if(reason!=='same')revision++
    throw Object.assign(Error('stale'),{status:409})
   }
   v.room.phase='ended';v.room.revision=++revision;return v
  }})
  t.after(()=>r.stop());await r.resume()
  const result=r.command({type:reason==='ordinary'?'end':'concede'})
  if(['opponent','finished'].includes(reason))assert.equal((await result).room.phase,'ended')
  else await assert.rejects(result,/stale/)
  assert.equal(calls.length,reason==='opponent'?2:1)
  if(calls.length===2)assert.deepEqual(calls[1],{...calls[0],revision:1})
  assert.equal(r.session.pending,null);r.stop()
 }
})
test('Opening handoff defers only AI moves and never loses the first order',async t=>{
 let blocked=true;
 const calls=[],fresh=[];
 const r=new RankedRoom({account,deferAI:()=>blocked,changed:(v,intro)=>fresh.push(intro),
  request:async body=>{calls.push(body?.op||'snapshot');return body?.op==='advance'?matched(1,'S'):matched(0);}});
 t.after(()=>r.stop());
 await r.start({mode:'campaign',stageId:'fixture'});
 await r.poll();await r.poll();
 assert.deepEqual(calls,['start']);assert.ok(r.running&&r.timer);
 blocked=false;await r.poll();assert.equal(r.room.revision,1);
 assert.deepEqual(calls,['start','advance']);assert.deepEqual(fresh,[true,false]);
});
test('A newly assigned ranked seat gets one intro, while a resumed seat gets none',async t=>{
 const flags=[],calls=[];
 const r=new RankedRoom({account,deferAI:()=>true,changed:(v,intro)=>flags.push(intro),request:async body=>{
  calls.push(body?.op||'snapshot');
  if(body?.op==='queue')return {status:'queued'};
  const packet=matched();packet.room.kind='ranked';packet.room.aiAdvance=false;return packet;
 }});
 t.after(()=>r.stop());
 await r.queue();await r.poll();await r.poll();r.stop();await r.resume();
 assert.deepEqual(flags,[false,true,false,false]);
 assert.deepEqual(calls,['queue','snapshot','snapshot','snapshot'],'keep receiving human updates during entry');
});
test('Opening deferral does not postpone resynchronization after a failed move',async t=>{
 const calls=[];let blocked=false;
 const r=new RankedRoom({account,deferAI:()=>blocked,request:async body=>{
  calls.push(body?.op||'snapshot');if(body)throw Error('connection lost');return matched();
 }});
 t.after(()=>r.stop());await r.resume();await r.poll();assert.equal(r.connectionState,'reconnecting');
 blocked=true;await r.poll();assert.equal(r.connectionState,'connected');
 assert.deepEqual(calls,['snapshot','advance','snapshot']);
});
