import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {moduleEncoder} from '../tools/standalone-engine-modules.mjs';import content from '../dist/content.json' with {type:'json'};
const d=new URL('../dist/',import.meta.url);const read=n=>readFileSync(new URL(n,d),'utf8');
test('private offline asset set contains every actual progression module including faction modules',()=>{
 const actual=readdirSync(new URL('progression/',d)).filter(x=>x.endsWith('.js')).map(x=>'progression/'+x).sort(),code=read('sw.js'),match=code.match(/^const PROGRESSION_MODULES=(\[[^\n]+?\]);$/m);
 assert(match);assert.deepEqual(JSON.parse(match[1]),actual);
});
test('single-file module worker uses the real assembled engine and returns a legal paid response',async()=>{
 const embed=moduleEncoder(read,code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 const E=await import(embed('engine.js'));E.configure(content);const game=E.createMatch({objective:'assault',seed:37,difficulty:'very-easy'});
 let out;globalThis.self={postMessage(v){out=v;}};
 try{await import(embed('bot-worker.js'));globalThis.self.onmessage({data:{content,state:game,ticket:8}});assert.equal(out.ticket,8);assert.equal(out.error,undefined);assert.ok(out.action);E.invariants(E.apply(game,out.action));}
 finally{delete globalThis.self;}
});
