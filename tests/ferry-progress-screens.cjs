// Native controls, release handlers and isolated fixtures. No external servers.
process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const screenshots=process.env.FERRY_REVIEW;
if(screenshots)fs.mkdirSync(screenshots,{recursive:true});

async function main(){
 const {createAccountsHandler,memory,account,origin}=await import('./chest-ui-qa-harness.mjs');
 const {createProgressionAuthority}=await import('../server/progression-authority.mjs');
 const {createRoomsHandler}=await import('../server/rooms.mjs');
 const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs');
 const {settleVerifiedReward}=await import('../server/chest-economy.mjs');
 const {LIVE_REWARD_POLICY,projectArenaView}=await import('../server/release-economy.mjs');
 const {proof,rng}=await import('./release-economy-fixture.mjs');
 const accountsHandler=createAccountsHandler(memory()),username='ferryreview';
 const token=await account(accountsHandler,username),catalog=releaseProgressionCatalog();
 const authority=createProgressionAuthority({store:memory(),accountsHandler,catalog});
 const rooms=createRoomsHandler(memory());
 const headers={authorization:'Bearer '+token,'content-type':'application/json'};
 const api=origin+'/api/progression';
 const {profile}=await (await authority.handler(new Request(api,{headers}))).json();
 const starter=await authority.handler(new Request(api,{method:'POST',headers,body:JSON.stringify({
  op:'mutate',expectedRevision:profile.revision,requestId:'choose-starter',command:{type:'starter',faction:'robots'}})}));
 assert.equal(starter.status,200);
 // Only for private screen fixtures. These are synthetic outcomes processed
 // by the real release economy. Browser mutations still hit the local service.
 let wins=0;
 const random=rng(5678),now=Date.now()-16*86400000;
 const winTo=async n=>authority.collections.transact(username,state=>{
  let p=state;
  while(wins<n){
   const time=now+Math.floor(wins/10)*86400000+wins%10*300000;
   const arenaId=projectArenaView(p,catalog).current.id;
   const outcome=proof('robots',{account:username,arenaId,startedAt:time-120000,endedAt:time,opponentAccount:'rival'+wins++});
   p=settleVerifiedReward(catalog,p,outcome,LIVE_REWARD_POLICY,{rng:random}).profile;
  }
  return {profile:p,receipt:{}};
 });
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 const errors=[];
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
   serviceWorkers:'block',reducedMotion:'no-preference'});
  await ctx.addInitScript(session=>{
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99}));
   localStorage.setItem('relay.account.v1',JSON.stringify(session));
  },{token,username,displayName:username,revision:0,dirty:false});
  const page=await ctx.newPage();
  page.setDefaultTimeout(25000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await page.route(/\/(api\/|\.netlify\/functions\/relay-(?:accounts|rooms))/,async route=>{
   const req=route.request(),url=new URL(req.url());
   const handler=url.pathname.endsWith('accounts')?accountsHandler:url.pathname.endsWith('rooms')?rooms:authority.handler;
   const res=await handler(new Request(url,{headers:req.headers(),method:req.method(),
    ...(req.postDataBuffer()?{body:req.postDataBuffer()}:{})}));
   await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});
  });
  const click=selector=>page.locator(selector).first().click();
  const wait=selector=>page.locator(selector).first().waitFor({state:'visible'});
  const home=async()=>{await page.goto('http://127.0.0.1:4173/');await wait('#home-arenas');};
  const ladder=async()=>{await click('#home-arenas');await click('#arena-ladder');};
  async function snap(name,selector){
   await wait(selector);
   await page.evaluate(()=>document.fonts.ready);
   await page.waitForTimeout(100);
   if(screenshots)await page.screenshot({path:path.join(screenshots,name+'.png')});
   const check=await page.evaluate(()=>{
    const root=document.querySelector('.fp-sheet,.fp-page');
    if(!root)return ['missing ferry view'];
    const failures=[];
    if(root.querySelector('.ferry-card-name [data-kw],.fp-cache-label [data-kw]'))failures.push('nested keyword control');
    const cloud=root.querySelector('.fp-cloud');
    if(cloud&&matchMedia('(prefers-reduced-motion: reduce)').matches&&getComputedStyle(cloud).animationName!=='none')failures.push('unexpected motion');
    for(const e of root.querySelectorAll('button,.ar-plate,.fp-chest-body,.inner-paper-scroll')){
     const box=e.getBoundingClientRect();
     if(!box.width||!box.height)continue;
     if(e.scrollWidth>e.clientWidth+3||box.left< -2||box.right>innerWidth+2)failures.push((e.id||e.className)+' overflow '+e.scrollWidth+' / '+e.clientWidth);
    }
    return failures;
   });
   if(check.length)errors.push(name+' '+check.join(', '));
   console.log(name,check);
  }
  await home();
  await click('#home-ranked');await snap('ranked','#ranked-start');
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.fp-cloud')).animationName==='fp-wind');
  await page.emulateMedia({reducedMotion:'reduce'});
  await click('#ranked-start');await snap('queue','#ranked-cancel');
  await page.waitForFunction(()=>{
   const bar=document.querySelector('[data-rank-fill]'),width=bar?.getBoundingClientRect().width;
   return width>0&&width<bar.parentElement.clientWidth;
  });
  await click('#ranked-cancel');await wait('#battle');
  await click('#play-friend');await snap('friend','#online-create');
  assert.ok(await page.locator('#online-deck').evaluate(e=>e.clientWidth>240));
  await page.fill('#online-name','Watcher');
  await page.selectOption('#online-map','narrows');
  await click('#online-create');await snap('room','#online-ready');
  await click('#online-ready');await wait('#online-ready[data-ready="1"]');
  await click('#online-back');await wait('#battle');
  await click('#home-chests');await snap('empty','.ch-empty-message');
  await click('[data-ch-action=back]');
  await winTo(4);
  await home();
  await click('#home-arenas');await wait('#arena-ladder');await click('#arena-practice');
  await wait('#arena-home');
  assert.match(await page.locator('.trail-caption').textContent(),/0 \/ 15 overall/);
  await click('#arena-home');
  await ladder();await snap('arena','[data-arena-milestone]');
  await click('[data-arena-milestone]');await snap('milestone','[data-arena-milestone-claim]');
  assert.equal(await page.locator('.fp-dock').evaluate(e=>e.inert),true);
  await click('[data-arena-milestone-claim]');await wait('.fp-claimed');
  await click('[data-arena-milestone-close]');await click('[data-arena-back]');
  await click('#home-chests');await snap('chests','[data-ch-action=open]');
  await click('[data-ch-action=next]');await click('[data-ch-action=open]');
  await snap('reveal','.ch-reveal-item');
  await click('[data-ch-action=continue]');await snap('recap','.ch-reward-row');
  await click('[data-ch-action=done]');
  await winTo(17);
  await home();
  await ladder();await wait('.fp-claimable');
  for(let n=0;n<2;n++){
   await click('.fp-claimable');await click('[data-arena-milestone-claim]');
   if(n===0){await wait('.fp-stop.fp-claimed:nth-child(2)');await click('[data-arena-milestone-close]');}
  }
  await snap('unlock','[data-arena-enter]');
  if(await page.locator('[data-arena-card-page="1"]').count())await click('[data-arena-card-page="1"]');
  await click('[data-arena-enter]');await wait('#home-arenas');
  await page.setViewportSize({width:320,height:568});
  await ladder();await snap('grotto','[data-world="mushroom-grotto"]');
  await click('[data-arena-back]');
  await click('#home-chests');await click('[data-ch-action=history]');await snap('history','[data-ch-action=view]');
  await click('[data-ch-action=view]');await snap('reveal-small','.ch-reveal-item');
  await click('[data-ch-action=continue]');await snap('recap-small','.ch-reward-row');
  await click('[data-ch-action=done]');
  await home();
  await click('#home-ranked');await snap('ranked-small','#ranked-start');
  for(const [count,id,width,height] of [[40,'tool-shed',820,1180],[80,'old-oak',1365,768],[140,'beacon-sound',390,844]]){
   await page.setViewportSize({width,height});
   await winTo(count);
   await home();
   await ladder();
   for(let i=0;i<3;i++){
    await click('.fp-claimable');
    await click('[data-arena-milestone-claim]');
    if(i<2){
     await wait('.fp-stop.fp-claimed:nth-child('+(i+1)+')');
     await click('[data-arena-milestone-close]');
    }
   }
   await snap(id+'-unlock','[data-arena-enter]');
   if(id==='old-oak'||id==='beacon-sound'){
    assert.equal(await page.locator('.fp-mastery b').textContent(),'15');
    assert.equal(await page.locator('.fp-unlock p').evaluate(e=>getComputedStyle(e).color===getComputedStyle(e.closest('.fp-page')).color),true);
   }
   if(id==='beacon-sound'){
    assert.match(await page.locator('.fp-unlock').textContent(),/4,200 trophies/);
    assert.equal(await page.locator('.fp-beacon .ff-beam').evaluate(e=>getComputedStyle(e).animationName),'none');
   }
   await click('[data-arena-enter]');await wait('#home-arenas');
   await ladder();await snap(id,'[data-world="'+id+'"]');
   assert.equal(await page.locator('.fp-track').count(),id==='beacon-sound'?0:1);
   if(id==='old-oak')assert.match(await page.locator('.fp-tally').textContent(),/Beacon Sound/);
   if(id==='beacon-sound'){
    assert.deepEqual(await page.locator('.fp-road small').allTextContents(),['4,650 trophies','5,200 trophies','5,800 trophies']);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.fp-beacon .ff-beam')).animationName!=='none');
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
