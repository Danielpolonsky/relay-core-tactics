// Run against an isolated local server. Real reports must never go to production.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
assert.ok(['127.0.0.1','localhost'].includes(new URL(url).hostname))
;(async()=>{
 const b=await playwright.chromium.launch(browserLaunchOptions())
 try{
  for(const [width,height] of [[390,844],[320,568],[1024,768]]){
   const c=await b.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce',serviceWorkers:'block'})
   const p=await c.newPage(),errors=[],requests=[]
   p.setDefaultTimeout(45000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{if(r.url().endsWith('/api/bug-reports'))requests.push(r.postDataJSON())})
   const shot=async name=>{if(process.env.RELAY_SHOTS)await p.screenshot({path:process.env.RELAY_SHOTS+'/'+name+width+'.png'})}
   const button=p.locator('#bug-report'),input=p.locator('#bug-comment'),send=p.locator('#bug-form [type=submit]')
   async function clear(name){
    await button.waitFor()
    await p.waitForTimeout(300)
    const collisions=await p.evaluate(()=>{
     const b=document.querySelector('#bug-report'),r=b.getBoundingClientRect()
     if(r.top<0||r.right>innerWidth||r.height<30||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b)return ['not tappable']
     return [...document.querySelectorAll('#app:not(main),#lesson-task,button,a,summary,input,[role=button],.modal h1,.modal h2,.modal .close-modal')].filter(el=>{
      if(el===b||el.closest('#bug-form,[hidden],[inert]')||getComputedStyle(el).visibility==='hidden')return false
      const q=el.getBoundingClientRect()
      return q.width&&q.height&&q.left<r.right&&q.right>r.left&&q.top<r.bottom&&q.bottom>r.top
     }).map(el=>el.id||el.className||el.tagName)
    })
    await shot(name)
    console.log(width,name,'overlap',collisions)
    assert.deepEqual(collisions,[])
   }
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.waitForSelector('#battle')
   await clear('home')
   await button.tap()
   const home=await p.locator('#bug-screen').textContent()
   assert.match(home,/Home/)
   await input.fill('draft only')
   await p.keyboard.press('Escape')
   await p.waitForSelector('#bug-form',{state:'hidden'})
   await p.tap('#battle')
   await p.waitForSelector('#ferry-lesson[data-step=goal]')
   await clear('goal')
   // A premature selection must not carry over to the first instruction.
   await p.locator('[id="unit-S:zip"] .unit-hit').tap()
   await p.tap('#lesson-next')
   await p.waitForSelector('#ferry-lesson[data-step=move]')
   assert.match(await p.innerText('#lesson-task'),/Tap Kiro/)
   await p.tap('#hand [data-design=family_volt]')
   await p.locator('[id="unit-S:zip"] .unit-hit').tap()
   await p.waitForSelector('[data-hex].available')
   assert.match(await p.innerText('#lesson-task'),/lit hex/)
   await clear('move')
   const save=()=>p.evaluate(()=>[document.querySelector('#ferry-lesson').dataset.step,[...document.querySelectorAll('[data-hex].available')].map(e=>e.dataset.hex),localStorage.getItem('relay.match.v7')])
   const before=await save()
   await button.tap()
   const screen=await p.locator('#bug-screen').textContent()
   console.log(width,home,screen)
   assert.match(screen,/Tutorial 1 \/ move/)
   assert.equal(await input.inputValue(),'')
   const note='  Bug on tap 🐞\nKiro stays selected.  '
   await input.fill(note)
   assert.ok(await send.isVisible()&&await p.locator('#bug-title').isVisible())
   await shot('form')
   await p.tap('#bug-close')
   assert.deepEqual(await save(),before)
   await button.tap()
   assert.equal(await input.inputValue(),note)
   await p.route('**/api/bug-reports',r=>r.abort(),{times:1})
   await send.tap()
   await p.getByText(/confirm delivery/).waitFor()
   assert.equal(await input.inputValue(),note)
   await send.tap()
   await p.getByText(/Report sent/).waitFor()
   assert.equal(requests.length,2)
   assert.deepEqual(requests[0],requests[1])
   assert.equal(requests[1].comment,note)
   assert.equal(screen,requests[1].screen+' · '+requests[1].version)
   await p.tap('#bug-close')
   assert.deepEqual(await save(),before)
   await p.locator('[data-hex].available').first().tap()
   await p.waitForSelector('#ferry-lesson[data-step=hit]')
   await clear('hit')
   await p.tap('#lesson-pause')
   await p.waitForSelector('#modal-root .modal')
   await clear('pause')
   assert.deepEqual(errors,[])
   await c.close()
  }
 }finally{await b.close()}
})()
