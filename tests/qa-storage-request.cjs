// Run against the rebuilt standalone game. No real storage permission is requested.
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const file=require('node:url').pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href
async function run(){
 const b=await chromium.launch(browserLaunchOptions())
 try{
 for(const response of ['reject','throw','unavailable','false','true']){
  const c=await b.newContext({offline:true,hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:375,height:667}})
  const p=await c.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(!/^(?:blob|data):/.test(r.url())&&r.url()!==file)errors.push(r.url().slice(0,80))})
  p.setDefaultTimeout(12000)
  await p.addInitScript(mode=>{
   window.attempts=0
   Object.defineProperty(navigator,'storage',{value:mode==='unavailable'?undefined:{persist(){
     window.attempts++
     const e=new DOMException('Unexpected storage rejection','NotAllowedError')
     if(mode==='throw')throw e
     return mode==='reject'?Promise.reject(e):Promise.resolve(mode==='true')
   }}})
  },response)
  await p.goto(file)
  for(const sel of ['#first-tutorial-skip','#quick-play','#start-match'])await p.tap(sel)
  await p.locator('#battle-entry').waitFor({state:'detached'})
  await p.locator('.deploy-card.ready').first().tap();await p.locator('[data-hex].available').first().tap()
  if(await p.locator('#confirm').isVisible())await p.tap('#confirm')
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
  const game=await read()
  assert.equal(game.history[0].type,'deploy')
  assert.equal(await p.evaluate(()=>window.attempts),response==='unavailable'?0:1)
  await p.reload()
  await p.locator('#quick-play').waitFor()
  assert.deepEqual(await read(),game)
  assert.equal(await p.evaluate(()=>window.attempts),response==='unavailable'?0:1)
  assert.deepEqual(errors,[],response)
  console.log('PASS',response,'deployment restored without browser errors')
  await c.close()
 }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.message.slice(0,610));process.exitCode=1})
