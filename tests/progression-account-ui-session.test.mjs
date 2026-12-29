import test from 'node:test';import assert from 'node:assert/strict';
import {openAccountCollectionUI} from '../dist/progression/account-ui-session.js';
import {RankedRoom} from '../dist/ranked-online.js';
import {harness,account,request,catalog,content,E} from './chest-ui-qa-harness.mjs';
import {projectChestInventory} from '../server/chest-economy.mjs';
import {campaignView} from '../dist/progression/campaign.js';
function activeSnapshot(){
 const state=E.createMatch({objective:'assault',mode:'online',firstTeam:'S'});
 const {contentHash,mapId,objective,familyVersion}=state;
 return {contentHash,mapId,objective,familyVersion,state};
}
const fields=['version','revision','items','generals','wildcards','tracked','verifiedWins','stamps','earnedDrops','stageClears','receipts','pending'];
async function setup(){
 const h=await harness(),token=await account(h.accountsHandler,'alice'),owner='alice',session={token,username:owner},a={session,read:()=>session};
 const read=async()=>{const p=await h.collections.loadAccountCollection(owner);return {owner,profile:Object.fromEntries(fields.map(k=>[k,p[k]])),inventory:projectChestInventory(p,catalog),campaign:campaignView({c:catalog,content,engine:E},p),arena:{available:false,canPractice:true},ranked:{status:'idle'},decks:[]};};
 const cfg={account:a,loaded:{content,catalog,engine:E},request:async(path,cmd)=>{if(path==='/api/progression'&&!cmd)return read();throw Error('Unexpected command');}};
 return {h,token,read,cfg,session};
}
test('account collection UI accepts only the authenticated immutable projection; no own local balance import or local reward settlement',async()=>{
 const {cfg,session}=await setup(),api=await openAccountCollectionUI(cfg);
 const before=api.snapshot();const p=api.snapshot();p.stamps=999;assert.equal(api.snapshot().stamps,before.stamps);assert(!('finish'in api));assert(!('newBattle'in api));
 assert.equal(api.authoritative,true);assert.equal(api.scope,'acct:alice');assert.equal(api.ranked().status,'idle');
 session.token='rotated';assert.throws(()=>api.snapshot(),/account changed/);await assert.rejects(api.refresh(),/account changed/);
});
test('account collection rejects foreign owner, private reward data or inconsistent inventory before returning UI',async()=>{
 const {cfg,read}=await setup(),raw=await read();for(const v of [{...raw,owner:'foreigner'},{...raw,profile:{...raw.profile,sealedDrops:[]}},{...raw,inventory:{...raw.inventory,revision:raw.inventory.revision+1}}])await assert.rejects(openAccountCollectionUI({...cfg,request:async()=>v}));
});
test('ranked transport never fabricates rooms, sends ID-only authoritative command and rejects changed-token view',async()=>{
 const session={username:'alice',token:'t'},account={session,read:()=>session},calls=[],seen=[];let revision=1;
 const room=()=>({id:'A',...activeSnapshot(),phase:'playing',revision});
 const rq=async x=>{calls.push(x);if(x?.op==='command')revision++;return {owner:'alice',status:'matched',room:room()};};
 const transport=new RankedRoom({account,request:rq,changed:v=>seen.push(v)});
 await transport.queue('starter');assert.deepEqual(calls[0],{op:'queue',deckId:'starter'});
 await transport.command({type:'end'});const c=calls.find(x=>x?.op==='command');assert.deepEqual(c.command,{type:'end'});assert.equal(c.matchId,'A');assert.equal(c.revision,1);assert.ok(c.requestId);
 assert.equal(transport.room.revision,2);assert.equal(transport.session.pending,null);session.token='new';await assert.rejects(transport.status(),/account changed/);transport.stop();
});
test('lost match response retries exact pending command instead of generating second command id',async()=>{
 const session={username:'alice',token:'t'},account={session,read:()=>session},calls=[];let lost=true;
 const request=async x=>{calls.push(x);if(x?.op==='command'&&lost){lost=false;throw Error('network lost');}return {status:'matched',room:{id:'m1',revision:x?.op==='command'?2:1,phase:'playing',...activeSnapshot()}};};
 const r=new RankedRoom({account,request});await r.start({mode:'campaign',stageId:'rival'});
 await assert.rejects(r.command({type:'end'}),/kept for retry/);assert.ok(r.session.pending);
 await r.flush();const sent=calls.filter(x=>x?.op==='command');assert.equal(sent.length,2);assert.deepEqual(sent[0],sent[1]);assert.equal(r.session.pending,null);r.stop();
});

test('steady status polls never repaint the entire board and a match assigned during cancel remains resumable',async()=>{
 const session={username:'alice',token:'t'},account={session,read:()=>session},connections=[];let status='queued';
 const request=async x=>{if(x?.op==='cancel')status='matched';return status==='queued'?{status}:{status,room:{id:'m',revision:1,phase:'playing',...activeSnapshot()}};};
 const r=new RankedRoom({account,request,connection:s=>connections.push(s)});
 await r.queue('starter');await r.status();await r.status();assert.deepEqual(connections,['connected']);
 const matched=await r.cancel();assert.equal(matched.status,'matched');assert.equal(r.running,true);assert.equal(r.room.id,'m');r.stop();
});

test('Research refreshes never replace full chest history or show a partial gallery',async()=>{
 const {cfg,read}=await setup(),raw=await read();
 const chest={id:'chest:fixture',faction:'robots',status:'opened'};
 const full={...raw,inventory:{...raw.inventory,chests:[chest]}};
 const partial={...raw,inventory:{...raw.inventory,partial:true}};
 const requests=[];let incomplete=false;
 cfg.request=async(path,cmd,headers)=>{
  assert.equal(path,'/api/progression');assert.equal(cmd,null);
  const summary=headers['X-Relay-Inventory']==='research';
  requests.push(summary);
  return summary||incomplete?partial:full;
 };
 const api=await openAccountCollectionUI(cfg);
 assert.deepEqual(api.researchSnapshot(),raw.inventory.research);
 assert.deepEqual((await api.getChests()).chests,[chest]);
 await api.refresh();incomplete=true;
 await assert.rejects(api.getChests(),/Chest history unavailable/);
 incomplete=false;assert.deepEqual((await api.getChests()).chests,[chest]);
 assert.deepEqual(requests,[true,false,true,false,false]);
});

test('A slow chest response is retried against the newest account revision',async()=>{
 const {cfg,read}=await setup(),raw=await read();
 const revision=raw.profile.revision+1;
 const latest={...raw,profile:{...raw.profile,revision},inventory:{...raw.inventory,revision}};
 let count=0,release;
 const pending=new Promise(resolve=>{release=resolve;});
 cfg.request=async(path,cmd,headers)=>{
  if(headers['X-Relay-Inventory'])return count?latest:raw;
  if(++count===1)return pending;
  return latest;
 };
 const api=await openAccountCollectionUI(cfg),history=api.getChests();
 await api.refresh();release(raw);
 assert.equal((await history).revision,revision);
 assert.equal(count,2);assert.equal(api.snapshot().revision,revision);
});
