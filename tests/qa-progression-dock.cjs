// One-row navigation through the real Arena and Chest panels, no live account.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const {localServices,username,password}=require('./ferry-journey.cjs')
const origin='https://relay-fixture.test'

async function main(){
 const services=await localServices()
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  await ctx.route('**/*',services.routeRequest)
  const page=await ctx.newPage()
  page.on('pageerror',e=>services.errors.push(e.message))
  page.setDefaultTimeout(8000)
  const tap=async sel=>{
   console.log('Tap',sel)
   await page.locator(sel).first().tap()
  }
  await page.addLocatorHandler(page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),()=>page.evaluate(()=>document.querySelector('#ferry-guide:not([hidden]) [data-fg-close]')?.click()))
  await page.goto(origin+'/?tab=account')
  await tap('#first-tutorial-skip')
  await tap('[data-account-mode=create]')
  await page.fill('#acct-user',username)
  await page.fill('#acct-pass',password)
  await tap('#account-submit')
  await tap('[data-pick="0"]')
  await tap('[data-confirm]')
  await page.waitForSelector('[data-rival]')
  const failures=[]
  let battleLayout
  async function checkDock(current){
   const dock=page.locator('nav.lr-dock')
   await dock.waitFor()
   assert.deepEqual(await dock.locator(':scope > .lr-place').allTextContents().then(list=>list.map(x=>x.trim())),['Battle','Decks','Factions','More'])
   assert.equal(await dock.locator('[aria-current=page]').getAttribute('aria-label'),current)
   if(current!=='More'){
    const layout=await dock.evaluate(nav=>[nav,...nav.querySelectorAll('.lr-place,.lr-place > *')].map(el=>{
     const {x,y,width,height}=el.getBoundingClientRect()
     return [x,y,width,height].map(n=>Math.round(n*10))
    }))
    if(current==='Battle')battleLayout=layout
    else assert.deepEqual(layout,battleLayout,current+' shifted the dock or its contents')
   }
   await tap('#home-more')
   await page.waitForSelector('.lr-more #campaign-trail')
   assert.equal(await page.locator('.lr-pennant').count(),7)
   assert.equal(await page.locator('.lr-pennant > svg, .lr-pennant > i.lr-spot').count(),7)
   assert.equal(await page.locator('.lr-pennant > span').count(),7)
   if(await page.locator('dialog.lr-popup').count()){
    await page.keyboard.press('Tab')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'home-ranked')
   }
   await page.keyboard.press('Escape')
   await page.waitForSelector('.lr-more',{state:'hidden'})
  }
  await checkDock('More')
  await tap('.camNav [data-home-tab=battle]')
  await page.waitForSelector('#battle')
  await checkDock('Battle')
  for(const name of ['Decks','Factions']){
   await tap('.lr-dock [data-home-tab='+name.toLowerCase()+']')
   await checkDock(name)
  }
  await tap('#home-more')
  await tap('#campaign-trail')
  await page.waitForSelector('[data-rival]')
  await tap('#home-more')
  await tap('#home-arenas')
  await page.waitForSelector('#arena-practice')
  for(const route of ['arenas','chests']){
   await page.goto(origin)
   await tap('#home-more')
   await tap('#home-'+route)
   if(route==='arenas')await tap('#arena-ladder')
   const buttons=page.locator('#modal-root nav.fp-dock .lr-place')
   await buttons.last().waitFor()
   await checkDock('More')
   for(const [width,height] of [[390,844],[375,667],[360,800],[430,932],[768,1024],[1280,800]]){
    await page.setViewportSize({width,height})
    const boxes=await buttons.evaluateAll(async items=>{
     await document.fonts.ready
     for(let i=0;i<3;i++)await new Promise(requestAnimationFrame)
     return items.map(el=>{
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      return {id:el.dataset.homeTab||el.id,x,y,w,h}
     })
    })
    assert.deepEqual(boxes.map(b=>b.id),['battle','decks','factions','home-more'])
    if(boxes.some((b,i)=>Math.abs(b.y-boxes[0].y)>1||b.y<0||b.y+b.h>height+1||
     b.x<0||b.x+b.w>width+1||b.w<=0||b.h<=0||(i&&boxes[i-1].x+boxes[i-1].w>b.x+1)))
     failures.push({route,width,boxes})
   }
  }
  assert.deepEqual(services.errors,[])
  if(failures.length)console.error('First failure',JSON.stringify(failures[0]))
  assert.equal(failures.length,0)
  console.log('PASS Arena and Chests, four tabs in one visible row at six viewports each')
 }finally{await b.close();await services.close?.()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
