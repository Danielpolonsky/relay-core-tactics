// Static, local board fixture. Touch targets stay still while card art rocks.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const path=require('node:path')
const out=process.env.RELAY_OUTPUT
async function run(browser,width,height,reduce){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width<700,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'})
 try{
  await ctx.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99})))
  const p=await ctx.newPage(),errors=[]
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>errors.push(e.message))
  const tap=async sel=>p.locator(sel).first().tap()
  const shot=async name=>{if(out)await p.screenshot({path:path.join(out,name+'-'+width+'.png')})}
  const whenIdle=()=>p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  await p.goto('http://127.0.0.1:4173/?board-test=1')
  await p.locator('[data-deploy-pick="S:patch"]').waitFor()
  await tap('#menu')
  await p.locator('.rp-resume').waitFor()
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.querySelector('.signal-board').getAnimations({subtree:true}).map(a=>a.finished))})
  await shot('pause')
  await tap('.rp-resume')
  await tap('#hand-view-toggle')
  const hand=p.locator('#hand .command-card')
  await hand.first().waitFor()
  const ids=()=>hand.evaluateAll(list=>list.map(el=>el.dataset.card))
  const initial=await ids()
  assert.ok(initial.length>1)
  const state=()=>hand.evaluateAll(list=>list.map(el=>{
   const face=el.querySelector('.ferry-card'),style=getComputedStyle(face)
   return {x:el.getBoundingClientRect().x,anim:style.animationName,transform:style.transform}
  }))
  const cdp=await ctx.newCDPSession(p)
  const target=p.locator('#cycle-side'),b=await target.boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
  try{
   const v=await target.evaluate(el=>{const s=getComputedStyle(el);return [s.backgroundColor,s.boxShadow,s.outlineStyle]})
   assert.deepEqual(v,['rgba(0, 0, 0, 0)','none','none'])
  }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  await p.waitForSelector('body.cycle-mode')
  await whenIdle()
  const first=await state()
  await p.waitForTimeout(141)
  const second=await state()
  console.log(width,reduce,first.map(s=>s.anim))
  assert.ok(first.every(x=>(x.anim==='f-cycle')===!reduce))
  assert.deepEqual(first.map(s=>s.x),second.map(s=>s.x))
  if(!reduce)assert.ok(first.every((s,i)=>s.transform!==second[i].transform))
  await shot('cycle')
  await tap('#cycle-side')
  await whenIdle()
  assert.deepEqual(await ids(),initial)
  assert.ok((await state()).every(s=>s.anim!=='f-cycle'))
  await tap('#cycle-side')
  await hand.first().tap()
  await p.waitForSelector('body.cycle-mode',{state:'detached'})
  await p.waitForFunction(old=>![...document.querySelectorAll('#hand [data-card]')].some(b=>b.dataset.card===old),initial[0])
  assert.equal((await ids()).length,initial.length)
  assert.ok((await state()).every(s=>s.anim!=='f-cycle'))
  assert.deepEqual(errors,[])
  console.log('PASS pause, tap feedback, cycle, cancel, replace',width,height)
 }finally{await ctx.close()}
}
;(async()=>{
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{for(const [w,h,r] of [[390,844,false],[375,667,true],[360,800,false],[430,932,false],[1280,800,true]])await run(b,w,h,r)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
