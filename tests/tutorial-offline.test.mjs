import {inflateOffline} from '../tools/offline-inflate.mjs';
import {inflateRawSync} from 'node:zlib';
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
 const start=html.indexOf('})({',html.indexOf('(function unpack('));
 const end=html.indexOf(')</script>',start);
 assert.ok(start>0&&end>start);
 const [media,archive,entry,bot]=JSON.parse('['+html.slice(start+3,end)+']');
 const text=inflateOffline(...archive);
 assert.equal(text,inflateRawSync(Buffer.from(archive[0],'base64')).toString('utf8'));
 const [data,styles,modules]=JSON.parse(text);
 Object.assign(media,data);
 const original=name=>readFileSync(new URL('../dist/'+name,import.meta.url));
 const css=styles.sheets.map(sheet=>sheet.replace(/~([~0-9a-zA-Z])/g,(_,i)=>i==='~'?'~':styles.tokens['0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(i)])).join('\n');
 assert.ok(css.includes('!important'));
 assert.ok(css.includes('.ferry-ui'));
 assert.ok(css.includes('align-items:center'));
 for(const [,path] of css.matchAll(/relay-media:([\w./-]+)/g))assert.ok(media[path],path);
 const font=original('fonts/grandstander-bold.ttf').toString('base64');
 assert.equal(Object.values(media).filter(([,bytes])=>bytes===font).length,1);
 assert.deepEqual(media['ferry/lantern-king.webp'],['image/webp',original('ferry/lantern-king.webp').toString('base64')]);
 for(const name of ['lessons.json','content.json','campaign/catalog.private.json']){
  assert.deepEqual(media[name],['application/json',JSON.parse(original(name))],name);
 }
 for(const asset of ['wall','king','paper','start','skip']){
  const name='ferry/playbill-'+asset+'.webp';
  assert.deepEqual(media[name],['image/webp',original(name).toString('base64')],name);
 }
});
