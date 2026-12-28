// Start a local campaign via API and resume in the phone UI. Run both sides through
// authoritative commands while the page is closed to avoid competing bot polls.
// Only the disposable local test journal is used for the player strategy.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const [width,height]=(process.argv[2]||'390x844').split('x').map(Number),root=path.resolve(__dirname,'..');
const load=file=>import(pathToFileURL(path.join(root,file)));
(async()=>{
 const data=fs.mkdtempSync(path.join(os.tmpdir(),'relay-rewards-'));
 const server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,PORT:'0',RELAY_LOCAL_PROGRESSION:'release',RELAY_LOCAL_DATA_DIR:data},stdio:['ignore','pipe','inherit']});
 let browser;
 try{
  const base=await new Promise((ok,no)=>{server.stdout.on('data',b=>{const m=/http:\S+/.exec(String(b));if(m)ok(m[0]);});server.on('exit',()=>no(Error('Server stopped')));});
  const post=async(url,body,token)=>{const r=await fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const d=await r.json();assert.ok(r.ok,JSON.stringify(d));return d;};
  const signed=await post('/api/accounts',{op:'signup',username:'phonecheck',password:'local-only-Phone-1'}),token=signed.token,read=async()=>(await fetch(base+'/api/progression',{headers:{Authorization:'Bearer '+token}})).json();
  const act=async command=>post('/api/progression',{op:'mutate',command,expectedRevision:(await read()).profile.revision,requestId:'seed-'+Math.random().toString(36).slice(2)},token);
  await act({type:'starter',faction:'robots'});await read();
  browser=await playwright.chromium.launch(browserLaunchOptions());
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[];
  await ctx.addInitScript(s=>{if(location.protocol!=='http:')return;localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false}));if(!localStorage.getItem('relay.account.v1'))localStorage.setItem('relay.account.v1',JSON.stringify(s));},{token,username:'phonecheck',displayName:'phonecheck',revision:signed.profile?.revision??signed.revision??0,decks:[],activeDeck:{},deckBase:[],activeBase:{}});
  const p=await ctx.newPage();p.setDefaultTimeout(6000);
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.tap());
  const synced=()=>p.waitForFunction(()=>document.querySelector('#footer-status')?.textContent.includes('SYNCED'),null,{timeout:20000});
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))errors.push(m.text());});
  const E=await load('dist/engine.js'),{createBot}=await load('dist/bot.js'),{localStore}=await load('server/local-store.mjs'),{createRewardMatchJournal}=await load('server/reward-match-journal.mjs');
  const catalog=(await load('server/progression-catalog.mjs')).releaseProgressionCatalog();
  E.configure(catalog.content);
  const player=createBot(),journal=createRewardMatchJournal({store:localStore(path.join(data,'progression')),engine:E,catalog,loadAccountCollection:assert.fail,authorizeStart:assert.fail});
  const win=require('./progression-campaign-wins.json')[0][0];
  await p.goto(base);await synced();
  const initial=(await read()).profile.gold;
  let v=await post('/api/ranked',{op:'start',mode:'campaign',stageId:win.opponentId},token);
  await p.goto(base+'/?campaign=battle');
  await p.locator('#menu').waitFor({timeout:30000});await p.goto('about:blank');
  const status=async()=>await(await fetch(base+'/api/ranked?snapshot=1',{headers:{Authorization:'Bearer '+token}})).json();
  let n=0;
  for(let attempt=0;attempt<300&&v.room.phase==='playing';attempt++){
   if(v.room.state.activeTeam!=='S'){v=await post('/api/ranked',{op:'advance',matchId:v.room.id,revision:v.room.revision},token);continue}
   // Let the real minimum match duration elapse without altering reward policy.
   if(!n)await new Promise(resolve=>setTimeout(resolve,46000));
   const full=await journal.serverSnapshot(v.room.id);
   const command=player({...full.state,difficulty:'standard',botOpponentId:null});n++;
   assert(command,'Ran out of commands at '+n);
   v=await post('/api/ranked',{op:'command',matchId:v.room.id,revision:v.room.revision,requestId:'fixture-play-'+String(n).padStart(8,'0'),command},token);
  }
  assert.equal(v.room.phase,'ended');while(v.rewardPending&&n++<400)v=await status();assert(v.reward?.receipt?.eligible);console.log('winner',v.room.state.winner);
  console.log('Campaign completed',n,initial,(await read()).profile.gold);
  const result=p.locator('.ch-victory-open,#online-home:visible,.fp-won').first();
  await p.goto(base+'/?campaign=battle');
  await result.waitFor({timeout:30000});
  const after=(await read()).profile.gold;
  assert.equal(after,initial+(v.room.state.winner==='S'?40:20));
  await p.reload();
  await result.waitFor({timeout:30000});
  assert.equal((await read()).profile.gold,after);
  console.log('PASS reload preserves Gold',after);
  assert.deepEqual(errors,[]);await ctx.close();
 }catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.kill();fs.rmSync(data,{recursive:true,force:true});}
})();
