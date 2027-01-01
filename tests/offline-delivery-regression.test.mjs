import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8');
const source=read('sw.js'),updater=read('about/update/update.js');
const scope='https://relay.test/',scriptURL=scope+'sw.js';

for(const fail of [false,true]){
 test('Settings checks during first offline install wait for '+(fail?'rollback':'activation'),async()=>{
  const handlers={},download=Promise.withResolvers(),deleted=[];
  const worker=Object.assign(new EventTarget(),{scriptURL,state:'installing',
   postMessage(data,ports){handlers.message({data,ports})}});
  const registration={scope,active:null,installing:worker};
  const self={registration,addEventListener:(name,fn)=>handlers[name]=fn,
   skipWaiting(){},clients:{async claim(){}}};
  const cache={async add(){await download.promise;if(fail)throw Error('Interrupted download')}};
  const caches={open:async()=>cache,keys:async()=>[],delete:async key=>deleted.push(key)};
  class LocalRequest extends Request{constructor(path,options){super(new URL(path,scope),options)}}
  vm.runInNewContext(source,{self,caches,Request:LocalRequest});
  const dispatch=name=>handlers[name]({waitUntil:job=>job});
  const install=dispatch('install');
  const elements={'#status':{},'#retry':{},'#play':{}};
  const check=vm.runInNewContext(updater,{URL,MessageChannel,setTimeout,clearTimeout,
   document:{querySelector:key=>elements[key]},location:new URL('about/update/',scope),
   navigator:{serviceWorker:{getRegistration:async()=>registration}},
   fetch:async()=>new Response(source)});
  await new Promise(resolve=>setImmediate(resolve));
  const pending=elements['#status'].textContent;
  download.resolve();
  if(fail){
   await assert.rejects(install,/Interrupted download/);
   assert.equal(deleted.length,1);
   worker.state='redundant';
  }else{
   await install;
   await dispatch('activate');
   registration.active=worker;
   worker.state='activated';
  }
  registration.installing=null;
  worker.dispatchEvent(new Event('statechange'));
  await check;
  assert.match(pending,/Checking for updates/);
  assert.equal(elements['#retry'].hidden,!fail);
  assert.match(elements['#status'].textContent,fail?/Couldn’t confirm/:/ready on this device/);
 });
}
