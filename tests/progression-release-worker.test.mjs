import {rulesHeaders} from '../dist/family/online-rules.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../server/cloudflare-worker.mjs';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';

test('Actual Worker route flag preserves baseline accounts and unlocks strict production authority only after gate',async()=>{
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'));
 try{
  const db={withSession(mode){assert.equal(mode,'first-primary');return this;},prepare(sql){return{bind(...args){return{async first(){return sqlite.prepare(sql).get(...args)||null;}};}};}};
  const env={RELAY_DB:db,RELAY_PROGRESSION_ENABLED:'0',ASSETS:{fetch:async()=>new Response('baseline')}};
  async function request(path,token,body,headers={}){const r=await worker.fetch(new Request('https://relay.test'+path,{method:body===undefined?'GET':'POST',headers:{...rulesHeaders(),...headers,origin:'https://relay.test','cf-connecting-ip':'192.0.2.20',...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);return {status:r.status,...await r.json()};}
  assert.equal(await (await worker.fetch(new Request('https://relay.test/'),env)).text(),'baseline');
  assert.equal((await request('/api/progression')).status,503);
  const a=await request('/api/accounts',null,{op:'signup',username:'workerqaone',password:'synthetic-test-only'});
  assert.equal(a.status,201);assert.ok(a.token);
  assert.equal((await request('/api/ranked',a.token)).status,503);
  assert.equal(releaseProgressionCatalog().releaseChecked,true);
  env.RELAY_PROGRESSION_ENABLED='1';
  const b=await request('/api/accounts',null,{op:'signup',username:'workerqatwo',password:'synthetic-test-only'});
  assert.equal(b.status,201);
  for(const u of [a,b]){
   const p=await request('/api/progression',u.token);
   assert.equal(p.status,200);assert.equal(p.campaign.needsStarter,true);
   const summary=await request('/api/progression',u.token,undefined,{'X-Relay-Inventory':'research'});
   assert.deepEqual(summary,{...p,inventory:{...p.inventory,partial:true,chests:[]}});
   assert.equal(Object.hasOwn(p.inventory,'partial'),false);
   const s=await request('/api/progression',u.token,{op:'mutate',command:{type:'starter',faction:'robots'},expectedRevision:p.profile.revision,requestId:'start-worker-'+u.token.slice(0,12)});
   assert.equal(s.status,200,JSON.stringify(s));
  }
  const queued=await request('/api/ranked',a.token,{op:'queue'});assert.equal(queued.status,'queued');
  const matched=await request('/api/ranked',b.token,{op:'queue'});assert.equal(matched.room.kind,'ranked');
  const resumed=await request('/api/ranked',a.token);assert.equal(resumed.room.id,matched.room.id);
  env.RELAY_PROGRESSION_ENABLED='0';assert.equal((await request('/api/ranked',a.token)).status,503);
  env.RELAY_PROGRESSION_ENABLED='1';assert.equal((await request('/api/ranked',a.token)).room.id,matched.room.id);
 }finally{sqlite.close();}
});
