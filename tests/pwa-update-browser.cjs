// A phone must load one complete release, survive a failed update, and retain its save.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
(async()=>{
 let release='A',broken=false;const root=path.resolve(__dirname,'../dist');
 const server=http.createServer((req,res)=>{
  const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html',target=path.resolve(root,file.endsWith('/')?file+'index.html':file);
  if(!target.startsWith(root+path.sep)||broken&&file==='style.css'){res.writeHead(503).end();return;}
  try{let body=fs.readFileSync(target);if(file==='sw.js')body=Buffer.from(body.toString().replace(/const VERSION='[^']*'/,"const VERSION='relay-test-"+release+"'"));
   if(file==='app.js')body=Buffer.from(body.toString()+`\nwindow.testRelease='${release}';`);
   if(file==='style.css')body=Buffer.from(body.toString()+`\n:root{--test-release:${release}}`);
   const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png','.ttf':'font/ttf'}[path.extname(file)];res.writeHead(200,{'Content-Type':type||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
  }catch{res.writeHead(404).end();}
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await playwright.chromium.launch(browserLaunchOptions());
 try{const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ctx.addInitScript(()=>{window.updateNotices=0;navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.type==='relay-update')window.updateNotices++;});});
  await page.goto('http://127.0.0.1:'+server.address().port+'/?standalone=1');await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active,null,{timeout:90000});await page.reload();await page.waitForFunction(()=>window.testRelease==='A'&&!!navigator.serviceWorker.controller);
  await page.locator('#first-tutorial-skip').click();await page.locator('#quick-play').click();await page.locator('#start-match').click();const save=await page.evaluate(()=>localStorage.getItem('relay.match.v7'));assert.ok(save);
  release='B';
  assert.equal(await page.evaluate(()=>fetch('app.js').then(r=>r.text()).then(t=>t.includes("window.testRelease='A'"))),true,'Already installed release stays coherent before update');
  await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await page.locator('#update-chip').waitFor({state:'visible'});await page.waitForFunction(()=>window.updateNotices>0);await page.locator('#update-chip').click();await page.waitForFunction(()=>window.testRelease==='B');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--test-release').trim()),'B');assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),save);
  await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>window.testRelease==='B');await page.locator('.art-settings summary').click();await page.locator('#resume').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),save);await ctx.setOffline(false);
  release='C';broken=true;await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();});await page.waitForTimeout(1500);await page.reload();await page.waitForFunction(()=>window.testRelease==='B');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--test-release').trim()),'B','Failed install leaves last complete release intact');assert.equal(await page.evaluate(()=>localStorage.getItem('relay.match.v7')),save);assert.deepEqual(errors,[]);
  console.log('PWA updates: complete A → B release, reload notice, offline B, failed C rollback and exact save preservation passed.');
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exit(1);});
