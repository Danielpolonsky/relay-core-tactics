// Exercise the same controls as a phone player in the isolated training arena.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173/'

async function check(browser,width,height){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
  try{
    const p=await ctx.newPage(),errors=[]
    p.setDefaultTimeout(60000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,sound:false,confirmActions:true,contrast:false,music:false})))
    await p.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort())
    const first=q=>p.locator(q).first(), tap=q=>first(q).tap(), bb=q=>first(q).boundingBox()
    await p.goto(origin+'?board-test=1',{waitUntil:'domcontentloaded'})
    await tap('[data-deploy-pick="S:patch"]')
    await tap('[data-hex].available')
    await tap('#confirm')
    await first('[id="unit-S:patch"]').waitFor()
    await tap('#hand-view-toggle')
    await tap('#general-command')
    await tap('[id="unit-S:patch"] .unit-hit')
    await tap('#ferry-outcome')
    const projection=first('#preview .f-projection')
    assert.ok(await projection.isVisible(),'Projection must appear')
    const box=await bb('#preview'),unit=await bb('[id="unit-S:patch"] .unit-hit'),confirm=await bb('#confirm')
    assert.ok(box.y>=unit.y+unit.height||box.x>=unit.x+unit.width,'Unit is unobscured')
    assert.ok(box.y+box.height<=confirm.y+confirm.height/2,'Confirm is available')
    assert.deepEqual(await p.evaluate(()=>{
      const {x,y,width,height}=document.querySelector('#preview').getBoundingClientRect()
      return [.2,.63,.87].map(f=>{
        const node=document.elementFromPoint(x+f*width,y+height-2)?.closest('button')
        return node?.dataset.kw||node?.id
      })
    }),['ferry-outcome','shield','power'],'Tapping anywhere on totals should never cancel or confirm')
    assert.equal(await p.locator('#preview .preview-change:visible').count(),0)
    for(const k of ['shield','power']){
      const sel='#preview .f-projection [data-kw='+k+']'
      assert.match(await first(sel).textContent(),/0 → 1/)
      await tap(sel)
      await first('#kw-pop').waitFor({timeout:6000})
      await tap('#kw-close')
    }
    await p.keyboard.press('Escape')
    assert.equal(await first('#ferry-outcome').getAttribute('aria-expanded'),'false')
    await tap('#ferry-outcome')
    await tap('#ferry-outcome')
    assert.equal(await first('#ferry-outcome').getAttribute('aria-expanded'),'false')
    await tap('#ferry-outcome')
    await tap('#confirm')
    assert.ok(!await projection.isVisible())
    assert.deepEqual(errors,[])
    console.log(width,'verified War Protocol disclosure, keywords, Escape, reopening and confirm')
  }finally{await ctx.close()}
}

async function main(){
  const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
  try{
    for(const [w,h] of [[320,568],[390,844],[1200,820]])await check(browser,w,h)
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
