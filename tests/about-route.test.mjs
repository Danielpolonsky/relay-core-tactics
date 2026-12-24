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
