import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import worker from '../server/cloudflare-worker.mjs';import {accountPage} from '../dist/ferry/account.js';
const html=readFileSync(new URL('../dist/privacy/index.html',import.meta.url),'utf8'),app=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8'),sw=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8'),google=readFileSync(new URL('../dist/google-auth/index.html',import.meta.url),'utf8');
test('public privacy page explicitly describes actual stored Google and Relay account data and provides support',()=>{
 assert.match(html,/<title>Privacy Policy \| Relay Core Tactics<\/title>/);assert.match(html,/hash of Google's stable account identifier/);assert.match(html,/does not save your Google email address/);assert.match(html,/does not delete an account or online records/);assert.match(html,/no automatic account-deletion button/);assert.match(html,/mailto:daniel\.polonsky22@gmail\.com/);
 const link=/href="\.\/privacy\/">Privacy Policy<\/a>/g;
 assert.equal((app.match(link)||[]).length,1);
 const signed={online:true,name:'Player',general:'mechanarch',progress:null,sync:'',dot:'synced',rank:'',record:''};
 for(const view of [{online:true,mode:'signin'},{online:true,mode:'create'},{online:true,mode:'recover'},signed])assert.equal((accountPage(view).match(link)||[]).length,1);
 assert.match(google,/href="\.\.\/privacy\/">Privacy Policy<\/a>/);
 assert.doesNotMatch(html,/<script\b/i);
});
test('Worker returns standalone public privacy route without auth or collection store',async()=>{
 for(const path of ['/privacy/','/privacy/index.html']){
  let requested='';const r=await worker.fetch(new Request('https://relay.test'+path),{ASSETS:{fetch:async req=>{requested=new URL(req.url).pathname;return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});}}});
  assert.equal(r.status,200);assert.equal(requested,path);assert.match(await r.text(),/<h1>Privacy Policy<\/h1>/);
 }
});
test('PWA never replaces public privacy HTML or CSS with cached root game',()=>{
 const handlers={};vm.runInNewContext(sw,{self:{addEventListener:(k,f)=>handlers[k]=f},URL,location:{origin:'https://relay.test'}});
 for(const path of ['/privacy','/privacy/','/privacy/index.html','/privacy/privacy.css','/privacy/?review=1']){
  let responded=false;handlers.fetch({request:{method:'GET',url:'https://relay.test'+path,mode:'navigate'},respondWith(){responded=true}});assert.equal(responded,false,path);
 }
});
