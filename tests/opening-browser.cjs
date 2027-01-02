// The three opening battles, with real touches on the real page.
// node tests/opening-browser.cjs <hint|words|taps|build|free|locks|locks2|pause|lost|skip|hold|still|unlock> [width] [height]
// Each part takes well under a minute, so they can run side by side.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/',key='relay.school.1:guest:'
const [,,part='hint',W=390,H=844]=process.argv
const K='S:zip',unit=id=>'[id="unit-'+id+'"] .unit-hit',hex=at=>'#tiles [data-hex="'+at+'"]',reserve='[data-deploy-pick="S:zip"]'
const learned=(...battles)=>['path:start','training:ready',...battles.map(n=>'battle:'+n)]
// A player's own orders for battle one, up to the turn that can win it.
const opening=[{type:'deploy',unitId:K,hex:{q:1,r:3}},{type:'end'},{type:'end'}]

;(async()=>{
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const errors=[]
 try{
  const ctx=await browser.newContext({viewport:{width:+W,height:+H},isMobile:true,hasTouch:true,serviceWorkers:'block',deviceScaleFactor:1,reducedMotion:part==='still'?'reduce':'no-preference'})
  const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p)
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  // Count every input event the page sees, and whether a person could have made it.
  await p.addInitScript(()=>{
   window.inputs=[];window.said=[];window.bare=[];window.over=[]
   // The glove must never be on screen before its instruction has been up for a moment.
   let since=0,last='';setInterval(()=>{const b=document.querySelector('.tutor-bubble'),h=document.querySelector('.tutor-hand');if(!b)return
    const t=b.style.display==='block'&&+b.style.opacity>.5&&!document.querySelector('#tutor').hidden&&b.innerText.trim();if(t!==last){last=t;since=performance.now()}
    if(+h.style.opacity>.05&&h.checkVisibility()&&(!t||performance.now()-since<400))window.bare.push(t||'(no words)')
    // Pointing at a single thing, the glove keeps off the words that explain it.
    if(t&&+b.style.opacity>.95&&+h.style.opacity>.15&&!document.querySelector('.tutor-trail path')){const r=h.getBoundingClientRect(),w=b.lastElementChild.firstElementChild.getBoundingClientRect()
     if(Math.min(r.right,w.right)-Math.max(r.left,w.left)>12&&Math.min(r.bottom,w.bottom)-Math.max(r.top,w.top)>12)window.over.push(t)}},40)
   new MutationObserver(()=>{const b=document.querySelector('.tutor-bubble'),t=b?.style.display==='block'&&b.innerText.trim();if(t&&!window.said.includes(t))window.said.push(t)}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['style']})
   for(const type of ['pointerdown','pointermove','pointerup','mousedown','touchstart','click','keydown','dragstart'])
    addEventListener(type,e=>window.inputs.push([type,e.isTrusted]),{capture:true,passive:true})
  })
  const sleep=ms=>p.waitForTimeout(ms)
  const record=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),key)
  const saved=async n=>(await record()).runs?.[n]?.data
  const count=async n=>(await saved(n))?.events.length??0
  const at=q=>p.evaluate(q=>{const r=document.querySelector(q)?.getBoundingClientRect();return r&&[r.x+r.width/2,r.y+r.height/2]},q)
  const touch=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]})
  const tap=async q=>{const c=typeof q==='string'?await at(q):q;assert.ok(c,'nothing at '+q);await Promise.all([touch('touchStart',c),touch('touchEnd')]);await sleep(150)}
  const drag=async(a,b)=>{
   a=await at(a);b=await at(b);const far=Math.hypot(b[0]-a[0],b[1]-a[1]),move=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
   await Promise.all([touch('touchStart',a),touch('touchMove',move(16/far))])
   for(let i=1;i<=5;i++)await touch('touchMove',move(i/5))
   await touch('touchEnd');await sleep(200)
  }
  const seed=(n,events,seen=learned())=>p.addInitScript(({key,n,events,seen})=>{
   if(sessionStorage.seeded)return;sessionStorage.seeded='yes'
   localStorage.setItem('relay.first-visit-tutorial.v1','completed')
   localStorage.setItem(key,JSON.stringify({seen,runs:events?{[n]:{at:Date.now(),data:{v:4,n,seed:21,events}}}:{}}))
  },{key,n,events,seen})
  const playing=()=>p.waitForFunction(()=>!document.querySelector('#tutor')?.hidden&&!document.querySelector('#end-turn').disabled&&!document.querySelector('.entry-stage,.battle-entry'))
  // A player who has already graduated chooses to resume. A first-timer continues from Home.
  const resumed=async()=>{
   const again=p.locator('#modal-root button',{hasText:'Resume battle'}),home=p.locator('#battle')
   await again.or(home).first().waitFor();await sleep(300)
   if(await again.count())await again.click();else await home.click()
  }
  const enter=async resume=>{
   await p.goto(url+(resume?'?entry=tutorial':''),{waitUntil:'domcontentloaded'})
   if(resume)await resumed();else await p.click('#battle')
   await playing()
  }
  const more=()=>p.evaluate(()=>{for(const d of document.querySelectorAll('#modal-root details'))d.open=true})
  const glove=()=>p.evaluate(()=>+(document.querySelector('.tutor-hand').style.opacity||0))
  const pointing=()=>p.waitForFunction(()=>+document.querySelector('.tutor-hand').style.opacity>.9)
  const until=(f,a)=>p.waitForFunction(f,a,{timeout:30000})
  const ordered=(n,more)=>until(([k,n,more])=>(JSON.parse(localStorage.getItem(k)).runs?.[n]?.data?.events.length??0)>=more,[key,n,more])
  // Everything a wrongly acting guide could have touched.
  const world=()=>p.evaluate(k=>JSON.stringify({
   record:JSON.parse(localStorage.getItem(k)||'{}').runs,energy:document.querySelector('#energy')?.textContent,
   units:[...document.querySelectorAll('#tokens .unit')].map(u=>[u.id,u.getAttribute('transform')]),
   crew:document.querySelector('.crew-row')?.textContent,cards:[...document.querySelectorAll('#hand [data-card]')].map(c=>c.dataset.card),
   selected:document.querySelectorAll('.selected,[data-hex].available').length,turn:document.querySelector('#turn-number,.turn-number')?.textContent
  }),key)

  if(part==='hint'){
   await enter()
   await until(()=>/Welcome to\s+Relay!/.test(window.said[0]))
   await pointing()
   const before=await world();await p.evaluate(()=>window.inputs.length=0)
   // Watch two whole demonstrations. Nothing in the battle may notice.
   const path=[];for(let i=0;i<14;i++){await sleep(500);path.push(await p.evaluate(()=>document.querySelector('.tutor-hand').style.transform))}
   assert.ok(new Set(path).size>5,'the glove moves')
   assert.equal(await world(),before,'watching the glove changes nothing')
   assert.deepEqual(await p.evaluate(()=>window.inputs),[],'the glove sends no input at all')
   assert.equal(await count(1),0)
   // The picture lets every touch through to the thing it points at.
   await pointing()
   const through=await p.evaluate(()=>[...document.querySelectorAll('#tutor .tutor-hand,#tutor .tutor-trail,#tutor .tutor-wick,#tutor .tutor-bubble')].map(el=>{
    if(getComputedStyle(el).display==='none')return getComputedStyle(el).pointerEvents==='none'
    const r=el.getBoundingClientRect(),hits=document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2);return getComputedStyle(el).pointerEvents==='none'&&!hits.some(x=>x.closest('#tutor'))}))
   assert.deepEqual(through,[true,true,true,true])
   assert.equal(await p.evaluate(()=>{const r=document.querySelector('[data-deploy-pick="S:zip"] .crew-face').getBoundingClientRect();return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('[data-deploy-pick="S:zip"]')}),true,'Kiro can be reached under the glove')
   // Lit by colour on the real tile and portrait. Nothing is ringed.
   const lit=await p.evaluate(()=>({tile:document.querySelectorAll('#tiles .tutor-tile').length,face:document.querySelectorAll('.crew-face.tutor-lit').length,
    ring:[...document.querySelectorAll('.tutor-lit,.tutor-wash')].filter(e=>{const s=getComputedStyle(e);return s.outlineStyle!=='none'&&s.outlineWidth!=='0px'||s.stroke&&s.stroke!=='none'&&e.matches('.tutor-wash')}).length}))
   assert.deepEqual(lit,{tile:10,face:1,ring:0})
   // A real finger always wins: the glove leaves at once and waits for a pause.
   await touch('touchStart',[195,300]);await until(()=>+document.querySelector('.tutor-hand').style.opacity===0)
   await sleep(900);assert.equal(await glove(),0,'still away while the finger is down')
   await touch('touchEnd');await p.keyboard.press('Escape');await sleep(200)
   if(await p.locator('#modal-root .modal').count())await p.keyboard.press('Escape')
   await pointing()
   assert.equal(await count(1),0)
   // The player's own drag is what counts, and it costs Kiro's two energy.
   const lamp=await p.evaluate(()=>document.querySelector('#tiles .tutor-tile').closest('[data-wrap]').dataset.wrap)
   await drag(reserve,hex(lamp));await ordered(1,1)
   assert.match(await p.innerText('#energy'),/0\s*\/\s*2/)
   await until(()=>window.said.some(t=>/out of energy!\s+Press End Turn/.test(t)))
   await until(()=>document.querySelector('#ferry-dock .tutor-sign'))
   // Picking Kiro up with nothing left to spend does not hide the way forward.
   await tap(unit(K));await until(()=>document.querySelector('#ferry-dock .tutor-sign'));await pointing()
   await tap('#end-turn');await ordered(1,2)
  }

  const words=()=>p.evaluate(()=>{const b=document.querySelector('.tutor-bubble');return b?.style.display==='block'&&+b.style.opacity>.5?b.innerText.replace(/\s+/g,' ').trim():''})
  const told=async want=>{await until(src=>new RegExp(src).test((document.querySelector('.tutor-bubble')?.innerText||'').replace(/\s+/g,' ')),want.source);await pointing();spoken=await words();assert.match(spoken,want)
   // Neither Wick nor his words stand on what he is talking about.
   const over=await p.evaluate(()=>{const b=document.querySelector('.tutor-bubble').getBoundingClientRect(),i=document.querySelector('.tutor-bubble>div'),inner=i.firstElementChild.getBoundingClientRect(),room=i.getBoundingClientRect()
    const hit=[...document.querySelectorAll('.tutor-lit,.tutor-sign')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&Math.min(r.right,b.right)-Math.max(r.left,b.left)>2&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>2})
    return {hit:hit.length,fits:inner.height<=room.height+1&&inner.width<=room.width+1&&b.left>=0&&b.right<=innerWidth}})
   assert.deepEqual(over,{hit:0,fits:true},String(want))}
  // The finished instruction itself must go. On a slow machine the next line may already be up, so do not wait for a blank moment.
  let spoken=''
  const cleared=()=>until(old=>{const b=document.querySelector('.tutor-bubble');return b.style.display==='none'||+b.style.opacity<.1||b.innerText.replace(/\s+/g,' ').trim()!==old},spoken)

  if(part==='words'){
   // Battle one by dragging. Each order is explained, shown, and then the words go.
   await enter();await until(()=>/Welcome/.test(window.said[0]))
   await told(/^Deploy Kiro to a highlighted tile to start your attack\.$/)
   // Touching something else does not take the instruction away.
   await tap([195,300]);await sleep(500);assert.match(await words(),/^Deploy Kiro/)
   await pointing();await drag(reserve,hex('1,3'));await ordered(1,1);await cleared()
   await told(/out of energy! Press End Turn/);await tap('#end-turn');await ordered(1,2);await cleared()
   await playing();await told(/^Defeat Matriarch to win! Move Kiro closer/)
   const way=await p.evaluate(()=>document.querySelector('#tiles .tutor-tile').closest('[data-wrap]').dataset.wrap)
   await drag(unit(K),hex(way));await ordered(1,4);await cleared();await told(/End Turn so your crew can act again/)
  }

  if(part==='taps'){
   // Battle two by tapping. Each step of the order says what to tap next.
   await seed(2,null,learned(1));await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'});await playing()
   await until(()=>!document.querySelector('#tutor-cover'));await told(/Play Crossfire on Mycel/)
   const card=name=>p.evaluate(name=>'#hand [data-card="'+[...document.querySelectorAll('#hand [data-card]')].find(c=>c.textContent.includes(name)).dataset.card+'"]',name)
   await tap(await card('Crossfire'));await told(/Tap Kiro\.$/);await tap(unit(K));await told(/tap Mycel as the target/)
   await tap(unit('N:mycel'));await ordered(2,1);await cleared();await told(/^Only Volt can use Capacitor\. Play it on Kiro/)
  }

  if(part==='build'){
   // Battle three at the moment to build. The words name Volt, so Volt stays in view.
   const events=[{"type":"general","actorId":"S:mechanarch","targetId":"S:ram"},{"type":"basic","action":"jab","actorId":"S:ram","targetId":"N:scrapper"},{"type":"cycle","cardId":"S:c3"},{"type":"basic","action":"step","actorId":"S:ram","path":[{"q":1,"r":-1}]},{"type":"basic","action":"step","actorId":"S:volt","path":[{"q":0,"r":0}]},{"type":"end"},{"type":"basic","action":"jab","actorId":"N:scrapper","targetId":"S:ram"},{"type":"basic","action":"step","actorId":"N:pip","path":[{"q":-1,"r":0}]},{"type":"basic","action":"jab","actorId":"N:pip","targetId":"S:volt"},{"type":"deploy","unitId":"N:sentinel","hex":{"q":-1,"r":-3}},{"type":"end"}]
   await seed(3,events,learned(1,2));await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'});await resumed();await playing()
   const volt=()=>p.evaluate(()=>{const u=document.querySelector('[id="unit-S:volt"] .unit-hit').getBoundingClientRect(),b=document.querySelector('.tutor-bubble').getBoundingClientRect()
    return Math.min(u.right,b.right)-Math.max(u.left,b.left)>2&&Math.min(u.bottom,b.bottom)-Math.max(u.top-20,b.top)>2})
   await told(/^Build a Relay Pylon beside Volt/);assert.equal(await volt(),false,'Volt can be seen')
   const card=await p.evaluate(()=>'#hand [data-card="'+[...document.querySelectorAll('#hand [data-card]')].find(c=>c.textContent.includes('Relay Pylon')).dataset.card+'"]')
   await tap(card);await told(/Tap Volt\.$/);await sleep(3500);await tap(unit('S:volt'));await told(/tap the bright tile/);assert.equal(await volt(),false);await sleep(3500)
   await tap(hex('-1,1'));await ordered(3,events.length+1);await cleared()
  }

  if(part==='free'){
   await enter();await pointing()
   const shown=await p.evaluate(()=>document.querySelector('#tiles .tutor-tile').closest('[data-wrap]').dataset.wrap)
   // Pick Kiro up by tapping, then miss. Nothing is spent and the guide carries on.
   await tap(reserve);await until(()=>document.querySelectorAll('[data-hex].available').length>1)
   const wrong=await p.evaluate(()=>[...document.querySelectorAll('#tiles [data-hex]:not(.available)')].map(e=>e.dataset.hex).find(h=>h.split(',')[1]==='-1'))
   await tap(hex(wrong));assert.equal(await count(1),0,'a wrong tile does nothing')
   if(!await p.locator('[data-hex].available').count())await tap(reserve)
   const other=await p.evaluate(shown=>[...document.querySelectorAll('[data-hex].available')].map(e=>e.dataset.hex).find(h=>h!==shown),shown)
   await tap(hex(other));await ordered(1,1)
   const [q,r]=other.split(',').map(Number)
   assert.deepEqual((await saved(1)).events[0].hex,{q,r},'any free tile is a good answer')
   await tap('#end-turn');await ordered(1,3);await playing()
   // Kiro walks, and the glove works out its next tile from where he really is.
   await pointing()
   const first=await p.evaluate(()=>document.querySelector('#tiles .tutor-tile').closest('[data-wrap]').dataset.wrap)
   await tap(unit(K));await until(()=>document.querySelectorAll('[data-hex].available').length>1)
   const side=await p.evaluate(first=>[...document.querySelectorAll('[data-hex].available')].map(e=>e.dataset.hex).find(h=>h!==first),first)
   await tap(hex(side));await ordered(1,4)
   await until(()=>document.querySelector('#tiles .tutor-tile,#ferry-dock .tutor-sign'))
   assert.equal((await saved(1)).events[3].action,'step')
  }

  if(part==='locks'||part==='locks2'){
   for(const n of [part==='locks'?1:2]){
    if(n===1)await enter();else{await seed(2,null,learned(1));await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'});await playing();await until(()=>!document.querySelector('#tutor-cover'))}
    await sleep(500);const before=await world()
    const tools='#general-command,#cycle-side,#ferry-cycle .cycle,#ferry-cycle-edge .cycle,#threat-toggle,#thaw-command,#undo,#battle-evo-open,#ferry-construct,#ult-own,#ferry-reserves'
    const visible=await p.evaluate(q=>[...document.querySelectorAll(q)].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().width).map(e=>e.id||String(e.className.baseVal??e.className)),tools)
    assert.deepEqual(visible,[],'battle '+n+' shows no later tool')
    // Not just hidden. Their own handlers refuse too.
    await p.evaluate(q=>{for(const e of document.querySelectorAll(q))e.click?.()},tools)
    await sleep(200);assert.equal(await p.locator('#modal-root .modal').count(),0);assert.equal(await world(),before,'a hidden tool does nothing')
    if(n===1){
     const box=await p.evaluate(()=>{const h=document.querySelector('#hand').getBoundingClientRect(),c=document.querySelector('#tutor-cover').getBoundingClientRect();return {covered:c.left<=h.left&&c.right>=Math.min(innerWidth,h.right)&&c.top<=h.top&&c.bottom>=Math.min(innerHeight,h.bottom),inert:document.querySelector('#hand').inert,text:document.querySelector('#tutor-cover').innerText}})
     assert.ok(box.covered&&box.inert);assert.match(box.text,/Action cards\s+unlock next battle/i)
     const cards=await p.evaluate(()=>[...document.querySelectorAll('#hand [data-card]')].map(c=>{const r=c.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}))
     assert.ok(cards.length)
     for(const c of cards)await tap(c)
     await touch('touchStart',cards[0]);await sleep(750);await touch('touchEnd')
     assert.equal(await p.locator('#modal-root .modal').count(),0,'a covered card cannot be read or played')
     await p.evaluate(()=>{for(const c of document.querySelectorAll('#hand [data-card]'))c.click()})
     for(let i=0;i<16;i++){await p.keyboard.press('Tab');assert.equal(await p.evaluate(()=>!!document.activeElement?.closest('#hand,#tutor')&&document.activeElement.id!=='tutor-pause'),false)}
     assert.equal(await world(),before,'nothing behind the sailcloth answers')
    }else{
     assert.equal(await p.evaluate(()=>document.querySelector('#hand').inert),false)
     assert.equal((await p.evaluate(()=>document.body.innerText)).match(/next battle/i),null,'later tools are not advertised')
    }
   }
  }

  if(part==='pause'){
   await seed(1,opening);await enter(true)
   const units=await p.evaluate(()=>[...document.querySelectorAll('#tokens .unit')].map(u=>u.id).sort())
   assert.ok(units.includes('unit-'+K));assert.equal(await count(1),3)
   await tap('#tutor-pause');await p.waitForSelector('#exit-tutorial')
   assert.equal(await p.locator('#tutor:visible').count(),0,'the guide waits behind a sheet')
   await p.click('#return-tutorial');await playing();assert.equal(await count(1),3)
   await tap('#tutor-pause');await p.click('#exit-tutorial');await p.waitForSelector('#battle')
   assert.equal(await p.locator('#tutor:visible,#tutor-cover').count(),0,'Home has no trace of the lesson')
   assert.equal(await p.evaluate(()=>/tutor-/.test(document.body.className)||document.querySelector('#hand').inert),false)
   assert.equal(await count(1),3,'the place is saved')
   await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'})
   await p.locator('#modal-root button',{hasText:'Resume battle'}).click();await playing()
   assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#tokens .unit')].map(u=>u.id).sort()),units)
   await tap('#tutor-pause');await p.click('#restart-tutorial');await p.click('#keep-attempt');await playing();assert.equal(await count(1),3)
   await tap('#tutor-pause');await p.click('#restart-tutorial');await p.click('#replace-attempt');await playing()
   assert.equal(await count(1),0);assert.equal(await p.locator('[id="unit-'+K+'"]').count(),0)
   await pointing()
  }

  if(part==='lost'){
   // Concede, retry, and leave after a loss. None of it grants a win.
   await seed(1,opening,['path:start']);await enter(true)
   await tap('#tutor-pause');await more();await p.click('#training-concede');await p.locator('#modal-root button',{hasText:/^Concede/}).first().click()
   await p.waitForSelector('#retry-training');assert.match(await p.innerText('#modal-root'),/Defeat/)
   assert.ok(!(await record()).seen.includes('battle:1'));assert.equal(await p.locator('#next-training').count(),0)
   await p.click('#retry-training');await playing()
   assert.equal(await count(1),0);await pointing();await drag(reserve,hex('1,3'));await ordered(1,1)
  }

  if(part==='skip'){
   await seed(2,null,learned(1))
   const art=[];p.on('request',r=>/ferry\/tutor\/.*webp/.test(r.url())&&art.push(r.url()))
   await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForSelector('#battle:visible');await sleep(600)
   assert.deepEqual(art,[],'Home does not fetch the lesson art')
   await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'});await playing()
   await until(()=>!document.querySelector('#tutor-cover'))
   await tap('#tutor-pause');await more();await p.click('#skip-training')
   const sure=p.locator('#skip-training');if(await sure.count())await sure.click()
   await p.waitForSelector('#battle:visible');const seen=(await record()).seen
   assert.ok(seen.includes('battle:1')&&!seen.includes('battle:2'),'skipping never claims a win')
   assert.equal(await p.locator('[data-home-tab=decks][data-unlocks]').count(),0,'Decks stay open')
   await p.click('#battle');await p.waitForSelector('#end-turn:visible')
   assert.equal(await p.evaluate(()=>/tutor-/.test(document.body.className)),false)
   assert.equal(await p.locator('#tutor:visible,#tutor-cover').count(),0,'a regular battle has no guide')
   assert.equal(await p.evaluate(()=>document.querySelector('#hand').inert),false)
   assert.ok(await p.locator('#general-command,#ferry-reserves').count(),'and every tool')
  }

  if(part==='hold'){
   // Holding a card reads it. It is never played, and the guide waits behind the sheet.
   await seed(2,null,learned(1));await p.goto(url+'?entry=tutorial',{waitUntil:'domcontentloaded'});await playing()
   await until(()=>!document.querySelector('#tutor-cover'))
   const c=await at('#hand [data-card]');await touch('touchStart',c)
   await p.waitForSelector('#modal-root .modal');await touch('touchEnd');await sleep(400)
   assert.ok(await p.locator('#modal-root .modal').count(),'letting go keeps it open')
   assert.equal(await p.locator('#tutor:visible').count(),0);assert.equal(await count(2),0)
   await p.keyboard.press('Escape');await playing();await pointing();assert.equal(await count(2),0)
  }

  if(part==='still'){
   // Even with the cache disabled and a slow background, the cue settles once.
   const paper=[]
   await p.route('**/ferry/tutor/bubble*.webp',async route=>{
    paper.push(route.request().url().split('/').pop())
    await sleep(650);await route.fallback()
   })
   await enter();await pointing();const pose=()=>p.evaluate(()=>document.querySelector('.tutor-hand').style.transform)
   assert.deepEqual(paper.sort(),['bubble-wide.webp','bubble.webp'])
   assert.equal(await p.locator('.tutor-bubble>img:visible').count(),1)
   assert.ok(await p.locator('.tutor-bubble>img:visible').evaluate(i=>i.naturalWidth>0&&i.src.endsWith('/bubble-wide.webp')))
   const a=await pose();await sleep(1200);assert.equal(await pose(),a);assert.ok(await p.locator('.tutor-trail path').count())
   assert.equal(await p.evaluate(()=>getComputedStyle(document.querySelector('.tutor-tile')).animationName),'none')
   assert.match(await p.innerText('.tutor-bubble'),/Deploy Kiro to a\s+highlighted tile/)
   assert.equal(await count(1),0)
  }

  if(part==='unlock'){
   // Winning battle one names the guest, opens Decks and leads straight on.
   const E=await import('../dist/engine.js'),O=await import('../dist/onboarding.js');E.configure(require('../dist/content.json'))
   let {s}=O.createBattle(1,21);const events=[];const act=e=>{s=E.apply(s,e);events.push(e)},foe=()=>s.units['N:matriarch'].position
   act({type:'deploy',unitId:K,hex:{q:1,r:3}});act({type:'end'})
   for(let i=0;i<40&&E.dist(s.units[K].position,foe())>1;i++){
    if(s.activeTeam==='N'){act(O.rivalOrder(s,1));continue}
    const step=E.legalActions(s).filter(a=>a.action==='step'&&a.actorId===K).sort((a,b)=>E.dist(a.path.at(-1),foe())-E.dist(b.path.at(-1),foe()))[0]
    act(step||{type:'end'})
   }
   while(s.activeTeam==='N'||!s.players.S.energy)act(s.activeTeam==='N'?O.rivalOrder(s,1):{type:'end'})
   await seed(1,events,['path:start']);await enter(true)
   await drag(unit(K),unit('N:matriarch'))
   await p.waitForSelector('#next-training');assert.match(await p.innerText('#next-training'),/Action Cards/)
   const seen=(await record()).seen;assert.ok(seen.includes('battle:1')&&seen.includes('training:ready'))
   await p.fill('#guest-name','?');await p.click('#next-training')
   assert.equal(await p.getAttribute('#guest-name','aria-invalid'),'true','a name is still asked for, and checked')
   await p.fill('#guest-name','Moss_19');await p.click('#next-training')
   await playing();await p.waitForSelector('#tutor-cover.opening',{state:'attached'})
   await until(()=>!document.querySelector('#tutor-cover'))
   assert.equal(await p.evaluate(()=>document.querySelector('#hand').inert),false)
   // A refresh stays in the battle. Home is one pause away.
   await p.reload({waitUntil:'domcontentloaded'});await playing()
   await tap('#tutor-pause');await p.click('#exit-tutorial');await p.waitForSelector('#battle')
   assert.equal(await p.innerText('#home-account-entry'),'Moss_19')
   assert.equal(await p.locator('[data-home-tab=decks][data-unlocks]').count(),0)
   for(const id of ['campaign-trail','home-ranked','play-friend','quick-play'])assert.ok(await p.locator('#'+id).getAttribute('data-unlocks'),id+' still opens later')
  }
  assert.deepEqual(await p.evaluate(()=>window.bare||[]),[],'the glove never appears without its words')
  assert.deepEqual([...new Set(await p.evaluate(()=>window.over||[]))],[],'the glove never covers its words')
  assert.deepEqual(errors,[]);console.log('PASS',part,W+'x'+H)
 }catch(e){
  if(process.env.RELAY_SHOT)await browser.contexts()[0]?.pages()[0]?.screenshot({path:process.env.RELAY_SHOT})
  throw e
 }finally{await browser.close()}
})().catch(e=>{console.error('FAIL',part,e.stack.slice(0,900));process.exitCode=1})
