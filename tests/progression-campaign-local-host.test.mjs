import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {once} from 'node:events';
test('actual local game server serves the nested Campaign URL from Home, its data, and the battle return route',async()=>{
 const proc=spawn(process.execPath,['server.mjs'],{cwd:new URL('../',import.meta.url),env:{...process.env,PORT:process.env.RELAY_TEST_PORT||'0'},stdio:['ignore','pipe','pipe']});
 try{const [ready]=await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Local host did not start');})]);
 const base=String(ready).match(/http:\/\/127\.0\.0\.1:(\d+)/)?.[0];assert.ok(base);
 const page=await fetch(base+'/campaign/');assert.equal(page.status,200);assert.match(await page.text(),/campaign\.js/);
 const code=await fetch(base+'/campaign/session.js');assert.equal(code.status,200);const data=await fetch(base+'/campaign/catalog.private.json');assert.equal(data.status,200);assert.ok((await data.json()).acceptedChoices.length>=1222);
 assert.equal((await fetch(base+'/?campaign=battle')).status,200);assert.equal((await fetch(base+'/invalid-nested-route/')).status,404);
 }finally{if(proc.exitCode===null){proc.kill();await once(proc,'exit');}}
});
