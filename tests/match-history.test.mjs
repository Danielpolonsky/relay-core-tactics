import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {playerView} from '../server/rooms.mjs';
import {replayCursor} from '../dist/extras.js';
import {encodeReplay,decodeReplay,REPLAY_BYTES} from '../dist/portable-replay.js';
import {readHistory,rememberMatch,statistics,HISTORY_LIMIT,HISTORY_BYTES} from '../dist/match-history.js';
import {accountPage} from '../dist/ferry/account.js';

function storage(limit=Infinity){
 const data=new Map();
 return {data,getItem:key=>data.get(key)??null,setItem(key,text){
  if(text.length>limit)throw new DOMException('full','QuotaExceededError');
  data.set(key,text);
 }};
}
function match(seed,team='S',options={}){
 const initial=E.createMatch({objective:'assault',deploymentMode:'paid',seed,...options});
 return [E.apply(initial,{type:'concede',team}),initial];
}

test('guest, offline and signed-in Account pages have one history entry outside forms',()=>{
 for(const v of [{online:false},{online:true,mode:'signin'},{online:true,name:'Fixture',general:'mechanarch',record:'',rank:'Fixture'}]){
  const page=accountPage(v);
  assert.equal(page.match(/id="match-history"/g)?.length,1);
  assert.doesNotMatch(page.replace(/<form[^>]*>[\s\S]*?<\/form>/g,m=>m.includes('match-history')?'nested':''),/nested/);
 }
});
test('isolated local slots, replayable guest practice, no raw owner names or progression data',async()=>{
 const db=storage(),[state,start]=match(41);
 Object.assign(start,{cabinetOwner:'acct:private-name',cabinetRun:{token:'sensitive'},dailyAttemptId:'private-id',localCollectionRun:{deckId:'secret'}});
 assert.equal(await rememberMatch('guest',state,start,null,db),false);
 assert.equal(await rememberMatch('acct:private-name',state,start,null,db),true);
 assert.equal(await rememberMatch('acct:private-name',state,start,null,db),false);
 assert.deepEqual(await readHistory('guest',db),[]);
 assert.deepEqual(await readHistory('acct:other',db),[]);
 assert.equal((await readHistory('acct:private-name',db)).length,1);
 assert.doesNotMatch(JSON.stringify([...db.data]),/private-name|sensitive|private-id|secret|cabinet|localCollectionRun/);
 await assert.rejects(readHistory(null,db));
 const guest=match(20);
 await rememberMatch('guest',...guest,null,db);
 assert.equal(decodeReplay((await readHistory('guest',db))[0].replay).commands.length,1);
 assert.equal(db.data.size,2);
});
test('real redacted player views use seat-relative summaries only and deduplicate room updates',async()=>{
 const db=storage(),[state]=match(10,'S',{mode:'online'});
 const room=playerView({id:'private-room',phase:'ended',state,players:{S:{name:'private-player'},N:{name:'other-player'}}},'N');
 room.kind='ranked';room.reward={receipt:'private-reward'};
 assert.ok(room.state.players.S.hand[0].includes('hidden'));
 assert.equal(await rememberMatch('acct:fixture',room.state,null,room,db),true);
 assert.equal(await rememberMatch('acct:fixture',room.state,null,room,db),false);
 const [entry]=await readHistory('acct:fixture',db);
 assert.equal(entry.mode,'ranked');assert.equal(entry.result,'win');
 assert.equal(entry.replay,null);assert.equal(entry.faction,state.players.N.faction);
 assert.doesNotMatch(JSON.stringify(entry),/private-|other-player|hidden|reward|hand|cardInstances/);
 assert.throws(()=>encodeReplay(room.state,room.state));
});
test('win rates include draws, favorites count picks and hotseat games stay out',async()=>{
 const db=storage();
 for(const game of [match(1,'N'),match(2),match(3,'S',{mode:'local'})])await rememberMatch('guest',...game,null,db);
 const start=E.createMatch({objective:'assault',south:E.C.assaultPresets.find(d=>d.faction==='aliens')});
 let draw=start;
 for(let i=0;i<64;i++)draw=E.apply(draw,{type:'end'});
 assert.equal(draw.winner,null);
 await rememberMatch('guest',draw,start,null,db);
 const list=await readHistory('guest',db),stats=statistics(list);
 assert.equal(list.length,4);
 assert.deepEqual([stats.games,stats.wins,stats.draws,stats.losses,stats.rate],[3,1,1,1,33]);
 assert.deepEqual(Object.fromEntries(stats.factions.map(f=>[f.id,f.rate])),{robots:50,aliens:0});
 assert.equal(stats.favorites.length,4);
 const picked=list.find(r=>r.mode==='solo'&&r.faction==='robots').crew;
 assert.deepEqual(stats.favorites.map(u=>u.id).sort(),[...picked].sort());
 assert.ok(stats.favorites.every(u=>u.games===2));
 assert.equal(statistics([]).rate,null);
});
test('bounded storage evicts recordings before summaries and preserves unreadable data',async()=>{
 const db=storage();
 for(let i=1;i<=HISTORY_LIMIT+2;i++)await rememberMatch('guest',...match(i),null,db);
 const rows=await readHistory('guest',db);
 assert.equal(rows.length,HISTORY_LIMIT);
 assert.ok(Buffer.byteLength([...db.data.values()][0])<=HISTORY_BYTES);
 const tiny=storage(1024);
 await rememberMatch('guest',...match(99),null,tiny);
 assert.equal((await readHistory('guest',tiny))[0].replay,null);
 const key=[...tiny.data.keys()][0];tiny.data.set(key,'broken');
 await assert.rejects(rememberMatch('guest',...match(88),null,tiny));
 assert.equal(tiny.data.get(key),'broken');
});
test('fixed-stat opening and logged actions round trip through the real cursor without mutating the match',()=>{
 for(const options of [{objective:'assault',deploymentMode:'paid',firstTeam:'N'},{mode:'local',objective:'heist'}]){
  const initial=E.createMatch(options),move=E.legalActions(initial)[0];
  let final=E.apply(initial,move);
  for(const type of ['end','concede'])final=E.apply(final,{type});
  const before=JSON.stringify({initial,final});
  const file=decodeReplay(encodeReplay(initial,final)),seek=replayCursor(E,file.initial,file.commands);
  assert.deepEqual(seek(3),final);assert.deepEqual(seek(0),initial);
  assert.equal(JSON.stringify({initial,final}),before);
 }
});
test('reject altered state, unsupported rules, invalid choices, oversized and illegal journals',()=>{
 const [state,start]=match(21),text=encodeReplay(start,state);
 for(const change of [
  f=>f.game='other',f=>f.version=2,f=>f.token='private',f=>f.initial.contentHash='unknown',
  f=>f.initial.players.S.hand[0]=f.initial.players.N.hand[0],f=>f.initial.rngByTeam.N=-1,
  f=>f.initial.players.S.characterIds.reverse(),f=>Object.values(f.initial.units)[0].health++,
  f=>f.initial.mode='online',f=>f.initial.collectionRules={},f=>f.initial.reward={},
  f=>f.commands[0].team='X',f=>f.commands[0].name='private',f=>f.commands.push({type:'end'}),
  f=>f.commands=[{type:'constructor'}],f=>f.commands=[{type:'cycle',cardId:'N:c0'}],
  f=>f.commands=[{type:'basic',action:'step',actorId:'S:patch',path:Array(17).fill({q:0,r:0})}],
  f=>f.commands=[{type:'deploy',unitId:'S:patch',hex:{q:1,r:2,owner:'private'}}],
  f=>f.commands=Array(769).fill({type:'end'})
 ]){
  const f=JSON.parse(text);change(f);assert.throws(()=>decodeReplay(JSON.stringify(f)),String(change));
 }
 assert.throws(()=>decodeReplay(' '.repeat(REPLAY_BYTES)+text));
 assert.throws(()=>decodeReplay('{"game":'));
 assert.throws(()=>encodeReplay({...start,collectionRules:{}},state));
 assert.throws(()=>encodeReplay(start,{...state,history:[]}));
});

