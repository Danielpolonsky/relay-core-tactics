// Exercise the installed game on a fresh HTTP origin. No account or session.
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const dist=path.resolve(__dirname,'../dist')
const url=new URL(process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/')

async function run(browser){
 const manifest=JSON.parse(fs.readFileSync(path.join(dist,'manifest.webmanifest'),'utf8'))
 assert.equal(manifest.display,'standalone')
 for(const icon of manifest.icons)assert.ok(fs.existsSync(path.join(dist,icon.src)),'missing icon '+icon.src)
 const html=fs.readFileSync(path.join(dist,'index.html'),'utf8')
 for(const m of html.matchAll(/href="((?:icons|splash)\/[^"]+)"/g))assert.ok(fs.existsSync(path.join(dist,m[1])),'missing '+m[1])
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'allow',reducedMotion:'reduce'})
 const page=await ctx.newPage(),errors=[],requested=new Set()
 page.setDefaultTimeout(60000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{
  const u=new URL(r.url())
  if(u.origin!==url.origin||!u.pathname.startsWith(url.pathname))return
  const key=u.pathname.slice(url.pathname.length)
  if(!key.startsWith('api/')&&!key.startsWith('.netlify/')&&!key.startsWith('splash/')&&key!=='sw.js')requested.add(key)
 })
 const tap=s=>page.locator(s).first().tap()
 const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
 await page.goto(url.href)
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:180000})
 await page.reload()
 await tap('#first-tutorial-skip')
 await tap('#quick-play')
 await tap('#start-match')
 await page.locator('#tokens .ff-token').first().waitFor()
 await page.locator('#battle-entry').waitFor({state:'hidden'})
 const before=await save()
 assert.equal(before.activeTeam,'S')
 // Read the actual cache. The worker assembles its list from multiple arrays
 // and intentionally fetches art for old versions only on demand.
 const files=await page.evaluate(async()=>{
  const names=(await caches.keys()).filter(n=>n.startsWith('relay-'))
  if(names.length!==1)throw Error('Expected exactly one installed Relay release')
  return (await (await caches.open(names[0])).keys()).map(r=>new URL(r.url).pathname)
 })
 for(const key of requested)assert(files.includes(new URL(key,url).pathname),'uncached runtime request '+key)
 assert(!files.some(key=>key.includes('/api/')||key.includes('/.netlify/')))
 await ctx.setOffline(true)
 const res=await page.reload({waitUntil:'domcontentloaded'})
 assert(res.fromServiceWorker())
 await tap('#battle.menu-resume')
 await page.locator('#tokens .ff-token').first().waitFor()
 assert.deepEqual(await save(),before)
 await tap('#hand-view-toggle')
 await page.locator('#hand .ferry-card').first().waitFor()
 await tap('#end-turn')
 await page.waitForFunction(turn=>{
  const state=JSON.parse(localStorage.getItem('relay.match.v7'))?.state
  return state?.activeTeam==='S'&&state.globalTurn>=turn+2
 },before.globalTurn,{timeout:90000})
 assert.equal(await page.evaluate(()=>getComputedStyle(document.body).userSelect),'none')
 assert.equal(await page.evaluate(()=>navigator.onLine),false)
 await page.screenshot({path:path.join(artifacts,'pwa-offline-390.png')})
 assert.deepEqual(errors,[])
 console.log('PASS PWA manifest, icons, '+files.length+' files in actual cache, offline resume and bot reply')
}
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{await run(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
