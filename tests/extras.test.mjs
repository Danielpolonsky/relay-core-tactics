import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as E from '../dist/engine.js';
import * as A from '../dist/arena.js';
import * as X from '../dist/extras.js';
import {chooseAction} from '../dist/bot.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);

test('A finished match settles into the record once; titles, streaks and fastest win follow',()=>{
 let r=X.emptyRecord();assert.equal(X.rank(r).name,'Seedling');
 let res=X.settleRecord(r,{id:'m1',outcome:'win',faction:'robots',rounds:9,objective:'assault'});r=res.record;
 assert.equal(res.changed,true);assert.equal(res.rankUp,'Sprout');assert.deepEqual([r.wins,r.games,r.streak,r.fastestWin],[1,1,1,9]);
 assert.equal(X.settleRecord(r,{id:'m1',outcome:'win',faction:'robots'}).changed,false,'The same match never counts twice');
 r=X.settleRecord(r,{id:'m2',outcome:'win',faction:'frost',rounds:6,objective:'assault'}).record;
 r=X.settleRecord(r,{id:'m3',outcome:'win',faction:'frost',rounds:4,objective:'heist'}).record;
 assert.deepEqual([r.streak,r.bestStreak,r.fastestWin],[3,3,6],'Heist rounds do not count as a General Assault win time');
 res=X.settleRecord(r,{id:'m4',outcome:'loss',faction:'frost'});r=res.record;
 assert.deepEqual([r.streak,r.bestStreak,r.losses],[0,3,1]);assert.equal(X.rank(r).name,'Sprout');assert.equal(X.rank(r).toNext,1);
 r=X.settleRecord(r,{id:'m5',outcome:'draw',faction:'frost'}).record;assert.equal(r.draws,1);
 assert.deepEqual(r.byFaction,{robots:{games:1,wins:1},frost:{games:4,wins:2}});
 assert.equal(X.settleRecord(r,{id:'',outcome:'win'}).changed,false);assert.equal(X.settleRecord(r,{id:'x',outcome:'surrender'}).changed,false);
});

test('Saved records are cleaned on load and keep a bounded list of settled matches',()=>{
 assert.deepEqual(X.normalizeRecord({version:2,wins:9}),X.emptyRecord());
 const r=X.normalizeRecord({version:1,wins:-3,games:2.5,streak:4,fastestWin:0,byFaction:{robots:{games:'x',wins:1}},settled:[...Array(80)].map((_,i)=>'id'+i).concat(['id1',7])});
 assert.deepEqual([r.wins,r.games,r.streak,r.fastestWin],[0,0,4,null]);assert.deepEqual(r.byFaction.robots,{games:0,wins:1});
 assert.equal(r.settled.length,60);assert.ok(r.settled.every(id=>typeof id==='string'));
 assert.equal(X.rank({wins:75}).name,'Garden Legend');assert.equal(X.rank({wins:75}).next,null);
});

function localRecordWriter(t,{navigator={},indexedDB}={}){
 const previous=Object.getOwnPropertyDescriptor(globalThis,'window');
 Object.defineProperty(globalThis,'window',{value:{navigator,indexedDB},configurable:true});
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'window',previous);else delete globalThis.window;});
 const entries=new Map();
 const storage={
  getItem:key=>entries.get(key)??null,
  setItem:(key,value)=>entries.set(key,value),
  removeItem:key=>entries.delete(key)
 };
 const state={winner:'S',globalTurn:7,players:{S:{faction:'robots'}},objective:'assault'};
 async function save(id){
  const result=X.saveSoloRecord(storage,state,id);
  return result?.pending??result;
 }
 return {entries,storage,save};
}

