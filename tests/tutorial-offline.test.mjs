import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {buildStandalone} from '../build-standalone.mjs';

test('the offline Playbill keeps its full art, lesson data and game catalogs within 25 MiB',t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'relay-playbill-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=path.join(dir,'offline.html');
 assert.ok(buildStandalone(file).bytes<25*1024*1024);
 const html=readFileSync(file,'utf8');
 const start=html.indexOf('})({',html.indexOf('<script>(function unpack('));
 const end=html.indexOf(')</script>',start);
 assert.ok(start>0&&end>start);
 const [media]=JSON.parse('['+html.slice(start+3,end)+']');
 const original=name=>readFileSync(new URL('../dist/'+name,import.meta.url));
 for(const name of ['lessons.json','content.json','campaign/catalog.private.json']){
  assert.deepEqual(media[name],['application/json',JSON.parse(original(name))],name);
 }
 for(const asset of ['wall','king','paper','start','skip']){
  const name='ferry/playbill-'+asset+'.webp';
  assert.deepEqual(media[name],['image/webp',original(name).toString('base64')],name);
 }
});
