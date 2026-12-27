// Closing a contextual tip must keep the player's active order and valid targets.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173/'
async function run(){
 const E=await import('../dist/engine.js')
 const C=require('../dist/content.json')
 E.configure(C)
 const initial=E.createMatch({objective:'assault',mode:'solo',deploymentMode:'paid',
  firstTeam:'S',seed:5,south:C.assaultPresets.find(d=>d.id==='assault_bloom_rupture')})
 const end={type:'end'},actorId='S:maw'
 let state=initial
 for(const a of [end,end,end,end])state=E.apply(state,a)
 const deploy=E.legalActions(state,{mode:'deploy'}).find(a=>a.unitId===actorId)
 for(const a of [deploy,end,end])state=E.apply(state,a)
 E.invariants(state)
 const step=E.legalActions(state,{mode:'step',actorId})[0]
 const target=step.path.at(-1)
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  const c=await browser.newContext({serviceWorkers:'block',offline:true,isMobile:true,
   hasTouch:true,reducedMotion:'reduce',viewport:{width:375,height:667}})
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
  await p.goto(origin)
  await p.tap('#first-tutorial-skip')
  await p.waitForSelector('#battle')
  await p.evaluate(v=>localStorage.setItem('relay.match.v7',JSON.stringify(v)),{version:1,initial,state,log:[]})
  await p.reload()
  await p.tap('#battle')
  await p.tap('[id="unit-S:maw"] .unit-hit')
  const tip=p.locator('#ferry-guide[data-kind="tip"]')
  await tip.waitFor({timeout:8000})
  assert.match(await tip.innerText(),/drain/i)
  const available=()=>p.locator('[data-hex].available').evaluateAll(tiles=>tiles.map(el=>el.dataset.hex).sort())
  const choices=await available()
  const hex=target.q+','+target.r
  assert(choices.includes(hex))
  await tip.locator('[data-fg-close]').tap()
  await tip.waitFor({state:'detached'})
  assert.deepEqual(await available(),choices,'Dismissing Drain cancelled a live move')
  await p.tap('[data-hex="'+hex+'"].available')
  if(await p.locator('#confirm').isVisible())await p.tap('#confirm')
  const actual=await saved()
  assert.deepEqual(actual.units[actorId].position,target)
  assert.equal(actual.history.length,state.history.length+1)
  assert.deepEqual(actual.history.at(-1),step)
  assert.deepEqual(errors,[])
  console.log('PASS closing Drain kept',choices.length,'targets and executed one legal move',hex)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
