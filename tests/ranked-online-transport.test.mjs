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

function pendingStore(t){
 const values=new Map(),storage={
  getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)
 };
 const descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
 t.after(()=>{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;});
 const open=request=>{
  const r=new RankedRoom({account,request});r.pollLater=()=>{};
  t.after(()=>r.stop());return r;
 };
 return {open,storage};
}
for(const status of [200,409])test('A delayed account '+status+' cannot erase the next saved order',async t=>{
 const {open}=pendingStore(t),late=Promise.withResolvers();
 const a=open(async body=>body?late.promise:matched(1,'S'));
 await a.resume();
 const first=a.command({type:'deploy'});
 const b=open(async()=>matched(2,'S'));
 await b.resume();
 b.inject=async()=>{throw Error('offline')};
 await assert.rejects(b.command({type:'end'}),/retry/);
 const pending=structuredClone(b.session.pending);
 if(status===200){late.resolve(matched(2,'S'));await first;}
 else{late.reject(Object.assign(Error('conflict'),{status}));await assert.rejects(first,/conflict/);}
 const calls=[],c=open(async body=>{if(body)calls.push(body);return matched(3)});
 assert.deepEqual(c.session.pending,pending);
 await c.resume();await b.poll();
 assert.deepEqual(calls,[pending]);assert.equal(b.session.pending,null);
 assert.equal(open().session.pending,null);
});
test('An account tab cannot replace an unseen pending move or remove it on leave',async t=>{
 const {open}=pendingStore(t),sent=[];
 const a=open(async body=>{if(body)sent.push(body.op);return matched(1,'S')});
 const b=open(async body=>{if(body)throw Error('offline');return matched(1,'S')});
 await a.resume();await b.resume();
 await assert.rejects(b.command({type:'end'}),/retry/);
 await assert.rejects(a.command({type:'deploy'}),/sync|pending/i);
 await a.leave();
 assert.deepEqual(sent,['leave']);assert.deepEqual(open().session.pending,b.session.pending);
});
test('Storage refusal does not send or queue an invisible account move',async t=>{
 const {open,storage}=pendingStore(t),sent=[];
 const r=open(async body=>{if(body)sent.push(body);return matched(1,'S')});
 await r.resume();
 storage.setItem=()=>{throw Error('denied')};
 await assert.rejects(r.command({type:'end'}),/storage/i);
 await r.poll();
 assert.equal(r.session.pending,null);assert.deepEqual(sent,[]);
});
test('A delayed ranked concession cannot overwrite an order from a replacement match',async t=>{
 const {open,storage}=pendingStore(t),late=Promise.withResolvers(),started=Promise.withResolvers();
 let calls=0;
 const a=open(async body=>{
  if(!body&&calls){started.resolve();return late.promise;}
  if(!body)return matched(1,'S');
  calls++;throw Object.assign(Error('conflict'),{status:409});
 });
 await a.resume();const result=a.command({type:'concede'}).catch(e=>e);
 await started.promise;
 const pending={op:'command',requestId:'later',matchId:'second',revision:0,command:{type:'end'}};
 storage.setItem(a.key,JSON.stringify({owner:a.owner,pending}));
 late.resolve(matched(2));
 assert.ok(await result instanceof Error);
 assert.equal(calls,1);assert.deepEqual(open().session.pending,pending);
});
for(const entry of ['queue','resume','start'])test('A saved order from a finished game cannot stall '+entry,async t=>{
 const {open}=pendingStore(t);
 const a=open(async body=>{if(body)throw Error('offline');return matched(3,'S')});
 await a.resume();await assert.rejects(a.command({type:'end'}),/retry/);
 const calls=[],next=matched(0,'S');next.room.id='reward:'+'b'.repeat(40);
 let queued=false;
 const b=open(async body=>{
  if(body)calls.push(body.op);
  if(body?.op==='queue'){queued=true;return {status:'queued'};}
  if(body?.op==='command'&&body.matchId!==next.room.id)throw Object.assign(Error('wrong match'),{status:403});
  if(queued)queued=false;
  return next;
 });
 if(entry==='start')await b.start({mode:'solo'});
 else await b[entry]();
 await b.poll();
 assert.equal(b.running,true);assert.equal(b.latest.status,'matched');
 assert.equal(b.session.pending,null);assert.equal(open().session.pending,null);
 await b.command({type:'end'});
 assert.deepEqual(calls,entry==='resume'?['command']:[entry,'command']);
});
test('A successful release of a finished game retires the matching offline order from another tab',async t=>{
 const {open}=pendingStore(t);
 const a=open(async body=>{if(body)throw Error('offline');return matched(3,'S')});
 const over=matched(4);over.room.phase='ended';
 const b=open(async body=>body?{status:'idle'}:over);
 await a.resume();await b.resume();await assert.rejects(a.command({type:'end'}),/retry/);
 await b.leave();
 assert.equal(open().session.pending,null);
});
test('After a restarted deployment the connection unlocks the rest of the same turn',async t=>{
 const {open}=pendingStore(t);
 const a=open(async body=>{if(body)throw Error('offline');return matched(3,'S')});
 await a.resume();await assert.rejects(a.command({type:'deploy'}),/retry/);
 const b=open(async body=>matched(body?4:3,'S')),updates=[];
 b.connection=status=>updates.push([status,b.sending,!!b.session.pending]);
 await b.resume();
 assert.equal(b.room.revision,4);
 assert.deepEqual(updates.at(-1),['connected',false,false]);
});
test('A stale retry refused after a new assignment keeps the authenticated queue polling',async t=>{
 const {open}=pendingStore(t);
 let step='offline';
 const a=open(async body=>{
  if(body)throw step==='offline'?Error('offline'):Object.assign(Error('old assignment'),{status:403});
  return step==='queue'?{status:'queued'}:matched(1,'S');
 });
 await a.resume();await assert.rejects(a.command({type:'deploy'}),/retry/);
 step='queue';await a.poll();
 assert.equal(a.latest.status,'queued');assert.equal(a.running,true);
 step='matched';await a.poll();assert.equal(a.latest.status,'matched');
});
test('A revoked account remains stopped when the follow-up read is also denied',async t=>{
 const {open}=pendingStore(t);
 let revoked=false;
 const a=open(async body=>{
  if(revoked)throw Object.assign(Error('expired'),{status:403});
  if(body)throw Error('offline');
  return matched(1,'S');
 });
 await a.resume();await assert.rejects(a.command({type:'deploy'}),/retry/);
 revoked=true;await a.poll();assert.equal(a.running,false);
});