test('Practice sessions cannot enter history or statistics from either snapshot',async()=>{
 const local=storage(),ended={phase:'ended',winner:'S'};
 for(const kind of ['daily-tactic','custom-rival']){
  const practiceSession={kind};
  assert.equal(await rememberMatch('guest',{...ended,practiceSession},{},null,local),false);
  assert.equal(await rememberMatch('guest',ended,{practiceSession},null,local),false);
 }
 assert.equal(local.data.size,0);
});

test('an old reserve lineup and a neutral-first family deck share history without sharing receipts',async()=>{
 const db=storage(),opts={objective:'assault',mode:'solo',deploymentMode:'paid',seed:10007};
 const legacy=E.createMatch({...opts,familyVersion:0,south:{characters:['wisp','stalker','vesper','leech']}});
 const end=s=>E.apply(s,{type:'concede',team:'N'});
 assert.equal(await rememberMatch('guest',end(legacy),legacy,null,db),true);
 const [old]=await readHistory('guest',db);
 assert.equal(old.faction,'aliens');
 assert.equal(old.familyVersion,undefined);
 assert.deepEqual(decodeReplay(old.replay).initial,legacy);
 if(E.C.familyVersion===1){
  const fresh=E.createMatch({...opts,south:{characters:['zip','wisp','patch','ram']}});
  assert.equal(await rememberMatch('guest',end(fresh),fresh,null,db),true);
  const [current,prior]=await readHistory('guest',db);
  assert.deepEqual(prior,old);
  assert.equal(current.faction,'robots');
  assert.equal(current.familyVersion,1);
  assert.deepEqual(decodeReplay(current.replay).initial,fresh);
  for(const [row,other] of [[current,legacy],[old,fresh]]){
   const file=JSON.parse(row.replay);
   file.initial.contentHash=other.contentHash;
   assert.throws(()=>decodeReplay(JSON.stringify(file)));
   assert.equal(E.C.familyVersion,1);
  }
 }
});
