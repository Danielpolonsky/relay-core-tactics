import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {localStore} from '../server/local-store.mjs';

test('a partial disk write keeps the last valid local save and its version for retry',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'relay-record-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const store=localStore(dir),key='practice';
 const {etag}=await store.set(key,'{"wins":1}',{onlyIfNew:true});
 const original=fs.writeFileSync;
 const write=t.mock.method(fs,'writeFileSync',(file,data,...options)=>{
  original(file,data.slice(0,5),...options);
  throw Object.assign(new Error('disk full'),{code:'ENOSPC'});
 });
 await assert.rejects(store.set(key,'{"wins":2}',{onlyIfMatch:etag}),{code:'ENOSPC'});
 write.mock.restore();
 const reopened=localStore(dir);
 assert.deepEqual(await reopened.getWithMetadata(key),{data:{wins:1},etag});
 assert.equal(fs.readdirSync(dir).length,1);
 assert.deepEqual(await reopened.set(key,'{"wins":2}',{onlyIfMatch:etag}),{modified:true,etag:'2'});
 assert.deepEqual(await store.set(key,'{"wins":3}',{onlyIfMatch:etag}),{modified:false});
});
