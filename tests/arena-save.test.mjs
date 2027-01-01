import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {savePracticeResult} from '../dist/bot-opponent-ui.js';
import {attachPracticeBot,opponentDeck} from '../dist/bot-opponents.js';
import * as A from '../dist/arena.js';
import * as E from '../dist/engine.js';
import * as X from '../dist/extras.js';
import {createArena} from '../dist/arena-ui.js';

const content=JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url)));
E.configure(content);
const rival=A.OPPONENTS[0];
const run=runId=>({arenaId:A.ARENA_ID,stageId:rival.id,runId});
const deck=content.assaultPresets.find(d=>d.id==='assault_robots_easy');

// Independent boards and menus share one storage area, like two same-origin tabs.
function fixture(t){
 const data=new Map(),elements=new Map(),stage={dataset:{arenaStage:rival.id}};
 const el=s=>{if(!elements.has(s))elements.set(s,{});return elements.get(s);};
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};
 const mocks={
  localStorage:storage,document:{querySelector:el,querySelectorAll:()=>[stage],addEventListener(){}},
  window:{addEventListener(){},dispatchEvent(){}},MutationObserver:class{observe(){}}
 };
 for(const [key,value] of Object.entries(mocks)){
  const original=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>{if(original)Object.defineProperty(globalThis,key,original);else delete globalThis[key];});
 }
 function tab(){
  let board={};
  const ui=createArena({engine:E,content,modal(){},decks:()=>[],toast(){},snapshot:()=>board,
   resume:s=>{board=s;},launch:({arenaRun})=>start(arenaRun)});
  const save=()=>ui.saveMatch(board);
  function start(arenaRun){
   const state=E.createMatch({objective:'assault',mode:'solo',deploymentMode:'paid',firstTeam:'S',seed:67,
    mapId:rival.mapId,south:deck,north:A.opponentDeck(content,rival.id),difficulty:rival.difficulty});
   ui.attachMatch(state,arenaRun);
   board={state,initial:structuredClone(state),log:[]};
   save();
  }
  function move(command){board.state=E.apply(board.state,command);return save();}
  function brief(){ui.open();stage.onclick();}
  return {ui,start,save,brief,resume:window.RELAY_ARENA.resume,board:()=>board,
   deploy:i=>move(E.legalActions(board.state,{mode:'deploy',actorId:'S:zip'})[i]),
   undo:()=>{board.state=structuredClone(board.initial);return save();},
   finish:(team='S')=>move({type:'concede',team}),
   challenge:()=>{brief();el('#arena-battle').onclick();}};
 }
 return {tab,el,data,storage,bytes:()=>storage.getItem(A.MATCH_KEY),
  progress:()=>JSON.parse(storage.getItem(A.PROGRESS_KEY))};
}

test('Arena pagehide cannot roll back deployment, undo, or a same-length alternate deployment',t=>{
 const {tab,bytes,el}=fixture(t);
 const a=tab(),b=tab();
 a.start(run('first'));const initial=bytes();
 b.resume();b.deploy(0);const first=bytes();
 assert.equal(JSON.parse(first).state.history.length,1);
 a.ui.summary();
 assert.equal(a.save(),true,'stale save must not fall through to regular practice');
 assert.equal(bytes(),first);
 assert.match(el('#save-status').textContent,/SAVE CHANGED/);
 b.undo();const undone=bytes();
 assert.deepEqual(JSON.parse(undone).state,JSON.parse(initial).state);
 assert.notEqual(undone,initial,'undo must invalidate the original snapshot');
 a.deploy(1);assert.equal(bytes(),undone);
 b.deploy(0);a.resume();
 b.undo();b.deploy(1);const changed=bytes();
 assert.notDeepEqual(JSON.parse(first).state.history,JSON.parse(changed).state.history);
 a.save();assert.equal(bytes(),changed);
 a.resume();assert.deepEqual(a.board().state,JSON.parse(changed).state);
 a.save();assert.equal(bytes(),changed,'idempotent pagehide');
 a.undo();assert.equal(JSON.parse(bytes()).state.history.length,0);
});

