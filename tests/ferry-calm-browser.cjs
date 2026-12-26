// Run on the isolated guest build. Verify the animations the browser actually
// plays, including inherited effects and legacy styles on decorative SVGs.
const {playwright, browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const base=process.env.RELAY_CALM_URL||'http://127.0.0.1:4173/'
const output=process.env.RELAY_CAPTURE
async function check(browser,width,height,setting,system){
 const id=width+'-'+(setting?'motion':'still')+'-'+system
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:true,reducedMotion:system,serviceWorkers:'block'})
 try{
  const page=await ctx.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(60000)
  await page.addInitScript(motion=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion,coach:9,contrast:false,tutorialComplete:true,sound:false,music:false})),setting)
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000})
  const snap=async name=>{
   if(!output)return
   fs.mkdirSync(output,{recursive:true})
   await page.screenshot({path:path.join(output,id+'-'+name+'.png')})
  }
  const tap=q=>page.locator(q).first().tap()
  await page.locator('#first-tutorial-skip,#battle').first().waitFor()
  const checkAir=async label=>assert.equal(await page.locator('#modal-root .scene-air').count(),0,label+' must not run a particle canvas')
  await checkAir('First visit')
  if(await page.locator('#first-tutorial-skip').isVisible())await tap('#first-tutorial-skip')
  await page.locator('#battle').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const effects=()=>page.evaluate(()=>document.getAnimations().filter(a=>
    a.effect?.getTiming().iterations===Infinity && a.playState==='running' &&
    a.effect.target?.closest('.modal') && a.effect.target.getClientRects().length
   ).map(a=>[a.animationName,a.effect.target.closest('button,a,summary')?.id||'',a.effect.target.getAttribute('class')]).sort())
  await page.waitForTimeout(650)
  await snap('home')
  await checkAir('home')
  const running=await effects()
  console.log(id,JSON.stringify(running))
  const expected=setting&&system==='no-preference'?['harbor-breath','harbor-ebb']:[]
  assert.deepEqual(running.map(a=>a[0]),expected)
  assert.ok(running.every(a=>!a[1]))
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
  assert.deepEqual((await effects()).map(a=>a[0]),!setting&&system==='no-preference'?['harbor-breath','harbor-ebb']:[])
  await tap('.art-settings summary')
  await tap('#home-difficulty')
  await snap('bot')
  await checkAir('bot')
  await tap('[data-close]')
  await tap('.log-dismiss')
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
