// Player-reachable cancellation faults on the real board, served from dist/ in a
// private browser. Run with NODE_PATH pointing to Playwright. No server or network.
const assert=require('node:assert/strict')
const {createRequire}=require('node:module')
process.env.PLAYWRIGHT_FROM||=createRequire(__filename).resolve('playwright')
const only=process.argv[2]

async function board(launch,E,{change=()=>{},firstTeam='S',enter=true,...options}={}){
 // Only the afterimage check needs the living crew. The rest stay light.
 const {browser,page,errors}=await launch({webgl:false,...options})
 try{return {browser,page,errors,state:await seat(page,E,change,firstTeam,enter)}}
 catch(e){await browser.close();throw e}
}
async function seat(page,E,change,firstTeam,enter){
 page.setDefaultTimeout(20000)
 const deck=f=>E.C.assaultPresets.find(d=>d.recommended&&d.faction===f)
 const state=E.createMatch({south:deck('squirrels'),north:deck('frost'),seed:314159,mapId:'atrium',objective:'assault',deploymentMode:'paid',mode:'solo',firstTeam})
 for(const [team,spots] of Object.entries({S:[[0,1],[-1,2]],N:[[1,-2],[0,-2]]})){
  const crew=E.units(state).filter(u=>u.team===team&&!u.isGeneral)
  spots.forEach(([q,r],i)=>Object.assign(crew[i],{position:{q,r},health:E.unitMaxHealth(crew[i]),deployments:1}))
 }
 state.players.S.energy=6
 change(state);E.invariants(state)
 await page.evaluate(state=>{
  localStorage.setItem('relay.first-visit-tutorial.v1','skip')
  localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial:state,log:[]}))
  localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['battle:1','training:ready','screen:home','tip:ultimate']}))
 },state)
 await page.goto('http://127.0.0.1:4173/')
 await page.locator('#battle').waitFor();await page.evaluate(()=>document.querySelector('#battle').click())
 await page.locator('#ff-readings .ff-hp').first().waitFor()
 if(enter)await page.locator('#battle-entry').waitFor({state:'detached'})
 return state
}
// Put a card on top of the hand without changing who owns what.
function hold(s,definition){
 const id=Object.keys(s.cardInstances).find(id=>s.cardInstances[id].owner==='S'&&s.cardInstances[id].definitionId===definition),p=s.players.S
 assert(id,'the test deck carries '+definition)
 if(!p.hand.includes(id)){p.drawPile=p.drawPile.filter(x=>x!==id);p.drawPile.push(p.hand.pop());p.hand.push(id)}
 return id
}

const cases={
 // Escape belongs to the sheet on top, not to the target choice underneath it.
 async ultimate(launch,E){
  const {browser,page,errors}=await board(launch,E,{change:s=>Object.assign(s.ultimates.S,{charge:6,earned:true})})
  try{
   await page.locator('#ult-own').click()
   await page.locator('#ult-aim').waitFor()
   for(const opener of ['#menu','#journal-toggle']){
    await page.evaluate(q=>document.querySelector(q).click(),opener)
    await page.waitForFunction(()=>document.activeElement?.closest('#modal-root .modal'))
    await page.keyboard.press('Escape');await page.waitForTimeout(150)
    assert.equal(await page.locator('#modal-root .overlay').count(),0,'Escape closes the sheet from '+opener)
    assert.equal(await page.locator('#ult-aim').count(),1,'the target choice is still there underneath')
   }
   await page.keyboard.press('Escape')
   assert.equal(await page.locator('#ult-aim').count(),0,'Escape then cancels the target choice')
   assert.equal(await page.evaluate(()=>document.activeElement.id),'ult-own','and returns focus to the meter')
   assert.deepEqual(errors.filter(e=>!/WebGL/.test(e)),[])
  }finally{await browser.close()}
 },
 // Taking back a dash part-way must also take back its afterimages.
 async undo(launch,E){
  let card
  const {browser,page,errors,state}=await board(launch,E,{change:s=>{card=hold(s,'cmd_dash')},webgl:true,speed:.35,extra:';QA.commit=commit'})
  try{
   const order=E.legalActions(state,{mode:'printed',cardId:card}).filter(a=>a.path?.length).sort((a,b)=>b.path.length-a.path.length)[0]
   assert(order,'a dash is available')
   await page.waitForFunction(id=>QACREW.actors.get(id)?.puppet&&!QACREW.actors.get(id).hidden,order.actorId)
   // Observe the dash on its own frame, even on a slow software renderer.
   await page.evaluate(order=>{
    const a=QACREW.actors.get(order.actorId)
    let active=a.ghost
    Object.defineProperty(a,'ghost',{configurable:true,get(){return active},set(value){
     active=value
     if(value)queueMicrotask(()=>{
      const undo=document.querySelector('#undo')
      if(a.puppet.move&&undo&&!undo.hidden&&!undo.disabled){undo.click();window.undid=true}
     })
    }})
    QA.commit(order)
   },order)
   await page.waitForFunction(()=>window.undid)
   await page.waitForTimeout(1500)
   const after=await page.evaluate(id=>{const a=QACREW.actors.get(id);return {ghost:!!a.ghost,moving:!!a.puppet.move,at:QA.state.units[id].position}},order.actorId)
   assert.deepEqual(after,{ghost:false,moving:false,at:state.units[order.actorId].position})
   assert.deepEqual(errors.filter(e=>!/WebGL/.test(e)),[])
  }finally{await browser.close()}
 },
 // The browser may freeze the page during the fly-in and hand it back later.
 async entry(launch,E){
  const {browser,page,errors}=await board(launch,E,{extra:';QA.begin=start'})
  try{
   await page.evaluate(()=>QA.begin({mode:'solo',practiceOnly:true,objective:'assault',mapId:'atrium',firstTeam:'N',seed:314159}))
   await page.locator('#battle-entry').waitFor()
   await page.evaluate(()=>{dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))})
   assert.equal(await page.locator('#battle-entry').count(),0)
   await page.waitForFunction(()=>QA.state.history.length>0,null,{timeout:12000}).catch(()=>assert.fail('the rival never took its opening turn'))
   assert.deepEqual(errors.filter(e=>!/WebGL/.test(e)),[])
  }finally{await browser.close()}
 }
}
;(async()=>{
 const E=await import('../dist/engine.js');E.configure(require('../dist/content.json'))
 const {launch}=await import('./ferry-crew-game.mjs')
 let failed=0
 for(const [name,run] of Object.entries(cases)){
  if(only&&only!==name)continue
  try{await run(launch,E);console.log('ok   '+name)}catch(e){failed++;console.log('FAIL '+name+': '+e.message.split('\n').slice(0,22).join('\n     '))}
 }
 // Leaving outright also closes a browser that failed while it was launching.
 process.exit(failed?1:0)
})().catch(e=>{console.error(e);process.exit(1)})