test('Unavailable lock service and asynchronous database refusal still save a result once',async t=>{
 let opens=0;
 const navigator={locks:{async request(){throw new DOMException('Denied','SecurityError');}}};
 const indexedDB={open(){
  opens++;
  const request={error:new Error('Unavailable')};
  queueMicrotask(()=>request.onerror());
  return request;
 }};
 const {entries,save}=localRecordWriter(t,{navigator,indexedDB});
 entries.set(X.RECORD_KEY+'.writer','1:abandoned');
 const [a,b]=await Promise.all([save('win-1'),save('win-1')]);
 assert.equal(opens,2);
 assert.deepEqual([a.changed,b.changed],[true,false]);
 assert.deepEqual([...entries.keys()],[X.RECORD_KEY]);
 assert.equal(JSON.parse(entries.get(X.RECORD_KEY)).wins,1);
});

test('A denied record write under the native lock is never retried outside the lock',async t=>{
 const navigator={locks:{request:async(key,fn)=>fn()}};
 const {storage,save,entries}=localRecordWriter(t,{navigator});
 const put=storage.setItem;
 let writes=0;
 storage.setItem=(key,value)=>{
  if(++writes===1)throw Error('Storage full');
  put(key,value);
 };
 assert.equal(await save('won'),null);
 assert.equal(writes,1);
 assert.equal(entries.size,0);
 assert.equal((await save('won')).record.wins,1);
});

test('Storage-only failure releases the writer slot and leaves the same result retryable',async t=>{
 const {storage,save,entries}=localRecordWriter(t);
 const put=storage.setItem;
 storage.setItem=(key,value)=>{
  if(key===X.RECORD_KEY)throw Error('Unavailable');
  put(key,value);
 };
 assert.equal(await save('won'),null);
 assert.equal(entries.size,0);
 storage.setItem=put;
 assert.equal((await save('won')).record.games,1);
 assert.equal((await save('won')).changed,false);
});

test('A late competing write must be merged before the storage-only caller reports success',async t=>{
 const {storage,save,entries}=localRecordWriter(t);
 const put=storage.setItem;
 let first=true;
 storage.setItem=(key,value)=>{
  put(key,value);
  if(key===X.RECORD_KEY&&first){
   first=false;
   const rival=X.settleRecord(X.emptyRecord(),{id:'rival',outcome:'loss',faction:'aliens'}).record;
   queueMicrotask(()=>put(key,JSON.stringify(rival)));
  }
 };
 const result=await save('own');
 assert.deepEqual(result.record.settled,['rival','own']);
 assert.deepEqual(JSON.parse(entries.get(X.RECORD_KEY)),result.record);
 assert.deepEqual([result.record.games,result.record.wins,result.record.losses],[2,1,1]);
});

test('Local replay advances once per order, rewinds within a segment and isolates separate matches',()=>{
 const initial=E.createMatch({objective:'assault',seed:433,firstTeam:'S',deploymentMode:'paid'});
 const original=structuredClone(initial),states=[initial];
 for(let i=0;i<39;i++){
  const s=states.at(-1),a=i<2?E.legalActions(s,{mode:'deploy'})[0]:null;
  states.push(E.apply(s,a||{type:'end'}));
 }
 const commands=states.at(-1).history,orders=structuredClone(commands);
 let calls=0;
 const seek=X.replayCursor({apply:(s,a)=>{calls++;return E.apply(s,a);}},initial,commands);
 for(let i=0;i<states.length;i++)assert.deepEqual(seek(i),states[i]);
 assert.equal(calls,commands.length);
 for(const i of [38,39,38,39])assert.deepEqual(seek(i),states[i]);
 assert.equal(calls,commands.length);
 for(const i of [5,9,24,2,0,39,11,1,16,38]){
  const start=calls;
  assert.deepEqual(seek(i),states[i]);
  assert.ok(calls-start<=Math.ceil(commands.length/8));
 }
 const display=seek(20);
 display.history[0].type='changed';
 display.rngByTeam.S^=1;
 assert.deepEqual(seek(20),states[20]);
 assert.deepEqual(seek(21),states[21]);
 const copy=structuredClone(commands),second=X.replayCursor(E,initial,copy);
 copy.length=0;
 assert.deepEqual(second(20),states[20]);
 assert.throws(()=>seek(-1),RangeError);
 assert.throws(()=>seek(1.2),RangeError);
 assert.throws(()=>seek(states.length),RangeError);
 const other=E.createMatch({objective:'assault',seed:937,firstTeam:'N'});
 const empty=X.replayCursor(E,other,[]);
 assert.deepEqual(empty(0),other);assert.throws(()=>empty(1),RangeError);
 assert.deepEqual(seek(39),states[39]);
 assert.deepEqual(initial,original);
 assert.deepEqual(commands,orders);
});

