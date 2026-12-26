import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {cloudflareStore} from '../server/cloudflare-store.mjs';

const key='collections/alice';
const pageNs='progression-pages/'+key;
const encode=(mark,length=2_030_000)=>JSON.stringify({history:'r'.repeat(length),mark});

function setup(t){
 const sqlite=new DatabaseSync(':memory:');
 t.after(()=>sqlite.close());
 sqlite.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'));
 const db={
  withSession(mode){assert.equal(mode,'first-primary');return this;},
  prepare(sql){return {bind(...args){
   const stmt=sqlite.prepare(sql);
   return {
    async first(){
     const row=stmt.get(...args);
     if(db.afterRead){const hook=db.afterRead;db.afterRead=null;await hook();}
     return row;
    },
    all(){return {results:stmt.all(...args)};}
   };
  }};},
  async batch(queries){
   sqlite.exec('BEGIN');
   try{const result=queries.map(q=>q.all());sqlite.exec('COMMIT');return result;}
   catch(error){sqlite.exec('ROLLBACK');throw error;}
  }
 };
 const rows=()=>sqlite.prepare('SELECT key,version,length(CAST(value AS BLOB)) AS bytes FROM relay_records WHERE namespace=? ORDER BY key').all(pageNs);
 return {sqlite,db,store:cloudflareStore(db,'progression'),rows};
}

test('Large collections preserve inline saves, Unicode, other owners, and exact conditional revisions',async t=>{
 const {store,rows,sqlite}=setup(t);
 const old=encode('old',50);
 sqlite.prepare('INSERT INTO relay_records VALUES(?,?,?,?)').run('progression',key,old,9);
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(old),etag:'9'});
 // The emoji crosses a byte boundary. A BOM at the next page start is data.
 const value=JSON.stringify({history:'a'.repeat(999987)+'🦊'+'雪'.repeat(333332)+'\ufeffend'});
 assert.equal(Buffer.byteLength(value.slice(0,value.indexOf('🦊'))),999999);
 assert.equal((await store.set(key,value,{onlyIfMatch:'9'})).etag,'10');
 assert.equal(rows().length,3);
 assert.ok(rows().every(r=>r.bytes<=1_000_000&&r.version===10));
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(value),etag:'10'});
 const bob='collections/bob';
 const other=encode('bob');
 assert.equal((await store.set(bob,other,{onlyIfNew:true})).etag,'1');
 assert.deepEqual(await store.set(key,other,{onlyIfNew:true}),{modified:false});
 assert.deepEqual(await store.set(key,old,{onlyIfMatch:'9'}),{modified:false});
 assert.equal((await store.getWithMetadata(key)).data.history,JSON.parse(value).history);
 assert.equal((await store.set(key,old,{onlyIfMatch:'10'})).etag,'11');
 assert.equal(rows().length,0);
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(old),etag:'11'});
 assert.deepEqual(await store.getWithMetadata(bob),{data:JSON.parse(other),etag:'1'});
});

test('Stale collection saves cannot remove winning pages or create orphans',async t=>{
 const {store,rows}=setup(t);
 const a=encode('A'),b=encode('B');
 assert.deepEqual(await store.set(key,a,{onlyIfMatch:'1'}),{modified:false});
 assert.equal(rows().length,0);
 await store.set(key,b,{onlyIfNew:true});
 const results=await Promise.all([a,b].map(value=>store.set(key,value,{onlyIfMatch:'1'})));
 assert.deepEqual(results,[{modified:true,etag:'2'},{modified:false}]);
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(a),etag:'2'});
 assert.equal(rows().length,3);
});

test('D1 batch failure rolls back deletion, replacements and the collection head',async t=>{
 const {store,sqlite}=setup(t);
 const before=encode('before');
 await store.set(key,before);
 sqlite.exec(`CREATE TRIGGER fail_part BEFORE INSERT ON relay_records
  WHEN NEW.namespace='${pageNs}' AND NEW.key='2'
  BEGIN SELECT RAISE(ABORT,'interrupted write'); END;`);
 await assert.rejects(store.set(key,encode('after'),{onlyIfMatch:'1'}),/interrupted write/);
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(before),etag:'1'});
});

test('A concurrent replacement between head and page reads returns one complete snapshot',async t=>{
 const {store,db}=setup(t);
 await store.set(key,encode('first'));
 const next=encode('second',1_250_000);
 db.afterRead=()=>store.set(key,next,{onlyIfMatch:'1'});
 assert.deepEqual(await store.getWithMetadata(key),{data:JSON.parse(next),etag:'2'});
 db.afterRead=()=>store.set(key,'{"small":1}');
 assert.deepEqual(await store.getWithMetadata(key),{data:{small:1},etag:'3'});
});

test('Missing and mismatched pages fail closed and cannot initialize an empty collection',async t=>{
 const {store,sqlite}=setup(t);
 await store.set(key,encode('first'));
 sqlite.prepare("UPDATE relay_records SET version=2 WHERE namespace=? AND key='2'").run(pageNs);
 await assert.rejects(store.getWithMetadata(key),/Incomplete collection pages/);
 sqlite.prepare("DELETE FROM relay_records WHERE namespace=? AND key='2'").run(pageNs);
 await assert.rejects(store.getWithMetadata(key),/Incomplete collection pages/);
 assert.deepEqual(await store.set(key,'{}',{onlyIfNew:true}),{modified:false});
 await assert.rejects(store.getWithMetadata(key),/Incomplete collection pages/);
});
