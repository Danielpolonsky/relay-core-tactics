import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,existsSync} from 'node:fs';import vm from 'node:vm';import worker from '../server/cloudflare-worker.mjs';
const at=relative=>new URL('../dist/'+relative,import.meta.url),html=readFileSync(at('about/index.html'),'utf8'),css=readFileSync(at('about/about.css'),'utf8'),sw=readFileSync(at('sw.js'),'utf8');
test('public branded homepage gives purpose and optional Google data use with direct game and privacy links',()=>{
 assert.match(html,/<h1>Relay: Core Tactics<\/h1>/);assert.match(html,/turn-based strategy game/i);assert.match(html,/href="\.\.\/">Play Relay/);assert.match(html,/href="\.\.\/privacy\/">Privacy Policy/);assert.match(html,/Google sign-in is optional/);assert.match(html,/does not save your Google email address/);
 assert.doesNotMatch(html,/<script\b|<form\b/);assert.match(html,/name="viewport"/);assert.match(css,/@media\(max-width:600px\)/);
 for(const path of [...html.matchAll(/(?:src|href)="\.\.\/([^"]+)"/g),...css.matchAll(/url\('\.\.\/([^']+)'\)/g)])if(path[1]!=='privacy/')assert(existsSync(at(path[1])),path[1]);
});
test('Worker serves about homepage and stylesheet through public static routing without any auth/database binding',async()=>{
 for(const [path,body,type] of [['/about/',html,'text/html'],['/about/index.html',html,'text/html'],['/about/about.css',css,'text/css']]){let requested='';const r=await worker.fetch(new Request('https://relay.test'+path),{ASSETS:{fetch:async req=>{requested=new URL(req.url).pathname;return new Response(body,{headers:{'Content-Type':type}});}}});assert.equal(r.status,200);assert.equal(requested,path);assert.equal(await r.text(),body);}
});
test('installed game service worker does not replace about page with the game shell',()=>{
 const handlers={};vm.runInNewContext(sw,{self:{addEventListener:(k,f)=>handlers[k]=f},URL,location:{origin:'https://relay.test'}});
 for(const path of ['/about','/about/','/about/index.html','/about/about.css','/about/?review=1']){let responded=false;handlers.fetch({request:{method:'GET',url:'https://relay.test'+path,mode:'navigate'},respondWith(){responded=true}});assert.equal(responded,false,path);}
});

test('Update link bypasses stale caches and the active worker identifies its own release',()=>{
 const handlers={};
 vm.runInNewContext(sw,{self:{addEventListener:(name,fn)=>handlers[name]=fn},URL,location:{origin:'https://relay.test'}});
 for(const path of ['/about/update/','/about/update/update.js']){
  handlers.fetch({request:{method:'GET',url:'https://relay.test'+path},respondWith:()=>assert.fail('Updater must stay network-only')});
 }
 const replies=[],ports=[{postMessage:data=>replies.push(data)}];
 handlers.message({data:{type:'unrelated'},ports});
 handlers.message({data:{type:'relay-version'},ports});
 assert.deepEqual(replies,[sw.match(/const VERSION='([^']+)'/)[1]]);
});

test('Phone updater does not announce success until the activated release matches',async()=>{
 const updater=readFileSync(at('about/update/update.js'),'utf8');
 const version=sw.match(/const VERSION='([^']+)'/)[1];
 for(const current of [true,false]){
  const elements={'#retry':{},'#play':{},'#status':{}};
  const active={scriptURL:'https://relay.test/sw.js',state:'activated',
   addEventListener(){},removeEventListener(){},
   postMessage({type},[port]){
    assert.equal(type,'relay-version');
    port.postMessage(current?version:'relay-ferry-stale');
    port.close();
   }};
  let updates=0;
  const registration={active,scope:'https://relay.test/',async update(){updates++}};
  const context={URL,location:{href:'https://relay.test/about/update/'},MessageChannel,setTimeout,clearTimeout,
   document:{querySelector:key=>elements[key]},
   navigator:{serviceWorker:{getRegistration:async()=>registration}},
   fetch:async(url,options)=>{
    assert.equal(url.href,active.scriptURL);
    assert.equal(options.cache,'no-store');
    return new Response(sw);
   }};
  await vm.runInNewContext(updater,context);
  assert.equal(updates,1);
  assert.equal(elements['#retry'].hidden,current);
  assert.equal(elements['#play'].textContent,current?'Open Relay':'Back to Relay');
  if(current)assert.ok(elements['#status'].textContent.includes(JSON.parse(readFileSync(new URL('../package.json',import.meta.url))).version));
 }
});
