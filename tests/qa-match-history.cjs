// RELAY_TEST_LOCAL_ROUTE=1 node tests/qa-match-history.cjs
// All requests handled in memory. Never connect to an account or room.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const origin='http://127.0.0.1:4173';
const historyKey='relay.match-history.v1:guest';
async function main(){
 assert.equal(process.env.RELAY_TEST_LOCAL_ROUTE,'1');
 const b=await playwright.chromium.launch(browserLaunchOptions());
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[],sends=[];
  await ctx.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.protocol==='data:'||url.protocol==='blob:')return route.fallback();
   if(url.origin!==origin||req.method()!=='GET'){sends.push([url.origin,req.method()]);return route.abort();}
   if(url.pathname==='/api/auth/google/status')return route.fulfill({json:{available:false}});
   if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/.netlify/')){sends.push(url.pathname);return route.abort();}
   return route.fallback();
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(10000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  const tap=sel=>p.locator(sel).first().tap();
  const store=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('relay.settings'))));
  const snap=async name=>{if(process.env.HISTORY_QA_DIR)await p.screenshot({path:process.env.HISTORY_QA_DIR+'/'+name+'.png'});};
  const fit=async()=>assert(await p.locator('.history-sheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&[...el.querySelectorAll('button')].every(b=>b.clientWidth+1>=b.scrollWidth&&b.getBoundingClientRect().height>=44)));
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),button=>button.tap());
  await p.goto(origin,{waitUntil:'domcontentloaded'});
  await tap('#first-tutorial-skip');
  async function history(){
   await tap('#home-account-entry');
   await tap('#match-history');
   await p.locator('#history-stats').waitFor();
  }
  await history();
  await fit();
  assert.match(await p.innerText('#history-body'),/Finish a match/);
  await tap('#history-back');
  async function practice(){
   for(const id of ['battle','play-practice','start-match'])await tap('#'+id);
   await tap('.deploy-card.ready');await tap('[data-hex].available');
   if(await p.locator('#confirm').isVisible())await tap('#confirm');
  }
  await practice();
  for(const id of ['menu','concede','confirm-concede','result-home'])await tap('#'+id);
  await p.reload();
  await history();
  await snap('history');
  const entries=JSON.parse((await store())[historyKey]);
  assert.equal(entries.length,1);
  assert.equal(entries[0].result,'loss');
  await fit();await tap('#history-stats');
  await fit();await snap('stats');
  assert.match(await p.innerText('#history-body'),/0% wins/);
  await tap('#history-back');await tap('#share-0');
  await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.fixtureCopy=text;}}}));
  assert.equal(await p.evaluate(()=>window.fixtureCopy),undefined);
  await tap('#copy-replay');
  assert.equal(await p.evaluate(()=>window.fixtureCopy),entries[0].replay);
  const [download]=await Promise.all([p.waitForEvent('download'),tap('#save-replay')]);
  const file=await fs.readFile(await download.path());
  await download.delete();
  assert.equal(file.toString(),entries[0].replay);
  await tap('#history-back');await tap('#watch-0');
  await tap('#rb-next');await tap('#rb-prev');await tap('#rb-leave');
  await tap('#history-back');await practice();
  await tap('#menu');await tap('#main-menu');
  await p.setViewportSize({width:320,height:568});
  await history();await fit();await tap('#history-import');await fit();await snap('import');
  const before=await store();
  const live=JSON.parse(before['relay.match.v7']);
  assert.equal(live.state.phase,'actions');
  assert.notDeepEqual(live.initial.rngByTeam,JSON.parse(file).initial.rngByTeam);
  const upload=buffer=>p.locator('#replay-file').setInputFiles({name:'example.json',mimeType:'application/json',buffer});
  await upload(Buffer.alloc(131073));
  await p.getByText('Replay too large.',{exact:false}).waitFor();
  const bad=JSON.parse(file);bad.commands.push({type:'end'});
  await upload(Buffer.from(JSON.stringify(bad)));
  await p.getByText('Invalid or incompatible replay.',{exact:false}).waitFor();
  await upload(file);
  await tap('#rb-next');await tap('#rb-next');
  assert(await p.locator('#rb-next').isDisabled());
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await tap('#menu');await tap('#leave-replay');
  await tap('#history-import');
  await p.fill('#replay-text',file.toString());
  await tap('#watch-text');await tap('#rb-leave');
  await p.locator('#history-stats').waitFor();
  assert.deepEqual(await store(),before);
  await tap('#history-back');await tap('#battle');
  await p.locator('#menu').waitFor();
  assert.equal((await store())['relay.match.v7'],before['relay.match.v7']);
  // Simulate the file bundle's offline Account gate with all API access blocked.
  await tap('#menu');await tap('#main-menu');
  await p.evaluate(async()=>{
   const {Account}=await import('/account.js');
   Account.prototype.online=function(){window.fixtureAccount=this;return false;};
  });
  await tap('#home-account-entry');
  await p.locator('.ac-post[data-mode=offline]').waitFor();
  await tap('#match-history');await fit();
  await tap('#watch-0');await tap('#rb-next');await tap('#rb-leave');
  await tap('#history-back');
  assert.deepEqual(await store(),before);
  // In-memory sessions exercise the signed-in page without authenticating.
  await p.evaluate(()=>{
   const a=window.fixtureAccount;
   a.online=()=>true;
   a.session={username:'FixtureOne',token:'fixture-only',revision:1};
   a.read=()=>a.session;
  });
  await history();await fit();
  assert.match(await p.innerText('#history-body'),/Finish a match/);
  await tap('#history-import');await upload(file);await tap('#rb-next');await tap('#rb-leave');
  assert.match(await p.innerText('#history-body'),/Finish a match/);
  await p.evaluate(()=>{
   window.fixtureAccount.session={username:'FixtureTwo',token:'other-fixture',revision:1};
   window.dispatchEvent(new StorageEvent('storage',{key:'relay.account.v1'}));
  });
  await p.locator('#home-account-entry').waitFor();
  assert.equal(await p.locator('#history-body').count(),0);
  assert.deepEqual(await store(),before);
  assert.deepEqual(errors,[]);assert.deepEqual(sends,[]);
  console.log('390×844 and 320×568 touch history, stats, file export, import, paste, validation, rewind, both exits and live save resume passed. No external sends.');
 }finally{await b.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
