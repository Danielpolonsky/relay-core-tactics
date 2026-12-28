// RELAY_TEST_LOCAL_ROUTE=1 runs the production DOM on the local static build.
// Only this isolated browser context receives a v1 nine-rival practice save.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'

async function main(){
 const config=process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions()
 const browser=await playwright.chromium.launch(config)
 try{
  const errors=[]
  const context=await browser.newContext({viewport:{width:393,height:852},serviceWorkers:'block'})
  const p=await context.newPage()
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  const click=q=>p.locator(q).first().click()
  await p.addInitScript(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','1')
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99,music:false,sound:false}))
  })
  await p.goto(url)
  await p.waitForFunction(()=>window.RELAY_ARENA)
  const regular=await p.evaluate(async()=>{
   const E=await import('./engine.js')
   const state=E.createMatch({mode:'local',objective:'assault'})
   const save=JSON.stringify({version:1,state,initial:state,log:[]})
   localStorage.setItem('relay.match.v7',save)
   return save
  })
  async function open(n){
   await p.evaluate(async n=>{
    const A=await import('./arena.js')
    let progress=A.emptyProgress()
    for(const o of A.ALL_OPPONENTS.slice(0,n)){
     progress=A.settle(progress,{arenaId:A.ARENA_ID,runId:'seed-'+o.id,stageId:o.id},{winner:'S',rounds:8}).progress
    }
    localStorage.setItem(A.PROGRESS_KEY,JSON.stringify(progress))
    window.RELAY_ARENA.open()
   },n)
   await p.locator('.arena-page').waitFor()
  }
  async function fits(){
   assert.equal(await p.locator('.arena-page').evaluate(m=>m.scrollWidth<=m.clientWidth+1),true)
   assert.equal(await p.locator('.arena-portrait svg').evaluateAll(nodes=>
    nodes.length>0&&nodes.every(n=>getComputedStyle(n).overflow==='hidden')),true)
  }
  for(const [n,title] of [[0,'Moonlit Garden'],[3,'The Tool Shed'],[6,'The Old Oak'],[9,'Beacon Sound'],[12,'Winter Pass']]){
   await open(n)
   assert.equal(await p.locator('.arena-page h2').innerText(),title)
   assert.equal(await p.locator('.trail-route li').count(),5)
   assert.equal(await p.locator('.arena-stop.ready').count(),1)
   assert.ok(await p.locator('.trail-picture').evaluate(n=>n.getAnimations({subtree:true}).length>0))
   await fits()
   await click('.ready [data-arena-stage]')
   assert.equal(await p.locator('.arena-team .trail-unit').count(),10)
   await fits()
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.setViewportSize({width:320,height:568})
  for(const [n,stage,map,field] of [[9,'shore-raiders','causeway','4'],[14,'bellroot','narrows','1']]){
   await open(n)
   assert.equal(await p.locator('.trail-picture').evaluate(n=>n.getAnimations({subtree:true}).length),0)
   await fits()
   await click('.ready [data-arena-stage]')
   await p.locator('#arena-deck').selectOption('assault_signal_chain')
   await fits()
   await click('#arena-battle')
   await p.locator('[data-deploy-pick]').first().waitFor()
   const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.arena.match.v1')).state)
   assert.equal(saved.arenaRun.stageId,stage)
   assert.equal(saved.mapId,map)
   assert.equal(saved.arenaRun.deckId,'assault_signal_chain')
   assert.equal(await p.locator('#board').getAttribute('data-field'),field)
   await click('#menu')
   await click('#concede')
   await click('#confirm-concede')
   await p.locator('.result-sheet #arena-next').waitFor()
   assert.equal(await p.locator('.result-sheet').evaluate(m=>m.scrollWidth<=m.clientWidth+1),true)
   assert.equal(await p.evaluate(()=>window.RELAY_ARENA.summary().totalCleared),n)
   await click('#arena-next')
   await p.locator('#arena-battle').waitFor()
   assert.equal(await p.locator('#arena-deck').inputValue(),'assault_signal_chain')
   assert.equal(await p.evaluate(()=>localStorage.getItem('relay.match.v7')),regular)
  }
  await open(15)
  assert.equal(await p.locator('.arena-stop.cleared').count(),15)
  assert.equal(await p.locator('.arena-fold').count(),4)
  assert.deepEqual(errors,[])
  console.log('Practice path OK: 5 painted arenas, 15 rivals, 9-stage save, challenge starts, concessions, retries, separate regular save and reduced motion.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
