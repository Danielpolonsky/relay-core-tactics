// Exercise the actual shell and its clock with a disposable guest. No live account calls.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright:{chromium},browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const shot=process.env.LANTERN_SHOTS||artifacts
;(async()=>{
 const browser=await chromium.launch(browserLaunchOptions())
 try{
 for(const [width,height] of [[390,844],[375,667],[360,800],[430,932],[768,1024],[1280,800]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<800,hasTouch:width<800,serviceWorkers:'block'})
  await ctx.addInitScript(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]}))
   localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,sound:false,music:false,motion:true}))
   const clock=Date.now.bind(Date)
   window.placeSun=minutes=>{const delta=minutes*60000-clock()%3600000;Date.now=()=>clock()+delta}
   window.placeSun(30)
  })
  const p=await ctx.newPage(),errors=[]
  p.setDefaultTimeout(25000)
  p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  p.on('console',m=>{if(/Lantern/i.test(m.text()))console.log(m.text().slice(0,170))})
  const picture=tag=>p.screenshot({path:path.join(shot,'home-'+width+'-'+tag+'.png')})
  const host=p.locator('relay-lantern-run[data-ready]')
  const click=s=>p.locator(s).click()
  const phase=()=>host.evaluate(h=>[h.scene.clock.phase,h.scene.seed,h.elapsed,h.scene.windows.filter(w=>w.on).length])
  const hits=async list=>{for(const s of list)assert(await p.locator(s).evaluate(el=>{
   const b=el.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
   return b.width>=20&&b.height>=20&&el.contains(document.elementFromPoint(x,y))
  }),width+' '+s)}
  try{
   await p.goto('http://127.0.0.1:4173/')
   await host.waitFor()
   await p.waitForFunction(()=>document.querySelector('relay-lantern-run')?.elapsed>.24)
   const [day,seed]=await phase()
   assert(Math.abs(day-.5)<.01)
   assert.equal(await host.locator('.lr-actor canvas').count(),1)
   await picture('day')
   await hits(['#change-deck','#battle','#home-account-entry','.art-settings summary','[data-home-tab=battle]','[data-home-tab="decks"]','[data-home-tab="factions"]','#home-more'])
   if(await p.locator('#deck-next').isVisible()){
    const name=()=>p.locator('#change-deck').textContent(),before=await name()
    await click('#deck-next');assert.notEqual(await name(),before)
    await click('#deck-previous');assert.equal(await name(),before)
   }
   await click('#home-more')
   await hits(['#campaign-trail','#home-ranked','#home-arenas','#home-chests','#play-friend','#quick-play','#home-help'])
   await picture('more')
   await p.keyboard.press('Escape')
   await click('.art-settings summary')
   await p.locator('#home-difficulty').waitFor()
   await click('.log-dismiss')
   await click('[data-home-tab="decks"]')
   await p.locator('[data-home-tab="battle"]').waitFor()
   await p.evaluate(()=>window.placeSun(0))
   await click('[data-home-tab="battle"]')
   await host.waitFor()
   const [night,next,,lights]=await phase()
   assert(night<.01&&lights>0);assert.notEqual(next,seed)
   await picture('night')
   await p.emulateMedia({reducedMotion:'reduce'})
   await p.waitForFunction(()=>document.querySelector('relay-lantern-run')?.minute&&!document.querySelector('relay-lantern-run').frame)
   const still=await phase()
   await p.waitForTimeout(160)
   assert.equal((await phase())[2],still[2])
   await click('[data-home-tab="factions"]')
   await click('[data-home-tab="battle"]')
   await host.waitFor()
   await click('#home-more');await click('#quick-play')
   await p.locator('#start-match').waitFor()
   assert.deepEqual(errors,[])
   console.log(width,height,'home, shortcuts, deck, settings, hour resume, reduced motion, factions, custom passed')
  }catch(e){await picture('error');console.error((await p.locator('body').innerText()).slice(-380));throw e}
  finally{await ctx.close()}
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
