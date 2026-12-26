// Simulate a real terminal room poll without making any remote requests.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const origin='http://127.0.0.1:4173/'
const capture=process.env.RELAY_HUD_CAPTURE
const src=fs.readFileSync(path.resolve(__dirname,'../dist/app.js'),'utf8')
function testRoom(){
 const id='DEMO0000TEST0000'
 state.boardTest=false
 const room={id,state,objective:'assault',revision:2,phase:'playing',you:'S',players:{S:{name:'South'},N:{name:'North'}}}
 onlineEnabled=true
 onlineView=room
 friendRoom.session={roomId:id,token:'offline-fixture'}
 friendRoom.room=room
 friendRoom.running=true
 friendRoom.connection('connected')
 onlineMenu()
 window.pollClosedRoom=()=>friendRoom.poll()
 window.isPlayable=()=>humanTurn()
}
async function main(){
 if(capture)fs.mkdirSync(capture,{recursive:true})
 const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 try{
  for(const width of [390,320]){
   const context=await browser.newContext({viewport:{width,height:width===390?844:568},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
   const p=await context.newPage(),errors=[],requests=[]
   p.setDefaultTimeout(60000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,tutorialComplete:true,coach:99})))
   await p.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort())
   await p.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:src+'\n;window.openOfflineRoom='+testRoom.toString()+';\n'}))
   await p.route('**/.netlify/functions/relay-rooms*',r=>{
    requests.push(r.request().method())
    return r.fulfill({status:410,json:{error:'Room has expired'}})
   })
   await p.goto(origin+'?board-test=1',{waitUntil:'domcontentloaded'})
   await p.locator('[data-deploy-pick]').first().waitFor()
   await p.evaluate(()=>window.openOfflineRoom())
   const label=async q=>(await p.locator(q).textContent()).trim()
   assert.equal(await label('#online-return'),'Resume battle')
   assert.ok(await p.locator('#online-concede').isVisible())
   if(width===320){
    await p.locator('#online-concede').tap()
    await p.locator('#confirm-concede').waitFor()
   }
   await p.evaluate(()=>window.pollClosedRoom())
   assert.equal(await label('.signal-title h2'),'Room closed')
   assert.equal(await label('.rope-pause .primary'),'Main menu')
   assert.equal(await label('#online-return'),'View board')
   assert.equal(await p.locator('#online-concede,#confirm-concede').count(),0)
   if(capture)await p.screenshot({path:path.join(capture,'closed-room-'+width+'.png')})
   await p.locator('#online-return').tap()
   await p.locator('.rope-pause').waitFor({state:'hidden'})
   assert.ok(await p.locator('#board').isVisible())
   assert.equal(await p.evaluate(()=>window.isPlayable()),false)
   assert.equal(await p.locator('#end-turn').isDisabled(),true)
   assert.equal(await p.locator('#ferry-owner').isVisible(),false)
   assert.equal(await label('#battle-network-note'),'Room closed')
   assert.equal(await label('#turn-who'),'Read only')
   if(capture)await p.screenshot({path:path.join(capture,'closed-board-'+width+'.png')})
   await p.locator('#menu').tap()
   await p.locator('#online-home').waitFor()
   assert.equal(await p.locator('#online-concede').count(),0)
   await p.locator('#online-home').tap()
   await p.locator('#battle').waitFor()
   assert.deepEqual(requests,['GET'])
   assert.deepEqual(errors,[])
   console.log(width+'px: friend room HTTP 410 → read-only board → main menu passed')
   await context.close()
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
