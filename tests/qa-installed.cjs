// Exercise a real prior release from local git history. No remote origin is contacted.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {execFileSync}=require('node:child_process')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const root=path.resolve(__dirname,'../dist')
const git=(...args)=>execFileSync('git',args,{cwd:path.dirname(root),maxBuffer:64<<20})
// Recent release fixtures include a real guest guide checkpoint.
const tide=process.argv.includes('--tide'),gatehouse=tide||process.argv.includes('--gatehouse'),battle=gatehouse||process.argv.includes('--battle'),pause=process.argv.includes('--pause'),pages=process.argv.includes('--pages')
const playtest=battle||pause||pages||process.argv.includes('--playtest')
const fromMain=process.argv.includes('--from-main')
const base=fromMain?(process.argv.includes('--v157')?'4be7238b2dc034cd593d28a30d574b1153c7646b':'29d0a0befe18cd763fece3ed832b58a0ce3e418c'):tide?'37026edaba983569339f7e9017037e229ea8052a':gatehouse?'d7eb921d03208258f270ccad809e1e26e2b4d188':battle?'d9c81c97838ca5a1e245e0faef2086ce2ce8da75':pause?'5300c4b0db2b58efd8c0f9c69b31b1b1b976e4ed':pages?'9c3166fc9ef91b5b3fb78b300057902cd04b36e2':playtest?'e765a072cb29a86d2b29f7e8a181452608130b1a':process.argv.includes('--dock')?'62db366':'9df0038'
const added=new Set(git('diff','--name-only','--diff-filter=A',base,'--','dist').toString().trim().split('\n').filter(Boolean).map(name=>name.slice(5)))
const prior=new Map()
for(const name of git('diff','--name-only','--diff-filter=MD',base,'--','dist').toString().trim().split('\n').filter(Boolean)){
 prior.set(name.slice(5),git('show',base+':'+name))
}
const version=body=>body.toString().match(/const VERSION='([^']+)'/)[1]
const oldVersion=version(prior.get('sw.js')),current=version(fs.readFileSync(path.join(root,'sw.js')))
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json',
 '.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.ttf':'font/ttf','.png':'image/png','.webp':'image/webp'}