test('Removed slots stay removed and a stale replacement prompt cannot erase another run',t=>{
 const {tab,data,bytes,el}=fixture(t);
 const a=tab(),b=tab();
 a.start(run('old'));b.resume();
 a.challenge();const staleReplace=el('#arena-replace').onclick;
 b.deploy(0);const latest=bytes();
 staleReplace();assert.equal(bytes(),latest);
 a.challenge();el('#arena-replace').onclick();
 const fresh=bytes();assert.notEqual(JSON.parse(fresh).state.arenaRun.runId,'old');
 b.save();assert.equal(bytes(),fresh);
 b.resume();assert.equal(b.board().state.arenaRun.runId,a.board().state.arenaRun.runId);
 data.delete(A.MATCH_KEY);
 assert.equal(a.ui.summary().hasSavedMatch,false);
 b.save();a.save();assert.equal(bytes(),null);
});

test('A stale result cannot settle or revive a superseded board and retries settle once per run',t=>{
 const {tab,bytes,progress}=fixture(t);
 const a=tab(),b=tab();
 a.start(run('one'));b.resume();b.deploy(0);
 const latest=bytes();
 a.finish();assert.equal(a.ui.current(a.board().state),false);
 assert.equal(a.ui.showResult(),true);
 assert.equal(progress(),null);
 assert.equal(bytes(),latest);
 b.finish();assert.equal(b.ui.current(b.board().state),true);
 b.ui.showResult();b.ui.open();a.ui.open();a.resume();
 assert.deepEqual(progress().settledRuns,['one']);
 assert.equal(progress().records[rival.id].losses,1);
 b.challenge();const retry=bytes();
 assert.notEqual(JSON.parse(retry).state.arenaRun.runId,'one');
 a.ui.showResult();a.save();assert.equal(bytes(),retry);
 b.finish();b.ui.showResult();b.ui.open();
 assert.equal(progress().records[rival.id].losses,2);
 assert.equal(progress().settledRuns.length,2);
});

test('A v1 save without revision remains resumable and repeated saves preserve its bytes',t=>{
 const {tab,bytes,storage}=fixture(t);
 tab().start(run('legacy'));
 const legacy=JSON.parse(bytes());delete legacy.revision;
 storage.setItem(A.MATCH_KEY,JSON.stringify(legacy));
 const a=tab();a.resume();a.save();
 assert.equal(bytes(),JSON.stringify(legacy));
 a.deploy(0);assert.ok(JSON.parse(bytes()).revision);
 assert.equal(a.ui.saveMatch({state:{}}),false);
});

test('Arena pause distinguishes refused writes from changed boards and clears the error on retry',t=>{
 const {tab,storage,bytes}=fixture(t),a=tab(),b=tab(),failures=[];
 const retry=()=>a.ui.saveMatch(a.board(),reason=>failures.push(reason));
 a.start(run('retry'));
 const before=bytes(),write=storage.setItem;
 storage.setItem=()=>{throw Error('quota');};
 a.deploy(0);
 assert.equal(retry(),true);
 assert.deepEqual(failures,['unavailable']);
 assert.equal(bytes(),before);
 storage.setItem=write;
 assert.equal(retry(),true);
 assert.equal(a.ui.current(a.board().state),true);
 assert.deepEqual(failures,['unavailable']);
 b.resume();b.undo();
 const newer=bytes();
 assert.equal(retry(),true);
 assert.deepEqual(failures,['unavailable','changed']);
 assert.equal(bytes(),newer);
});

test('Denied storage keeps play and results in the tab without writing a stale outcome',t=>{
 const {tab,storage,data,el}=fixture(t);
 storage.getItem=()=>{throw Error('storage unavailable');};
 const a=tab();a.start(run('memory'));a.deploy(0);a.finish();
 assert.equal(a.ui.showResult(),true);
 assert.equal(a.ui.current(a.board().state),false);
 assert.equal(el('#save-status').textContent,'SAVE UNAVAILABLE');
 assert.equal(a.ui.summary().hasSavedMatch,false);
 assert.equal(data.size,0);
});

