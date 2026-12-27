// Run on the isolated guest build. Verify the animations the browser actually
// plays, including inherited effects and legacy styles on decorative SVGs.
const {playwright, browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.RELAY_CALM_URL||'http://127.0.0.1:4173/'
const output=process.env.RELAY_CAPTURE

function checkMotion(list,enabled,label,painted=false){
 const names=[...new Set(list.map(a=>a[0]))].sort()
 console.log(label,names.join(', ')||'still')
 if(!enabled)return assert.deepEqual(names,[])
 const base=['bay-crossing','bay-flight','bay-glance','bay-glide','bay-light','bay-roll','bay-wash','bay-wave','bay-wind','bay-wings','harbor-breath','harbor-ebb']
 assert.deepEqual(names.filter(n=>!['bay-cloth','bay-grip'].includes(n)),painted?base.filter(n=>!['bay-glance','harbor-breath'].includes(n)):base)
 assert.equal(list.filter(a=>a[0]==='bay-glide').length,3)
 assert.equal(list.filter(a=>a[0]==='bay-wings').length,6)
 assert.equal(list.filter(a=>a[0]==='bay-wind').length,20)
 assert.ok(list.every(a=>!a[1]),'Controls should stay still')
}

async function check(browser,width,height,setting,system){
 const id=width+'-'+(setting?'motion':'still')+'-'+system
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:true,reducedMotion:system,serviceWorkers:'block'})
 try{
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(60000)
  await page.addInitScript(motion=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','pending')
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion,coach:9,contrast:false,tutorialComplete:false,sound:false,music:false}))
  },setting)
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000})
  const snap=async name=>{
   if(!output)return
   fs.mkdirSync(output,{recursive:true})
   await page.screenshot({path:path.join(output,id+'-'+name+'.png')})
  }
  const tap=q=>page.locator(q).first().tap()
  await page.locator('#first-tutorial-skip').waitFor()
  const checkAir=async label=>assert.equal(await page.locator('#modal-root .scene-air').count(),0,label+' must not run a particle canvas')
  const effects=()=>page.evaluate(()=>document.getAnimations().filter(a=>
    a.effect?.getTiming().iterations===Infinity && a.playState==='running' &&
    a.effect.target?.closest('.modal') && a.effect.target.getClientRects().length
   ).map(a=>[a.animationName,a.effect.target.closest('button,a,summary')?.id||'',a.effect.target.getAttribute('class')]).sort())
  const active=setting&&system==='no-preference'
  await checkAir('First visit')
  {
   await snap('welcome')
   const first=await effects()
   checkMotion(first,active,id+' first')
   if(active)for(const name of ['bay-glance','bay-grip','bay-cloth'])assert.ok(first.some(a=>a[0]===name),name)
  }
  await tap('#first-tutorial-skip')
  await page.locator('#battle').waitFor()
  await tap('[data-fg-close]')
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(650)
  await snap('home')
  await checkAir('home')
  checkMotion(await effects(),active,id+' home',true)
  if(active){
   const [before,after]=await page.evaluate(async()=>{
    const harbor=document.querySelector('.harbor-scene')
    const sample=()=>[...harbor.querySelectorAll('.port-birds,.quay-beam,.quay-ferry,.quay-rush,.port-tide')].map(e=>getComputedStyle(e).transform)
    const moving=harbor.getAnimations({subtree:true})
    const old=sample()
    moving.forEach(a=>{a.currentTime+=2500})
    await new Promise(requestAnimationFrame)
    return [old,sample()]
   })
   assert.equal(before.length,24)
   assert.ok(before.every((x,i)=>x!==after[i]),'Every harbor layer advances')
  }
  await tap('.art-settings summary')
  await snap('settings')
  await checkAir('settings')
  assert.deepEqual(await effects(),[])
  const panel=page.locator('.log-settings')
  assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await tap('.log-dismiss')
  await tap('.art-settings summary')
  await tap('#secondary-settings-trigger')
  await snap('prefs')
  await checkAir('prefs')
  const toggle=page.locator('#setting-motion')
  assert.equal(await toggle.isChecked(),setting)
  await toggle.tap()
  await page.locator('[data-close]').first().tap()
  await tap('.log-dismiss')
  checkMotion(await effects(),!setting&&system==='no-preference',id+' toggled',true)
  await tap('.art-settings summary')
  await tap('#home-difficulty')
  await snap('bot')
  await checkAir('bot')
  await tap('[data-close]')
  await tap('.log-dismiss')
  await tap('[data-home-tab="decks"]')
  await page.locator('.dc-scroll').first().waitFor()
  await snap('decks')
  assert.equal(await page.locator('relay-pastimes').count(),0)
  if(await page.locator('[data-fg-close]').first().isVisible())await tap('[data-fg-close]')
  await tap('[data-home-tab="battle"]')
  await page.locator('relay-pastimes canvas').waitFor()
  checkMotion(await effects(),!setting&&system==='no-preference',id+' returned',true)
  await tap('#battle')
  await tap('#play-practice')
  const options=page.locator('.setup-fold summary')
  assert.equal(await page.locator('#bot-row').isVisible(),false)
  await snap('practice')
  await options.tap()
  await page.locator('#bot-row').waitFor()
  await tap('[data-seg="map-select"] [data-val="narrows"]')
  assert.match(await page.locator('#start-sub').innerText(),/Narrows/i)
  const cue=page.locator('.log-scroll')
  if(await cue.isVisible()){
   await cue.tap()
   assert.ok(await page.locator('.setup-view').evaluate(el=>el.scrollTop>0))
  }
  await snap('setup')
  await checkAir('setup')
  assert.deepEqual(errors,[])
 }finally{await ctx.close()}
}
;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  for(const args of [[390,844,true,'no-preference'],[320,568,false,'no-preference'],[430,932,true,'reduce'],[1365,950,true,'no-preference']])await check(browser,...args)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
