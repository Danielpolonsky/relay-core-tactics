import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ACCOUNT_API} from '../dist/account.js';
import {openCampaignSession} from '../dist/campaign/session.js';

function install(t,globals){
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{configurable:true,value});
  t.after(()=>old?Object.defineProperty(globalThis,key,old):Reflect.deleteProperty(globalThis,key));
 }
}

test('Campaign discards the opening cabinet if another tab signs in or out during IndexedDB initialization',async t=>{
 const login=JSON.stringify({token:'fixture',username:'Player'});
 let session=null,closed=0;
 const owners=[];
 const indexedDB={open(){
  const request={result:{
   close(){closed++;},
   transaction(){
    const tx={objectStore:()=>({
     get(key){
      owners.push(key);
      const get={};
      queueMicrotask(()=>{
       get.onsuccess();
       session=session?null:login;
       tx.oncomplete();
      });
      return get;
     },
     put(){}
    }),abort(){queueMicrotask(()=>tx.onabort());}};
    return tx;
   }
  }};
  queueMicrotask(()=>request.onsuccess());
  return request;
 }};
 install(t,{indexedDB,window:{addEventListener(){}},location:{protocol:'https:'},
  localStorage:{getItem:key=>key==='relay.account.v1'?session:null},
  fetch:async url=>url===ACCOUNT_API?Response.json({username:'Player',decks:[],revision:1}):new Response(await readFile(url))});
 await assert.rejects(openCampaignSession(),/account changed/i);
 assert.equal(closed,1);
 await assert.rejects(openCampaignSession(),/account changed/i);
 assert.equal(closed,2);
 assert.deepEqual(owners,['v1:guest','v1:acct:player']);
});
