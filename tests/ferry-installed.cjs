// Browser integration check for a fresh install. Use a disposable HTTP origin
// and stop the server completely before navigating to an offline battle.
const assert=require('node:assert/strict')
const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const root=path.resolve(__dirname,'../dist')
const mime={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html',
 '.webmanifest':'application/manifest+json','.ttf':'font/ttf','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'}

async function main(){
 let browser,requests=0,shutdown=false
 const errors=[]
 const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  if(name.startsWith('/api/')||name.startsWith('/.netlify/')){
   res.writeHead(503,{'Content-Type':'application/json'}).end('{"error":"Test server is offline"}');return
  }
  const file=path.resolve(root,'.'+name+(name.endsWith('/')?'index.html':''))
  if(req.method!=='GET'||!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
   if(name!=='/favicon.ico')errors.push(name)
   res.writeHead(404).end();return
  }
  requests++
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'})
  fs.createReadStream(file).on('error',e=>res.destroy(e)).pipe(res)
 })
 const stop=()=>new Promise(resolve=>{
  if(shutdown)return resolve()
  shutdown=true;server.close(resolve);server.closeAllConnections()
 })
 try{
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
  const origin='http://127.0.0.1:'+server.address().port+'/'
  browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
  const ctx=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const p=await ctx.newPage()
  p.setDefaultTimeout(120000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(origin,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#first-tutorial-skip')
  await p.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated',null,{timeout:300000})
  const meta=await p.evaluate(async()=>{
   const names=await caches.keys(),cache=await caches.open(names.find(n=>n.startsWith('relay-')))
   return {names,count:(await cache.keys()).length,account:!!(await cache.match('api/accounts'))}
  })
  assert.equal(meta.account,false)
  assert.ok(meta.names.some(n=>n.startsWith('relay-ferry-')))
  console.log('Installed',meta,requests,'HTTP requests')
  // Old views may still request legacy art. It should be absent on fresh
  // install, cached after first use, and usable after a disconnect.
  const legacy='lagoon/crew-circuitN.webp'
  assert.equal(await p.evaluate(async src=>!!(await caches.match(src)),legacy),false)
  const fetchArt=()=>p.evaluate(async src=>{
   const res=await fetch(src)
   return [res.status,(await res.arrayBuffer()).byteLength]
  },legacy)
  const expected=[200,fs.statSync(path.join(root,legacy)).size]
  assert.deepEqual(await fetchArt(),expected)
  await p.waitForFunction(async src=>!!(await caches.match(src)),legacy)
  await stop()
  await ctx.setOffline(true)
  assert.deepEqual(await fetchArt(),expected)
  p.on('response',response=>{
   if(response.status()>=400&&['image','font','script','stylesheet'].includes(response.request().resourceType()))errors.push(new URL(response.url()).pathname)
  })
  const entry=await p.goto(origin+'?offline=1',{waitUntil:'domcontentloaded'})
  assert(entry.fromServiceWorker(),'The worker must serve the offline shell')
  await p.locator('#first-tutorial-skip').tap()
  await p.locator('#battle').tap()
  await p.locator('#play-practice').tap()
  await p.locator('#start-match').tap()
  const ready=p.locator('.deploy-card.ready[data-deploy-pick]').first()
  await ready.waitFor()
  const id=await ready.getAttribute('data-deploy-pick')
  await ready.tap()
  await p.locator('[data-hex].available').first().tap()
  if(await p.locator('#confirm').isVisible())await p.locator('#confirm').tap()
  await p.locator('[id="unit-'+id+'"] .ff-token').waitFor()
  assert.ok(await p.evaluate(()=>navigator.onLine===false))
  assert.deepEqual(errors,[])
  console.log('Disconnected client reloaded the game, started practice and deployed',id)
 }catch(error){console.error('Local requests',requests,'errors',errors.slice(0,10));throw error}
 finally{await stop();await browser?.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
