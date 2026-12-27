// Exercise a fresh package on a script-only srcdoc page with no usable URL
// base or storage. No server or persistent browser profile is involved.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs');

(async()=>{
 const {buildStandalone}=await import('../build-standalone.mjs');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'relay-guest-')),file=path.join(dir,'play.html');
 let browser;
 try{
  buildStandalone(file,{temporary:true});
  browser=await chromium.launch(browserLaunchOptions());
  const context=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,
   offline:true,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  context.on('request',r=>{if(!/^(blob:|data:|about:)/.test(r.url()))errors.push(r.url().slice(0,100));});
  const page=await context.newPage();
  page.setDefaultTimeout(45000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{border:0;margin:0}iframe{width:100%;height:100vh}</style><iframe sandbox="allow-scripts"></iframe>');
  const doc=fs.readFileSync(file,'utf8');
  await page.locator('iframe').evaluate((el,s)=>{el.srcdoc=s;},doc);
  const frame=page.frames().find(f=>f.parentFrame());
  await frame.waitForSelector('#first-tutorial-skip');
  assert.equal(await frame.evaluate(()=>{try{return localStorage.length;}catch(e){return e.name;}}),'SecurityError');
  assert.equal(await frame.evaluate(()=>{try{return new URL('.',document.baseURI).href;}catch{return null;}}),null);
  const tap=selector=>frame.locator(selector).first().tap();
  await tap('#first-tutorial-skip');
  await frame.waitForSelector('relay-lantern-run[data-ready] .lr-actor canvas');
  await tap('[data-home-tab="factions"]');
  await frame.waitForSelector('.fac-windows');
  const windows=await frame.locator('.fac-windows image').evaluateAll(async images=>{
   const urls=images.map(node=>node.getAttribute('href'));
   await Promise.all(urls.map(src=>{const img=new Image();img.src=src;return img.decode();}));
   return urls;
  });
  assert.equal(windows.length,8);
  assert.equal(new Set(windows).size,5);
  assert.ok(windows.every(src=>src.startsWith('blob:')));
  await tap('[data-home-tab="battle"]');
  await frame.waitForSelector('#battle');
  for(const sel of ['#home-more','#quick-play','#start-match'])await tap(sel);
  await frame.locator('#battle-entry').waitFor({state:'detached'});
  await tap('.deploy-card.ready');
  await tap('[data-hex].available');
  if(await frame.locator('#confirm').isVisible())await tap('#confirm');
  await frame.waitForFunction(()=>JSON.parse(relayPreviewLocal.getItem('relay.match.v7'))?.state?.history[0]?.type==='deploy');
  await tap('#end-turn');
  if(await frame.locator('#confirm').isVisible())await tap('#confirm');
  await frame.waitForFunction(()=>{
   const s=JSON.parse(relayPreviewLocal.getItem('relay.match.v7')).state;
   return s.globalTurn>=3&&s.activeTeam==='S'&&s.history.length>=3;
  });
  assert.equal(await frame.locator('#save-status').textContent(),'● TEMP');
  await Promise.all([frame.waitForNavigation({waitUntil:'domcontentloaded'}),frame.evaluate(()=>location.reload())]);
  await frame.waitForSelector('#first-tutorial-start');
  assert.equal(await frame.evaluate(()=>relayPreviewLocal.getItem('relay.match.v7')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS: blocked storage, opaque base, guest deployment, bot reply, fresh state on reload, no external requests.');
 }finally{
  await browser?.close();
  fs.rmSync(dir,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
