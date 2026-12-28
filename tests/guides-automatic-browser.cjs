process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const path=require('node:path');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:4173/';
async function run(browser){
 const {createAccountsHandler,memory,account,origin}=await import('./chest-ui-qa-harness.mjs');
 const {createProgressionAuthority}=await import('../server/progression-authority.mjs');
 const {createRoomsHandler}=await import('../server/rooms.mjs');
 const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs');
 const accountsHandler=createAccountsHandler(memory()),username='schoolguest';
 const token=await account(accountsHandler,username),catalog=releaseProgressionCatalog();
 const authority=createProgressionAuthority({store:memory(),accountsHandler,catalog});
 const rooms=createRoomsHandler(memory());
 const headers={authorization:'Bearer '+token,'content-type':'application/json'};
 const api=origin+'/api/progression';
 const {profile}=await (await authority.handler(new Request(api,{headers}))).json();
 const starter=await authority.handler(new Request(api,{method:'POST',headers,body:JSON.stringify({
  op:'mutate',expectedRevision:profile.revision,requestId:'choose-starter',command:{type:'starter',faction:'robots'}})}));
 assert.equal(starter.status,200);
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(session=>{
  localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));
  localStorage.setItem('relay.first-visit-tutorial.v1','skip');
  localStorage.setItem('relay.account.v1',JSON.stringify(session));
 },{username,token,displayName:username,revision:0,dirty:false});
 const errors=[],sent=[];
 const p=await ctx.newPage();p.setDefaultTimeout(20000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route(/\/(api\/|\.netlify\/functions\/relay-(?:accounts|rooms))/,async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.pathname==='/api/auth/google/status')return route.fulfill({json:{available:false}});
  if(req.postData())sent.push([u.pathname,JSON.parse(req.postData()).op]);
  const handle=u.pathname.endsWith('accounts')?accountsHandler:u.pathname.endsWith('rooms')?rooms:authority.handler;
  const res=await handle(new Request(u,{headers:req.headers(),method:req.method(),...(req.postDataBuffer()?{body:req.postDataBuffer()}:{})}));
  await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
 });
 const shot=name=>p.screenshot({path:path.join(artifacts,'guides-auto-'+name+'.png')});
 const tap=s=>p.locator(s).first().tap(),note=p.locator('#ferry-guide');
 const fromMore=async selector=>{
  if(!await p.isVisible(selector))await tap('#home-more');
  await tap(selector);
 };
 const go=async path=>{await p.goto(base+path,{waitUntil:'domcontentloaded'})};
 const expect=async(id,mode='dismiss')=>{
  await p.locator('#ferry-guide[data-guide="'+id+'"]').waitFor({timeout:15000});await shot(id);
  if(id==='friends')assert.ok(await p.locator('#online-create').evaluate(b=>{
    const r=b.getBoundingClientRect()
    return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
  }),'Create room remains available with guide open')
  if(mode==='dismiss')await tap('[data-fg-close]');
  else if(mode==='complete')for(let i=0;i<10&&await note.isVisible();i++)await tap('#ferry-guide .fg-actions button:last-child');
  console.log('actual '+id);
 };
 try{
  await go('campaign/index.html');await expect('campaign','complete');await p.waitForTimeout(1100);
  const response=await accountsHandler(new Request(origin+'/api/accounts',{method:'POST',headers,body:JSON.stringify({op:'training'})}));
  assert.ok((await response.json()).training.seen.includes('screen:campaign'));
  await go('');await expect('home');
  await tap('#battle');await tap('#battle-ranked');await expect('ranked');
  assert.equal(await p.locator('#ranked-cancel').count(),0);
  await tap('#ranked-back');await fromMore('#play-friend');await expect('friends');
  await tap('[data-close]');await fromMore('#home-chests');await expect('chests');
  await tap('[data-ch-action=back]');await fromMore('#home-arenas');await expect('arenas');await tap('[data-close]');
  await fromMore('#quick-play');await expect('custom');
  await tap('[data-choice-group="objective-select"][data-val="heist"]');await expect('heist1');
  await tap('#start-match');await p.locator('.setup-shell').waitFor({state:'detached'});
  await p.waitForTimeout(1300);await tap('#menu');await tap('#concede');await tap('#confirm-concede');await expect('results');
  await go('?tab=decks');await expect('decks','complete');await expect('cards');
  await tap('[data-sp-tab=evolution]');await expect('evolution');
  await go('?tab=factions');await tap('[data-open-faction=robots]');await expect('robots');
  await tap('[data-unit-info=patch]');await tap('[data-cp-tab=research]');await expect('research');
  await go('');await tap('.art-settings summary');await tap('#customize');await expect('builder');
  await go('?tab=account');await expect('account');
  await go('');await fromMore('#home-help');await tap('#toggle-guides');
  await go('?tab=factions');await tap('[data-open-faction=aliens]');await p.waitForTimeout(900);
  assert.equal(await note.count(),0);
  await go('');await fromMore('#home-help');await tap('#reset-guides');
  await go('?tab=factions');await tap('[data-open-faction=aliens]');await expect('aliens');
  assert.deepEqual(errors,[]);
  console.log('Tips toggle and reset passed');
 }catch(e){await shot('failure');console.log(errors,sent,await p.locator('#modal-root .modal').first().getAttribute('class',{timeout:900}).catch(()=>null),await note.allTextContents());throw e}
 finally{await ctx.close()}
}
(async()=>{const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