test('A deck picker left open before a second tab settles cannot remove its record',t=>{
 const {tab,el,progress}=fixture(t);
 const chooser=tab(),player=tab();
 // Opening the challenge leaves the deck change callback registered.
 player.start(run('new'));
 chooser.brief();
 const update=el('#arena-deck').onchange;
 player.finish();player.ui.showResult();
 const settled=progress();
 el('#arena-deck').value='assault_rime_control';update();
 assert.equal(progress().selectedDeckId,'assault_rime_control');
 assert.deepEqual(progress().settledRuns,['new']);
 assert.deepEqual(progress().records,settled.records);
});

// Exercise the app's actual shared-record writer without starting a browser.
const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
const start=app.indexOf('function settleMatchRecord(){');
const settle=new Function('X','arena','state','initial','record',`
 const countBattle=()=>{},restored=true,onlineEnabled=false,tutorial=false,scene=false,replay=false,renderProfileChip=()=>{},practiceSlot=()=>'relay.match.v7';
 ${app.slice(start,app.indexOf('const plural=',start))}
 return settleMatchRecord();
`);
const record=()=>X.normalizeRecord(JSON.parse(localStorage.getItem(X.RECORD_KEY)));
const settleTab=t=>settle(X,t.ui,t.board().state,t.board().initial,record());
function denyWrite(storage,key){
 const write=storage.setItem;
 storage.setItem=(k,v)=>{
  if(k===key)throw new DOMException('quota','QuotaExceededError');
  write(k,v);
 };
 return ()=>{storage.setItem=write;};
}

test('A failed terminal write cannot settle the playable checkpoint in either record',t=>{
 const {tab,storage,bytes,progress,el}=fixture(t);
 const losing=tab();losing.start(run('quota'));
 const checkpoint=bytes(),restore=denyWrite(storage,A.MATCH_KEY);
 losing.finish();assert.equal(settleTab(losing),null);
 losing.ui.showResult();losing.ui.open();losing.challenge();
 assert.equal(losing.ui.current(losing.board().state),false);
 assert.equal(el('#save-status').textContent,'SAVE UNAVAILABLE');
 assert.equal(bytes(),checkpoint);
 assert.equal(record().games,0);
 assert.deepEqual(progress()?.settledRuns??[],[]);
 restore();
 const reader=tab();reader.resume();reader.deploy(0);reader.finish('N');
 settleTab(reader);reader.ui.showResult();
 assert.equal(record().wins,1);
 assert.equal(record().losses,0);
 assert.deepEqual(progress().completed,[rival.id]);
 assert.deepEqual(progress().settledRuns,['quota']);
 losing.ui.showResult();assert.equal(settleTab(losing),null);
 assert.equal(progress().records[rival.id].losses,0);
});

test('A failed progress write preserves the finished board until the result can be settled',t=>{
 const {tab,storage,bytes,progress}=fixture(t);
 const a=tab();a.start(run('retry'));
 const restore=denyWrite(storage,A.PROGRESS_KEY);
 a.finish('N');const ended=bytes();
 assert.equal(JSON.parse(ended).state.phase,'ended');
 settleTab(a);a.ui.showResult();a.challenge();
 assert.equal(bytes(),ended);
 assert.equal(progress(),null);
 restore();
 a.ui.open();
 assert.deepEqual(progress().completed,[rival.id]);
 assert.deepEqual(progress().settledRuns,['retry']);
 const b=tab();b.resume();settleTab(b);b.ui.showResult();
 assert.equal(progress().records[rival.id].wins,1);
 assert.equal(record().games,1);
 b.challenge();assert.notEqual(JSON.parse(bytes()).state.arenaRun.runId,'retry');
});

