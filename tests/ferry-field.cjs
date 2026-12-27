// Exercises the actual battle DOM and engine against the local static build.
// RELAY_TEST_LOCAL_ROUTE=1 also works without a running dev server.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const battle=url+'?board-test=1'

async function main(){
 const config=process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions()
 const browser=await playwright.chromium.launch(config)
 try{
  const errors=[]
  const context=await browser.newContext({viewport:{width:400,height:852},serviceWorkers:'block'})
  const p=await context.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  // A fresh visitor decides about training before the exhibition route opens.
  await p.goto(url)
  await p.locator('#first-tutorial-skip').click()
  await p.locator('#battle').waitFor()
  await p.goto(battle)
  await p.locator('#tokens .ff-token').first().waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const hexes=p.locator('#tiles [data-hex]')
  assert.equal(await hexes.count(),51)
  assert.equal(await p.locator('.hex-wrap.blocked').count(),2)
  assert.equal(await p.locator('#tokens .rival .unit-art [data-facing="front"]').count(),5)
  assert.equal(await p.locator('#tokens .unit:not(.rival) .unit-art [data-facing="back"]').count(),1)
  assert.equal(await p.locator('#ff-readings [data-actor] .ff-hp').count(),6)
  assert.deepEqual(await p.locator('#ff-readings').evaluate(layer=>{
   const tokens=document.querySelector('#tokens')
   return [!!(tokens.compareDocumentPosition(layer)&Node.DOCUMENT_POSITION_FOLLOWING),
    Array.from(layer.querySelectorAll('*')).every(n=>getComputedStyle(n).pointerEvents==='none')]
  }),[true,true])
  const checkCenters=async(width,height)=>{
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   const errors=await hexes.evaluateAll(tiles=>tiles.flatMap(el=>{
    const r=el.getBoundingClientRect()
    const target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(target===el)return []
    const hit=target?.closest('.unit')?.querySelector('.unit-hit')
    if(hit){
     const t=hit.getBoundingClientRect()
     if(Math.abs(r.x-t.x)<.2&&Math.abs(r.y-t.y)<.2)return []
    }
    return [el.dataset.hex+': '+target?.tagName+'#'+target?.id]
   }))
   assert.deepEqual(errors,[],`Unreachable cell centers at ${width} × ${height}`)
  }
  for(const [width,height] of [[400,852],[375,667],[320,568],[1300,840],[393,852]]){
   await checkCenters(width,height)
   const metrics=await p.evaluate(()=>{
    const m=document.querySelector('#board').getScreenCTM()
    return [m.a,m.d,Math.min(...Array.from(document.querySelectorAll('#ff-readings .ff-hp'),n=>n.getBoundingClientRect().height))]
   })
   assert.ok(Math.abs(metrics[0]-metrics[1])<.001,'The gameplay projection must remain uniform')
   assert.ok(metrics[2]>=19.9,`Unreadable health number at ${width} x ${height}`)
  }
  for(const [w,h] of [[320,480],[375,520],[844,390],[667,320],[393,852]]){
   await checkCenters(w,h)
  }
  // A moving cloak or sheet outside its frame must not inflate the parent
  // group's accessible bounds, even during a normal animated turn.
  const pick=async q=>p.locator(q).first().click()
  const confirm=async()=>{if(await p.locator('#confirm').isVisible())await pick('#confirm')}
  // Only one idle Tab stop, even when focus arrived via pointer on another
  // hex. Arrows move in screen space and never choose a blocked cell.
  const stops=p.locator('#tiles [tabindex="0"]')
  const focused=()=>p.evaluate(()=>document.activeElement.dataset.hex)
  assert.equal(await stops.count(),1)
  await stops.focus()
  assert.equal(await focused(),'0,0')
  await p.keyboard.press('ArrowRight')
  assert.equal(await focused(),'1,0')
  await p.keyboard.press('ArrowRight')
  assert.equal(await focused(),'3,0','skip blocked 2,0 on the centre row')
  await p.keyboard.press('ArrowUp')
  assert.ok((await focused()).endsWith(',-1'))
  await p.locator('[data-hex="0,0"]').focus()
  await p.keyboard.press('ArrowLeft')
  assert.equal(await focused(),'-1,0')
  assert.equal(await stops.count(),1)
  await p.keyboard.press('Tab')
  assert.equal(await focused(),undefined)
  await p.keyboard.press('Shift+Tab')
  assert.equal(await focused(),'-1,0')
  await p.locator('[data-deploy-pick]').first().focus()
  await p.keyboard.press('Enter')
  await p.waitForSelector('#tiles .available:focus')
  const first=await focused()
  const legal=p.locator('#tiles [data-hex].available')
  assert.ok(await legal.count()>1)
  assert.equal(await legal.count(),await stops.count())
  // Resizing through the phone breakpoint must keep the same target,
  // legal highlights and focus. The dock must not consume a tile tap.
  const targets=()=>legal.evaluateAll(els=>els.map(el=>el.dataset.hex))
  const expected=await targets()
  for(const [w,h] of [[844,390],[667,320],[320,480],[390,844]]){
   await checkCenters(w,h)
   assert.deepEqual(await targets(),expected,'lost legal moves on resize to '+w+'x'+h)
   assert.equal(await focused(),first,'lost the active tile on resize')
  }
  await p.keyboard.press('Tab')
  assert.notEqual(await focused(),first)
  assert.equal(await p.locator('#tiles .hex.available:focus').count(),1)
  await p.keyboard.press('Shift+Tab')
  assert.equal(await focused(),first)
  await p.keyboard.press('Space')
  await confirm()
  assert.equal(await stops.count(),1)
  console.log('Keyboard: single idle stop, arrow movement, obstacle, legal targeting and deployment passed.')
  const patch=p.locator('[id="unit-S:patch"]')
  await patch.waitFor()
  const danger='#tiles [data-hex][aria-label*="Within enemy reach"]'
  assert.equal(await p.locator(danger).count(),0)
  await pick('#threat-toggle')
  assert.ok(await p.locator(danger).count()>0,'threat overlay must be readable when requested')
  await pick('#threat-toggle')
  assert.equal(await p.locator(danger).count(),0)
  await pick('#general-command')
  await patch.click()
  await confirm()
  const badge=p.locator('#ff-readings [data-actor="unit-S:patch"] .ff-shield')
  await badge.waitFor()
  assert.equal(await badge.textContent(),'1')
  await p.waitForFunction(key=>document.querySelector('[data-hex="'+key+'"]')?.getAttribute('aria-label')?.includes('Your Patch. 5 health, 1 shield'),first)
  await pick('#end-turn')
  await p.locator('body.rival-turn').waitFor()
  await p.locator('#match-turn-note[data-side="rival"]').waitFor()
  const skip=p.locator('#rival-skip')
  if(await skip.isVisible())await skip.click()
  await p.locator('body:not(.rival-turn) #end-turn:enabled').waitFor()
  await p.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await p.locator('.ff-idle').first().evaluate(n=>getComputedStyle(n).animationName),'none')

  // Use fresh engine data for map counts rather than the exhibition pieces.
  const summary=await p.evaluate(async()=>{
   const F=await import('./ferry/field.js'),E=await import('./engine.js')
   const xy=({q,r})=>({x:370+44*Math.sqrt(3)*(q+r/2),y:350+66*Math.sin(Math.PI/3)*r})
   const structure=document.createElementNS('http://www.w3.org/2000/svg','g')
   const b={characterId:E.C.buildings[0].id,team:'S',health:4}
   for(const [active,on] of [[false,false],[true,false],[true,true]]){
    if(!F.building(structure,{b,active,on,rival:false,badgeIcon:()=>'<circle r="10"/>'}))throw Error('Missing building')
   }
   document.documentElement.dataset.relayArena='lily-pool'
   const scenes=[],shapes=[]
   for(const map of E.C.maps){
    const state={mapId:map.id,objective:'assault'}
    const cells=E.cells(state)
    F.draw({state,cells,map,xy,viewTeam:'S',homeOf:()=>null,assault:true})
    scenes.push(document.querySelector('#board').dataset.field)
    shapes.push([document.querySelectorAll('#tiles [data-hex]').length,document.querySelectorAll('#tiles .blocked').length===map.blocked.length])
   }
   const state=E.createMatch({mode:'local'})
   F.draw({state,cells:E.cells(state),map:E.C.maps.find(m=>m.id===state.mapId),xy,viewTeam:'S',homeOf:p=>E.side('S',state).extraction.some(v=>E.eq(v,p))?'S':null,assault:false})
   const ids=[...E.C.characters,...E.C.generals].map(c=>c.id)
   return {scenes,shapes,
    heist:document.querySelectorAll('#tiles [data-hex]').length,
    missing:ids.filter(id=>!F.crewPortrait(id)||!F.figure(id,true).includes('<')||!F.figure(id,false).includes('<')),
    buildings:E.C.buildings.filter(b=>!F.buildingArt(b.id)).map(b=>b.id)}
  })
  assert.equal(new Set(summary.scenes).size,5)
  assert.ok(summary.shapes.every(([n,matched])=>matched&&n===51))
  assert.equal(summary.heist,37)
  assert.deepEqual(summary.missing,[])
  assert.deepEqual(summary.buildings,[])
  assert.deepEqual(errors,[])
  console.log('Ferry field OK: 51 hits, short screens and rotation, 60° pitch, health, both facings, deploy, War Protocol, bot turn, reduced motion, 5 arenas, Heist, crew and buildings.')
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
