import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as A from '../dist/arena.js';
import * as E from '../dist/engine.js';
import * as X from '../dist/extras.js';
import {createArena} from '../dist/arena-ui.js';

const content=JSON.parse(readFileSync(new URL('../dist/content.json',import.meta.url)));
const app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8');
E.configure(content);
const rival=A.OPPONENTS[0],deck=content.assaultPresets.find(d=>d.id==='assault_robots_easy');
const {MATCH_KEY:M,PROGRESS_KEY:P}=A,R=X.RECORD_KEY;
const progressNote='Arena progress not saved',recordNote='Local record not saved';
const part=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return app.slice(i,j);};
const drain=async()=>{for(let i=0;i<4;i++)await new Promise(done=>setImmediate(done));};

// Use the app's own result wiring, with rendering and timers left out.
const mount=new Function('E','X','createArena','content','modal','$','activeDeck',`
 let state,initial,log,restored=false,scene,replay,tutorial,onlineEnabled=false,ticket=0,busy,lastUndo,handView,botTimer,
  setupObjective,record=X.normalizeRecord(JSON.parse(localStorage.getItem(X.RECORD_KEY)));
 const noop=()=>{},countBattle=noop,clearSelection=noop,drawTiles=noop,closeModal=noop,renderProfileChip=noop,toast=noop,CH=E.CH,
  Field={crewPortrait:()=>''},esc=String;
 ${part('function resumeArenaMatch(saved)',"window.addEventListener('relay:arena-free-play'")}
 ${part('function settleMatchRecord(){','// Today\'s daily battle:')}
 const arena=createArena({engine:E,content,modal,toast,activeDeck,decks:()=>[],closeModal,launch:noop,resume:resumeArenaMatch,
  snapshot:()=>({state,initial,log,tutorial,scene,replay}),${part('onRecord:(res,board)=>{',',topExtra:')}});
 return {arena,start(first,run){state=first;arena.attachMatch(state,run);initial=structuredClone(state);log=[];restored=true;arena.saveMatch({state,initial,log});},
  concede(team){state=E.apply(state,{type:'concede',team});arena.saveMatch({state,initial,log});},
  result(){arena.showResult();},
  ordinary(id,winner){return X.saveSoloRecord(localStorage,{...state,arenaRun:null,winner},id).pending;}};
`);

