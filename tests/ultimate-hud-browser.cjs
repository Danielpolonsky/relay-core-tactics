// Static local assets, fresh guest storage and a deterministic solo board.
// Run with NODE_PATH pointing to Playwright. No runtime test hooks or backend.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173'
async function check(browser,E,width,height,reducedMotion,kind){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion,serviceWorkers:'block'})
 try{
  await ctx.route(u=>u.origin!==origin,route=>route.abort())
  const p=await ctx.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(12000)
  const deck=f=>E.C.assaultPresets.find(d=>d.recommended&&d.faction===f)
  const state=E.createMatch({south:deck(kind),north:deck(kind==='frost'?'aliens':'frost'),seed:314159,mapId:'atrium',objective:'assault',deploymentMode:'paid',mode:'solo',firstTeam:'S'})
  for(const [team,positions] of Object.entries({S:[[0,0],[-1,2]],N:[[1,-1],[1,0],[-1,0]]})){
   const crew=E.units(state).filter(u=>u.team===team&&!u.isGeneral)
   positions.forEach(([q,r],i)=>Object.assign(crew[i],{position:{q,r},health:E.unitMaxHealth(crew[i]),deployments:1}))
  }
  Object.assign(state.ultimates.S,{charge:6,earned:true})
  E.invariants(state)
  await p.goto(origin+'/icon.svg')
  await p.evaluate(state=>{
   localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,sound:false,music:false,tutorialComplete:true}))
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial:state,log:[]}))
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:true,seen:['screen:home']}))
  },state)
  await p.goto(origin+'/')
  await p.tap('#battle')
  // A ready meter opens the target choice. The rules are one tap away.
  await p.tap('#ult-own')
  await p.waitForSelector('#ult-aim')
  await p.tap('#ult-rules')
  await p.waitForSelector('.ult-more:visible')
  const rules=p.locator('.ult-scroll')
  await rules.evaluate(el=>{el.scrollTop=el.scrollHeight})
  await p.waitForFunction(()=>document.querySelector('.ult-more')?.textContent.includes('Scroll up'))
  assert(await rules.evaluate(el=>el.lastElementChild.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom+1))
  await p.tap('#ult-choose')
  const panel=await p.locator('#ult-aim').boundingBox()
  for(const el of await p.locator('#ult-aim button').all()){
   const b=await el.boundingBox()
   assert.ok(b.height>=43.5&&b.width>=43.5,'every control is at least 44px')
   assert.ok(b.y>=panel.y&&b.y+b.height<=height+.5,'every control is on screen')
  }
  await p.locator('[data-ult-pick]').first().tap()
  await p.waitForTimeout(850)
  assert.equal(await p.locator('#ferry-guide[data-kind=tip]').count(),0)
  await p.tap('#ult-announce')
  await p.waitForSelector('#ult-aim',{state:'detached'})
  await p.waitForTimeout(850)
  assert.equal(await p.locator('#ferry-guide[data-kind=tip]').count(),0)
  await p.tap('#end-turn')
  await p.waitForFunction(()=>document.querySelector('#end-turn').disabled||document.querySelector('#match-turn-note'))
  assert.deepEqual(errors,[])
  console.log(width,height,reducedMotion,kind,'rules, target, notice and End turn passed')
 }finally{await ctx.close()}
}
;(async()=>{
 const E=await import('../dist/engine.js')
 E.configure(require('../dist/content.json'))
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{
  for(const row of [[320,568,'reduce','squirrels'],[375,667,'no-preference','robots'],[390,668,'reduce','frost'],[390,844,'no-preference','aliens']])await check(b,E,...row)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
