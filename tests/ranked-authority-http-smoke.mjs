import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'relay-http-'));let base=null;
const child=spawn('node',['server.mjs'],{cwd:process.cwd(),env:{...process.env,PORT:'0',RELAY_LOCAL_DATA_DIR:dir,RELAY_LOCAL_PROGRESSION:process.argv.includes('--release')?'release':'staging'},stdio:['ignore','pipe','pipe']});
child.stderr.on('data',b=>process.stderr.write(b));
try{
 await new Promise((ok,no)=>{const i=setTimeout(()=>no(Error('host start timeout')),10000);child.stdout.on('data',b=>{const m=b.toString().match(/RELAY ready: (http:\/\/127\.0\.0\.1:\d+)/);if(m){base=m[1];clearTimeout(i);ok()}});child.on('exit',n=>{clearTimeout(i);no(Error('host exited '+n))})});
 async function req(path,body,token){const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{...(body?{'content-type':'application/json'}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {statusCode:r.status,...await r.json()};}
 const ts=[];
 for(const username of ['httpone','httptwo']){
  const r=await req('/api/accounts',{op:'signup',username,password:'http-fixture-only'});
  assert.equal(r.statusCode,201);const t=r.token,p=await req('/api/progression',undefined,t);assert.equal(p.campaign.needsStarter,true);const m=await req('/api/progression',{op:'mutate',expectedRevision:p.profile.revision,requestId:'starter-'+username,command:{type:'starter',faction:'robots'}},t);assert.equal(m.statusCode,200);ts.push(t);
 }
 const q=await req('/api/ranked',{op:'queue'},ts[0]);assert.equal(q.status,'queued');
 const a=await req('/api/ranked',{op:'queue'},ts[1]);assert.equal(a.status,'matched');
 const b=await req('/api/ranked',undefined,ts[0]);assert.equal(a.room.id,b.room.id);
 const r=await req('/api/ranked',{op:'command',matchId:a.room.id,revision:a.room.revision,requestId:'http-concede',command:{type:'concede'}},ts[1]);assert.equal(r.room.phase,'ended');assert.equal(r.reward.receipt.eligible,false);
 const root=await fetch(base+'/');assert.equal(root.status,200);assert.ok((await root.text()).includes('app.js'));
 let namedAI=null;
 if(process.argv.includes('--ai')){
  await req('/api/ranked',{op:'leave'},ts[0]);await req('/api/ranked',{op:'leave'},ts[1]);
  const wait=await req('/api/ranked',{op:'queue'},ts[0]);assert.equal(wait.status,'queued');assert.equal(wait.fallbackAt-wait.queuedAt,25000);
  await new Promise(resolve=>setTimeout(resolve,Math.max(10,wait.fallbackAt-Date.now()+100)));
  const ai=await req('/api/ranked',undefined,ts[0]);assert.equal(ai.status,'matched');assert.equal(ai.room.kind,'ranked-ai');
  assert.equal(ai.room.players.N.isAI,true);assert.ok(ai.room.botOpponentId);assert.ok(ai.room.players.N.name);
  const resumed=await req('/api/ranked',undefined,ts[0]);assert.equal(resumed.room.id,ai.room.id);
  const stop=await req('/api/ranked',{op:'command',matchId:ai.room.id,revision:resumed.room.revision,requestId:'http-ai-concede',command:{type:'concede'}},ts[0]);
  assert.equal(stop.room.phase,'ended');assert.equal(stop.reward.receipt.kind,'ranked-ai');assert.equal(stop.reward.receipt.eligible,false);
  const recovered=await req('/api/ranked',{op:'recover',matchId:ai.room.id},ts[0]);assert.deepEqual(recovered.receipt,stop.reward.receipt);
  namedAI={id:ai.room.botOpponentId,name:ai.room.players.N.name,waitMs:wait.fallbackAt-wait.queuedAt,explicitAI:true,earlyConcessionReward:false,recovered:true};
 }
 console.log(JSON.stringify({httpStatus:'pass',mode:process.argv.includes('--release')?'strict-release':'private-staging',twoRealAccounts:true,bothMatched:true,contentHash:a.room.contentHash,authorizedEnd:true,rootServed:true,namedAI}));
}finally{child.kill();await new Promise(resolve=>child.once('exit',resolve));await rm(dir,{recursive:true,force:true});}