async function run(){
 let phase='old',browser,failedRequests=0
 const errors=[]
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost')
  const name=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'')
  const target=path.resolve(root,name)
  if(phase==='offline')return res.writeHead(503).end()
  if(phase==='broken'&&name===(tide?'ultimate-fx.js':gatehouse?'ferry/leviathan.js':'app.js')){failedRequests++;return res.writeHead(503).end()}
  if(name.startsWith('api/')||name.startsWith('.netlify/'))return res.writeHead(503,{'Content-Type':'application/json'}).end('{}')
  if(req.method!=='GET'||!target.startsWith(root+path.sep))return res.writeHead(404).end()
  if(phase==='old'&&added.has(name))return res.writeHead(404).end()
  const before=phase==='old'&&prior.get(name)
  if(!before&&!fs.statSync(target,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end()
  res.writeHead(200,{'Cache-Control':'no-store','Content-Type':types[path.extname(name)]||'application/octet-stream'})
  if(before)return res.end(before)
  fs.createReadStream(target).on('error',e=>res.destroy(e)).pipe(res)
 })
 try{
  await new Promise(resolve=>server.listen(4201,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+server.address().port
  browser=await playwright.chromium.launch({...browserLaunchOptions(),args:['--disable-gpu','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  await ctx.route(url=>url.origin!==origin,route=>route.abort())
  // Main now gates practice on First Battle. Exercise the upgrade of a returning guest.
  if(fromMain)await ctx.addInitScript(()=>{
   const key='relay.school.1:guest:'
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({enabled:false,seen:['battle:1','training:ready']}))
  })
  const page=await ctx.newPage()
  page.setDefaultTimeout(150000)
  page.on('pageerror',error=>errors.push(error.message))
  const tap=selector=>page.locator(selector).tap()
  const save=()=>page.evaluate(()=>localStorage.getItem('relay.match.v7'))
  const update=()=>page.evaluate(async current=>{
   const r=await navigator.serviceWorker.ready
   const done=new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Worker update timed out')),120000)
    const watch=()=>{
     const w=r.installing||r.waiting
     if(!w)return
     const check=()=>{if(['activated','redundant'].includes(w.state)){clearTimeout(timeout);resolve(w.state)}}
     w.addEventListener('statechange',check)
     check()
    }
    r.addEventListener('updatefound',watch,{once:true})
    watch()
   })
   await r.update()
   if((await caches.keys()).join()===current)return 'activated'
   return done
  },current)
  const offline=async()=>{
   phase='offline'
   await ctx.setOffline(true)
   const response=await page.goto(origin+'/?offline=1',{waitUntil:'domcontentloaded'})
   assert(response.fromServiceWorker())
   assert.equal(await page.evaluate(()=>navigator.onLine),false)
   await tap('#battle')
   await page.locator('.deploy-card.ready').first().waitFor()
  }
  if(process.argv.includes('--pressure')){
   phase='current'
   page.setDefaultTimeout(30000)
   await page.goto(origin+'/',{waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:120000})
   assert.deepEqual(await page.evaluate(()=>caches.keys()),[current])
   if(!fromMain)await tap('#first-tutorial-skip')
   await page.waitForSelector('#battle')
   phase='offline'
   await ctx.setOffline(true)
   const offlinePage=await page.reload({waitUntil:'domcontentloaded'})
   assert(offlinePage.fromServiceWorker())
   assert.equal(await page.evaluate(()=>navigator.onLine),false)
   for(const id of ['battle','play-practice','start-match'])await tap('#'+id)
   const ready=page.locator('.deploy-card.ready[data-deploy-pick]').first()
   const id=await ready.getAttribute('data-deploy-pick')
   const before=await save()
   assert(before)
   // A second page has the same position saved before this deployment.
   const stale=await ctx.newPage()
   stale.setDefaultTimeout(30000)
   stale.on('pageerror',error=>errors.push(error.message))
   const shared=await stale.goto(origin+'/',{waitUntil:'domcontentloaded'})
   assert(shared.fromServiceWorker())
   await stale.tap('#battle')
   await stale.locator('.deploy-card.ready').first().waitFor()
   await page.bringToFront()
   // Fill only this disposable origin, using the real storage implementation.
   const full=await page.evaluate(()=>{
    const key='qa.disposable.fill'
    let low=0,high=8*1024*1024,blocked=false
    while(low+1<high){
     const n=Math.floor((low+high)/2)
     try{localStorage.setItem(key,'q'.repeat(n));low=n}
     catch(e){if(e.name!=='QuotaExceededError')throw e;blocked=true;high=n}
    }
    return {blocked,units:low}
   })
   console.log('Installed offline',current,full)
   assert(full.blocked&&full.units>0)
   await ready.tap()
   await page.locator('[data-hex].available').first().tap()
   if(await page.locator('#confirm').isVisible())await tap('#confirm')
   const unit=page.locator('[id="unit-'+id+'"] .ff-token')
   await unit.waitFor()
   assert.ok(await save()===before,'earlier board changed')
   await page.locator('#toast.show').filter({hasText:'could not be saved'}).waitFor()
   await tap('#menu')
   const status=page.locator('.signal-title > span, .rp-status')
   await status.waitFor()
   assert.match(await status.innerText(),/not saved/i)
   await tap('#main-menu')
   await page.locator('#retry-save').waitFor()
   assert.ok(await save()===before)
   await tap('#keep-playing')
   await unit.waitFor()
   for(const choice of ['#arena-pause-entry','#practice','#guided-tutorial','#new-match']){
    await tap('#menu')
    await tap('.rp-options summary')
    if(choice==='#practice'||choice==='#guided-tutorial')await tap('#rules-menu')
    await tap(choice)
    await page.locator('#retry-save').waitFor()
    assert.ok(await save()===before)
    await tap('#keep-playing')
    await unit.waitFor()
    console.log('PASS unsaved deployment protected at',choice)
   }
   await tap('#menu')
   await tap('#main-menu')
   await tap('#retry-save')
   await page.locator('#retry-save').waitFor()
   assert.equal(await page.locator('#battle').count(),0)
   assert.ok(await save()===before)
   console.log('PASS quota refusal warned, kept deployment in play, earlier save intact')
   await page.evaluate(()=>localStorage.removeItem('qa.disposable.fill'))
   await tap('#retry-save')
   await page.waitForSelector('#battle')
   const played=await save()
   assert.equal(JSON.parse(played).state.history.length,1)
   assert.equal(JSON.parse(played).state.history[0].unitId,id)
   await tap('#battle')
   await unit.waitFor()
   await tap('#menu')
   assert.match(await status.innerText(),/saved on this device/i)
   await tap('#return-game')
   console.log('PASS retry saved one deployment and home resumed it offline')
   await stale.bringToFront()
   await stale.tap('#menu')
   assert.match(await stale.locator('.signal-title > span, .rp-status').innerText(),/save changed/i)
   await stale.tap('#main-menu')
   await stale.tap('#retry-save')
   await stale.locator('#discard-and-reload').waitFor()
   assert.ok(await save()===played)
   await Promise.all([stale.waitForEvent('domcontentloaded'),stale.tap('#discard-and-reload')])
   await stale.tap('#battle')
   await stale.locator('[id="unit-'+id+'"] .ff-token').waitFor()
   assert.ok(await save()===played)
   assert.deepEqual(errors,[])
   console.log('PASS stale tab warned, retry and explicit reload preserved newer save')
   return
  }
  await page.goto(origin+'/',{waitUntil:'commit'})
  console.log('Opened prior release')
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:240000})
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[oldVersion])
  console.log('Installed',oldVersion)
  if(!fromMain)await tap('#first-tutorial-skip')
  for(const id of ['battle','play-practice','start-match'])await tap('#'+id)
  await page.locator('.deploy-card.ready').first().waitFor()
  const original=await save()
  assert(original)
  // Save a second, independent record from this build. A match upgrade should
  // leave the previous tutorial checkpoint intact as well as the match itself.
  const schoolKey='relay.school.1:guest:'
  const readSchool=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.runs?.[1]?.data,schoolKey)
  if(playtest){
   await page.evaluate(key=>{
    const school=JSON.parse(localStorage.getItem(key))||{}
    school.runs={1:{at:Date.now(),data:{v:1,n:1,seed:21,handView:'crew',
     events:[{type:'next'},{type:'next'},{type:'inspect',id:'S:zip'}]}}}
    localStorage.setItem(key,JSON.stringify(school))
   },schoolKey)
  }
  const checkpoint=playtest&&await readSchool()
  if(playtest)assert.equal(checkpoint.events.length,3)
  phase='broken'
  assert.equal(await update(),'redundant')
  assert(failedRequests>0)
  await offline()
  assert.equal(await save(),original)
  if(playtest)assert.deepEqual(await readSchool(),checkpoint)
  console.log('Rejected incomplete install, resumed offline with exact prior save')
  await ctx.setOffline(false)
  await page.waitForFunction(()=>navigator.onLine)
  phase='current'
  assert.equal(await update(),'activated')
  console.log('Activated',current)
  await page.locator('#update-chip').waitFor()
  const bytes=await page.evaluate(async key=>{
   const cache=await caches.open(key)
   let n=0
   for(const request of await cache.keys())n+=(await (await cache.match(request)).arrayBuffer()).byteLength
   return n
  },current)
  console.log('Installed bytes including cached optional art',bytes)
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[current])
  for(const name of [...prior.keys(),...added]){
   if(name==='sw.js'||!fs.existsSync(path.join(root,name)))continue
   if(/^(about|privacy|google-auth)\//.test(name)){
    assert.equal(await page.evaluate(async name=>!!await caches.match(name),name),false,'online-only page '+name)
    continue
   }
   const actual=await page.evaluate(async ({name,current})=>{
    const response=await (await caches.open(current)).match(name)
    if(!response?.ok)throw new Error('Missing installed asset '+name)
    const bytes=await response.arrayBuffer()
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)))
   },{name:name==='campaign/index.html'?'campaign/':name,current})
   const expected=require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest()
   assert.deepEqual(actual,[...expected],'stale bytes: '+name)
  }
  // The home URL has its own cache entry. A stale shell here can omit new
  // styles even when the copy at index.html is correct.
  if(battle||fromMain){
   const shell=await page.evaluate(async version=>{
    const response=await (await caches.open(version)).match('./')
    if(!response?.ok)throw Error('Missing installed home URL')
    return response.text()
   },current)
   assert.equal(shell,fs.readFileSync(path.join(root,'index.html'),'utf8'),'stale home URL')
  }
  console.log('Verified cached bytes including',added.size,'new assets')
  await Promise.all([page.waitForEvent('domcontentloaded'),tap('#update-chip')])
  await page.locator('#battle').waitFor()
  assert.equal(await save(),original)
  if(fromMain){
   await tap('.art-settings summary')
   const version='v'+require('../package.json').version
   assert.equal(await page.locator('.log-settings .relay-version').innerText(),version)
   console.log('Settings on 390x844',version)
   if(process.env.RELAY_SHOTS)await page.screenshot({path:process.env.RELAY_SHOTS+'/settings.png'})
   await tap('.log-dismiss')
  }
  await offline()
  assert.equal(await save(),original)
  console.log('Resumed after upgrade offline')
  const ready=page.locator('.deploy-card.ready[data-deploy-pick]').first()
  const id=await ready.getAttribute('data-deploy-pick')
  await ready.tap()
  await page.locator('[data-hex].available').first().tap()
  if(await page.locator('#confirm').isVisible())await tap('#confirm')
  const unit=page.locator('[id="unit-'+id+'"] .ff-token')
  await unit.waitFor()
  const played=await save()
  assert(played&&played!==original)
  // The refreshed app and its replay helper must work together from cache.
  // Step past the deployment and back without writing a replay over the save.
  await tap('#menu')
  await page.locator('.signal-board .pause-harbor').waitFor()
  await tap('.rp-preferences')
  await tap('#review')
  await page.locator('#rb-next').waitFor()
  await unit.waitFor({state:'hidden'})
  await tap('#rb-next')
  await unit.waitFor()
  await tap('#rb-prev')
  await unit.waitFor({state:'hidden'})
  await tap('#rb-leave')
  await unit.waitFor()
  assert.equal(await save(),played)
  console.log('Replayed deployment offline after upgrade and restored original match')
  if(playtest){
   assert.deepEqual(await readSchool(),checkpoint)
   const lesson=await ctx.newPage()
   lesson.on('pageerror',error=>errors.push(error.message))
   lesson.setDefaultTimeout(30000)
   const response=await lesson.goto(origin+'/?entry=tutorial',{waitUntil:'domcontentloaded'})
   assert(response.fromServiceWorker())
   await lesson.tap('#continue-tutorial')
   await lesson.waitForSelector('#ferry-lesson[data-step="health"]:not([hidden])')
   const stats=lesson.locator('.fc-detail .fd-sign .fc-stats')
   await stats.locator('[data-part=health]').waitFor()
   assert.match(await stats.locator('[data-part=health]').innerText(),/4\s*\/\s*4/)
   assert.match(await stats.locator('[data-part=move]').innerText(),/3/)
   await lesson.tap('#lesson-next')
   await lesson.waitForSelector('#ferry-lesson[data-step="range"]:not([hidden])')
   await lesson.close()
   assert.equal(await save(),played)
   console.log('Resumed old Kiro checkpoint offline, advanced one lesson, retained the match')
  }
  phase='current'
  await ctx.setOffline(false)
  await page.reload({waitUntil:'domcontentloaded'})
  await tap('#battle')
  await unit.waitFor()
  assert.equal(await save(),played)
  assert.deepEqual(errors,[])
  console.log('Updated to',current,'and resumed offline deployment after reconnect',id)
 }finally{
  await browser?.close()
  server.closeAllConnections()
  server.close()
 }
}
run().catch(error=>{console.error(error);process.exitCode=1})
