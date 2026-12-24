// Run using RELAY_PLAYWRIGHT, optional RELAY_TEST_CHROMIUM and RELAY_NAV_ARTIFACTS.
// Starts its own ephemeral HTTP server; blocks full-size art until after navigation assertions.
const {chromium}=require(process.env.RELAY_PLAYWRIGHT||'playwright'), fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const src=path.resolve(__dirname,'../dist'), types={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',svg:'image/svg+xml',png:'image/png',ttf:'font/ttf',bin:'application/octet-stream'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://relay.test');let f=path.join(src,url.pathname);if(f===src+'/')f=src+'/index.html';fs.readFile(f,(e,data)=>{res.writeHead(e?404:200,{'Content-Type':types[f.split('.').pop()]||'application/octet-stream'});res.end(data)})});
const out=process.env.RELAY_NAV_ARTIFACTS;if(out)fs.mkdirSync(out,{recursive:true});const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/';const b=await chromium.launch({...(process.env.RELAY_TEST_CHROMIUM?{executablePath:process.env.RELAY_TEST_CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});try{
const totals=[];
for(const cfg of [{name:'phone',w:390,h:698,dpr:2},{name:'tall',w:390,h:844,dpr:3},{name:'small',w:320,h:568},{name:'desktop',w:1280,h:850},{name:'reduced',w:390,h:844,reduce:true}]){
 const page=await b.newPage({viewport:{width:cfg.w,height:cfg.h},deviceScaleFactor:cfg.dpr||1,isMobile:cfg.w<600,hasTouch:cfg.w<600,serviceWorkers:'block',reducedMotion:cfg.reduce?'reduce':'no-preference'}),errors=[],pending=[];
 page.on('pageerror',e=>errors.push(e.message));
 let blocked=true;await page.route(/\/(garden|foliage|foliage-atmosphere|deck-catalog-assets|lagoon)\/[^?]+\.(?:webp|svg)(\?|$)/, async r=>{if(blocked)pending.push(r);else await r.continue()});
 await page.addInitScript(()=>{window.__clicks=[];document.addEventListener('click',e=>{const b=e.target.closest('[data-home-tab]');if(!b)return;const snap=()=>{const img=document.querySelector('.secondary-approved-bitmap'),card=document.querySelector('.dc-catalog-pane .dc-entire-paint');return {tab:document.querySelector('.garden-dock')?.dataset.current,picture:img?img.complete&&img.naturalWidth>0:null,decks:card?getComputedStyle(card).backgroundImage.slice(0,13):null}};
  const point={wanted:b.dataset.homeTab,at:performance.now()};__clicks.push(point);queueMicrotask(()=>{point.end=snap();point.endMs=performance.now()-point.at;});requestAnimationFrame(()=>{point.frame=snap();point.frameMs=performance.now()-point.at;});},true)});
 await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('[data-home-tab=battle]').waitFor();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const nav=t=>page.locator('[data-home-tab='+t+']'); const seen=async()=>page.locator('.garden-dock').getAttribute('data-current');
 const tap=async t=>{const r=await nav(t).boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
   if(cfg.w<600)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
   const n=await page.evaluate(()=>__clicks.length);await page.waitForFunction(n=>__clicks[n-1]?.frame,n,{timeout:3000,polling:8});
   const row=await page.evaluate(n=>__clicks[n-1],n);assert.equal(row.wanted,t);assert.equal((row.end.tab===t||row.frame.tab===t),true,JSON.stringify(row));assert.equal(row.frame.tab,t);assert.notEqual(row.frame.picture,false);
   if(row.frame.tab==='decks')assert(row.frame.decks?.includes('blob'),JSON.stringify(row));
   if(out&&cfg.name==='phone'&&['decks','factions'].includes(t)&&n<3)await page.screenshot({path:out+'/'+t+'-while-blocked.png'});
   return row;
 };
 const rows=[];for(const t of ['decks','factions','learn','battle','factions','decks','learn','decks','battle','learn','factions','battle'])rows.push(await tap(t));
 // Includes genuine clicks while the next HD image is still stalled.
 for(const [a,z] of [['decks','factions'],['learn','battle'],['decks','learn']]){
  const r1=await nav(a).boundingBox(),r2=await nav(z).boundingBox();await page.mouse.click(r1.x+r1.width/2,r1.y+r1.height/2);await page.mouse.click(r2.x+r2.width/2,r2.y+r2.height/2);assert.equal(await seen(),z);
 }
 await nav('factions').click();await page.locator('[data-open-faction=robots]').click();await page.locator('.gallery-pick').first().click();await page.locator('.gallery-stage').waitFor();await page.locator('.gallery-back').click();await page.locator('.gallery-switch.next').click();await page.locator('.gallery[data-gallery=aliens]').waitFor();await page.locator('.gallery-back').click();await page.locator('[data-approved-secondary=factions]').waitFor();
 await nav('decks').press('Enter');assert.equal(await seen(),'decks');assert.equal(await nav('decks').evaluate(e=>e===document.activeElement),true);
 await page.locator('.dc-back').click();assert.equal(await seen(),'battle');await page.locator('.art-settings summary').click();assert(await page.locator('.art-settings').evaluate(x=>x.open));await page.keyboard.press('Escape');assert(!await page.locator('.art-settings').evaluate(x=>x.open));
 // Assert artwork still sharpens to the original without changing the chosen tab.
 await nav('factions').click();assert.equal(await seen(),'factions');blocked=false;await Promise.all(pending.splice(0).map(r=>r.continue().catch(()=>{})));await page.waitForFunction(()=>document.querySelector('.secondary-approved-bitmap')?.naturalWidth===1086,null,{timeout:10000});await page.waitForTimeout(140);
 if(out&&cfg.name==='phone')await page.screenshot({path:out+'/factions-original-loaded.png'});
 assert.deepEqual(errors,[]);const ms=rows.map(r=>Math.round(r.frameMs));console.log(cfg.name,'first correct frames:',ms.join(','));totals.push({profile:cfg.name,ms,errors});await page.close();
}
if(out)fs.writeFileSync(out+'/measurements.json',JSON.stringify(totals,null,2));}finally{await b.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)})
