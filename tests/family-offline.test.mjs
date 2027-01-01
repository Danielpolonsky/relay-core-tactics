import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setImmediate as tick} from 'node:timers/promises';
import {packPNG,unpackPNG} from '../build-standalone.mjs';

const root=new URL('../dist/',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const source=read('sw.js').toString();
const scope='https://example.invalid/projects/relay/';
const targets=['ferry/crew/families.js','ferry/mantle-cards-7.webp',
 ...readdirSync(new URL('family/',root),{recursive:true,withFileTypes:true}).filter(x=>x.isFile())
 .map(x=>[relative(fileURLToPath(root),x.parentPath).split(sep).join('/'),x.name].join('/'))];

function harness({failure,online=true}={}){
 const events={},stores=new Map(),fetched=[],copied=[],messages=[];
 const stats={pending:0,max:0,skip:0,claim:0};
 const deny=()=>{throw new DOMException('Storage denied','SecurityError')};
 class LocalRequest{
  constructor(url,options={}){
   this.path=new URL(url,scope).pathname.slice(new URL(scope).pathname.length)||'./';
   this.url=new URL(url,scope).href;this.method='GET';Object.assign(this,options);
  }
 }
 const self={registration:{scope},addEventListener:(event,handler)=>events[event]=handler,
  skipWaiting(){stats.skip++},clients:{claim(){stats.claim++},matchAll:async()=>[{postMessage:v=>messages.push(v.type)}]}};
 const caches={
  keys:async()=>[...stores.keys()],
  delete:async key=>{assert.equal(stats.pending,0,'deletion raced a cache write');return stores.delete(key)},
  open(key){
   if(failure==='open')deny();
   if(!stores.has(key))stores.set(key,new Map());
   const map=stores.get(key);
   return Promise.resolve({
    match(req){if(failure==='match')deny();return Promise.resolve(map.get(req.path||req))},
    put(name,value){if(failure==='put')deny();copied.push(name);map.set(name,value);return Promise.resolve()},
    async add(req){
     assert.equal(req.cache,'reload');
     stats.max=Math.max(stats.max,++stats.pending);
     try{
      await tick();
      if(failure===req.path)throw Error('Incomplete release');
      fetched.push(req.path);map.set(req.path,'fresh:'+req.path);
     }finally{stats.pending--}
    }
   });
  }
 };
 const env={self,location:new URL(scope),URL,Request:LocalRequest,Response,
  caches,deny,
  fetch:async()=>{if(!online)throw Error('Offline');return new Response('network')}};
 // Define throwing accessors inside this realm. Node's context proxy
 // otherwise translates the exception into an unbound global.
 const prefix=failure==='getter'?"Object.defineProperty(globalThis,'caches',{get:deny});\n":'';
 const {VERSION,PRIOR,ASSETS,UPDATED,optionalArt}=runInNewContext(prefix+source+'\n;({VERSION,PRIOR,ASSETS,UPDATED,optionalArt})',env);
 const dispatch=async event=>{
  let work;events[event]({waitUntil:p=>work=p});assert.ok(work);return work;
 };
 async function load(name,mode='same-origin'){
  let response;const writes=[];
  events.fetch({request:new LocalRequest(name,{mode}),respondWith:p=>response=p,waitUntil:p=>writes.push(p)});
  await Promise.all(writes);return response;
 }
 return {version:VERSION,prior:PRIOR,assets:new Set(ASSETS),updated:UPDATED,optionalArt,stores,fetched,copied,stats,messages,dispatch,load};
}

test('family upgrades respect the exact predecessor, repair cache misses and switch only after installation',async()=>{
 const h=harness({online:false});
 const old=new Map([...h.assets].map(n=>[n,'prior:'+n]));
 old.delete('engine.js');old.delete('ferry/land0.png');
 h.stores.set(h.prior,old);h.stores.set('another-app',new Map());
 await h.dispatch('install');
 assert.equal(h.stats.skip,1);assert.ok(h.stats.max>0&&h.stats.max<=4);
 assert.equal(h.stores.get(h.prior),old);assert.equal(h.stats.claim,0);
 assert.ok(h.fetched.includes('ferry/land0.png'));
 // The predecessor already has the family art and rules. Check both cache
 // hits and repairs, independently of the release pins in menu-assets.
 for(const file of new Set([...targets,...h.updated,'engine.js'])){
  assert.ok(h.assets.has(file),file);
  const refresh=h.updated.has(file)||!old.has(file);
  // Changed art that is only fetched on demand is left behind, not installed: its next use downloads the new one.
  if(refresh&&h.optionalArt(file)){assert.ok(!h.fetched.includes(file)&&!h.copied.includes(file),file);continue}
  assert.equal(h.fetched.includes(file),refresh,file);
  assert.equal(h.copied.includes(file),!refresh,file);
  assert.equal(await h.load(file+'?revision=1'),(refresh?'fresh:':'prior:')+file);
 }
 const missing=harness({online:false});
 const partial=new Map(old);
 for(const file of targets)partial.delete(file);
 missing.stores.set(missing.prior,partial);
 await missing.dispatch('install');
 for(const file of targets){
  assert.ok(missing.fetched.includes(file)&&!missing.copied.includes(file),file);
  assert.equal(await missing.load(file+'?revision=1'),'fresh:'+file);
 }
 for(const file of h.assets){
  if(h.updated.has(file)||!old.has(file))assert.ok(!h.copied.includes(file),file);
  else assert.ok(h.copied.includes(file),file);
 }
 await h.dispatch('activate');
 assert.equal(h.stats.claim,1);assert.deepEqual(h.messages,['relay-update']);
 assert.deepEqual([...h.stores.keys()].sort(),['another-app',h.version].sort());
 const stale=harness();stale.stores.set('relay-ferry-20261228-card-art-1',old);
 await stale.dispatch('install');assert.equal(stale.copied.length,0);
 assert.deepEqual(new Set(stale.fetched),new Set([...stale.assets].filter(x=>!stale.optionalArt(x))));
});

test('a missing family dependency or failed copy rolls back before skipping the waiting phase',async()=>{
 for(const failure of ['family/runtime.js','ferry/crew/families.js','ferry/mantle-cards-7.webp','put']){
  const h=harness({failure}),prior=new Map([['ferry/land0.png','existing']]);
  h.stores.set(h.prior,prior);
  await assert.rejects(h.dispatch('install'),/Incomplete release|Storage denied/);
  assert.equal(h.stats.pending,0);assert.equal(h.stats.skip,0);assert.equal(h.stats.claim,0);
  assert.deepEqual([...h.stores.keys()],[h.prior]);assert.equal(prior.get('ferry/land0.png'),'existing');
 }
});

test('CacheStorage denial keeps network responses usable and returns 503 offline',async()=>{
 for(const failure of ['getter','open','match','put']){
  for(const online of [true,false]){
   const h=harness({failure,online});
   if(failure==='getter'||failure==='open')await assert.rejects(h.dispatch('install'),/Storage denied/);
   for(const [name,mode] of [['?tab=decks','navigate'],['campaign/','navigate'],['family/runtime.js'],['regal-detail-assets/bastion.webp']]){
    const response=await h.load(name,mode);
    assert.equal(response.status,online?200:503);
    assert.equal(await response.text(),online?'network':'Offline');
   }
  }
 }
});

test('standalone PNG encoding round-trips every sheet and every bit alignment without HTML escapes',()=>{
 const bytes=read('ferry/land0.png');
 const check=data=>{
  const encoded=packPNG(data);
  assert.doesNotMatch(encoded,/[<"\\]/);
  assert.deepEqual(Buffer.from(unpackPNG(encoded,data.length)),data);
 };
 for(let n=0;n<=26;n++)check(bytes.subarray(0,n));
 for(const f of readdirSync(new URL('ferry/',root)))if(f.endsWith('.png'))check(read('ferry/'+f));
});
