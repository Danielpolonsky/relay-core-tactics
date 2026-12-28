import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';
import {app,localMemory,c} from './progression-campaign-harness.mjs';import {newCollection} from '../dist/progression/collection.js';
test('Campaign’s approved route stays a separate cached document online and offline, even at a subpath',async()=>{
 const source=fs.readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8'),events={},scope='https://test.invalid/projects/relay/',root=new URL(scope);let matched;
 const sandbox={self:{registration:{scope},addEventListener:(name,fn)=>events[name]=fn},location:root,URL,Request,Response,caches:{open:async()=>({match:async req=>{matched=req.url;return new Response('cached')}})}};vm.runInNewContext(source,sandbox);
 for(const [path,expected] of [['campaign/','campaign/'],['campaign/index.html','campaign/'],['?campaign=battle',''],['?tab=decks','']]){
 let out;events.fetch({request:{method:'GET',url:new URL(path,root).href,mode:'navigate'},respondWith:p=>out=p});assert.equal(await(await out).text(),'cached');assert.equal(matched,new URL(expected,root).href);}
 for(const item of ['campaign/','campaign/campaign.js','campaign/session.js','campaign/campaign.css','campaign/catalog.private.json'])assert.ok(source.includes("'"+item+"'"));
});
test('undiscovered pins clear and owned action pins stay without duplicating an award, deleting an item or altering its available free copies',async()=>{
 const db=localMemory(),s=newCollection(c,{starters:['patch','cmd_dash']});s.tracked='cmd_dash';s.items.cmd_dash.copies=3;s.pending['research:3']={grantId:'research:3',choices:[{id:'cmd_dash',count:2}]};db.data.set('v1:guest',structuredClone(s));
 const a=await app(db),r=a.snapshot();assert.equal(r.tracked,'cmd_dash');assert.equal(r.items.cmd_dash.copies,3);assert.deepEqual(r.pending,s.pending);await assert.rejects(a.dispatch({type:'track',id:'wisp'}),/Unlock this card/);await a.dispatch({type:'track',id:'patch'});await a.dispatch({type:'claim',grantId:'research:3',choiceId:'cmd_dash'});assert.equal(a.snapshot().items.cmd_dash.copies,5);await assert.rejects(a.dispatch({type:'claim',grantId:'research:3',choiceId:'cmd_dash'}),/already claimed/);
});
