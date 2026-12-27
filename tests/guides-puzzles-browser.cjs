process.env.RELAY_TEST_LOCAL_ROUTE='1';
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const path=require('node:path');
const assert=require('node:assert/strict');
async function run(browser){
 const ctx=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
 await ctx.addInitScript(()=>{localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}));localStorage.setItem('relay.first-visit-tutorial.v1','skip')});
 const errors=[],p=await ctx.newPage();p.setDefaultTimeout(20000);
 p.on('pageerror',e=>errors.push(e.message));
 const shot=name=>p.screenshot({path:path.join(artifacts,'guides-puzzles-'+name+'.png')});
 const tap=s=>p.locator(s).first().tap();
 const card=id=>tap('#hand [data-design="'+id+'"]');
 const unit=id=>tap('[id="unit-'+id+'"]');
 const hex=id=>tap('[data-hex="'+id+'"]');
 const steps=[
  async()=>{await card('cmd_dash');await unit('S:zip');await hex('0,0')},
  async()=>{await card('sig_siphon');await unit('S:patch');await unit('N:hook');assert.match(await p.locator('#instruction').innerText(),/ally/);await unit('S:coil')},
  async()=>{await card('sig_tag');await unit('N:coil');assert.match(await p.locator('#instruction').innerText(),/second enemy/);await unit('N:patch');await card('sig_pulse');await unit('S:spark');await unit('N:coil')},
  async()=>{await card('sig_grapple');await unit('N:patch')},
  async()=>{await tap('[data-basic="handoff"]:visible');await unit('S:coil');await card('cmd_guard');await unit('S:coil');await tap('#end-turn')},
  async()=>{await card('cmd_dash');await unit('S:zip');await hex('1,0');await card('cmd_strike');await unit('S:zip');await unit('N:spark')}
 ];
 try{
  await p.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
  await tap('.art-settings summary');await tap('#learn');await tap('#training-puzzles');
  assert.equal(await p.locator('[data-lesson]').count(),steps.length);
  await tap('[data-lesson="0"]');
  for(const [index,step] of steps.entries()){
   await p.waitForTimeout(850);await shot(index);
   await step();
   await p.locator('#all-lessons').waitFor();
   assert.equal(await p.locator('#ferry-guide').count(),0);
   console.log('Puzzle '+index+' passed');
   if(index<steps.length-1)await tap('#next-lesson');
  }
  await tap('#all-lessons');assert.equal(await p.locator('[data-lesson]').count(),steps.length);
  assert.deepEqual(errors,[]);
 }catch(e){await shot('failure');console.log(errors,await p.locator('#instruction').allTextContents());throw e}
 finally{await ctx.close()}
}
(async()=>{const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
