// Standalone UI smoke test for the actual hand, the new-player path and rematch.
// Uses the local static adapter by default. No account writes or external requests.
process.env.RELAY_TEST_LOCAL_ROUTE ??= '1'
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const path=require('node:path')
const origin='http://127.0.0.1:4173/'
async function play(browser,width,height,mission) {
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:width<600,reducedMotion:'reduce',serviceWorkers:'block'})
 try{
  const errors=[]
  const p=await ctx.newPage()
  p.setDefaultTimeout(30000)
  p.setDefaultNavigationTimeout(90000)
  p.on('pageerror',err=>errors.push(err.message))
  const tap=async selector=>p.locator(selector).first().tap()
  const open=async query=>{await p.goto(origin+(query||''),{waitUntil:'domcontentloaded'})}
  const visible=selector=>p.locator(selector).first().waitFor({state:'visible'})
  const capture=async name=>p.screenshot({path:path.join(artifacts,'ferry-'+width+'-'+name+'.png'),animations:'disabled'})
  const noOverflow=async selector=>{
   const [sw,sh,cw,ch]=await p.locator(selector).first().evaluate(el=>[el.scrollWidth,el.scrollHeight,el.clientWidth,el.clientHeight])
   assert(sw<=cw+1&&sh<=ch+1,selector+' clipped at '+width+' ('+[sw,sh,cw,ch]+')')
  }
  async function boardAccess(canPlay){
   // The versus scene owns input through the last frame of the handoff.
   if(canPlay)await p.locator('#battle-entry').waitFor({state:'detached'})
   const exposed=await p.evaluate(()=>{
    const control=document.getElementById('menu'),before=document.activeElement
    control.focus({preventScroll:true})
    const focused=document.activeElement===control
    if(focused)before?.focus({preventScroll:true})
    return {inert:document.getElementById('app').inert,focused}
   })
   assert.deepEqual(exposed,{inert:!canPlay,focused:canPlay},'only the visible screen accepts focus')
  }
  if(mission==='orders'){
   await ctx.addInitScript(contrast=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,contrast,confirmActions:true})),width===400)
   await open('?board-test=1')
   await visible('[data-deploy-pick="S:patch"]')
   await p.evaluate(()=>document.fonts.ready)
   if(width===400){
    // Saved in-game reduction is respected even with the OS animation setting on.
    await p.emulateMedia({reducedMotion:'no-preference'})
    assert(await p.evaluate(()=>document.body.classList.contains('high-contrast')))
    assert.equal(await p.locator('.ff-cell').first().evaluate(e=>getComputedStyle(e).strokeWidth),'1.8px')
    for(const selector of ['.ff-cell','.deploy-card'])assert.equal(await p.locator(selector).first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s')
    assert.equal(await p.locator('.ferry-card-name').first().evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(9, 27, 36)')
    await capture('contrast')
   }
   for(const key of ['#menu','#end-turn','[data-basic=step]','#general-command']){
    const r=await p.locator(key).first().boundingBox()
    assert(r&&r.height>=43.9&&r.width>=43.9,key+' touch size')
   }
   await tap('[data-deploy-pick="S:patch"]')
   await noOverflow('#selected-details')
   await tap('[data-hex].available')
   await tap('#confirm')
   await visible('[id="unit-S:patch"]')
   await tap('#hand-view-toggle')
   if(width===400){
    const dash=p.locator('#hand [data-design="cmd_dash"]').first()
    await p.locator('#hand-view-toggle').focus()
    const box=await dash.boundingBox()
    await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
    await p.mouse.down()
    await p.mouse.move(width*.45,height*.55,{steps:5})
    await visible('.relay-drag-ghost .ferry-card.order')
    await capture('drag')
    await p.keyboard.press('Escape')
    await p.mouse.up()
    assert.equal(await p.locator('.relay-drag-ghost').count(),0)
   }
   const crossfire=p.locator('#hand [data-card]').filter({hasText:'Crossfire'}).first()
   await crossfire.tap()
   await visible('.f-slip-title')
   await noOverflow('#selected-details')
   assert.match(await p.locator('.selected-card-text').innerText(),/2 damage.*\+1 beside another ally/i)
   assert.match(await p.locator('#ferry-notice').innerText(),/who plays Crossfire/)
   await tap('.selected-card-text [data-kw=damage]')
   await visible('#kw-pop')
   await tap('#kw-close')
   await tap('#cancel')
   await tap('#general-command')
   await noOverflow('#selected-details')
   assert.match(await p.locator('.selected-card-text').innerText(),/shield.*damage/i)
   await capture('order')
   await tap('[id="unit-S:patch"] .unit-hit')
   await tap('#ferry-outcome')
   await visible('#preview')
   assert.match(await p.locator('#preview').innerText(),/Patch.*shield/is)
   await noOverflow('#preview')
   await tap('#ferry-outcome')
   await tap('#confirm')
   await visible('#ferry-reserves')
   await tap('#ferry-reserves')
   await visible('#rv-tab-yours')
   if(!await p.locator('.rv-team:not([hidden]) [data-return-inspect]').count())await tap('.rv-tab[aria-selected=false]')
   await tap('.rv-team:not([hidden]) [data-return-inspect]')
   await visible('.fc-detail')
   await tap('.fc-close,[data-close]')
   await visible('.rv-team:not([hidden]) [data-return-inspect]')
   await tap('[data-close]')
   if(width>980){
    const left=await p.locator('.board-wrap').boundingBox()
    const right=await p.locator('#ferry-ledger').boundingBox()
    const orders=await p.locator('#hand-view-toggle').boundingBox()
    assert(left.width>480&&left.x+left.width<=right.x+1&&orders.x>=right.x-1&&right.x+right.width<=width,'wide battlefield and commands fit')
    assert.match(await p.locator('[data-ledger-id="S:patch"]').innerText(),/HP/)
    await tap('[data-ledger-id="N:vesper"]')
    await visible('.fc-detail')
    assert.match(await p.locator('.fc-detail').first().innerText(),/Vesper/i)
    await tap('.fc-close,[data-close]')
    await tap('.fl-journal')
    await visible('.journal-turn')
   }else assert.equal(await p.locator('#ferry-ledger').isVisible(),false)
  } else if(mission==='tutorial'){
   await open()
   await visible('#first-tutorial-start')
   await boardAccess(false)
   await tap('#first-tutorial-start')
   await visible('#tutorial-guide')
   // The lesson exposes one target at a time through the spotlight.
   await boardAccess(false)
   assert.equal(await p.locator('#tutorial-next').evaluate(el=>el.closest('[inert]')===null),true)
   for(const lesson of ['core','buildings']){
    if(lesson==='buildings')await tap('#tutorial-buildings')
    let actions=0
    while(!await p.locator('#tutorial-play').isVisible()&&actions<100){
     await tap(await p.locator('#tutorial-next').isVisible()?'#tutorial-next':'#spotlight-action')
     await p.waitForTimeout(140)
     actions++
    }
    assert(actions>3&&actions<100,lesson+' steps '+actions)
    await visible('#tutorial-play')
    console.log(lesson,actions,'teaching steps')
   }
   await tap('#tutorial-play')
   await visible('#app .ferry-card')
   await boardAccess(true)
  } else {
   await open()
   await tap('#first-tutorial-skip')
   await visible('#battle')
   await boardAccess(false)
   assert.equal(await p.locator('.port-figure').count(),1)
   for(const tab of ['learn','factions','decks','battle']){
    await tap('[data-home-tab='+tab+']')
    await p.waitForSelector('[data-home-tab='+tab+']')
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,tab+' overflow')
   }
   await tap('#battle')
   await tap('#play-practice')
   await tap('#start-match')
   await visible('#app .ferry-card')
   await boardAccess(true)
   await tap('#menu')
   await visible('.rp-preferences')
   await boardAccess(false)
   await tap('.rp-preferences')
   await tap('label[for="setting-contrast"]')
   await p.waitForFunction(()=>document.body.classList.contains('high-contrast'))
   assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.settings.v1')).contrast),true)
   await tap('.rp-close')
   await tap('#concede')
   await tap('#confirm-concede')
   await visible('#watch')
   await tap('#rematch')
   await visible('#app .ferry-card')
   await visible('#menu')
   await boardAccess(true)
  }
  assert.deepEqual(errors,[])
  console.log(width+'×'+height,mission,'passed')
 }finally{await ctx.close()}
}
;(async()=>{
 const options=process.env.RELAY_BROWSER_EXE?{executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions()
 const browser=await playwright.chromium.launch(options)
 try{
  for(const size of [[320,568],[375,667],[400,852],[1365,768]])await play(browser,...size,'orders')
  await play(browser,390,844,'home')
  await play(browser,375,812,'tutorial')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
