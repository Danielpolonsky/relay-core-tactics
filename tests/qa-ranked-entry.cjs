// Isolated Chromium and SQLite. No live queue, authentication or network requests.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const {localServices,fresh,username,password}=require('./ferry-journey.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const out=process.env.RELAY_RANKED_OUT

async function main(){
 const services=await localServices()
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 let p
 try{
  p=await fresh(browser,services)
  const tap=async selector=>{console.log('Tap',selector);await p.locator(selector).first().tap()}
  const shot=async name=>{
   if(!out)return
   fs.mkdirSync(out,{recursive:true})
   await p.screenshot({path:path.join(out,name+'.png')})
  }
  const status=()=>p.evaluate(async()=>{
   const response=await fetch('/api/ranked?snapshot=1',{headers:{authorization:'Bearer '+JSON.parse(localStorage.getItem('relay.account.v1')).token}})
   if(!response.ok)throw Error('Local snapshot '+response.status)
   return response.json()
  })
  await tap('#first-tutorial-skip')
  await tap('#battle')
  await tap('#play-create')
  await p.fill('#acct-user',username)
  await p.fill('#acct-pass',password)
  await tap('#account-submit')
  await tap('[data-pick="0"]')
  await tap('[data-confirm]')
  await p.waitForSelector('[data-rival]')
  await p.goto(new URL('/',p.url()).href,{waitUntil:'domcontentloaded'})
  await tap('#home-more')
  await tap('#home-arenas')
  await tap('#arena-ladder')
  await p.waitForSelector('.relay-arena-page-host .ar-shell')
  await shot('ladder')
  await tap('[data-arena-milestone]')
  await p.waitForSelector('.ar-milestone-sheet')
  async function checkClose(selector){
   const button=p.locator(selector)
   await button.scrollIntoViewIfNeeded()
   const actual=await button.evaluate(b=>{
    const r=b.getBoundingClientRect(),style=getComputedStyle(b)
    const reachable=[[3,r.height/2],[r.width-3,r.height/2],[r.width/2,3],[r.width/2,r.height-3]]
      .every(([x,y])=>b.contains(document.elementFromPoint(r.x+x,r.y+y)))
    return {width:r.width,height:r.height,reachable,icon:style.backgroundImage,size:parseFloat(style.backgroundSize)}
   })
   assert.ok(actual.width>=44&&actual.height>=44&&actual.reachable,selector+' touch area')
   assert.ok(actual.icon.includes('image/svg+xml')&&actual.size>=24,selector+' visible close icon')
  }
  await checkClose('[data-arena-milestone-close]')
  await shot('milestone')
  await tap('[data-arena-milestone-close]')
  await tap('[data-arena-back]')
  for(const [width,height] of [[320,568],[430,932]]){
   await p.setViewportSize({width,height})
   for(const key of ['Escape','Enter',null]){
    await tap('#battle')
    await tap('#battle-ranked')
    await p.waitForSelector('#ranked-back:focus')
    await checkClose('#ranked-back')
    if(key)await p.keyboard.press(key)
    else await p.locator('#ranked-back').tap({position:{x:4,y:22}})
    await p.waitForSelector('#battle:focus')
    assert.equal(await p.locator('#ranked-start').count(),0)
   }
  }
  await p.setViewportSize({width:390,height:844})
  for(const cancel of [true,false]){
   await tap('#battle')
   await tap('#battle-ranked')
   await p.waitForSelector('#ranked-start')
   if(cancel)await shot('ranked')
   await tap('#ranked-start')
   await p.waitForSelector('#ranked-queue')
   assert.equal((await status()).status,'queued')
   if(cancel){
    await shot('queue')
    await tap('#ranked-cancel')
    await p.waitForSelector('#battle')
    assert.equal((await status()).status,'idle')
   }
  }
  // The idle home board is still mounted beneath the queue overlay.
  // Wait for matchmaking itself to resolve before inspecting any tokens.
  await p.waitForSelector('#ranked-queue',{state:'detached',timeout:64000})
  await p.waitForFunction(()=>document.querySelector('#online-bar')?.textContent.includes('AI rival'))
  await p.waitForSelector('#tokens .ff-token')
  await p.waitForSelector('#battle-entry',{state:'hidden'})
  const {room}=await status()
  assert.equal(room.kind,'ranked-ai')
  assert.equal(room.players.N.isAI,true)
  assert.match(await p.locator('#online-bar').textContent(),/AI rival/i)
  await shot('ai')
  const cdp=await p.context().newCDPSession(p)
  async function inspectBattle(selector,name){
   const el=p.locator(selector).first()
   await el.waitFor({state:'visible'})
   const b=await el.boundingBox()
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
   try{await p.locator('.painted-inspector .fc-close').waitFor({timeout:3500})}
   finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
   await shot('inspect-'+name)
   await tap('.painted-inspector .fc-close')
   await p.waitForSelector('.painted-inspector',{state:'detached'})
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   assert.equal(await p.locator('#battle').count(),0,'closing '+name+' returned to Home')
   assert.equal(await p.locator('#modal-root .modal').count(),0)
   assert.equal((await status()).room.id,room.id)
   console.log('PASS close '+name+' on same ranked board')
  }
  await p.waitForSelector('#match-turn-note',{state:'hidden'})
  if(!await p.locator('#hand [data-card]').first().isVisible())await tap('#hand-view-toggle')
  await inspectBattle('#hand [data-card]','card')
  await inspectBattle('#tokens .unit .unit-hit','unit')
  await p.reload({waitUntil:'domcontentloaded'})
  await p.waitForSelector('#battle')
  if(!await p.locator('#resume-online').isVisible())await tap('.art-settings summary')
  await tap('#resume-online')
  await p.waitForFunction(()=>document.querySelector('#online-bar')?.textContent.includes('AI rival'))
  await p.waitForSelector('#tokens .ff-token')
  const resumed=(await status()).room
  assert.equal(resumed.id,room.id)
  assert.ok(resumed.revision>=room.revision)
  await shot('resumed')
  assert.deepEqual(services.errors,[])
  console.log('Arena, queue cancellation, second queue, named AI fallback and same-room reload passed')
 }catch(error){
  if(p)console.error('Last screen',new URL(p.url()).pathname,await p.locator('#modal-root button:visible').evaluateAll(bs=>bs.map(b=>b.id||b.className).slice(0,12)).catch(()=>[]),services.errors)
  throw error
 }finally{
  await browser.close()
  services.close()
 }
}
main().catch(error=>{console.error(error);process.exitCode=1})