test('Ordinary Practice from an older tab keeps a newer Arena record and deduplicates both games',t=>{
 const {tab}=fixture(t);
 const initial=E.createMatch({objective:'assault',mode:'solo',deploymentMode:'paid',firstTeam:'S',
  seed:90,mapId:'atrium',south:deck,north:deck,difficulty:'standard'});
 const old=record(),a=tab();a.start(run('arena'));a.finish();
 settleTab(a);a.ui.showResult();
 const ended=E.apply(initial,{type:'concede',team:'S'});
 assert.equal(settle(X,null,ended,initial,old).changed,true);
 assert.equal(settle(X,null,ended,initial,old).changed,false);
 assert.equal(settleTab(a).changed,false);
 assert.equal(record().games,2);
 assert.equal(record().losses,2);
 assert.ok(record().settled.includes('arena'));
});

test('Retry during a read outage cannot replace an unsettled Arena win after access returns',t=>{
 const {tab,storage,bytes,el,progress}=fixture(t);
 const a=tab();a.start(run('won'));a.finish('N');
 const ended=bytes(),read=storage.getItem,write=storage.setItem;
 storage.getItem=storage.setItem=()=>{throw new DOMException('denied','SecurityError');};
 a.ui.showResult();el('#arena-next').onclick();el('#arena-battle').onclick();
 storage.getItem=read;storage.setItem=write;
 a.save();tab();
 assert.equal(JSON.parse(bytes()).state.arenaRun.runId,'won');
 assert.equal(bytes(),ended);
 assert.deepEqual(progress().completed,[rival.id]);
 assert.equal(record().wins,1);
 a.challenge();
 assert.notEqual(JSON.parse(bytes()).state.arenaRun.runId,'won');
 assert.equal(record().games,1);
});

test('A terminal board saved on the second attempt recovers its solo record exactly once',t=>{
 const {tab,storage,progress}=fixture(t);
 const a=tab();a.start(run('late'));
 const restore=denyWrite(storage,A.MATCH_KEY);
 a.finish('N');assert.equal(settleTab(a),null);restore();
 a.ui.showResult();
 assert.equal(record().wins,1);
 a.ui.open();tab().resume();a.challenge();
 assert.equal(record().games,1);
 assert.equal(progress().records[rival.id].wins,1);
});

test('A missing record is retried on reload before a replacement can retire the only result',t=>{
 const {tab,storage,bytes,progress}=fixture(t);
 const a=tab();a.start(run('recover-record'));a.finish('N');
 const restore=denyWrite(storage,X.RECORD_KEY);
 settleTab(a);a.ui.showResult();a.challenge();
 assert.equal(record().games,0);
 assert.equal(progress().records[rival.id].wins,1);
 assert.equal(JSON.parse(bytes()).state.arenaRun.runId,'recover-record');
 restore();
 const fresh=tab();
 assert.equal(record().wins,1);
 fresh.resume();fresh.challenge();
 assert.equal(record().games,1);
 assert.notEqual(JSON.parse(bytes()).state.arenaRun.runId,'recover-record');
});

test('Reopening the last Arena result after the recent solo history rolls over gives no extra win',t=>{
 const {tab,storage}=fixture(t);
 const a=tab();a.start(run('old-win'));a.finish('N');a.ui.showResult();
 const loss={...a.board().state,arenaRun:null,winner:'N'};
 for(let i=0;i<65;i++)X.saveSoloRecord(storage,loss,'ordinary-'+i);
 const before=record();
 assert.equal(before.games,66);
 assert.equal(before.wins,1);
 assert.ok(!before.settled.includes('old-win'));
 tab().resume();
 assert.deepEqual(record(),before);
});

test('A blocked progress read cannot make a second-rival win look settled',t=>{
 const {tab,storage,bytes,progress,el}=fixture(t);
 const a=tab();a.start(run('one'));a.finish('N');a.ui.showResult();
 const second=A.ALL_OPPONENTS[1];
 a.start({...run('two'),stageId:second.id});a.finish('N');
 const ended=bytes(),read=storage.getItem;
 storage.getItem=k=>{
  if(k===A.PROGRESS_KEY)throw new DOMException('denied','SecurityError');
  return read(k);
 };
 tab().challenge();
 assert.equal(bytes(),ended);
 storage.getItem=read;
 tab().ui.open();
 assert.deepEqual(progress().settledRuns,['one','two']);
 assert.deepEqual(progress().completed,[rival.id,second.id]);
 assert.equal(record().wins,2);
});

