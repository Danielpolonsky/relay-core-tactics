import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {cloudflareStore} from '../server/cloudflare-store.mjs';

function setup() {
 const sqlite=new DatabaseSync(':memory:');
 sqlite.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'));
 const database={withSession(mode){assert.equal(mode,'first-primary');return this;},prepare(sql){return {bind(...values){return {async first(){return sqlite.prepare(sql).get(...values)||null;}};}};}};
 return {sqlite,rooms:cloudflareStore(database,'rooms'),accounts:cloudflareStore(database,'accounts')};
}

test('Cloudflare database keeps room and account namespaces separate and does not replace existing records',async()=>{
 const {sqlite,rooms,accounts}=setup();
 try {
  assert.equal(await rooms.getWithMetadata('same'),null);
  assert.equal((await rooms.set('same','{"room":1}',{onlyIfNew:true})).modified,true);
  assert.equal((await rooms.set('same','{"room":2}',{onlyIfNew:true})).modified,false);
  await accounts.set('same','{"account":1}',{onlyIfNew:true});
  assert.deepEqual((await rooms.getWithMetadata('same')).data,{room:1});
  assert.deepEqual((await accounts.getWithMetadata('same')).data,{account:1});
 } finally {sqlite.close();}
});

test('Cloudflare database accepts one conditional write and rejects every stale retry',async()=>{
 const {sqlite,rooms}=setup();
 try {
  await rooms.set('room','{"move":0}');
  const entry=await rooms.getWithMetadata('room');
  const writes=await Promise.all([1,2].map(move=>rooms.set('room',JSON.stringify({move}),{onlyIfMatch:entry.etag})));
  assert.equal(writes.filter(r=>r.modified).length,1);
  assert.deepEqual(await rooms.getWithMetadata('room'),{data:{move:1},etag:'2'});
  assert.equal((await rooms.set('missing','{}',{onlyIfMatch:'1'})).modified,false);
 } finally {sqlite.close();}
});

test('Cloudflare database unconditional updates advance the version used by later conditional writes',async()=>{
 const {sqlite,accounts}=setup();
 try {
  assert.equal((await accounts.set('user','{}')).etag,'1');
  assert.equal((await accounts.set('user','{"saved":true}')).etag,'2');
  assert.equal((await accounts.set('user','{}',{onlyIfMatch:'1'})).modified,false);
  assert.deepEqual((await accounts.getWithMetadata('user')).data,{saved:true});
 } finally {sqlite.close();}
});
