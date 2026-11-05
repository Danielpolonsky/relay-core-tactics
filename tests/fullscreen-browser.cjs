// Phone viewport checks, including simulated iPhone notch/home-indicator insets.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[];
 try{for(let [width,height,top,bottom]of [[390,844,47,34],[430,932,59,34],[393,852,59,34],[320,568,20,0]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,serviceWorkers:'block'}),page=await ctx.newPage();
  await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99})));
  page.on('pageerror',e=>errors.push(e.stack));await page.goto(url+'?standalone=1');await page.locator('#quick-play').waitFor();
  const css=fs.readFileSync(path.join(__dirname,'../dist/style.css'),'utf8').replaceAll('env(safe-area-inset-top)',top+'px').replaceAll('env(safe-area-inset-bottom)',bottom+'px').replaceAll('env(safe-area-inset-left)','0px').replaceAll('env(safe-area-inset-right)','0px');
  await page.addStyleTag({content:css});
  // Home indicator: a slim gap (inset - 18px, at least 8px) inside the card tray, which runs to the bottom edge (no page band below it).
  const sab=Math.max(8,bottom-18);
  async function fit(){const r=await page.evaluate(()=>{const a=document.querySelector('#app'),b=a.getBoundingClientRect(),s=getComputedStyle(a);return {x:b.x,y:b.y,width:b.width,height:b.height,pt:parseFloat(s.paddingTop),pb:parseFloat(s.paddingBottom),scroll:document.documentElement.scrollWidth,innerHeight,dock:(d=>d&&{bottom:d.getBoundingClientRect().bottom,pb:parseFloat(getComputedStyle(d).paddingBottom)})(document.querySelector('.bottom-dock'))};});assert.equal(r.x,0);assert.equal(r.y,0);assert.equal(r.width,width);assert.equal(r.height,r.innerHeight);assert.equal(r.pt,top);assert.equal(r.pb,0);if(r.dock&&r.dock.bottom>0){assert.ok(Math.abs(r.dock.bottom-r.innerHeight)<=1,'card tray reaches the bottom edge');assert.ok(r.dock.pb>=sab,'tray keeps the home-indicator gap');}assert.ok(r.scroll<=width);}
  async function inside(selector){const r=await page.locator(selector).boundingBox();assert.ok(r,selector+' visible');assert.ok(r.x>=-1&&r.y>=top-1&&r.x+r.width<=width+1&&r.y+r.height<=height-sab+1,selector+' inside safe screen: '+JSON.stringify(r));}
  await fit();await inside('.home-top');await inside('.home-tabs button.active');await inside('[data-home-tab="learn"]');await inside('#battle');assert.ok(await page.locator('#learn-tutorial').count());assert.ok(await page.locator('.home-logo').isVisible(),'The logo heads the Battle tab');
  await page.locator('#quick-play').tap();await page.locator('#start-match').tap();await fit();await inside('#end-turn');await inside('#hand');
  await page.screenshot({path:path.join(artifacts,'fullscreen-'+width+'.png')});
  await page.locator('#help').tap();await inside('.modal');await page.locator('#guided-tutorial').tap();await inside('.spotlight-card');await page.locator('#tutorial-next').tap();await inside('#spotlight-action');await inside('.spotlight-card');
  await page.setViewportSize({width,height:height-80});height-=80;await page.waitForTimeout(100);await fit();await inside('.spotlight-card');
  await ctx.close();console.log(width+'px: fullscreen edges, notch/home-indicator padding, controls, tutorial, resize and restored faction passed.');
 }assert.deepEqual(errors,[]);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
