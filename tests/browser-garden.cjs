// Check the painted controls against landmarks in the 1086 x 1448 browser art.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
const engine=process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium';
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const targets=[
 ['.art-settings summary',827,51],['#change-deck',542,871],['#battle',541,1003],
 ['#play-friend',327,1158],['#quick-play',536,1158],['#learn-tutorial',732,1158],
 ['.art-nav-battle',309,1327],['.art-nav-decks',466,1327],
 ['.art-nav-factions',622,1327],['.art-nav-learn',783,1327],
];
(async()=>{
 const browser=await playwright[engine].launch(engine==='webkit'?{}:browserLaunchOptions());
 const errors=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:668},screen:{width:390,height:844},
   isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:playwright.devices['iPhone 13'].userAgent});
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
  await page.goto(url);
  await page.locator('#battle').waitFor();
  await page.evaluate(async()=>{const art=new Image();art.src='lagoon/home-wide.webp';await art.decode()});
  for(const [width,height] of [[390,668],[390,753],[390,797],[320,500],[375,550],[430,746],[390,668]]){
   await page.setViewportSize({width,height});
   const view=await page.locator('.home-art-plane').boundingBox();
   assert.ok(Math.abs(view.width-height*853/1844)<1&&Math.abs(view.height-height)<1&&Math.abs(view.x*2+view.width-width)<1, JSON.stringify(view));
   const misses=await page.evaluate(targets=>{
    const art=getComputedStyle(document.querySelector('.home-art-plane'),'::before');
    if(!art.backgroundImage.includes('home-wide.webp')||parseFloat(art.width)<innerWidth)return ['missing garden'];
    return targets.filter(([selector,x,y])=>{
     const hit=document.elementFromPoint(innerWidth/2+(x-543)*innerHeight/1448,y*innerHeight/1448);
     return !hit?.closest(selector);
    });
   },targets);
   assert.deepEqual(misses,[],width+'x'+height+' controls');
  }
  await page.screenshot({path:path.join(artifacts,'garden-'+engine+'.png')});
  const tap=(x,y)=>page.touchscreen.tap(195+(x-543)*668/1448,y*668/1448);
  await tap(827,51);
  await page.locator('.art-settings[open]').waitFor({state:'attached'});
  await tap(827,51);
  await tap(466,1327);
  await page.locator('.dc-hero').waitFor();
  await page.locator('[data-home-tab="battle"]').tap();
  await page.locator('#battle').waitFor();
  await tap(541,1003);
  await page.locator('#hand').waitFor();
  assert.deepEqual(errors,[]);
  console.log(engine,'browser garden, toolbar resizing, settings, decks and battle passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
