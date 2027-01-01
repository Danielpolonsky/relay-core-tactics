import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {botVisibleKey,chooseAction,createSearchState,createBot,DIFFICULTIES,evaluate} from '../dist/bot.js';
import {emergencyBotOrder,guardedBotWorker,hasDecisionDeadline} from '../dist/progression/bot-worker-guard.js';
import {edgeBotOrder,EDGE_BOT_PROBES} from '../server/edge-bot.mjs';
import {validateBattleCommand} from '../server/battle-command-schema.mjs';

E.configure(content);
const deck=characters=>E.completeDeck({characters});
const mixed=['fresnel','zip','cairn','breakwater'];
const rivals=['loom','spark','volt','ohm'];
function position(ids=mixed,side='S',options={}){
 const [south,north]=(side==='S'?[ids,rivals]:[rivals,ids]).map(deck);
 return E.createMatch({objective:'assault',firstTeam:side,south,north,difficulty:'easy',...options});
}
function isolate(s,card){
 const t=s.activeTeam,p=s.players[t];
 p.drawPile.push(...p.hand);
 p.hand=[];
 for(const u of E.alive(s,t))u.basicJabTurn=u.basicMoveTurn=u.generalAbilityTurn=s.globalTurn;
 p.energy=1;
 if(card){
  const id=p.drawPile.find(k=>s.cardInstances[k].definitionId==='family_'+card);
  assert.ok(id);
  p.hand.push(p.drawPile.splice(p.drawPile.indexOf(id),1)[0]);
  p.energy=E.matchCardDefinition(s,id).energy;
 }
 E.invariants(s);
}
function lethal(side='N'){
 const s=position(mixed,side),a=s.units[side+':fresnel'],g=E.general(s,E.other(side));
 a.position=side==='S'?{q:2,r:-2}:{q:-2,r:2};
 g.health=2;
 isolate(s,'fresnel');
 return s;
}
function checked(s,policy){
 const copy=structuredClone(s),diagnostics={};
 const action=policy(s,{diagnostics});
 if(policy===edgeBotOrder)assert.ok(diagnostics.probes<=EDGE_BOT_PROBES[s.difficulty]);
 if(policy===chooseAction){
  assert.ok(diagnostics.attempts<=diagnostics.limits.attempts);
  assert.ok(diagnostics.work<=diagnostics.limits.work);
 }
 assert.deepEqual(s,copy);
 validateBattleCommand(action);
 const next=E.apply(s,action);
 E.invariants(next);
 return {action,next,diagnostics};
}

test('mixed crews finish with a neutral family cast from either seat',()=>{
 for(const side of ['N','S']){
  const s=lethal(side);
  assert.equal(s.players[side].faction,'frost');
  for(const policy of [chooseAction,edgeBotOrder]){
   const {action,next}=checked(s,policy);
   assert.equal(action.actorId,side+':fresnel');
   assert.equal(action.type,'play');
   assert.equal(next.winner,side);
  }
 }
});

test('a family search cannot inspect opposing hand assignments or hidden draw order',()=>{
 const s=lethal(),copy=structuredClone(s);
 copy.players.S.hand.reverse();
 copy.players.S.drawPile.reverse();
 copy.players.N.drawPile.reverse();
 const [x,y]=[copy.players.S.hand[0],copy.players.S.drawPile[0]];
 [copy.cardInstances[x],copy.cardInstances[y]]=[copy.cardInstances[y],copy.cardInstances[x]];
 copy.rngByTeam.S=733;
 assert.equal(botVisibleKey(copy),botVisibleKey(s));
 assert.deepEqual(createSearchState(copy),createSearchState(s));
 for(const policy of [chooseAction,edgeBotOrder])assert.deepEqual(policy(copy),policy(s));
});

test('a tunnel moves crew under the ordinary energy and command limits',()=>{
 const s=position(['burrow','pip','maple','zip']);
 isolate(s);
 const a=s.units['S:burrow'];
 a.position={q:0,r:1};a.basicMoveTurn=null;
 s.family.bramblefolk={S:{acorns:0,trap:null,tunnel:[{q:0,r:0},{q:1,r:-2}],tripTurn:0}};
 for(const policy of [chooseAction,edgeBotOrder]){
  const {action,next}=checked(s,policy);
  assert.equal(action.kind,'bramblefolk:travel');
  assert.deepEqual(next.units[a.id].position,{q:1,r:-2});
  assert.equal(next.players.S.energy,0);
 }
});

