import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// The emulator has Chromium 95: structuredClone does not exist in either
// the main window or its independent Worker global. Reproduce before import.
const nativeClone=globalThis.structuredClone.bind(globalThis);
delete globalThis.structuredClone;
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));
const E=await import('../dist/engine.js');
const B=await import('../dist/bot.js');
const T=await import('../dist/tutorial.js');
const A=await import('../dist/arena.js');
E.configure(content);

test('legacy engine installs a non-aliasing plain-data clone',()=>{
 const shared={v:undefined,x:NaN,y:-0};const input={a:shared,b:shared,holes:[1,,3]};input.self=input;
 Object.defineProperty(input,'__proto__',{value:{safe:true},enumerable:true});
 const expected=nativeClone(input),actual=structuredClone(input);
 assert.deepEqual(actual,expected);
 assert.equal(actual.a,actual.b);
 assert.equal(actual.self,actual);
 assert.notEqual(actual.a,input.a);
 assert.equal(1 in actual.holes,false);
 assert.equal(Object.getPrototypeOf(actual),Object.prototype);
 assert.throws(()=>structuredClone({f(){}}),{name:'DataCloneError'});
 assert.throws(()=>structuredClone({s:Symbol()}),{name:'DataCloneError'});
});

test('legacy startup, move history, bot, tutorial and arena use real game data',()=>{
 const s=E.createMatch({objective:'assault',seed:123});
 E.invariants(s);
 const snapshot=structuredClone(s);
 assert.deepEqual(snapshot,nativeClone(s));
 assert.notEqual(snapshot.players.S.hand,s.players.S.hand);
 assert.equal(snapshot.players.S.hand.length,5);
 assert.ok(E.cells(s).length>50);
 const cmd={type:'end'};
 const n=E.apply(s,cmd);
 E.invariants(n);
 assert.deepEqual(n.history.at(-1),cmd);
 const search=B.createSearchState(n,0);
 assert.ok(search.players.N);
 const action=B.createBot()(n);
 assert.ok(action.type);
 E.invariants(E.apply(n,action));
 const t=T.makeTrack('core');E.invariants(t);
 assert.ok(A.opponentDeck(content,A.OPPONENTS[0].id).characters.length);
});
