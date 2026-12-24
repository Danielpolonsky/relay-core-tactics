import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {validateBattleCommand,recordBytes} from '../server/battle-command-schema.mjs';
import {createRewardMatchJournal,RANKED_IDLE_MS} from '../server/reward-match-journal.mjs';
import {createRankedMatchmaker} from '../server/ranked-matchmaker.mjs';
import {harness,catalog,starter,memory} from './chest-ui-qa-harness.mjs';

test('canonical command grammar rejects arbitrary keys and oversized nested/resource values',()=>{
 const good=[{type:'end'},{type:'basic',action:'step',actorId:'S:wisp',path:[{q:0,r:1}]},{type:'play',mode:'printed',actorId:'S:wisp',cardId:'S:card1',targetId:'N:thorn',bloomSpell:{id:'bloom.spell',anchor:'S:wisp'}},{type:'play',cardId:'S:card2',circuitVariant:{k:'repel',peer:'S:patch',hex:{q:2,r:3}}},{type:'general',actorId:'S:mechanarch',generalEvolution:{id:'mechanarch.1.a',secondId:'S:patch',hex:{q:0,r:1}}}];
 for(const c of good)assert.deepEqual(validateBattleCommand(c),c);
 assert.deepEqual(validateBattleCommand({type:'deploy',unitId:'S:patch',hex:{q:0,r:1},cost:1,deployments:1}),{type:'deploy',unitId:'S:patch',hex:{q:0,r:1}});
 for(const c of [{type:'end',irrelevant:'x'},{type:'end',irrelevant:'x'.repeat(16000)},{type:'play',bloomSpell:{id:'abc',unk:'junk'}},{type:'basic',action:'step',actorId:'x',path:Array(17).fill({q:1,r:1})},{type:'play',circuitVariant:{k:'x'.repeat(121)}},{type:'play',circuitVariant:{k:{k:{k:{k:'x'}}}}},JSON.parse('{"type":"end","__proto__":{}}')])assert.throws(()=>validateBattleCommand(c),e=>e.status===400);
});

async function fixture(options={}){
 const h=await harness();let at=10000;
 const ticket={kind:'ranked',authorizationId:'hardening-ticket',accounts:{S:'alice',N:'bobby'},decks:{S:starter('robots'),N:starter('squirrels')},mapId:'atrium',arenaId:'moonlit-garden'};
 const j=createRewardMatchJournal({store:h.store,engine:E,catalog,loadAccountCollection:h.collections.loadAccountCollection,authorizeStart:()=>ticket,now:()=>at++,seedFor:()=>431,firstFor:()=> 'S',...options});
 const r=await j.begin('hardening-ticket');
 return {j,r,store:h.store,time(ms){at+=ms}};
}
const end=(h,r,i)=>h.j.submit({matchId:r.matchId,account:i%2===0?'alice':'bobby',command:{type:'end'},expectedRevision:r.revision,requestId:'test-turn-'+i});
test('junk repeated 50 times never writes, legitimate duplicates and resource retirement preserve board and no reward',async()=>{
 const h=await fixture({commandLimit:3});
 const key='reward-matches/'+h.r.matchId,orig=structuredClone(h.store.rows.get(key));
 for(let i=0;i<50;i++)await assert.rejects(h.j.submit({matchId:h.r.matchId,account:'alice',command:{type:'end',irrelevant:'x'.repeat(16000)},expectedRevision:0,requestId:'malicious-'+i}),e=>e.status===400);
 assert.deepEqual(h.store.rows.get(key),orig);
 let r=await end(h,h.r,0);assert.deepEqual(await end(h,h.r,0),r);r=await end(h,r,1);
 const prev=await h.j.serverSnapshot(r.matchId),retired=await end(h,r,2),after=await h.j.serverSnapshot(r.matchId);
 assert.equal(retired.phase,'abandoned');assert.equal(retired.revision,2);assert.equal(after.abandonReason,'resource-limit');assert.deepEqual(after.state,prev.state);assert.deepEqual(after.log,prev.log);assert.deepEqual(after.receipts,prev.receipts);
 await assert.rejects(h.j.loadVerifiedMatch(r.matchId,'alice'),/abandon|complete|ended/i);
 h.time(RANKED_IDLE_MS+1);assert.deepEqual(await h.j.retireIdle(r.matchId,100),retired);
});
test('byte budget: bounded rows, neutral retirement instead of timeout concession',async()=>{
 const a=await fixture(),initial=recordBytes(JSON.stringify(await a.j.serverSnapshot(a.r.matchId))),h=await fixture({rowByteBudget:initial+700});
 // Accepted timeout concession would exceed tight budget. No fabricated loss.
 h.time(RANKED_IDLE_MS+1);const before=await h.j.serverSnapshot(h.r.matchId),r=await h.j.retireIdle(h.r.matchId,100),after=await h.j.serverSnapshot(h.r.matchId);
 assert.equal(r.phase,'abandoned');assert.equal(after.abandonReason,'resource-limit');assert.equal(after.endedAt,null);assert.deepEqual(after.state,before.state);assert.deepEqual(after.log,before.log);
 assert.ok(recordBytes(JSON.stringify(after))<initial+700);
 await assert.rejects(h.j.loadVerifiedMatch(h.r.matchId,'bobby'),/abandon|complete|ended/i);
});
test('queue storage cannot grow beyond reserved byte budget; prior row remains unchanged',async()=>{
 const store=memory(),arena={id:'lily-pool',cap:3};
 const q=createRankedMatchmaker({store,collections:{async loadAccountCollection(){return {}}},rankedArenaForProfile:()=>arena,rankMatchArena:()=>arena,policy:{maxRankedPairPerDay:3},rowByteBudget:1024,now:()=>1000});
 await q.queue('alice',{name:'First',deck:{name:'small'},arenaId:arena.id});
 const old=structuredClone(store.rows.get('ranked-queue/v1'));
 await assert.rejects(q.queue('bobby',{name:'Second',deck:{name:'x'.repeat(1500)},arenaId:arena.id}),e=>e.status===503);
 assert.deepEqual(store.rows.get('ranked-queue/v1'),old);
});