test('The match story replays real commands and agrees with the finished state',()=>{
 let s=E.createMatch({objective:'assault',difficulty:'easy'});const initial=structuredClone(s);
 for(let i=0;i<500&&s.phase!=='ended';i++)s=E.apply(s,chooseAction(s,{difficulty:'very-easy'}));
 const story=X.matchStory(E,initial,s.history);assert.ok(story,'The history replays');
 assert.equal(story.rounds,Math.ceil(s.globalTurn/2));
 for(const t of ['S','N']){const o=t==='S'?'N':'S';
  assert.ok(story.teams[t].generalDamage<=story.teams[t].damage,'Damage on the rival general is part of all damage dealt');
  assert.ok(story.teams[t].kos<=story.teams[o].lost,'Every credited knockout is a loss for the other side');
  assert.equal(story.teams[t].cards,s.history.filter(c=>c.type==='play'&&initial.cardInstances[c.cardId]?.owner===t).length);
  if(story.mvp[t])assert.equal(story.mvp[t][0],t);}
 assert.ok(story.teams.S.damage+story.teams.N.damage>0,'A finished bot match has some combat');
 assert.equal(X.matchStory(E,initial,[{type:'basic',actorId:'nobody'}]),null,'A broken history gives no story rather than a wrong one');
});

test('A harmless Dash after an attack does not get credit for the whole turn',()=>{
 const recap=X.newRecap(),target='S:mechanarch';
 const prev={units:{[target]:{}},cardInstances:{hit:{definitionId:'cmd_strike'},move:{definitionId:'cmd_dash'}}};
 X.addRecap(recap,{type:'play',cardId:'hit'},prev,{events:[{type:'play',team:'N'},{type:'damage',unitId:target,sourceId:'N:pip',amount:2}]},'N');
 assert.equal(X.recapTitle(recap,E.CA),E.CA.cmd_strike.name);
 X.addRecap(recap,{type:'play',cardId:'move'},prev,{events:[{type:'play',team:'N'}]},'N');
 X.addRecap(recap,{type:'end'},prev,{events:[]},'N');
 assert.deepEqual(X.recapItems(recap),[{kind:'hit',unitId:target,amount:2}]);
 assert.equal(X.recapTitle(recap,E.CA),'2 orders');
});
test('Rival-turn recap lists knockouts first, then hits and arrivals, from your side',()=>{
 const recap=X.newRecap(),prev={units:{'S:a':{},'S:b':{}},cardInstances:{}},next={units:{'S:b':{}},events:[{type:'damage',unitId:'S:a',sourceId:'N:x',amount:3},{type:'ko',unitId:'S:a'},{type:'damage',unitId:'S:b',sourceId:'N:x',amount:2},{type:'deploy',team:'N',unitId:'N:y'},{type:'damage',unitId:'N:x',sourceId:'N:x',amount:1}]};
 X.addRecap(recap,{type:'basic'},prev,next,'N');X.addRecap(recap,{type:'end'},prev,next,'N');
 assert.deepEqual(X.recapItems(recap),[{kind:'ko',unitId:'S:a',amount:3},{kind:'hit',unitId:'S:b',amount:2},{kind:'deploy',unitId:'N:y'}]);
 assert.equal(recap.commands,1,'Ending the turn is not an action');
});

