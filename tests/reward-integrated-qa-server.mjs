// Localhost-only isolated disposable test; never imported by actual host.
// A real account session, canonical legal battle journal and CAS collection.
// UI requests cannot choose opponent, result, reward quantities or profile.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,dirname} from 'node:path';
import {harness,account,realVictory,catalog,content,E} from './chest-ui-qa-harness.mjs';
import {grantMissing,validateCollection} from '../dist/progression/collection.js';
import {campaignView} from '../dist/progression/campaign.js';
import {projectChestInventory} from '../server/chest-economy.mjs';

const root=resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const h=await harness();
for(const user of ['alice','bobby'])await account(h.accountsHandler,user);
// QA fixture only. Valid existing trained crew plus 6 saved copies, exactly
// match the approved Wisp stage; the battle must actually award the next 6.
await h.collections.transact('alice',p=>{const q=structuredClone(p);grantMissing(catalog,q,['wisp']);q.tracked='wisp';q.items.wisp.level=5;q.items.wisp.copies=6;q.stamps=1;q.revision++;validateCollection(q,catalog);return {profile:q};});
let running=null,settled=null,commands=0,opens=0,loseOpen=process.argv.includes('--lose-open');
const allowedKeys=['version','revision','items','generals','wildcards','tracked','verifiedWins','stamps','earnedDrops','stageClears','receipts','pending'];
function safeProfile(p){return structuredClone(Object.fromEntries(allowedKeys.map(k=>[k,p[k]])));}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));}
function fail(status,message){throw Object.assign(Error(message),{status});}
async function auth(url,headers){
 const t=headers.get('authorization');if(!t)fail(401,'Sign in to Relay');
 const r=await h.accountsHandler(new Request(new URL('/api/accounts',url),{headers:{authorization:t}}));
 if(!r.ok)fail(401,'Sign in to Relay');return (await r.json()).username;
}
function send(res,r){res.writeHead(r.status,{'content-type':'application/json','cache-control':'no-store, private'});return r.text().then(t=>res.end(t));}
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.bin':'application/octet-stream','.webmanifest':'application/manifest+json'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1:'+server.address().port),path=url.pathname,heads=new Headers(req.headers);
  let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>65536)fail(413,'Request too large');}
  if(path==='/__private/rewards'){if(req.method!=='GET')fail(405,'GET only');const data=await readFile(new URL('./reward-integrated-qa.html',import.meta.url));res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(data);return;}
  if(path==='/__private/practice'){if(req.method!=='GET')fail(405,'GET only');let page=await readFile(resolve(root,'index.html'),'utf8');page=page.replace('<head>','<head><base href="/"><script>window.RELAY_STANDALONE=true;</script>').replace('</body>','<script>const enter=setInterval(()=>{if(window.RELAY_ARENA&&document.querySelector(".modal.home")&&!document.querySelector("#relay-boot")){clearInterval(enter);window.RELAY_ARENA.open();}},100);</script></body>');res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(page);return;}
  if(path==='/api/accounts'||path==='/.netlify/functions/relay-accounts')return send(res,await h.accountsHandler(new Request(url,{method:req.method,headers:heads,...(req.method==='POST'?{body:raw}:{})})));
  if(path==='/api/chests'){
   await auth(url,heads);
   if(req.method==='POST'&&JSON.parse(raw)?.op==='open'){
    opens++;if(loseOpen){loseOpen=false;h.store.loseAfterCommit('collections/');}
    await new Promise(r=>setTimeout(r,125));
   }
   return send(res,await h.api(new Request(url,{method:req.method,headers:heads,...(req.method==='POST'?{body:raw}:{})})));
  }
  if(path==='/__private/state'){
   if(req.method!=='GET')fail(405,'GET only');const owner=await auth(url,heads),p=await h.collections.loadAccountCollection(owner);if(!p)fail(404,'No private collection');
   // Read all UI fields from one immutable collection snapshot. Hidden reward
   // drops/journal/profile-wide secrets never cross the server/browser boundary.
   return json(res,200,{owner,profile:safeProfile(p),inventory:projectChestInventory(p,catalog),
    campaign:campaignView({c:catalog,content,engine:E},p),arena:{available:false,canPractice:true,reason:'Trophy progression and arena entry rules have not been approved.'},
    proof:{canonicalCommands:owner==='alice'?commands:0,settledMatchId:owner==='alice'?settled?.receipt?.matchId??null:null,openRequests:owner==='alice'?opens:0}});
  }
  if(path==='/__private/play-verifiable-campaign'){
   if(req.method!=='POST'||raw!=='{}')fail(400,'Only the fixed private test run is supported');
   const owner=await auth(url,heads);if(owner!=='alice')fail(403,'This test ticket belongs to another account');
   running??=realVictory(h,{automatic:true}).then(played=>{if(played.last.rewardPending||!played.last.reward)fail(503,'Settlement pending');commands=played.commands;settled=played.last.reward;return settled;});
   return json(res,200,await running);
  }
  if(req.method!=='GET')fail(405,'GET only');
  const target=resolve(root,'.'+decodeURIComponent(path==='/'?'/index.html':path));
  if(!target.startsWith(root+'/'))fail(403,'Invalid path');
  const data=await readFile(target).catch(()=>fail(404,'File not found'));
  res.writeHead(200,{'Content-Type':MIME[extname(target)]||'application/octet-stream','Content-Length':data.length});res.end(data);
 }catch(e){json(res,e.status||500,{error:e.status?e.message:'Private QA request failed'});}
});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({url:'http://127.0.0.1:'+server.address().port,mode:process.argv.includes('--lose-open')?'lost-open-response':'normal'})));
