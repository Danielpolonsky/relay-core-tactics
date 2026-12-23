// Regression for the cold-image Decks -> Factions flash and all primary tabs.
// Run against the local server, with service workers disabled to force cold loads.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.RELAY_PLAYWRIGHT||'playwright');
const base=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const executablePath=process.env.RELAY_TEST_CHROMIUM;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const browser=await chromium.launch({...(executablePath?{executablePath}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try {
  for(const {name,viewport,reducedMotion,legacy} of [
   {name:'iPhone',viewport:{width:390,height:700}},
   {name:'small iPhone',viewport:{width:320,height:568}},
   {name:'desktop',viewport:{width:1280,height:850}},
   {name:'reduced motion',viewport:{width:390,height:844},reducedMotion:'reduce'},
   {name:'older WebView',viewport:{width:390,height:700},legacy:true}
  ]){
   const mobile=viewport.width<600;
   const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   if(legacy)await page.addInitScript(()=>Object.defineProperty(document,'startViewTransition',{value:undefined}));
   // Force a significant first-load delay for the exact destination image, even
   // when background prefetching has started. A wrong or transparent menu used to
   // be painted for the duration of this delay.
   await page.route('**/garden/factions.webp',async route=>{await wait(1600);await route.continue()});
   await page.route('**/garden/learn.webp',async route=>{await wait(1400);await route.continue()});
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const nav=tab=>page.locator('[data-home-tab="'+tab+'"]');
   const active=()=>page.locator('.garden-dock').getAttribute('data-current');
   const sample=async(from,to,click)=>{
    await page.evaluate(()=>{window.__relayNavTrace=[];window.__relayNavSampling=true;const sample=()=>{if(!window.__relayNavSampling)return;const active=document.querySelector('.garden-dock')?.dataset.current||'none';const picture=document.querySelector('.secondary-approved-bitmap');window.__relayNavTrace.push({active,picture:picture?picture.complete&&picture.naturalWidth>0:null,modal:!!document.querySelector('#modal-root .modal.home')});requestAnimationFrame(sample)};sample()});
    await click();
    await page.waitForFunction(to=>document.querySelector('.garden-dock')?.dataset.current===to,to);
    await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
    const trace=await page.evaluate(()=>{window.__relayNavSampling=false;return window.__relayNavTrace;});
    assert(trace.length>0);
    assert(trace.every(f=>f.modal&&(f.active===from||f.active===to)),name+' showed intermediate menu: '+JSON.stringify(trace));
    assert(trace.every(f=>!['factions','learn'].includes(f.active)||f.picture===true),name+' showed incomplete destination art: '+JSON.stringify(trace));
    assert.equal(await active(),to);
    if(process.env.RELAY_NAV_ARTIFACTS&&name==='iPhone')await page.screenshot({path:process.env.RELAY_NAV_ARTIFACTS+'/'+from+'-to-'+to+'.png'});
   };
   await nav('battle').waitFor();
   for(const [from,to] of [['battle','decks'],['decks','factions'],['factions','learn'],['learn','battle'],['battle','factions'],['factions','decks'],['decks','learn'],['learn','decks'],['decks','battle'],['battle','learn'],['learn','factions'],['factions','battle']]){
    await sample(from,to,()=>nav(to).click());
   }
   // An ordinary Back control and keyboard tab activation still reach the same page.
   await sample('battle','decks',()=>nav('decks').press('Enter'));
   assert.equal(await nav('decks').getAttribute('aria-current'),'page');
   await sample('decks','battle',()=>page.getByRole('button',{name:'Back to Battle'}).click());
   // Rapid switches must not let a stale async destination win.
   await page.evaluate(()=>{document.querySelector('[data-home-tab=factions]').click();document.querySelector('[data-home-tab=learn]').click()});
   await page.waitForFunction(()=>document.querySelector('.garden-dock')?.dataset.current==='learn');
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   assert.equal(await active(),'learn');
   // A physical second tap immediately after painting must reach the new dock,
   // not a blocking snapshot overlay. Do not wait between taps.
   for(const [first,second] of [['decks','factions'],['learn','battle'],['decks','learn']]){
    const firstRect=await nav(first).boundingBox();
    await page.mouse.click(firstRect.x+firstRect.width/2,firstRect.y+firstRect.height/2);
    await page.waitForFunction(first=>document.querySelector('.garden-dock')?.dataset.current===first,first,{polling:5});
    const secondRect=await nav(second).boundingBox();
    await page.mouse.click(secondRect.x+secondRect.width/2,secondRect.y+secondRect.height/2);
    await page.waitForFunction(second=>document.querySelector('.garden-dock')?.dataset.current===second,second,{timeout:5000});
    await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
    assert.equal(await active(),second);
   }

   // Open the painted faction roster, inspect a live crew member, switch faction,
   // and return to the landing. These routes use the same decoded-surface commit.
   await nav('factions').click();
   await page.locator('[data-approved-secondary=factions]').waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   await page.locator('[data-open-faction=robots]').click();
   await page.locator('.gallery[data-gallery=robots] .gallery-pick').first().waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   await page.locator('.gallery-pick').first().click();
   await page.locator('.gallery-stage').waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   await page.locator('.gallery-back').click();
   await page.locator('.gallery-shelf').first().waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   await page.locator('.gallery-switch.next').click();
   await page.locator('.gallery[data-gallery=aliens]').waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   await page.locator('.gallery-back').click();
   await page.locator('[data-approved-secondary=factions]').waitFor();
   await page.waitForFunction(()=>!document.documentElement.classList.contains('menu-crossfade'));
   assert.deepEqual(errors,[],name+' browser errors');
   console.log(name+': all twelve primary transitions, roster/crew navigation, back, keyboard, last-tap wins, and per-frame painted bitmap readiness passed');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
