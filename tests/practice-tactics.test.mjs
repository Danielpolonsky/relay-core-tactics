import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from './legacy-content.mjs';
import current from '../dist/content.json' with {type:'json'};
import {dailyTactic,rotationLength,tacticResult,customRival} from '../dist/practice-tactics.js';

E.configureClient(C);
const pos=(q,r)=>({q,r});
const step=(actorId,...path)=>({type:'basic',action:'step',actorId,path});
const jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const play=(actorId,index,extra)=>({type:'play',actorId,mode:'printed',index,...extra});
const end={type:'end'};
// The player is free to use any solution. Keep one witness per puzzle out of the client.
const solutions={
 'Second wind':[jab('S:oak','N:matriarch'),play('S:kingnut',0,{targetId:'S:oak'}),jab('S:oak','N:matriarch')],
 'Cold snap':[play('S:sleet',0,{targetId:'N:loom'}),play('S:icicle',1,{targetId:'N:loom'})],
 'The last pass':[{type:'basic',action:'handoff',actorId:'S:pip',targetId:'S:hazel'},step('S:hazel',pos(-1,3)),end],
 'Chain reaction':[play('S:fuse',0,{hex:pos(0,0)}),jab('S:glint','N:hazel')],
 'Colony feast':[play('S:vesper',1,{targetId:'N:spark'}),play('S:leech',0,{targetId:'N:spark'})],
 'Break the siege':[jab('S:hook','N:thorn'),jab('S:coil','N:thorn'),step('S:coil',pos(-1,3)),end],
 'Long reach':[play('S:rook',0,{path:[pos(2,-3)],targetId:'N:matriarch'}),jab('S:rook','N:matriarch')],
 'The opening':[play('S:patch',1,{targetIds:['N:scout']}),play('S:loom',0,{targetId:'N:scout'})],
 'Out of the ice':[{type:'thaw',targetId:'S:hail'},step('S:hail',pos(0,3)),end],
 'Two for one':[step('S:glint',pos(0,2)),play('S:glint',0,{targetId:'N:vesper'})],
 'The flank':[step('S:pip',pos(1,-2),pos(1,-3),pos(1,-4)),play('S:bramble',0,{targetId:'N:mechanarch'}),jab('S:bramble','N:mechanarch')],
 'Clear the pad':[jab('S:maw','N:hazel'),step('S:maw',pos(0,3)),end],
 'Borrowed armor':[play('S:tuck',0,{targetId:'N:leech'}),jab('S:oak','N:leech'),jab('S:tuck','N:leech')],
 'The finishing bite':[step('S:maw',pos(2,-3)),play('S:maw',0,{targetId:'N:wintermere'}),jab('S:maw','N:wintermere')]
};
const dates=Array.from({length:rotationLength},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0'));
for(const day of dates)for(const catalog of [C,current]){
 test(day+' '+(catalog===C?'legacy':'current')+' client solves the same daily puzzle with real orders',t=>{
  const client=E.configureClient(catalog);
  t.after(()=>E.configureClient(C));
  const initial=dailyTactic(day),{title}=initial.practiceSession;
  assert.equal(initial.contentHash,E.withLegacy(()=>E.CONTENT_HASH),title);
  assert.equal(E.C,client);
  let state=structuredClone(initial);
  assert.equal(tacticResult(E.apply(state,end)),'missed');
  assert.equal(state.history.length,0);
  for(const {index,...cmd} of solutions[title]){
   if(index!==undefined)cmd.cardId=initial.players.S.hand[index];
   assert.equal(tacticResult(state),null);
   const actions=cmd.type==='end'?[end]:E.legalActions(state);
   assert(actions.some(a=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(cmd).sort())),JSON.stringify(cmd));
   state=E.apply(state,cmd);
   E.invariants(state);
   assert.equal(E.C,client,title);
  }
  assert.equal(tacticResult(state),'solved');
  assert.deepEqual(dailyTactic(day),initial);
 });
}

for(const objective of ['assault','heist']){
 const presets=objective==='assault'?E.C.assaultPresets:E.C.presets;
 const options={objective,south:presets[0],mapId:'atrium',firstTeam:'N',difficulty:'normal',seed:42};
 test(objective+' custom rivals retain selected crew, signatures and shared orders across all factions',()=>{
  for(const {id} of E.C.factions){
   const base=presets.find(d=>E.factionOf(d)===id);
   for(const c of E.C.characters.filter(c=>c.faction===id&&!base.characters.includes(c.id))){
    const north=E.completeDeck({...base,characters:[c.id,...base.characters.slice(1)]});
    const s=customRival({...options,north});
    assert.equal(s.activeTeam,'N');
    assert.equal(s.objective,objective);
    assert.deepEqual(s.players.N.characterIds,north.characters);
    const cards=Object.values(s.cardInstances).filter(c=>c.owner==='N').map(c=>c.definitionId);
    assert.equal(cards.length,14);
    assert.deepEqual(cards.sort(),[...north.commonCards,...E.personalCards(north)].sort());
    const ended=E.apply(s,{type:'concede',team:'S'});
    assert.equal(ended.practiceSession.kind,'custom-rival');
    assert.equal(ended.phase,'ended');
    assert.equal(tacticResult(ended),null);
   }
  }
 });
 test(objective+' rejects invalid rival decks before launch',()=>{
  const invalid=mutate=>{
   const north=structuredClone(presets[0]);
   mutate(north);
   assert.throws(()=>customRival({...options,north}));
  };
  invalid(d=>d.characters.pop());
  invalid(d=>d.characters[0]=d.characters[1]);
  invalid(d=>d.characters[0]='vesper');
  invalid(d=>d.commonCards.pop());
  invalid(d=>d.commonCards.fill('cmd_guard',0,3));
  invalid(d=>d.commonCards[0]=E.C.cards.find(c=>c.kind==='common'&&c.faction==='aliens').id);
 });
}
