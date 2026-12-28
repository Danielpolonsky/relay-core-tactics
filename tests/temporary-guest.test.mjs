import {inflateOffline} from '../tools/offline-inflate.mjs';
import {inflateRawSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {runInNewContext} from 'node:vm';
import {buildStandalone,packStrings} from '../build-standalone.mjs';

function unpack(html){
 const start=html.indexOf('})({',html.indexOf('(function unpack('));
 const end=html.indexOf(')</script>',start);
 assert.ok(start>0&&end>start);
 const [media,archive,entry,bot]=JSON.parse('['+html.slice(start+3,end)+']');
 const text=inflateOffline(...archive);
 assert.equal(text,inflateRawSync(Buffer.from(archive[0],'base64')).toString('utf8'));
 const [data,styles,modules]=JSON.parse(text);
 Object.assign(media,data);
 const decode=text=>text.replace(/~([~0-9a-zA-Z])/g,(_,i)=>i==='~'?'~':styles.jsTokens['0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(i)]);
 return {media,styles,modules:modules.map(decode),entry,bot};
}

test('temporary review packages isolate saves without changing the normal guest file',t=>{
 const dir=mkdtempSync(path.join(tmpdir(),'relay-guest-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const build=options=>{
  const dest=path.join(dir,'game.html');
  assert.ok(buildStandalone(dest,options).bytes<25*1024*1024);
  return readFileSync(dest,'utf8');
 };
 const normal=build(),preview=build({temporary:true});
 assert.ok(preview!==normal,'temporary preview must be opt-in');
 assert.ok(preview.includes("default-src 'none'")&&preview.includes('connect-src blob: data:;'));
 const a=unpack(normal),b=unpack(preview);
 assert.ok(b.modules.join('').includes('Reloading clears this practice match.'));
 assert.ok(!normal.includes('relayPreviewLocal')&&a.modules.join('').includes('Match saves automatically on this device.'));
 assert.equal(a.modules.length,b.modules.length);
 for(const key of ['media','styles','entry','bot'])assert.deepEqual(b[key],a[key]);
 assert.deepEqual(b.modules.slice(0,b.bot+1),a.modules.slice(0,a.bot+1));
 assert.ok(!b.modules.some(code=>/\b(?:localStorage|sessionStorage|indexedDB|document\.baseURI)\b/.test(code)));
 assert.ok(b.modules.some(code=>code.includes('file:///relay-guest/')));
 const bootstrap=preview.match(/<script>([^<]+)<\/script>/)?.[1];
 assert.ok(bootstrap);
 const open=()=>runInNewContext(bootstrap+';[relayPreviewLocal,relayPreviewSession]',{});
 const [local,session]=open();
 local.setItem('deck',42);
 assert.equal(local.getItem('deck'),'42');
 assert.equal(session.getItem('deck'),null);
 assert.equal(open()[0].getItem('deck'),null);
 local.removeItem('deck');
 assert.equal(local.getItem('deck'),null);
 assert.ok(build()===normal,'temporary settings must not leak across builds');
});

test('offline dictionaries preserve literal escapes, overlapping markup and adjacent codes',()=>{
 const tokens=['<','<path','const ','return ','  ',...Array.from({length:57},(_,i)=>'keyword'+i+':')];
 const input=['<path d="~0~z~~">','const  return   <path<','keyword30:~a~keyword12:~A~Zkeyword56:','~~<script>~'];
 const encoded=packStrings(input,tokens);
 assert.deepEqual(encoded.map(s=>s.replace(/~([~0-9a-zA-Z])/g,(_,i)=>i==='~'?'~':tokens['0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(i)])),input);
});
