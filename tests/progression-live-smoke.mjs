// Runs only where the explicit operator authorizes synthetic account creation.
// No real existing user is touched. No ranked queue or synthetic ranked result
// is submitted on a shared production pool. All checks use one new QA account.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
const base=process.argv[2]?.replace(/\/$/,'');
assert(base && /^https:\/\//.test(base),'Usage: node tests/progression-live-smoke.mjs <HTTPS URL> --off OR --on --create-qa-account');
const off=process.argv.includes('--off');
const root=await fetch(base+'/');assert.equal(root.status,200);assert.ok((await root.text()).includes('app.js'));
async function call(path,token,body){const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{origin:base,...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {statusCode:res.status,...await res.json()};}
if(off){
 for(const p of ['/api/progression','/api/ranked','/api/chests'])assert.equal((await call(p)).statusCode,503);
 console.log(JSON.stringify({root:true,flag:'off',allNewRoutesClosed:true}));process.exit(0);
}
assert(process.argv.includes('--on')&&process.argv.includes('--create-qa-account'),'Explicit --on --create-qa-account required; creates one new isolated QA account.');
assert.equal((await call('/api/progression')).statusCode,401);
const nonce=randomBytes(6).toString('hex'),a=await call('/api/accounts',null,{op:'signup',username:'qa-'+nonce,password:randomBytes(20).toString('hex')});
assert.equal(a.statusCode,201,JSON.stringify({status:a.statusCode,error:a.error}));const t=a.token;
const p=await call('/api/progression',t);assert.equal(p.statusCode,200);assert.equal(p.campaign.needsStarter,true);
const s=await call('/api/progression',t,{op:'mutate',expectedRevision:p.profile.revision,requestId:'qa-starter-'+nonce,command:{type:'starter',faction:'robots'}});assert.equal(s.statusCode,200);
const f=await call('/api/progression',t);assert.equal(f.campaign.needsStarter,false);assert.ok(f.decks.length);
const rank=await call('/api/ranked',t);assert.equal(rank.statusCode,200);assert.equal(rank.status,'idle');
console.log(JSON.stringify({root:true,flag:'on',isolatedQA:true,starterPersisted:true,rankedIdle:true,noPoolPollution:true,username:'qa-'+nonce}));
