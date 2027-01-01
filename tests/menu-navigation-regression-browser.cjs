// Menu exits and reported state, in a real browser over the shipped dist files.
// Run one case with MENU_CASE=rewards|expired|campaign|arena.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const origin='https://relay-fixture.test',dist=path.resolve(__dirname,'../dist')
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.webmanifest':'application/manifest+json'}
const shots=process.env.RELAY_MENU_QA_OUT

async function open(browser,errors){
 const ctx=await browser.newContext({viewport:{width:390,height:700},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
 await ctx.addInitScript(()=>{
  localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99}))
  localStorage.setItem('relay.first-visit-tutorial.v1','skip')
  localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['battle:1','training:ready']}))
 })
 const page=await ctx.newPage();page.setDefaultTimeout(30000)
 page.on('pageerror',e=>errors.push(e.message))
 await page.route(origin+'/**',route=>{
  let name=new URL(route.request().url()).pathname
  // Component cases run on an empty page so the app is not redrawing underneath them.
  if(name==='/blank.html')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><body></body>'})
  if(name.endsWith('/'))name+='index.html'
  const file=path.resolve(dist,'.'+name)
  if(!file.startsWith(dist+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:'Not found'})
  return route.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)})
 })
 return {ctx,page}
}
const blank=page=>page.goto(origin+'/blank.html')
const home=async page=>{await page.goto(origin+'/');await page.locator('#battle').waitFor()}
const shot=(page,name)=>shots&&page.screenshot({path:path.join(shots,name+'.png')})

const cases={
 // The page reads the server again after it opens. That must not strand the keyboard.
 async rewards(page){
  await blank(page)
  await page.evaluate(async()=>{
   const {mountRewards}=await import('/progression/rewards-view.js')
   const host=document.createElement('div');document.body.replaceChildren(host)
   let settle;const refreshed=new Promise(resolve=>settle=resolve)
   window.left=0;window.settle=settle
   mountRewards(host,{rewards:()=>null,snapshot:()=>({gold:0}),achievements:()=>[],refresh:()=>refreshed},{onBack:()=>window.left++})
  })
  await page.evaluate(async()=>{window.settle();await new Promise(r=>setTimeout(r,50))})
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>window.left),1,'Escape leaves Rewards after the refresh')
  await page.locator('[data-go=campaign]').focus()
  await page.evaluate(async()=>{
   const {mountRewards}=await import('/progression/rewards-view.js')
   const host=document.createElement('div');document.body.replaceChildren(host)
   let settle;const refreshed=new Promise(resolve=>settle=resolve)
   window.settle=settle
   mountRewards(host,{rewards:()=>null,snapshot:()=>({gold:0}),achievements:()=>[],refresh:()=>refreshed})
  })
  await page.locator('[data-go=campaign]').focus()
  await page.evaluate(async()=>{window.settle();await new Promise(r=>setTimeout(r,50))})
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.go),'campaign','the refresh keeps the focused control')
 },
 // Escape dismisses a pause sheet. On a closed room that means the board, not the menu.
 async expired(page){
  await blank(page)
  for(const closed of [true,false]){
   await page.evaluate(async closed=>{
    const {ropePauseHTML,wireRopePause}=await import('/pause-rope.js')
    document.body.classList.add('ferry-ui')
    const host=document.createElement('div');document.body.replaceChildren(host)
    // The same ids and labels app.js passes for each friend-room state.
    host.innerHTML=ropePauseHTML(closed?{kind:'Friend match',roomClosed:true,resumeId:'online-home',resumeLabel:'Main menu',menuId:'online-return',menuLabel:'View board',canConcede:false}:{kind:'Friend match'})
    wireRopePause(host);window.pressed=[]
    for(const b of host.querySelectorAll('button'))b.addEventListener('click',()=>window.pressed.push(b.id))
    host.querySelector('.rp-main').focus()
   },closed)
   await page.keyboard.press('Escape')
   assert.deepEqual(await page.evaluate(()=>window.pressed),['online-return'],closed?'closed room: Escape views the board':'open room: Escape resumes')
  }
 },
 // Coming back to the app re-reads Campaign. The player stays where they were reading.
 async campaign(page){
  await page.goto(origin+'/campaign/')
  await page.locator('[data-pick="0"]').click()
  await page.locator('[data-confirm]').click()
  await page.locator('.campaign-map').waitFor()
  // The faction reward page is the long one on a phone.
  await page.locator('.stop-deck').click()
  await page.locator('#app[data-view=unlock] .squad').waitFor()
  const before=await page.evaluate(()=>{const body=document.querySelector('#app .body');body.scrollTop=9999;return body.scrollTop})
  assert.ok(before>0,'the faction reward page scrolls')
  await shot(page,'campaign-before-focus')
  for(const event of ['focus','pageshow']){
   await page.evaluate(async event=>{dispatchEvent(new Event(event));await new Promise(r=>setTimeout(r,200))},event)
   await shot(page,'campaign-after-'+event)
   assert.equal(await page.evaluate(()=>document.querySelector('#app .body').scrollTop),before,event+' keeps the reading position')
  }
  // A different Campaign page still starts at its top.
  await page.locator('.reward-actions [data-go=campaign]').click()
  await page.locator('.campaign-map').waitFor()
  assert.equal(await page.evaluate(()=>document.querySelector('#app .body').scrollTop),0,'a new page starts at the top')
 },
 async arena(page){
  await home(page)
  await page.locator('#home-more').click()
  await page.locator('#home-arenas').click()
  await page.locator('#arena-practice').click()
  await page.locator('.arena-page').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.arena-page').waitFor({state:'detached',timeout:3000}).catch(()=>{})
  assert.equal(await page.locator('.arena-page').count(),0,'Escape closes Arena practice')
  await page.locator('#battle').waitFor()
 }
}

;(async()=>{
 const browser=await chromium.launch({headless:true,...process.env.CHROME_BIN&&{executablePath:process.env.CHROME_BIN},args:['--no-sandbox','--disable-dev-shm-usage']})
 let failed=0
 try{
  for(const [name,run] of Object.entries(cases)){
   if(process.env.MENU_CASE&&process.env.MENU_CASE!==name)continue
   const errors=[],{ctx,page}=await open(browser,errors)
   try{await run(page);assert.deepEqual(errors,[]);console.log('ok',name)}
   catch(e){failed++;console.log('not ok',name,'-',e.message.split('\n').slice(0,8).join('\n'))}
   finally{await ctx.close()}
  }
 }finally{await browser.close()}
 process.exitCode=failed?1:0
})().catch(e=>{console.error(e);process.exit(1)})