const recover=new Function('savePracticeResult','X','E','savedGame','practiceKey','practiceBytes','collectionUI',`
 let record=X.emptyRecord();const countBattle=()=>{},practiceSlot=()=>practiceKey;
 ${app.slice(app.indexOf('async function recoverPractice(){'),app.indexOf('function savePractice(){'))}
 return recoverPractice();
`).bind(null,savePracticeResult);
test('Practice recovery only counts eligible saved boards and survives a denied record write',async t=>{
 const {storage}=fixture(t);
 const initial=E.createMatch({objective:'assault',mode:'solo',firstTeam:'S',mapId:'atrium',south:deck,north:deck,seed:98});
 const state=E.apply(initial,{type:'concede',team:'S'});
 const check=async(board,first=initial)=>{
  const key='relay.match.v7',saved={version:1,initial:first,state:board,log:[]};
  const bytes=JSON.stringify(saved);storage.setItem(key,bytes);
  return recover(X,E,saved,key,bytes,{scope:'guest'});
 };
 for(const excluded of [initial,{...state,mode:'local'},{...state,botOpponentId:'named'},
  {...state,campaignRun:{}},{...state,arenaRun:run('not-practice')},{...state,boardTest:true}])await check(excluded);
 await check(state,{...initial,cabinetOwner:'acct:other'});
 assert.equal(record().games,0);
 const restore=denyWrite(storage,X.RECORD_KEY);
 assert.equal(await check(state),false);restore();
 assert.equal(await check(state),true);
 assert.equal(record().losses,1);
 for(let i=0;i<62;i++)X.saveSoloRecord(storage,{...state,arenaRun:run('arena-'+i)},'arena-'+i);
 assert.equal(await check(state),true);
 assert.equal(record().games,63);
 for(let i=0;i<60;i++)X.saveSoloRecord(storage,state,'other-'+i,'relay.match.v7:acct:b');
 assert.equal(await check(state),true);
 assert.equal(record().games,123,'returning to a guest board after 60 account matches must not count it twice');
});

test('A named rival result survives reload and a refused write without entering ordinary solo totals',async t=>{
 const {storage}=fixture(t),key='relay.match.v7',history='relay.practice-bot-record.v1';
 const initial=attachPracticeBot(E.createMatch({objective:'assault',mode:'solo',firstTeam:'S',mapId:'atrium',south:deck,north:opponentDeck('patch-pilot'),seed:99}),'patch-pilot');
 const state=E.apply(initial,{type:'concede',team:'S'});
 const saved={version:1,initial,state,log:[]},bytes=JSON.stringify(saved);
 const retry=()=>recover(X,E,saved,key,bytes,{scope:'guest'});
 storage.setItem(key,bytes);
 const restore=denyWrite(storage,history);
 assert.equal(await retry(),false);
 restore();
 assert.equal(await retry(),true);
 assert.equal(await retry(),true);
 assert.deepEqual(JSON.parse(storage.getItem(history)).results,[{id:'patch-pilot',result:'lost'}]);
 assert.equal(record().games,0);
});

test('Named rival history cannot be erased by a read failure or an invalid saved object',t=>{
 const {storage}=fixture(t),key='relay.practice-bot-record.v1';
 const initial=attachPracticeBot(E.createMatch({objective:'assault',mode:'solo',firstTeam:'S',mapId:'atrium',south:deck,north:opponentDeck('patch-pilot'),seed:102}),'patch-pilot');
 const state=E.apply(initial,{type:'concede',team:'S'});
 for(const bytes of ['{','null','{"results":[{"id":"previous"}]}']){
  storage.setItem(key,bytes);
  assert.equal(savePracticeResult(state,initial,storage),'failed');
  assert.equal(storage.getItem(key),bytes);
 }
 let writes=0;
 assert.equal(savePracticeResult(state,initial,{getItem(){throw Error('Read refused');},setItem(){writes++;}}),'failed');
 assert.equal(writes,0);
});
