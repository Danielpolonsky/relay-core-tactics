// Home-screen app checks: manifest + icons, service worker caches every runtime file,
// and the game starts and the bot replies with the network switched off.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist'),url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/';
const sw=fs.readFileSync(path.join(dist,'sw.js'),'utf8'),assets=JSON.parse(sw.match(/const ASSETS=(\[[^\]]+\])/)[1].replace(/'/g,'"'));
for(const a of assets.filter(a=>a!=='./'))assert.ok(fs.existsSync(path.join(dist,a)),'sw.js lists a missing file: '+a);
const man=JSON.parse(fs.readFileSync(path.join(dist,'manifest.webmanifest'),'utf8'));assert.equal(man.display,'standalone');for(const i of man.icons)assert.ok(fs.existsSync(path.join(dist,i.src)),'missing icon '+i.src);
const html=fs.readFileSync(path.join(dist,'index.html'),'utf8');for(const m of html.matchAll(/href="((?:icons|splash)\/[^"]+)"/g))assert.ok(fs.existsSync(path.join(dist,m[1])),'missing '+m[1]);
const browser=await playwright.chromium.launch(browserLaunchOptions()),ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'}),page=await ctx.newPage(),errors=[],requested=new Set();page.on('pageerror',e=>errors.push(e.message));
ctx.on('request',r=>{const u=new URL(r.url());if(u.origin===new URL(url).origin)requested.add(u.pathname.replace(/^\//,'')||'./');});
await page.goto(url);await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
await page.locator('#quick-play').click();await page.locator('#start-match').click();await page.waitForTimeout(800);
for(const r of requested)if(!r.startsWith('splash/')&&r!=='sw.js')assert.ok(assets.includes(r)||r==='./'||r==='index.html','runtime file not cached by sw.js: '+r);
await ctx.setOffline(true);await page.reload();await page.locator('#resume').waitFor();await page.locator('#resume').click();
assert.equal(await page.locator('.command-card').count()>0,true);
await page.locator('#end-turn').click();await page.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('relay.match.v7')).state;return s.activeTeam==='S'&&s.globalTurn>=3;},null,{timeout:30000});
assert.equal(await page.evaluate(()=>getComputedStyle(document.body).userSelect),'none');
await page.screenshot({path:path.join(artifacts,'pwa-offline-390.png')});assert.deepEqual(errors,[]);
await browser.close();console.log('PWA: manifest/icons/splash present, every runtime file cached, offline start + bot reply passed ('+assets.length+' cached files).');})().catch(e=>{console.error(e);process.exit(1);});