function fixture(t){
 const data=new Map(),blocked=new Set();
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(blocked.has(k))throw new DOMException('quota','QuotaExceededError');data.set(k,String(v));}};
 let queue=Promise.resolve(),intercept=null;
 const locks={request(key,write){const task=queue.then(()=>intercept?intercept(write):write());queue=task.catch(()=>{});return task;}};
 let html='',nodes=new Map();
 const $=s=>{
  if(s==='.rs-side .rs-record')return line(html)?{remove(){html=html.replace(line(html),'');}}:null;
  if(s==='[data-arena-notes]')return html.includes('data-arena-notes')?{set innerHTML(v){html=html.replace(/(<div data-arena-notes[^>]*>).*?<\/div>/s,(_,tag)=>tag+v+'</div>');}}:null;
  if(!nodes.has(s))nodes.set(s,{});return nodes.get(s);
 };
 const mocks={localStorage:storage,document:{querySelector:$,querySelectorAll:()=>[],addEventListener(){}},
  window:{addEventListener(){},dispatchEvent(){},navigator:{locks}},MutationObserver:class{observe(){}}};
 for(const [key,value] of Object.entries(mocks)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key];});
 }
 function tab(){
  const ui=mount(E,X,createArena,content,markup=>{html=markup;nodes=new Map();},$,()=>deck),{open,resume}=window.RELAY_ARENA;
  return {...ui,open,view:resume,play(runId,loser){
   const state=E.createMatch({objective:'assault',mode:'solo',deploymentMode:'paid',firstTeam:'S',seed:67,mapId:rival.mapId,
    south:deck,north:A.opponentDeck(content,rival.id),difficulty:rival.difficulty});
   ui.start(state,{arenaId:A.ARENA_ID,stageId:rival.id,runId});ui.concede(loser);ui.result();
  }};
 }
 const json=k=>JSON.parse(data.get(k)??'null');
 return {tab,data,blocked,record:()=>json(R),progress:()=>json(P),match:()=>json(M),html:()=>html,
  notes:()=>[progressNote,recordNote].map(n=>html.includes(n)),intercept:fn=>{intercept=fn;}};
}
const line=html=>html.match(/<div class="rs-record.*?<\/div>/s)?.[0];

test('A finished result keeps its stored record line after a reload without new highlights',async t=>{
 const f=fixture(t);let a=f.tab();
 a.play('one','N');assert.match(line(f.html()),/New title: Sprout/);await drain();
 a.play('two','N');assert.match(line(f.html()),/2 in a row · best yet/);await drain();
 const bytes=[...f.data];
 for(let i=0;i<2;i++){
  a=f.tab();await drain();a.open();a.view();
  assert.match(line(f.html()),/Sprout.*2 wins.*2 in a row</s);
  assert.doesNotMatch(f.html(),/New title|best yet|rs-daily/);
  await drain();assert.deepEqual([...f.data],bytes);
 }
});

test('Reopening a result in the same tab shows current totals rather than an old snapshot',async t=>{
 const f=fixture(t),a=f.tab();
 a.play('one','N');await drain();
 await a.ordinary('later','S');await drain();
 a.view();await drain();
 assert.match(line(f.html()),/2 wins/);assert.equal(f.record().games,2);
});

test('A refused shared write warns on the open result and clears when its retry finishes',async t=>{
 const f=fixture(t),a=f.tab();
 f.blocked.add(R);a.play('one','N');
 assert.deepEqual(f.notes(),[false,false]);await drain();
 assert.deepEqual(f.notes(),[false,true],'the visible result was updated in place');
 assert.equal(line(f.html()),undefined,'failed writes cannot leave a new title on the result');
 for(let i=0;i<3;i++){a.open();a.view();await drain();}
 assert.deepEqual(f.notes(),[false,true]);assert.equal(f.record(),null);
 f.blocked.clear();a.open();a.view();
 assert.ok(line(f.html()),'the retried result keeps its line while the write is queued');
 await drain();
 assert.deepEqual(f.notes(),[false,false],'no extra visit is needed');
 a.view();a.open();await drain();
 const r=f.record();assert.deepEqual([r.games,r.wins,r.streak,r.lastArenaRun],[1,1,1,'one']);
 assert.equal(f.progress().records[rival.id].wins,1);assert.deepEqual(f.progress().settledRuns,['one']);
});

test('Progress and shared record failures recover independently',async t=>{
 for(const first of [P,R]){
  const f=fixture(t),a=f.tab();
  f.blocked.add(P).add(R);a.play('one','N');await drain();
  assert.deepEqual(f.notes(),[true,true]);
  f.blocked.delete(first);a.open();await drain();
  assert.deepEqual(f.notes(),first===P?[false,true]:[true,false]);
  f.blocked.clear();a.open();await drain();
  assert.deepEqual(f.notes(),[false,false]);
  assert.equal(f.record().games,1);assert.deepEqual(f.progress().settledRuns,['one']);
  assert.equal(f.progress().records[rival.id].wins,1);
 }
});

test('An unsaved final board is not hidden by a clean shared record',async t=>{
 const f=fixture(t),a=f.tab();
 a.play('one','S');await drain();
 const before=f.record();
 f.blocked.add(M);a.play('two','N');await drain();
 assert.deepEqual(f.notes(),[true,false]);assert.deepEqual(f.record(),before);
 f.blocked.clear();a.result();await drain();a.open();await drain();
 assert.deepEqual(f.notes(),[false,false]);assert.equal(f.record().games,2);
});

test('A failed attempt stays quiet once another writer has stored the same receipt',async t=>{
 const f=fixture(t),a=f.tab();
 f.intercept(write=>{write();throw Error('lost after storing');});
 a.play('one','N');await drain();
 assert.deepEqual(f.notes(),[false,false]);assert.equal(f.record().games,1);
});

test('A late failure from an older run does not mark a newer battle',async t=>{
 const f=fixture(t),a=f.tab();let release;
 const held=new Promise(done=>{release=done;});
 f.intercept(async()=>{await held;throw Error('quota');});
 a.play('one','N');
 const next=f.match();next.state.arenaRun.runId=next.initial.arenaRun.runId='two';
 next.state=structuredClone(next.initial);f.data.set(M,JSON.stringify(next));
 a.open();release();await drain();
 assert.deepEqual(f.notes(),[false,false]);assert.equal(f.match().state.arenaRun.runId,'two');
});
