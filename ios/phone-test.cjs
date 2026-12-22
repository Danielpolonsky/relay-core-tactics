// Run against the current dist/ files with the same launch script as the native app.
// This checks the web surface. UIKit chrome and signing still need a device.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {playwright, browserLaunchOptions, artifacts} = require('../tests/browser-runtime.cjs');
const root = path.resolve(__dirname, '../dist');
const source = fs.readFileSync(path.join(__dirname, 'main.m'), 'utf8');
const launchURL = source.match(/RelayURL = @"([^"]+)"/)[1];
const origin = new URL(launchURL).origin;
const boot = [...source.split('NSString *boot = ')[1].split('[config.userContentController')[0].matchAll(/"([^"]*)"/g)].map(m=>m[1]).join('');
const ready = source.match(/evaluateJavaScript:@"([^"]+)"/)[1];
const engine=process.env.RELAY_TEST_BROWSER || 'webkit';
(async()=>{
 const browser=await playwright[engine].launch(engine==='webkit'?{}:browserLaunchOptions());
 try {
  for (const [width,height,top,bottom] of [[390,844,47,34],[393,852,59,34],[390,844,0,34],[375,667,0,0]]) {
   const errors=[];
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   page.setDefaultTimeout(9000);
   page.on('pageerror',err=>errors.push(err.message));
   await page.addInitScript(boot);
   await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(url.origin!==origin || !file.startsWith(root+path.sep) || !fs.existsSync(file))return route.abort();
    if(!file.endsWith('.css'))return route.fulfill({path:file});
    const body=fs.readFileSync(file,'utf8').replace(/env\(safe-area-inset-(top|bottom)(?:,\s*0px)?\)/g,(_,edge)=>(edge==='top'?top:bottom)+'px');
    return route.fulfill({contentType:'text/css',body});
   });
   await page.goto(launchURL);
   await page.waitForFunction(ready);
   await page.locator('html.standalone #battle').waitFor();
   assert.equal(await page.locator('.ios-status-strip').count(),0);
   assert.equal(await page.evaluate(()=>window.RELAY_STANDALONE),true);
   for(const tab of ['battle','decks','factions','learn','battle']){
    if(!await page.locator('[data-home-tab="'+tab+'"][aria-current="page"]').count())
     await page.locator('[data-home-tab="'+tab+'"]').tap();
    const data=await page.evaluate(()=>{
     const art=getComputedStyle(document.querySelector('.home-art-plane,.relay-deck-catalog'),'::before');
     const hero=document.querySelector('.home-art-plane,.dc-hero').getBoundingClientRect();
     return {y:hero.top,h:parseFloat(art.height),image:art.backgroundImage,filter:art.filter};
    });
    assert.ok(data.y>=top && Math.abs(data.h-data.y)<1 && data.image.includes('canopy.webp') && data.filter==='none',JSON.stringify(data));
    if(tab==='battle'&&top===47)await page.screenshot({path:path.join(artifacts,'native-'+engine+'-home.png')});
   }
   await page.locator('#battle').tap();
   await page.locator('#art-north').waitFor();
   assert.equal(await page.evaluate(ready),true);
   assert.deepEqual(errors,[]);
   await page.close();
   console.log(engine, width,height,top,bottom,'launch, menus and battle passed');
  }
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
