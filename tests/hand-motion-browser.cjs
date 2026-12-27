process.env.RELAY_TEST_LOCAL_ROUTE ??= '1'
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
async function run(browser,width,height,reduced) {
  const ctx=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:true,deviceScaleFactor:1,
    serviceWorkers:'block',reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  try{
    const p=await ctx.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(20000)
    await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99})))
    await p.goto('http://127.0.0.1:4173/?board-test=1',{waitUntil:'domcontentloaded'})
    const tap=sel=>p.locator(sel).first().tap()
    const hand=()=>p.locator('#hand [data-card]').evaluateAll(list=>list.map(e=>e.dataset.card))
    const owner=p.locator('#hand .hm-owner').first()
    const fits=async()=>assert.ok(await owner.evaluate(el=>{
      const name=el.parentElement.querySelector('.ferry-card-name')
      return el.scrollWidth<=el.clientWidth+1 && el.getBoundingClientRect().bottom<=name.getBoundingClientRect().top+1
    }),'owner fits the illustration at '+width)
    await tap('#hand-view-toggle')
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(340)
    assert.match(await owner.innerText(),/Pip only\s+In reserve/)
    await fits()
    await tap('#hand-view-toggle')
    await tap('[data-deploy-pick="S:pip"]')
    await tap('[data-hex].available')
    await tap('#hand-view-toggle')
    await p.waitForTimeout(400)
    assert.equal(await owner.innerText(),'Pip only')
    await tap('#cycle-side')
    const before=await hand()
    const observed=await p.evaluate(()=>{
      const card=document.querySelector('#hand [data-card]')
      card.click()
      const next=document.querySelector('#hand [data-card]')
      const moving=document.getElementById('app').hasAttribute('data-hand-moving')
      if(moving)next.click()
      return {moving,selected:!!document.querySelector('#hand .active'),
        flights:[...document.querySelectorAll('.hm-flight')].map(el=>({hidden:el.inert&&el.getAttribute('aria-hidden')==='true',controls:el.querySelectorAll('button,[data-card],[id]').length}))}
    })
    assert.equal(observed.moving,!reduced)
    assert.equal(observed.selected,false)
    assert.equal(observed.flights.length,reduced?0:3)
    assert.ok(observed.flights.every(f=>f.hidden&&!f.controls))
    await p.waitForFunction(()=>!document.querySelector('#app[data-hand-moving],.hm-flight,.hm-glint'))
    const after=await hand()
    assert.deepEqual(after.slice(0,4),before.slice(1))
    assert.ok(after.length===5&&!before.includes(after.at(-1)))
    assert.match(await owner.innerText(),/Rimeguard only\s+In reserve/)
    await fits()
    await p.screenshot({path:path.join(artifacts,'hand-motion-'+width+'.png')})
    const card=p.locator('#hand [data-card]').last(),rect=await card.boundingBox()
    await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
    await p.mouse.down()
    await p.locator('.fc-detail').waitFor()
    await p.mouse.up()
    await tap('.fc-close,[data-close]')
    await p.locator('.fc-detail').waitFor({state:'hidden'})
    assert.deepEqual(await hand(),after)
    assert.deepEqual(errors,[])
    console.log('Checked hand motion at '+width+'x'+height+' reduced='+reduced)
  } finally {await ctx.close()}
}
;(async()=>{
  const browser=await playwright.chromium.launch(browserLaunchOptions())
  try {
    for(const args of [[390,844,false],[320,568,true],[1280,800,false]])await run(browser,...args)
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
