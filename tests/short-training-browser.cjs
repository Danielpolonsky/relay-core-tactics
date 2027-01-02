// Lessons saved before the three opening battles still play to the end.
// Touch the actual controls, including the guest's first reload and handoff.
// New guests are covered by opening-browser.cjs.
// node tests/short-training-browser.cjs [width] [height] [first|tactics|older|miss]
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const unit=id=>'[id="unit-'+id+'"] .unit-hit'
const card=id=>'#hand [data-design="'+id+'"]'
const tile='[data-hex].available'
const reserve=id=>'[data-deploy-pick="S:'+id+'"]'
const K='S:zip',V='S:volt',R='S:ram'
async function train(existing,urlOverride){
 const url=urlOverride||process.env.RELAY_TEST_URL||"http://127.0.0.1:4173/"
 const [,,W=390,H=844,flow="first"]=existing?[,,existing.viewportSize().width,existing.viewportSize().height]:process.argv
 const browser=existing?null:await playwright.chromium.launch(browserLaunchOptions())
 const errors=[]
 const ctx=existing?.context()||await browser.newContext({viewport:{width:+W,height:+H},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:process.env.RELAY_MOTION?'no-preference':'reduce',deviceScaleFactor:+process.env.RELAY_DPR||1})
 const p=existing||await ctx.newPage()
 // RELAY_SAFE=top,bottom stands in for a notch or a viewer's own title bar.
 if(process.env.RELAY_SAFE){
  const [top,bottom]=process.env.RELAY_SAFE.split(',').map(Number)
  await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets:{top,topMax:top,bottom,bottomMax:bottom}})
 }
 p.setDefaultTimeout(14000)
 // Every line the panel shows, in order. A lesson never says the same thing twice.
 await p.addInitScript(()=>{const said=window.lessonLines=[];new MutationObserver(()=>{const t=document.querySelector('#ferry-lesson:not([hidden]) #lesson-task')?.textContent;if(t&&said.at(-1)!==t)said.push(t)}).observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']})})
 const fresh=async()=>{const said=await p.evaluate(()=>window.lessonLines);assert.ok(said.length>3);assert.deepEqual(said.filter((t,i)=>said.indexOf(t)!==i),[],'no line repeats')}
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const shot=async name=>{if(process.env.RELAY_ONLY&&!process.env.RELAY_ONLY.split(',').includes(name))return;if(process.env.RELAY_SHOTS){await p.waitForTimeout(process.env.RELAY_MOTION?1500:550);await p.screenshot({path:process.env.RELAY_SHOTS+'/'+[W,flow,name].join('-')+'.png',scale:process.env.RELAY_DPR?'device':'css'})}}
 // The panel must never cover anything the current step asks the player to touch.
 const step=async(name,...clear)=>{
  await p.waitForSelector('#ferry-lesson[data-step="'+name+'"]:not([hidden])')
  await p.waitForTimeout(60)
  console.log(name,'|',await p.innerText('#lesson-task'))
  await shot(name)
  const panel=await p.locator('#ferry-lesson section').boundingBox()
  assert.ok(panel.y>=0&&panel.y+panel.height<=+H,name+' panel is on screen')
  if(!await p.locator('#ferry-lesson[data-detail]').count()){
   const app=await p.locator('#app').boundingBox()
   const normal=await p.evaluate(()=>{const t=document.querySelector('#ferry-lesson');t.hidden=true;const w=document.querySelector('#app').getBoundingClientRect().width;t.hidden=false;return w})
   assert.equal(app.width,normal,name+' keeps full board width')
   assert.ok(await p.locator('#lesson-task').evaluate(t=>t.scrollHeight<=t.clientHeight+1&&t.scrollWidth<=t.clientWidth+1),name+' clipped')
  }
  for(const selector of clear){
   const b=await p.locator(selector).first().boundingBox()
   assert.ok(b,name+' shows '+selector)
   const x=b.x+b.width/2,y=b.y+b.height/2
   assert.ok(x<panel.x||x>panel.x+panel.width||y<panel.y||y>panel.y+panel.height,name+' panel covers '+selector)
  }
 }
 const tap=async selector=>{await p.locator(selector).first().tap();await p.waitForTimeout(200)}
 // A finger, not a mouse: the card must follow it all the way into Cycle.
 const cdp=await ctx.newCDPSession(p)
 const drag=async(from,to)=>{
  const a=await p.locator(from).first().boundingBox(),b=await p.locator(to).boundingBox(),x=a.x+a.width/2,y=a.y+a.height/2
  const touch=(type,...at)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:at.length?[{x:at[0],y:at[1]}]:[]})
  await touch('touchStart',x,y)
  for(let i=1;i<=6;i++)await touch('touchMove',x+(b.x+b.width/2-x)*i/6,y+(b.y+b.height/2-y)*i/6)
  await shot('trade-over');await touch('touchEnd');await p.waitForTimeout(250)
 }
 const load=async(query='')=>{await p.goto(url+query,{waitUntil:'domcontentloaded'});await p.waitForSelector('#battle',{timeout:30000})}
 const record=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')))
 const resume=async(n,v)=>{
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await p.evaluate(({n,v})=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','completed')
   localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['battle:1','training:ready'],runs:{[n]:{at:1,data:{v,n,seed:21,events:[]}}}}))
   sessionStorage.setItem('relay.training.active:guest:',String(n))
  },{n,v})
  await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'})
 }
 const victory=async id=>{
  const scene=p.locator('#victory-fallen[data-general="'+id+'"]')
  await scene.waitFor()
  assert.ok(await scene.locator('image.rig-still[href^="data:image/webp"]').count())
  assert.equal(await p.locator('.ult-meter:visible').count(),0)
  const figure=await scene.boundingBox(),panel=await p.locator('.ws-banner').boundingBox()
  if(+H>=+W)assert.ok(figure.y+figure.height*.9<panel.y,'fallen general is clear of the banner')
  await shot('result')
 }
 const guided=async()=>{
  await step('move',unit(K),unit('N:mycel'))
  await tap(unit(K));await shot('move-picked')
  const move=await p.evaluate(()=>{
   const lesson=document.querySelector('#ferry-lesson')
   const cells=[...document.querySelectorAll('[data-hex].available')]
   const cue=lesson.querySelector('#lesson-task').getBoundingClientRect()
   return {
    count:cells.length,marks:lesson.querySelectorAll('.chalk-drawing .landings').length,
    trail:!!lesson.querySelector('.chalk-drawing .route'),
    clear:cells.every(el=>{
     const r=el.getBoundingClientRect()
     return cue.right<=r.left||cue.left>=r.right||cue.bottom<=r.top||cue.top>=r.bottom
    }),
    input:getComputedStyle(lesson.querySelector('.chalk-drawing')).pointerEvents
   }
  })
  assert.ok(move.count>0)
  assert.deepEqual(move,{count:move.count,marks:move.count,trail:true,clear:true,input:'none'})
  await tap(tile)
  await step('hit',unit(K),unit('N:mycel'))
  await tap('#lesson-pause');await tap('#exit-tutorial')
  await load();assert.match(await p.innerText('.route-stage'),/Resume training\s+First Battle/i)
  await tap('#battle');await step('hit')
  await tap(unit(K));await tap(unit('N:mycel'))
  await step('rest','#end-turn');await tap('#end-turn')
  await step('recruit',reserve('volt'));await tap(reserve('volt'));await shot('recruit-picked');await tap(tile)
  await step('lend');await shot('lend-cards');await tap(card('family_volt'));await shot('lend-picked');await tap(unit(K))
  await step('refill','#end-turn');await tap('#end-turn')
  await step('protocol','#general-command',unit(K));await tap('#general-command');await shot('protocol-picked')
  if(await p.getAttribute('#ferry-lesson','data-step')==='protocol')await tap(unit(K))
  await step('crossfire');await tap(card('cmd_strike'));await shot('crossfire-picked')
  await tap(unit(K))
  if(await p.getAttribute('#ferry-lesson','data-step')==='crossfire')await tap(unit('N:scrapper'))
  await step('trade','#cycle-side',card('family_ram'));await drag(card('family_ram'),'#cycle-side')
  await step('ultimate','#ult-own')
  assert.equal(await p.locator('#cycle-side:visible,#ferry-cycle .cycle,#ferry-cycle-edge .cycle').count(),0,'spent Cycle disappears')
  await shot('ultimate-meter');await tap('#ult-own')
  await step('ultimate','[data-ult-pick="S:zip"]','#ult-announce',unit(K));await tap('[data-ult-pick="S:zip"]');await shot('ultimate-picked');await tap('#ult-announce')
  await step('warn','#end-turn');await tap('#end-turn')
  await step('win',unit(K),unit('N:matriarch'))
  assert.equal(await p.locator('#ferry-cycle .cycle').count(),1,'Cycle returns next turn')
  // A viewer with its own title bar can scroll the page. The battle must not
  // slide away from its instructions, and the enemy general stays reachable.
  const at=()=>p.evaluate(()=>['#app','#ferry-lesson section'].map(s=>Math.round(document.querySelector(s).getBoundingClientRect().top)))
  const before=await at()
  await p.evaluate(()=>{const gap=document.createElement('div');gap.id='gap';gap.style.height='200vh';document.body.append(gap);for(const el of [document.documentElement,document.body])el.style.setProperty('overflow','visible','important');for(const el of [document.scrollingElement,document.body])el.scrollTop=74})
  await p.waitForTimeout(80);assert.deepEqual(await at(),before,'a scrolled page moves nothing')
  await p.evaluate(()=>{document.querySelector('#gap').remove();for(const el of [document.documentElement,document.body])el.style.removeProperty('overflow');scrollTo(0,0)})
  await fresh()
 }
 try{
  if(flow==='tactics'){
   await resume(3,3)
   await step('meet',unit('N:sleet'));await tap('#lesson-next')
   await p.waitForSelector('.painted-inspector');await shot('meet-card');await tap('.painted-inspector [data-close]')
   await step('sight',unit(V),unit('N:sleet'));await tap(unit(V));await shot('sight-picked');await tap(tile)
   await step('shoot');await tap(card('cmd_bolt'));await shot('shoot-picked');await tap(unit(V))
   if(await p.getAttribute('#ferry-lesson','data-step')==='shoot')await tap(unit('N:sleet'))
   await step('construct');await tap(card('build_relay_pylon'));await shot('construct-picked')
   if(!await p.locator(tile).count())await tap(unit(V))
   await tap(tile)
   await step('ready','#end-turn');await tap('#end-turn')
   await step('melt','#thaw-command',unit(R));await tap('#thaw-command')
   if(await p.getAttribute('#ferry-lesson','data-step')==='melt')await tap(unit(R))
   await step('victory',unit(R),unit('N:wintermere'));await fresh()
   await tap(unit(R))
   // Choose a hex beside Wintermere, the way the second hint describes.
   await p.locator('[data-hex="1,-3"].available,[data-hex="2,-3"].available').first().tap();await p.waitForTimeout(250)
   await tap(unit(R));await tap(unit('N:wintermere'))
   await tap(card('cmd_strike'));await tap(unit(R))
   if(!await p.locator('.win-scene').count())await tap(unit('N:wintermere'))
   await p.waitForSelector('#training-done');await victory('wintermere')
   assert.ok((await record()).seen.includes('battle:3'))
   await tap('#training-done');await p.waitForSelector('#battle')
   assert.deepEqual(errors,[]);console.log('PASS Battle Tactics');return
  }
  if(flow==='older'){
   await resume(2,2);await step('deploy');await tap(reserve('zip'));await tap(tile);await step('pass')
   await resume(3,2);await step('recruit')
   await resume(4,2);await p.waitForSelector('#ult-own')
   await resume(1,1);await step('objective');await tap('#lesson-next')
   await step('protect');await p.keyboard.press('Enter');await step('kiro')
   assert.deepEqual(errors,[]);console.log('PASS older checkpoints resume');return
  }
  // Saved halfway through the version 3 First Battle, before any order.
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await p.evaluate(()=>localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['path:start'],runs:{1:{at:1,data:{v:3,n:1,seed:21,events:[]}}}})))
  await load();await shot('home')
  assert.match(await p.innerText('.route-stage'),/Resume training\s+First Battle/i)
  await tap('#battle')
  await step('goal',unit('N:matriarch'),unit('S:mechanarch'));await tap('#lesson-next')
  await guided()
  if(flow==='miss'){
   await tap('#end-turn')
   await p.waitForSelector('#ferry-lesson',{state:'hidden'})
   await p.waitForFunction(()=>!document.querySelector('#end-turn').disabled,null,{timeout:40000})
   await shot('after');assert.deepEqual(errors,[]);console.log('PASS missed win carries on');return
  }
  // The hint names the plan without lighting any one answer until the last.
  await tap('#lesson-next');await shot('hint');assert.match(await p.innerText('#lesson-task'),/Move twice and Attack twice/)
  const reach=async()=>p.evaluate(()=>{
   const at=id=>{const b=document.querySelector('[id="unit-'+id+'"] .unit-hit').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]}
   const [x,y]=at('N:matriarch'),d=(a,b)=>Math.hypot(a-x,b-y)
   const best=[...document.querySelectorAll('[data-hex].available')].map(e=>{const b=e.getBoundingClientRect();return [d(b.x+b.width/2,b.y+b.height/2),e.dataset.hex]}).sort((a,b)=>a[0]-b[0])[0]
   return {near:d(...at('S:zip')),best:best?.[1]}
  })
  for(let i=0;i<2;i++){
   await tap(unit(K))
   let r=await reach()
   if(r.near<75)break
   if(!r.best){await tap(unit(K));r=await reach()}
   await tap('[data-hex="'+r.best+'"]');await p.waitForTimeout(250)
  }
  const inspected=async()=>{if(!await p.locator('.painted-inspector').count())return false;await tap('.painted-inspector [data-close]');return true}
  for(let i=0;i<2;i++){
   await tap(unit('N:matriarch'))
   // Reading a rival is what a tap does until someone is selected.
   if(await inspected()){await tap(unit(K));await tap(unit('N:matriarch'))}
   await p.waitForTimeout(250)
  }
  await shot('last-hit');await tap(card('cmd_strike'));await tap(unit(K))
  if(!await p.locator('.win-scene').count())await tap(unit('N:matriarch'))
  await p.waitForSelector('#next-training');await victory('matriarch')
  const seen=(await record()).seen
  assert.ok(seen.includes('battle:1')&&seen.includes('training:ready'))
  // Decks unlock immediately. The next opening battle is offered, never required.
  assert.match(await p.innerText('#next-training'),/Action Cards/)
  await p.fill('#guest-name','?')
  await tap('#next-training')
  assert.equal(await p.getAttribute('#guest-name','aria-invalid'),'true')
  await p.fill('#guest-name','Moss_19')
  await tap('#next-training')
  await p.waitForSelector('#tutor-pause');await p.waitForFunction(()=>!document.querySelector('#tutor').hidden)
  await tap('#tutor-pause');await tap('#exit-tutorial')
  await load()
  assert.equal(await p.innerText('#home-account-entry'),'Moss_19')
  assert.equal(await p.locator('.route-stage').count(),0)
  assert.equal(await p.locator('[data-home-tab=decks][data-unlocks]').count(),0)
  for(const id of ['campaign-trail','home-ranked','play-friend','quick-play']){
   assert.ok(await p.locator('#'+id).getAttribute('data-unlocks'),id+' should still be locked')
  }
  assert.ok(await p.locator('[data-home-tab=factions]').getAttribute('data-unlocks'))
  await tap('#battle')
  await p.waitForSelector('#end-turn:visible')
  assert.equal(await p.locator('.battle-picker').count(),0)
  // Recover a completed Practice game through the real asynchronous record
  // writer. The first Home render must update without another refresh.
  if(!existing&&['127.0.0.1','localhost'].includes(new URL(url).hostname)){
   const E=await import('../dist/engine.js')
   E.configure(require('../dist/content.json'))
   const deck=f=>E.C.assaultPresets.find(d=>d.recommended&&d.faction===f)
   const initial=E.createMatch({south:deck('robots'),north:deck('aliens'),seed:31,mapId:'atrium',
    objective:'assault',deploymentMode:'paid',mode:'solo',firstTeam:'S'})
   let state=initial
   for(let i=0;i<150&&state.phase!=='ended';i++)state=E.apply(state,{type:'end'})
   assert.equal(state.phase,'ended')
   await p.evaluate(save=>localStorage.setItem('relay.match.v7',save),JSON.stringify({version:1,initial,state,log:[]}))
   for(let i=0;i<2;i++){
    await load()
    await tap('#home-more')
    await p.waitForSelector('#campaign-trail:not([data-unlocks])')
    assert.ok(await p.locator('[data-home-tab=factions]').getAttribute('data-unlocks'))
   }
  }
  assert.deepEqual(errors,[]);console.log('PASS First Battle, unlock and regular play')
 }catch(e){
  console.error(await p.locator('body').innerText().then(x=>x.slice(-450)))
  if(process.env.RELAY_SHOT)await p.screenshot({path:process.env.RELAY_SHOT,scale:'css'})
  throw e
 }finally{await browser?.close()}
}
module.exports=train
if(require.main===module)train().catch(e=>{console.error(e.stack.slice(0,900));process.exitCode=1})
