// Real guest practice saves, AI orders and journal. Catch painted messages that
// are behind the header or clipped, even though they still exist in the DOM.
process.env.RELAY_TEST_LOCAL_ROUTE??='1'
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const folder=path.join(artifacts,'studio')
fs.mkdirSync(folder,{recursive:true})
const url='http://127.0.0.1:4173/'
async function main(){
 const E=await import('../dist/engine.js')
 E.configure(JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/content.json'))))
 const deck=f=>E.completeDeck(E.C.assaultPresets.find(p=>p.faction===f))
 const state=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:'atrium',south:deck('robots'),north:deck('squirrels'),firstTeam:'S',seed:11,difficulty:'easy'})
 state.globalTurn=9;state.players.S.turnsStarted=5;state.players.N.turnsStarted=4;state.players.S.energy=6
 for(const [team,index,q,r] of [['S',0,0,1],['S',1,-1,2],['N',0,1,0],['N',1,0,0]]){
  const id=state.players[team].characterIds[index]
  Object.assign(state.units[team+':'+id],{position:{q,r},deployments:1,health:E.CH[id].maxHealth})
 }
 E.invariants(state)
 const save={version:1,state,initial:structuredClone(state),log:[]}
 const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 try{
  for(const [width,height] of [[375,667],[393,852],[1366,768]]){
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',hasTouch:width<600,isMobile:width<600})
   const p=await ctx.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(30000)
   await p.goto(url+'icon.svg')
   await p.evaluate(save=>{
    localStorage.setItem('relay.settings.v1',JSON.stringify({coach:9,confirmActions:false,motion:true,tutorialComplete:true}))
    localStorage.setItem('relay.match.v7',JSON.stringify(save))
   },save)
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.click())
   await p.locator('#battle').click()
   if(await p.locator('#resume-match').isVisible())await p.locator('#resume-match').click()
   await p.locator('#ff-readings .ff-hp').first().waitFor()
   await p.locator('[id="unit-S:patch"] .unit-hit').click()
   // Choosing an allied unit already selects Move. Tapping it again cancels.
   await p.locator('[data-basic="step"].active').waitFor()
   assert.match(await p.locator('#selected-details').innerText(),/1 hex\./)
   await p.locator('#cancel').click()
   const painted=async id=>{
    await p.locator(id).waitFor({state:'visible'})
    if(id.includes('turn-recap')){
     await p.waitForFunction(()=>document.getElementById('match-turn-note')||!document.body.classList.contains('rival-turn'))
     // Inspect both the short handoff and the persistent report.
     await p.waitForTimeout(240)
     const collision=await p.evaluate(()=>{
      const a=document.querySelector('#match-turn-note strong')?.getBoundingClientRect()
      const b=document.querySelector('#turn-recap').getBoundingClientRect()
      return !!a&&a.top<b.bottom&&a.bottom>b.top&&a.left<b.right&&a.right>b.left
     })
     assert.equal(collision,false,'the new turn must leave the rival report visible')
     await p.locator('#match-turn-note').waitFor({state:'detached'})
    }
    const v=await p.locator(id).evaluate(el=>{
     const r=el.getBoundingClientRect(),style=el.style.pointerEvents
     el.style.setProperty('pointer-events','auto','important')
     const top=[.15,.5,.85].every(k=>el.contains(document.elementFromPoint(r.left+r.width*k,r.top+r.height/2)))
     if(style)el.style.setProperty('pointer-events',style);else el.style.removeProperty('pointer-events')
     return {top,label:el.innerText,clipped:el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1,bounds:[r.x,r.y,r.width,r.height].map(Math.round)}
    })
    console.log(width,id,v)
    await p.screenshot({path:path.join(folder,(id.includes('recap')?'recap':'caption')+'-'+width+'.png')})
    assert.ok(v.top&&!v.clipped)
    return v.label
   }
   await p.locator('#end-turn').click()
   assert.match(await painted('#action-caption.theirs:not([hidden])'),/·/)
   const summary=await painted('#turn-recap:not([hidden])')
   assert.match(summary,/−\d+|KO|In|Frozen/)
   assert.match(summary,/\d+ orders/i,'A multi-order turn must not credit everything to the last card')
   await p.locator('#turn-recap').click()
   await p.locator('.journal-turn').first().waitFor()
   assert.deepEqual(errors,[])
   await ctx.close()
  }
 } finally {await browser.close()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