test('a hostile ridge can be attacked and no longer blocks the lane when broken',()=>{
 const s=position();
 isolate(s);
 const a=s.units['S:zip'];
 a.basicJabTurn=null;a.position={q:0,r:1};
 const hex={q:0,r:0};
 s.mantle.fields.push({kind:'Ridge',owner:'N:loom',team:'N',tiles:[hex],solid:true,opaque:true,ice:true,maxHp:2,hp:1,end:true,expires:3});
 assert.ok(!E.free(s,hex));
 for(const policy of [chooseAction,edgeBotOrder]){
  const {action,next}=checked(s,policy);
  assert.equal(action.action,'jab');
  assert.deepEqual(action.hex,hex);
  assert.ok(E.free(next,hex));
 }
});

test('the campaign route changes after a breach and ignores another unit’s bank',()=>{
 const s=position(mixed,'S',{mapId:'narrows'});
 isolate(s);
 const u=s.units['S:zip'];
 u.basicMoveTurn=null;u.position={q:1,r:1};
 const hole={q:1,r:0};
 assert.ok(!checked(s,edgeBotOrder).action.path.some(p=>E.eq(p,hole)));
 s.family.ice={breaches:[{position:hole,team:'N'}],banks:[],shelves:[],major:{}};
 assert.ok(checked(s,edgeBotOrder).action.path.some(p=>E.eq(p,hole)));
 s.family.ice.banks.push({unitId:'N:spark',position:hole});
 assert.ok(!checked(s,edgeBotOrder).action.path.some(p=>E.eq(p,hole)));
});

test('real nested tunnel choices stay inside the edge probe limit',()=>{
 const s=position(['burrow','pip','maple','zip']);
 isolate(s,'burrow');
 for(const difficulty of ['very-easy','standard']){
  s.difficulty=difficulty;
  const {action,next,diagnostics}=checked(s,edgeBotOrder);
  assert.equal(diagnostics.probes,EDGE_BOT_PROBES[difficulty]);
  if(difficulty==='very-easy')assert.equal(action.type,'cycle');
  else{
   assert.equal(action.type,'play');
   assert.equal(action.mantle.length,2);
   assert.equal(next.family.bramblefolk.S.tunnel.length,2);
  }
 }
});

test('a forecast on a general is worth more than a forecast on an empty tile',()=>{
 const s=position(['sextant','tallow','fresnel','zip']);
 isolate(s,'sextant');
 const a=s.units['S:sextant'],target=E.general(s,'N');
 a.position={q:2,r:-2};
 const rows=E.legalActions(s,{mode:'printed',cardId:s.players.S.hand[0],withStates:true});
 const hit=rows.find(x=>E.eq(x.action.hex,target.position));
 const miss=rows.find(x=>!E.at(s,x.action.hex));
 assert.ok(hit&&miss);
 assert.ok(evaluate(hit.state,'S')>evaluate(miss.state,'S'));
 assert.deepEqual(checked(s,chooseAction).action.hex,target.position);
});

test('all family difficulties have bounded decisions even without progression',()=>{
 for(const {id} of DIFFICULTIES){
  const s=lethal();
  s.difficulty=id;
  assert.equal(hasDecisionDeadline(s),true);
  assert.equal(checked(s,chooseAction).next.winner,s.activeTeam);
  assert.equal(hasDecisionDeadline({...s,phase:'ended'}),false);
 }
});

test('silent, failed and superseded jobs recover without accepting stale results',()=>{
 const jobs=[],messages=[],timers=new Set(),s=lethal();
 const api=guardedBotWorker(()=>{
  const w={postMessage(){},terminate(){this.dead=true;}};
  jobs.push(w);return w;
 },{fallback:state=>emergencyBotOrder(state,E),arm:fn=>{timers.add(fn);return fn;},disarm:fn=>timers.delete(fn)});
 api.onmessage=e=>messages.push(e.data);
 const send=ticket=>api.postMessage({state:s,ticket});
 send(1);
 const late=jobs[0].onmessage;
 [...timers][0]();
 assert.ok(jobs[0].dead);
 assert.equal(messages[0].boundedFallback,'deadline');
 assert.equal(E.apply(s,messages[0].action).winner,'N');
 send(2);
 late({data:{ticket:1,action:{type:'end'}}});
 assert.equal(messages.length,1);
 const best=chooseAction(s);
 jobs[1].onmessage({data:{ticket:2,action:best,provisional:true}});
 jobs[1].onmessage({data:{ticket:2,error:'worker interrupted'}});
 assert.equal(messages[1].boundedFallback,'error');
 assert.deepEqual(messages[1].action,best);
 send(3);send(4);
 assert.ok(jobs[2].dead);
 assert.match(messages[2].error,/Superseded/);
 jobs[3].onmessage({data:{ticket:3,action:{type:'end'}}});
 assert.equal(messages.length,3);
 jobs[3].onmessage({data:{ticket:4,action:best}});
 assert.equal(timers.size,0);
 assert.equal(messages[3].ticket,4);
 api.terminate();
});

