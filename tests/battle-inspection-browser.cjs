// Run unmodified browser requests against a loopback worker and disposable D1 fixture.
// Routing the report with Playwright would mask WebKit's Origin header behavior.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const {DatabaseSync}=require('node:sqlite')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const dist=path.resolve(__dirname,'../dist')
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
 '.svg':'image/svg+xml','.ttf':'font/ttf','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'}
;(async()=>{
 const {default:worker}=await import('../server/cloudflare-worker.mjs')
 const db=new DatabaseSync(':memory:')
 db.exec(fs.readFileSync(path.join(dist,'../migrations/0001_relay_records.sql'),'utf8'))
 const env={RELAY_DB:{withSession(){return this},prepare(sql){return {bind(...args){return {async first(){return db.prepare(sql).get(...args)}}}}}}}
 const seen=[]
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,origin)
  if(url.pathname==='/api/bug-reports'){
   const chunks=[]
   for await(const chunk of req)chunks.push(chunk)
   const body=Buffer.concat(chunks)
   const result=await worker.fetch(new Request(url,{method:req.method,headers:req.headers,body}),env)
   seen.push({origin:req.headers.origin,referrer:req.headers.referer,status:result.status,id:JSON.parse(body).id})
   if(seen.length===1)return res.writeHead(503).end() // Lost receipt after commit.
   res.writeHead(result.status,{'Content-Type':'application/json'}).end(await result.text())
   return
  }
  const file=path.resolve(dist,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(!file.startsWith(dist+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'})
  fs.createReadStream(file).pipe(res)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const origin='http://127.0.0.1:'+server.address().port
 let b
 try{
  b=await playwright[process.env.RELAY_TEST_BROWSER==='webkit'?'webkit':'chromium'].launch(browserLaunchOptions())
  const p=await b.newPage({viewport:{width:390,height:669},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(12000)
  const shot=async name=>{if(process.env.RELAY_SHOTS)await p.screenshot({path:process.env.RELAY_SHOTS+'/'+name+'.png'})}
  await p.goto(origin+'/?test=path-must-stay-private',{waitUntil:'domcontentloaded'})
  await p.tap('#battle')
  await p.waitForSelector('#ferry-lesson[data-step=goal]')
  await p.waitForTimeout(650)
  await shot('goal')
  const next=await p.locator('#lesson-next').boundingBox(),task=await p.locator('#lesson-task').boundingBox()
  assert.ok(next.height>=44&&next.y>=task.y+task.height&&next.y<task.y+task.height+18)
  const unit='[id="unit-N:matriarch"] .unit-hit'
  await p.locator(unit).tap()
  await p.waitForTimeout(400)
  await shot('inspect')
  await p.waitForSelector('.battle-peek .herald-card')
  for(const [width,height] of [[320,568],[390,844],[768,1024],[390,669]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(200)
   await shot('inspect-'+width+'-'+height)
   const face=await p.locator('.herald-card').boundingBox()
   console.log(width,height,face)
   assert.ok(face.height<=height*.53&&face.height>=height*.44)
   const frame=await p.locator('.hf-face').boundingBox()
   assert.ok(Math.abs(frame.width*628/360-frame.height)<1,'original 360 × 628 proportions')
   const aspect=await p.locator('.hf-paint image').evaluate(el=>{
    const matrix=el.getScreenCTM()
    return matrix.a/matrix.d
   })
   assert.ok(Math.abs(aspect-1)<.01,'square painting, regardless of the frame ratio: '+aspect)
   assert.ok(face.x>=0&&face.x+face.width<=width)
   assert.ok((await p.locator('.hf-exit').boundingBox()).width>=44)
  }
  await p.tap('.hf-explain')
  await p.waitForSelector('.hf-help:not([hidden])')
  await shot('explanation')
  await p.tap('.hf-dismiss')
  await p.tap('[data-field-codex]')
  await p.tap('#crew-tab-stats')
  await p.waitForSelector('#crew-tab-stats[aria-selected=true]')
  await p.tap('#bug-report')
  const label=await p.innerText('#bug-screen')
  console.log(label)
  assert.match(label,/Tutorial 1 \/ goal \/ Unit details \/ stats \/ matriarch · v/)
  const note='  The detail view\nneeds attention. 🐞  '
  const send='#bug-form [type=submit]'
  await p.fill('#bug-comment',note)
  await p.tap(send)
  await p.getByText(/Report service unavailable/).waitFor()
  await p.tap('#bug-close')
  await p.tap('#bug-report')
  assert.equal(await p.inputValue('#bug-comment'),note)
  await p.tap(send)
  await p.getByText('Report sent. Thank you!').waitFor()
  console.log('Worker responses',seen)
  assert.deepEqual(seen.map(r=>r.status),[201,200])
  assert.equal(seen[0].id,seen[1].id)
  for(const r of seen){
   assert.equal(r.origin,origin)
   assert.ok(!r.referrer||r.referrer===origin+'/')
  }
  const rows=db.prepare("SELECT value FROM relay_records WHERE namespace='bug-reports' AND key LIKE 'report/%'").all()
  assert.equal(rows.length,1)
  const saved=JSON.parse(rows[0].value)
  assert.equal(saved.comment,note)
  assert.equal(saved.screen+' · '+saved.version,label)
  await shot('sent')
  await p.tap('#bug-close')
  await p.tap('#back-to-match')
  await p.tap('.hf-exit')
  await p.tap('#lesson-next')
  await p.waitForSelector('#ferry-lesson[data-step=move]')
  assert.deepEqual(errors,[])
  console.log('PASS battle preview, stats report, lost confirmation, retry and tutorial continuation')
 }finally{await b?.close();server.close();db.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