test('Conceding names the side that gives up, even on the other side’s turn; older commands concede for the side to act',()=>{
 let s=E.createMatch({objective:'assault'});s=E.apply(s,{type:'end'});assert.equal(s.activeTeam,'N');
 assert.equal(E.apply(s,{type:'concede',team:'S'}).winner,'N');
 assert.equal(E.apply(s,{type:'concede'}).winner,'S');
 const ended=E.apply(s,{type:'concede',team:'S'});assert.equal(ended.resultReason,'concession');E.invariants(ended);
});

test('Arenas run in order: three rivals each, the next arena opens only after the last is cleared',()=>{
 assert.equal(A.ARENAS.length,5);assert.equal(A.ALL_OPPONENTS.length,15);assert.equal(new Set(A.ALL_OPPONENTS.map(o=>o.id)).size,15);
 assert.deepEqual(A.ARENAS.map(a=>a.opponents.length),[3,3,3,3,3]);
 assert.deepEqual(A.OPPONENTS,A.ARENAS[0].opponents,'The first arena keeps its original rivals');
 for(const o of A.ALL_OPPONENTS){const deck=E.completeDeck(A.opponentDeck(content,o.id));E.validateDeck(deck,{size:4});assert.equal(E.factionOf(deck),o.faction,o.id);
  assert.ok(content.maps?.[o.mapId]||content.assaultMaps?.[o.mapId]||JSON.stringify(content).includes(`"${o.mapId}"`),o.mapId);assert.equal(A.arenaOf(o.id).opponents.includes(o),true);}
 let p=A.emptyProgress();assert.deepEqual(A.ARENAS.map(a=>A.arenaStatus(p,a.id).open),[true,false,false,false,false]);
 for(const [i,o] of A.ARENAS[0].opponents.entries())p=A.settle(p,{arenaId:A.ARENA_ID,stageId:o.id,runId:'r'+i},{winner:'S',rounds:5}).progress;
 assert.deepEqual(A.ARENAS.map(a=>A.arenaStatus(p,a.id).open),[true,true,false,false,false]);
 let sum=A.summary(p);assert.deepEqual([sum.arenaIndex,sum.name,sum.cleared,sum.total,sum.complete,sum.nextOpponent],[1,'The Tool Shed',0,3,false,'night-shift']);assert.deepEqual(sum.badges,['Garden Champion']);
 assert.equal(A.stageStatus(p,'burrow-gang'),'locked');assert.equal(A.stageStatus(p,'night-shift'),'ready');
 assert.equal(A.settle(p,{arenaId:A.ARENA_ID,stageId:'stash-guard',runId:'skip'},{winner:'S',rounds:3}).changed,false,'Later arenas cannot be skipped to');
 for(const [i,o] of A.ALL_OPPONENTS.slice(3).entries()){
  p=A.settle(p,{arenaId:A.ARENA_ID,stageId:o.id,runId:'q'+i},{winner:'S',rounds:5}).progress;
  assert.deepEqual(A.ARENAS.map(a=>A.arenaStatus(p,a.id).open),[0,3,6,9,12].map(count=>count<=i+4));
 }
 sum=A.summary(p);assert.equal(sum.complete,true);assert.equal(sum.arenaIndex,4);assert.equal(sum.totalCleared,15);assert.deepEqual(sum.badges,['Garden Champion','Shed Champion','Backyard Legend','Keeper of the Light','Warden of the Pass']);
 assert.deepEqual(A.normalizeProgress({...p,completed:['fence-runners','wintermere']}).completed,['fence-runners'],'A gap in saved clears stops the path');
});