test('worker sends legal provisional actions and can recover from a bad request',async()=>{
 const messages=[],prior=globalThis.self,stackLimit=Error.stackTraceLimit;
 globalThis.self={postMessage:m=>messages.push(structuredClone(m))};
 try{
  await import('../dist/bot-worker.js');
  const state=lethal();
  self.onmessage({data:{ticket:1,content,state:null}});
  assert.ok(messages.pop().error);
  self.onmessage({data:{ticket:2,content,state}});
  assert.ok(messages.some(m=>m.provisional));
  for(const message of messages){
   assert.equal(message.ticket,2);
   assert.equal(message.error,undefined);
   E.apply(state,message.action);
  }
  assert.equal(E.apply(state,messages.at(-1).action).winner,'N');
 }finally{
  if(prior===undefined)delete globalThis.self;else globalThis.self=prior;
  Error.stackTraceLimit=stackLimit;
 }
});

test('a passenger can return through a native free choice at zero energy',()=>{
 let s=position(['gulper','prism','tick','vesper']);
 isolate(s,'gulper');
 const host=s.units['S:gulper'],passenger=s.units['S:prism'];
 host.position={q:0,r:1};passenger.position={q:0,r:2};
 const cast=E.legalActions(s,{mode:'printed',cardId:s.players.S.hand[0],withStates:true})
  .find(({state})=>state.units[passenger.id].inside===host.id);
 assert.ok(cast);
 s=E.apply(E.apply(cast.state,{type:'end'}),{type:'end'});
 assert.ok(s.family.bloom.pending?.options.length>1);
 s.players.S.energy=0;
 const legal=E.legalActions(s,{mode:'mantleOrder'}).filter(x=>x.kind==='bloom:release');
 assert.ok(legal.length>1);
 for(const policy of [chooseAction,edgeBotOrder,state=>emergencyBotOrder(state,E)]){
  const {action,next}=checked(s,policy);
  assert.equal(action.kind,'bloom:release',policy.name);
  assert.ok(legal.some(x=>JSON.stringify(x)===JSON.stringify(action)));
  assert.equal(next.family.bloom.pending,undefined);
  assert.ok(next.units[passenger.id].position);
  assert.equal(next.players.S.energy,0);
 }
});

test('a Circuit copy and a raised ridge are legal setup choices for both policies',()=>{
 for(const [ids,name,kind] of [[rivals,'spark','Copy'],[mixed,'cairn','Ridge']]){
  const s=position(ids);
  isolate(s,name);
  s.units['S:'+name].position={q:0,r:0};
  for(const policy of [chooseAction,edgeBotOrder]){
   const {action,next}=checked(s,policy);
   assert.equal(action.type,'play',name);
   assert.ok(next.mantle.fields.some(f=>f.kind===kind&&f.owner===action.actorId));
   assert.ok(!E.free(next,action.hex));
  }
 }
});

test('a restored trained family opening deploys legally for the worker and campaign',()=>{
 const training={stats:{},hooks:{},level:1,evolutions:[]};
 const s=JSON.parse(JSON.stringify(position(mixed,'N',{deploymentMode:'paid',difficulty:'standard',
  progression:{version:1,rulesId:'fixture',kind:'solo',cap:1,teams:{S:{},N:{zip:training}}}})));
 assert.ok(s.collectionRules);
 const bot=createBot();
 for(const policy of [bot,edgeBotOrder,state=>emergencyBotOrder(state,E)]){
  const {action,next}=checked(s,policy);
  assert.equal(action.type,'deploy');
  assert.ok(next.units[action.unitId].position);
  assert.equal(Object.isFrozen(s.units['N:zip'].training),false);
 }
});

test('an interrupted nested choice cannot exceed the emergency reducer budget',()=>{
 const s=position(['burrow','pip','maple','zip']);
 isolate(s,'burrow');
 let calls=0;
 const action=emergencyBotOrder(s,{...E,apply(...args){calls++;return E.apply(...args);}});
 assert.ok(calls>1&&calls<=32);
 assert.equal(action.type,'play');
 E.invariants(E.apply(s,action));
});

for (const policy of [edgeBotOrder,chooseAction]) {
 test(policy.name+' can plan from the bank of a real Tallow shelf',()=>{
  const s=position(['sextant','tallow','fresnel','zip'],'S',{mapId:'atrium'})
  const a=s.units['S:tallow']
  a.position={q:-3,r:0}
  isolate(s,'tallow')
  const {state:w}=E.legalActions(s,{mode:'printed',cardId:s.players.S.hand[0],withStates:true})
   .find(({action})=>action.hex.q===-4&&action.hex.r===1)
  isolate(w)
  const u=w.units['S:zip']
  u.position={q:-4,r:3}
  u.basicMoveTurn=null
  E.invariants(w)
  const shelf=w.family.ice.shelves[0].tiles
  assert.ok(shelf.some(p=>E.dist(p,u.position)===1))
  checked(w,policy)
 })
}
