// Drag a card onto Cycle to trade it. Tapping still works.
// node tests/cycle-browser.cjs [width] [height]
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/',[,,W=390,H=844]=process.argv
;(async()=>{
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/content.json'))))
 const deck=f=>E.C.assaultPresets.find(d=>d.recommended&&d.faction===f)
 const match=E.createMatch({south:deck('robots'),north:deck('frost'),seed:314159,mapId:'atrium',objective:'assault',deploymentMode:'paid',mode:'solo',firstTeam:'S'})
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[]
 const ctx=await browser.newContext({viewport:{width:+W,height:+H},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
 const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p)
 p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message))
 const touch=(type,...at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at.length?[{x:at[0],y:at[1]}]:[]})
 const hand=()=>p.locator('#hand [data-card]').evaluateAll(a=>a.map(e=>e.dataset.card))
 const card=n=>p.locator('#hand [data-card]').nth(n).boundingBox()
 const has=name=>p.evaluate(name=>document.body.classList.contains(name),name)
 const checkCycle=async available=>{
  assert.equal(await p.locator('#cycle-side').isVisible(),available)
  for(const host of ['#ferry-cycle','#ferry-cycle-edge']){
   assert.equal(await p.locator(host+' .cy-cloth').count(),available?1:0,host+' painted tab')
  }
 }
 const start=async()=>{
  await p.goto(url+'icon.svg')
  await p.evaluate(state=>{
   localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,sound:false,music:false,tutorialComplete:true}))
   localStorage.setItem('relay.first-visit-tutorial.v1','skip')
   localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial:state,log:[]}))
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:['screen:home','battle:1','training:ready']}))
  },match)
  await p.goto(url);await p.locator('#battle').tap();await p.waitForSelector('#hand [data-card]');await p.waitForTimeout(500)
 }
 const middle=b=>[b.x+b.width/2,b.y+b.height/2]
 const pull=async(from,to)=>{await touch('touchStart',...from);for(let i=1;i<=5;i++)await touch('touchMove',from[0]+(to[0]-from[0])*i/5,from[1]+(to[1]-from[1])*i/5);await p.waitForTimeout(60)}
 try{
  await start()
  const before=await hand(),pool=middle(await p.locator('#cycle-side').boundingBox())
  assert.equal(before.length,5)
  // Everything is on screen together, and the cards own nearly the whole width.
  assert.equal(await p.locator('.crew-token:visible').count(),match.players.S.characterIds.filter(id=>!E.CH[id].isGeneral).length)
  const app=await p.locator('#app').boundingBox(),first=await card(0),last=await card(4)
  assert.ok((last.x+last.width-first.x)/app.width>.9,'five cards fill the hand')
  assert.ok(last.x+last.width<=(await p.locator('#ferry-cycle .cy-cloth').boundingBox()).x+1,'Cycle leaves every card uncovered')
  // A nudge on the last card, next to Cycle, is not a trade.
  const edge=[last.x+last.width-6,last.y+60]
  await pull(edge,[edge[0]+13,edge[1]]);assert.equal(await has('cycle-over'),false);await touch('touchEnd')
  await p.waitForTimeout(150);assert.deepEqual(await hand(),before)
  // The banner opens only under the card, and closes the moment it leaves, so the
  // last slot can always take its card back.
  const strip=async()=>Math.round((app.x+app.width-(await p.locator('#ferry-cycle .cy-cloth').boundingBox()).x)*400/app.width),slim=await strip()
  assert.ok(slim<=30,'a slim strip at rest')
  const slot=middle(last),slide=async(a,b)=>{for(let i=1;i<=5;i++)await touch('touchMove',a[0]+(b[0]-a[0])*i/5,a[1]);await p.waitForTimeout(60)}
  await touch('touchStart',...slot);await touch('touchMove',slot[0]-12,slot[1]);await p.waitForTimeout(60)
  assert.equal(await has('cycle-offer'),true);assert.equal(await strip(),slim,'picking a card up opens nothing')
  await slide(slot,[pool[0],slot[1]]);assert.equal(await has('cycle-over'),true);assert.ok(await strip()>80,'open under the card')
  await slide([pool[0],slot[1]],slot);assert.equal(await has('cycle-over'),false);assert.equal(await strip(),slim,'slim again over the last slot')
  await touch('touchEnd');await p.waitForTimeout(150);assert.deepEqual(await hand(),before)
  // Letting go elsewhere keeps the hand.
  await pull(middle(await card(1)),[middle(await card(2))[0],first.y+40])
  assert.equal(await has('cycle-offer'),true);assert.equal(await has('cycle-over'),false)
  await touch('touchEnd');await p.waitForTimeout(150)
  assert.deepEqual(await hand(),before);assert.equal(await has('cycle-offer'),false)
  // The first card belongs to someone in reserve. It can't be played, but it trades.
  await pull(middle(await card(0)),pool);assert.equal(await has('cycle-over'),true);await touch('touchEnd');await p.waitForTimeout(350)
  const after=await hand()
  assert.equal(after.length,5);assert.ok(!after.includes(before[0]));assert.deepEqual(after.slice(0,4),before.slice(1))
  assert.match(await p.locator('.f-energy-count').first().textContent(),/^2\/2$/,'free')
  // One trade each turn.
  await checkCycle(false)
  await pull(middle(await card(2)),pool);assert.equal(await has('cycle-offer'),false);await touch('touchEnd');await p.waitForTimeout(150)
  assert.deepEqual(await hand(),after)
  await p.tap('#end-turn')
  await p.waitForSelector('#cycle-side',{timeout:45000})
  await checkCycle(true)
  // Tap Cycle, change your mind, then tap it again and choose a card.
  await start()
  await p.locator('#cycle-side').tap();assert.equal(await has('cycle-mode'),true)
  await p.locator('#cycle-side').tap();assert.equal(await has('cycle-mode'),false);assert.deepEqual(await hand(),before)
  await checkCycle(true)
  await p.locator('#cycle-side').tap();await p.locator('#hand [data-card]').nth(3).tap();await p.waitForTimeout(350)
  assert.ok(!(await hand()).includes(before[3]))
  await checkCycle(false)
  // A selected card trades straight away.
  await start()
  await p.locator('#hand [data-card]').nth(2).tap();await p.waitForTimeout(150);await p.locator('#cycle-side').tap();await p.waitForTimeout(350)
  assert.ok(!(await hand()).includes(before[2]))
  await checkCycle(false)
  assert.deepEqual(errors,[]);console.log('PASS cycle by drag and by tap')
 }catch(e){console.error(e);process.exitCode=1}
 finally{await browser.close()}
})()
