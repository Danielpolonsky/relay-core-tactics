const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const src=path.resolve(__dirname,'../dist'),types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',svg:'image/svg+xml',png:'image/png',ttf:'font/ttf',bin:'application/octet-stream',webmanifest:'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const p=new URL(req.url,'http://relay.test').pathname;
 if(p.startsWith('/api/')||p.startsWith('/.netlify/'))return res.writeHead(404).end();
 let f=path.join(src,p==='/'?'index.html':p);if(!f.startsWith(src+path.sep))return res.writeHead(403).end();
 fs.readFile(f,(e,data)=>{res.writeHead(e?404:200,{'Content-Type':types[f.split('.').pop()]||'application/octet-stream'});res.end(data)})
});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:'+server.address().port+'/'; const output=process.env.RELAY_ATMOSPHERE_ARTIFACTS||path.resolve(__dirname,'../artifacts');fs.mkdirSync(output,{recursive:true});
 browser=await chromium.launch({executablePath:process.env.RELAY_TEST_CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const cfg of (process.env.RELAY_ATMOSPHERE_DESKTOP_ONLY?[{w:1280,h:800}]:[{w:390,h:844},{w:320,h:568},{w:1280,h:800}])){
  const context=await browser.newContext({viewport:{width:cfg.w,height:cfg.h},isMobile:cfg.w<700,hasTouch:cfg.w<700,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-home-tab=decks]').waitFor({timeout:60000});await page.locator('[data-home-tab=decks]').click();
  await page.locator('.dc-catalog-pane .dc-grid .dc-card').first().waitFor();assert.equal(await page.locator('.dc-catalog-pane .dc-grid .dc-card').count(),143);
  assert(await page.locator('.dc-catalog-pane .dc-grid .dc-card').first().evaluate(e=>getComputedStyle(e).backgroundImage.includes('blob:')));
  const before=await page.locator('.dc-catalog-pane .dc-grid .dc-painted-card').evaluateAll(async ims=>Promise.all(ims.map(async im=>{
   const r=await fetch(im.dataset.fullFace||im.src),s=await r.text();return {svg:s.startsWith('<svg'),dark:s.includes('radialGradient'),original:s.includes('data:image/webp;base64,'),id:im.closest('button').dataset.defInfo};
  })));
  assert.equal(before.length,143);assert.equal(new Set(before.map(x=>x.id)).size,143);assert(before.every(x=>x.svg&&x.dark&&x.original));
  await page.screenshot({path:path.join(output,'catalog-'+cfg.w+'.png')});
  for(const f of ['neutral','robots','aliens','squirrels','frost','all']){
   await page.locator('.dc-select select').selectOption(f);
   let entries=await page.locator('.dc-catalog-pane .dc-grid .dc-card:visible').count();assert(entries>0);console.log(cfg.w,f,entries);
  }
  await page.locator('.dc-catalog-pane .dc-grid [data-def-info=cmd_dash]').click();
  await page.locator('.regal-detail').waitFor({timeout:15000}).catch(()=>{});
  await page.keyboard.press('Escape');if(!(await page.locator('[data-home-tab=battle]').isVisible()))await page.locator('[data-close]').first().click().catch(()=>{});
  await page.locator('[data-home-tab=battle]').click();
  await page.locator('#battle').click();await page.locator('#hand .command-card').first().waitFor({state:'attached',timeout:30000});
  await page.waitForTimeout(5300);
  if(!await page.locator('#hand .command-card').first().isVisible()&&await page.locator('#hand-view-toggle').isVisible())await page.locator('#hand-view-toggle').click();
  assert(await page.locator('#hand .command-card').first().isVisible(),'hand must become visible');
  const actual=await page.locator('#hand img.painted-neutral-image').evaluateAll(async ims=>Promise.all(ims.map(async im=>{await im.decode();return {src:im.src,width:im.naturalWidth}})));
  assert(actual.length>=4);assert(actual.every(x=>x.src.includes('/foliage-atmosphere/')&&x.width===330));
  await page.screenshot({path:path.join(output,'battle-'+cfg.w+'.png')});assert.deepEqual(errors,[]);
  console.log(cfg.w,'all 143 cards verified and actual battle hand',actual.length);await context.close();
 }
 }finally{await browser?.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)})
