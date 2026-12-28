// The test runner has no network transport. Execute the installed service worker's
// real install/fetch handlers against the local release tree. This checks the
// cache contents and navigation semantics, not a browser's installation UI.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const dist=path.resolve(import.meta.dirname,'../dist');
const read=name=>fs.readFileSync(path.join(dist,name));
const origin='https://relay.test/';
const local=name=>new URL(name,origin).pathname.slice(1);
const page=read('index.html').toString();

test('the home-screen manifest, icons and iOS launch images exist at their declared sizes',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.display,'standalone');
 assert.equal(manifest.start_url,'./');
 assert.equal(manifest.scope,'./');
 assert.ok(manifest.icons.some(i=>i.purpose==='maskable'));
 for(const icon of manifest.icons){
  const data=read(icon.src);
  if(icon.type==='image/png')assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),icon.sizes,icon.src);
  else assert.match(data.toString(),/<svg\b/);
 }
 for(const [,src] of page.matchAll(/href="((?:icons|splash)\/[^"]+)"/g)){
  const data=read(src);
  const size=src.match(/launch-(\d+x\d+)\.png/);
  if(size)assert.equal(data.readUInt32BE(16)+'x'+data.readUInt32BE(20),size[1],src);
 }
});

test('offline service worker resolves both entry points and every referenced file in the Ferry shell and CSS',async()=>{
 const listeners={},stored=new Set(),misses=[];
 let installedBytes=0;
 const address=req=>local(req.url||req);
 class LocalRequest{
  constructor(url){this.url=new URL(url,origin).href;this.method='GET'}
 }
 const cache={
  async add(req){
   const key=address(req),file=key.endsWith('/')||!key?key+'index.html':key;
   assert.ok(fs.statSync(path.join(dist,file)).isFile(),'missing precache file '+file);
   installedBytes+=fs.statSync(path.join(dist,file)).size;
   stored.add(key);
  },
  async match(req){return stored.has(address(req))?address(req)||'index.html':undefined}
 };
 const self={registration:{scope:origin},addEventListener(name,fn){listeners[name]=fn},skipWaiting(){}};
 vm.runInNewContext(read('sw.js').toString(),{self,URL,location:new URL(origin),Request:LocalRequest,Response,caches:{open:async()=>cache,keys:async()=>[]},fetch:async req=>{misses.push(address(req));throw Error('Offline')}});
 let install;
 listeners.install({waitUntil:job=>install=job});
 await install;
 assert.ok(installedBytes<56*1024*1024,'Release download exceeds 56 MiB before compression');
 assert.ok(![...stored].some(file=>file.startsWith('foliage/locked/')||file.startsWith('foliage-atmosphere/')||file==='garden/menu-first-paint.bin'));
 assert.deepEqual([...stored].filter(file=>file.startsWith('regal-detail-assets/')).sort(),['gold-plaque','heart','paper'].map(file=>'regal-detail-assets/'+file+'.webp'));
 const load=async(name,navigation=false)=>{
  const request=new LocalRequest(name);
  if(navigation)request.mode='navigate';
  let response;
  listeners.fetch({request,respondWith:job=>response=job,waitUntil(){}});
  return await response;
 };
 assert.equal(await load('?tab=decks',true),'index.html');
 assert.equal(await load('campaign/index.html?play=ranked',true),'campaign/');
 // Bare directory links must not open the cached Home page.
 for(const suffix of ['', '?from=inbox&label=one%20two']){
  const redirect=await load('campaign'+suffix,true);
  assert.equal(redirect.status,302);
  assert.equal(redirect.headers.get('location'),origin+'campaign/'+suffix);
  assert.equal(await load('campaign/'+suffix,true),'campaign/');
  for(const callback of ['google-auth','google-auth/','google-auth/index.html'])
   assert.equal(await load(callback+suffix,true),undefined);
 }
 assert.equal(await load('api/progression'),undefined);
 assert.equal(await load('.netlify/functions/relay-accounts'),undefined);
 const links=[...page.matchAll(/(?:href|src)="([^"#]+)"/g)].map(m=>m[1]).filter(f=>!f.startsWith('splash/'));
 const files=new Set([...links,'bot-worker.js','content.json','lessons.json']);
 for(const file of fs.readdirSync(path.join(dist,'ferry'),{recursive:true,withFileTypes:true}))if(file.isFile())files.add(path.relative(dist,path.join(file.parentPath,file.name)).replaceAll('\\','/'));
 for(const f of files){
  const source=/\.(js|css)$/.test(f)?read(f).toString():null;
  if(!source)continue;
  if(f.endsWith('.js')){
   for(const [,relative] of source.matchAll(/\b(?:from\s*|import\s*\(\s*|import\s+)['"](\.{1,2}\/[^'"]+\.js)['"]/g))files.add(path.posix.join(path.posix.dirname(f),relative));
  }else{
   for(const [,double,single,bare] of source.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^'")]*))\s*\)/gi)){
    const asset=(double??single??bare).trim();
    if(!asset.startsWith('data:')&&!asset.startsWith('#'))files.add(path.posix.join(path.posix.dirname(f),asset));
   }
  }
 }
 for(const file of files)assert.equal(await load(file+'?v=offline'),file,'missing offline asset '+file);
 assert.deepEqual(misses,[]);
 // An older page still gets its optional art on demand. A second visit must
 // be served by Cache Storage, even once the device goes offline.
 const handlers={},writes=[];
 const legacy='regal-detail-assets/bastion.webp';
 let calls=0;
 cache.put=async(req,response)=>{assert.equal(response.status,200);stored.add(address(req))};
 vm.runInNewContext(read('sw.js').toString(),{self:{...self,addEventListener(name,fn){handlers[name]=fn}},URL,location:new URL(origin),Request:LocalRequest,Response,caches:{open:async()=>cache},fetch:async req=>{calls++;assert.equal(address(req),legacy);return new Response(read(legacy))}});
 const fetchArt=async()=>{
  let result;
  handlers.fetch({request:new LocalRequest(legacy),respondWith:job=>result=job,waitUntil:job=>writes.push(job)});
  await Promise.all(writes);return result;
 };
 assert.equal((await fetchArt()).status,200);
 assert.equal(await fetchArt(),legacy);
 assert.equal(calls,1);
});

test('installed navigation falls back to the network when storage permission changes',async()=>{
 for(const failure of ['open','match']){
  const listeners={},requests=[];
  const deny=()=>{throw new DOMException('Storage blocked','SecurityError')};
  const caches={async open(){if(failure==='open')deny();return {match:deny}}};
  const self={registration:{scope:origin},addEventListener(name,fn){listeners[name]=fn}};
  let online=true;
  const fetch=async req=>{requests.push(req.url);if(!online)throw Error('offline');return new Response('current')};
  vm.runInNewContext(read('sw.js').toString(),{self,URL,location:new URL(origin),Request,Response,caches,fetch});
  const request={method:'GET',mode:'navigate',url:origin+'campaign/?play=ranked'};
  const load=async()=>{
   let result;
   listeners.fetch({request,respondWith:job=>result=job,waitUntil(){}});
   return await result;
  };
  assert.equal(await (await load()).text(),'current');
  online=false;
  assert.equal((await load()).status,503);
  assert.deepEqual(requests,[request.url,request.url]);
  request.url=origin+'regal-detail-assets/bastion.webp';
  request.mode='same-origin';
  online=true;
  assert.equal(await (await load()).text(),'current');
  online=false;
  assert.equal((await load()).status,503);
  assert.equal(requests.length,4);
 }
});
