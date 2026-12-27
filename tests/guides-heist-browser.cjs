process.env.RELAY_TEST_LOCAL_ROUTE ??= '1';
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
async function check(browser){
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion:'reduce'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',err=>errors.push(err.message));
 p.setDefaultTimeout(12000);
 const shot=name=>p.screenshot({path:path.join(artifacts,'guides-heist-'+name+'.png')});
 const tap=async s=>{await p.locator(s).first().tap()};
 const guide=p.locator('#ferry-guide');
 const next=()=>tap('#ferry-guide .fg-actions button:last-child');
 const through=async n=>{for(let i=0;i<n;i++)await next()};
 const unit=id=>'[id="unit-'+id+'"]';
 const card=id=>'#hand [data-design="'+id+'"]';
 await ctx.addInitScript(()=>localStorage.setItem('relay.first-visit-tutorial.v1','skip'));
 try{
  await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await tap('.art-settings summary');await tap('#learn');await tap('button[data-guide="heist1"]');
  await through(3);
  await p.waitForTimeout(1100);
  await shot('pickup');
  await tap(card('cmd_dash'));await tap(unit('S:zip'));await tap('[data-hex="0,0"]');
  await guide.waitFor();await through(3);
  await p.waitForTimeout(1100);
  await shot('relay');
  await tap('[data-basic="handoff"]:visible');await tap(unit('S:coil'));
  await tap(card('cmd_guard'));await tap(unit('S:coil'));await tap('#end-turn');
  await guide.waitFor();assert.match(await guide.innerText(),/banked/i);
  await through(5);
  await p.waitForTimeout(1100);await shot('intercept');
  await tap(card('sig_grapple'));await tap(unit('N:patch'));
  await guide.waitFor();assert.match(await guide.innerText(),/stopped/i);
  await through(2);
  await p.locator('#battle').waitFor();
  const seen=await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).seen);
  assert.ok(seen.includes('heist:1')&&seen.includes('heist:2'));assert.deepEqual(errors,[]);
  console.log('Passed both missions with real commands');
 }catch(err){await shot('failure');console.log(errors,await guide.allTextContents(),await p.locator('#instruction').allTextContents());throw err}
 finally{await ctx.close()}
}
(async()=>{const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