test('The daily battle is the same for everyone on a given day and its streak counts consecutive days won',()=>{
 const a=X.daily(content,'2026-11-17'),b=X.daily(content,'2026-11-17');assert.deepEqual(a,b);
 const days=[...Array(30)].map((_,i)=>X.daily(content,X.dayKey(new Date(2026,0,1+i))));
 for(const d of days){const you=content.assaultPresets.find(p=>p.id===d.south),rival=content.assaultPresets.find(p=>p.id===d.north);
  assert.ok(you&&rival&&you.faction!==rival.faction);assert.ok(['atrium','depot','crosscut'].includes(d.mapId));assert.ok(['standard','hard'].includes(d.difficulty));
  for(const deck of [you,rival])E.validateDeck(E.completeDeck(structuredClone(deck)),{size:4});}
 assert.ok(new Set(days.map(d=>d.south+d.north+d.mapId)).size>15,'Matchups vary from day to day');
 assert.equal(X.previousDay('2026-03-01'),'2026-02-28');assert.equal(X.previousDay('2027-01-01'),'2026-12-31');
 let r=X.emptyRecord();const win=(id,daily)=>{const res=X.settleRecord(r,{id,outcome:'win',faction:'robots',daily});r=res.record;return res;};
 assert.equal(win('d1','2026-11-15').dailyWin,true);assert.equal(win('d2','2026-11-15').dailyWin,false,'A second win the same day does not add to the streak');
 win('d3','2026-11-16');assert.deepEqual([r.daily.streak,r.daily.best,r.daily.wins],[2,2,2]);
 assert.deepEqual(X.dailyStatus(r,'2026-11-17'),{won:false,streak:2,best:2,wins:2});assert.equal(X.dailyStatus(r,'2026-11-16').won,true);
 assert.equal(X.dailyStatus(r,'2026-11-18').streak,0,'A missed day ends the streak');
 win('d4','2026-11-18');assert.deepEqual([r.daily.streak,r.daily.best],[1,2]);
 r=X.settleRecord(r,{id:'d5',outcome:'loss',daily:'2026-11-19'}).record;assert.equal(r.daily.last,'2026-11-18','Losses leave the daily streak alone');
 assert.deepEqual(X.normalizeRecord({version:1,daily:{last:'yesterday',streak:-1,best:2,wins:2}}).daily,{last:null,streak:0,best:2,wins:2});
});

test('Daily losses can be retried for a win without duplicating receipts, wins per day or streaks',()=>{
 const date='2026-12-27',initial={daily:date,rngByTeam:{S:41,N:22},mapId:'atrium',objective:'assault',difficulty:'standard'};
 const state={daily:date,globalTurn:5,players:{S:{faction:'robots'}},objective:'assault'};
 let raw=null;
 const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;}};
 const finish=(id,winner)=>{
  const start=structuredClone(initial);
  if(id)start.dailyAttemptId=id;
  return X.saveSoloRecord(storage,{...state,winner},X.soloRecordId(state,start));
 };
 assert.equal(X.soloRecordId(state,initial),'41-22-atrium-assault-standard-2026-12-27');
 assert.ok(finish(null,'N').changed,'prior save with the original deterministic ID');
 assert.equal(finish(null,'N').changed,false);
 assert.ok(finish('retry-one','S').dailyWin);
 assert.equal(finish('retry-one','S').changed,false,'recovering the same board is idempotent');
 const again=finish('retry-two','S');
 assert.equal(again.dailyWin,false);
 assert.deepEqual(again.record.daily,{last:date,streak:1,best:1,wins:1});
 assert.equal(again.record.games,3);
 assert.equal(again.record.losses,1);
 assert.equal(again.record.wins,2);
 assert.equal(finish(null,'N').changed,false,'legacy retry stays settled');
});

test('a draw breaks consecutive wins without breaking the daily calendar streak',()=>{
 let record=X.emptyRecord();
 for(const [id,outcome,daily] of [['a','win','2026-12-01'],['b','draw'],['c','win','2026-12-02']]){
  record=X.settleRecord(record,{id,outcome,daily}).record;
 }
 assert.deepEqual([record.streak,record.bestStreak,record.daily.streak],[1,1,2]);
});
