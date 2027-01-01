import test from 'node:test';
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {replayCursor} from '../dist/extras.js';
import {rememberMatch,readHistory,statistics} from '../dist/match-history.js';
import {checkSavedBattle,encodeReplay,decodeReplay} from '../dist/portable-replay.js';

E.configureClient(content);
const reload=value=>JSON.parse(JSON.stringify(value));
function storage(){
 const data=new Map();
 return {getItem:key=>data.get(key)??null,setItem:(key,text)=>data.set(key,text)};
}
function mockLocks(t,request){
 const prior=Object.getOwnPropertyDescriptor(globalThis,'navigator');
 t.after(()=>{
  if(prior)Object.defineProperty(globalThis,'navigator',prior);
  else delete globalThis.navigator;
 });
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request}}});
}

// Play through paid deployment, a cycle, a mid-match save and Overdrive
// all the way to a general knockout. No injected board positions or stats.
function battle(){
 const initial=E.createMatch({objective:'assault',deploymentMode:'paid',seed:7321});
 let state=initial;
 const act=c=>{state=E.apply(state,c)};
 const round=()=>{act({type:'end'});act({type:'end'})};
 act({type:'deploy',unitId:'S:zip',hex:{q:0,r:3}});
 act({type:'cycle',cardId:'S:c11'});
 act({type:'end'});
 act({type:'deploy',unitId:'N:mycel',hex:{q:4,r:-3}});
 act({type:'end'});
 const actorId='S:zip',targetId=E.general(state,'N').id;
 act({type:'basic',action:'step',actorId,path:[{q:1,r:2},{q:1,r:1},{q:1,r:0}]});
 round();
 act({type:'basic',action:'step',actorId,path:[{q:2,r:-1},{q:2,r:-2},{q:2,r:-3}]});
 const saved=reload({initial,state});
 checkSavedBattle(saved.initial,saved.state);
 state=saved.state;
 while(state.phase==='actions'){
  if(E.ultimateTargets(state).length)act({type:'ultimateSignal',targetId:actorId});
  act({type:'basic',action:'jab',actorId,targetId});
  if(state.phase==='actions'&&E.activeUltimate(state,state.units[actorId]))act({type:'basic',action:'jab',actorId,targetId});
  if(state.phase==='actions')round();
 }
 assert.equal(state.winner,'S');
 assert.equal(state.ultimates.S.signalled,true);
 return {...saved,ended:reload(state)};
}

const {initial,state,ended}=battle();
async function roundTrip(db){
 assert.equal(await rememberMatch('guest',ended,initial,null,db),true);
 assert.equal(await rememberMatch('guest',reload(ended),reload(initial),null,db),false);
 const rows=await readHistory('guest',db);
 assert.equal(statistics(rows).wins,1);
 assert.equal(rows[0].replay,encodeReplay(initial,ended));
 const file=decodeReplay(rows[0].replay),seek=replayCursor(E,file.initial,file.commands);
 assert.deepEqual(reload(seek(file.commands.length)),ended);
 assert.deepEqual(reload(seek(state.history.length)),state);
 assert.deepEqual(seek(0),initial);
 assert.deepEqual(reload(seek(file.commands.length)),ended);
 assert.deepEqual(await readHistory('guest',db),rows);
}

test('a played victory survives archive, export, import, rewind and reload',async()=>{
 await roundTrip(storage());
});

test('a browser denying Web Locks can still archive and replay a local victory',async t=>{
 mockLocks(t,async()=>{throw new DOMException('Lock denied','SecurityError')});
 await roundTrip(storage());
});

test('an error inside the history lock never retries the write outside it',async t=>{
 mockLocks(t,async(key,commit)=>commit());
 let attempts=0;
 const db={...storage(),setItem(){attempts++;throw Error('Storage denied')}};
 await assert.rejects(rememberMatch('guest',ended,initial,null,db),/Storage denied/);
 assert.equal(attempts,1);
});

test('a damaged journal cannot be offered for resume and then fail on the next move or replay',()=>{
 const broken={...state,history:null};
 assert.throws(()=>checkSavedBattle(initial,broken));
 const truncated={...state,history:state.history.slice(1)};
 assert.throws(()=>encodeReplay(initial,truncated));
 assert.throws(()=>checkSavedBattle(initial,truncated));
 assert.throws(()=>checkSavedBattle(initial,{...state,history:state.history.with(0,null)}));
});

test('a saved hand cannot make a rival card playable after reload',()=>{
 const damaged=reload(state);
 damaged.players.S.hand[0]=damaged.players.N.hand[0];
 assert.throws(()=>checkSavedBattle(initial,damaged));
});

test('a pass-and-play save with two phase gates attached to one card resumes and replays',()=>{
 const south=structuredClone(content.assaultPresets.find(d=>d.id==='assault_robots_easy'));
 south.commonCards[0]='build_phase_gate';
 const start=E.createMatch({objective:'assault',mode:'local',deploymentMode:'paid',seed:7321,south});
 let board=E.apply(start,{type:'deploy',unitId:'S:zip'});
 board=E.apply(E.apply(board,{type:'end'}),{type:'end'});
 const [build]=E.legalActions(board,{actorId:'S:zip',cardId:'S:c4'});
 board=reload(E.apply(board,build));
 assert.equal(E.structures(board,'S').length,2);
 checkSavedBattle(reload(start),board);
 const next=E.apply(board,{type:'end'});
 const file=decodeReplay(encodeReplay(start,next));
 assert.deepEqual(reload(replayCursor(E,file.initial,file.commands)(file.commands.length)),reload(next));
});
