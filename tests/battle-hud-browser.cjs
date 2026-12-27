// The three battle reading aids on the real board: one forecast for the aimed
// target, quiet neighbours while a blow lands, and darker tiles on The Narrows.
// RELAY_TEST_LOCAL_ROUTE=1 runs it without a dev server. SHOTS=folder saves pictures.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/',dist=path.resolve(__dirname,'../dist')
async function main(){
 const E=await import('../dist/engine.js');E.configure(JSON.parse(fs.readFileSync(path.join(dist,'content.json'))))
 const deck=(f,ids)=>({...E.C.assaultPresets.find(d=>d.faction===f),characters:ids})
 const melee=(mapId,crowded)=>{
  const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId,firstTeam:'S',seed:57,difficulty:'easy',south:E.completeDeck(deck('robots',['patch','zip','ram','sentinel'])),north:E.completeDeck(deck('aliens',['vesper','leech','carapace','stalker']))})
  s.globalTurn=7;s.players.S.turnsStarted=4;s.players.N.turnsStarted=3;s.players.S.energy=5
  const put=(id,q,r,health,more={})=>Object.assign(s.units[id],{position:{q,r},health,deployments:1},more)
  put('S:ram',0,0,5,{shield:1});put('S:zip',1,mapId==='narrows'?1:0,2,{spores:2});put('S:sentinel',-1,1,3,{shield:1,spores:1})
  put('N:carapace',0,-1,6,{shield:1});put('N:vesper',1,-1,3);put('N:stalker',-1,mapId==='narrows'?-1:0,5);put('N:leech',2,-1,4)
  if(crowded){
   // Preserve the shield and spore markers. They change where badges settle.
   put('S:patch',0,-2,5)
   const layout={'S:zip':[0,1],'S:ram':[-2,1],'S:sentinel':[-1,0],
    'N:vesper':[-2,2],'N:leech':[-1,1],'N:carapace':[0,-1],'N:stalker':[2,-2]}
   s.units['S:ram'].shield=0
   for(const [id,[q,r]] of Object.entries(layout))s.units[id].position={q,r}
   E.invariants(s)
   return {version:1,state:s,initial:structuredClone(s),log:[]}
  }
  // A rival building beside Ram, built from a card the rival really owns.
  const card=Object.keys(s.cardInstances).find(k=>k.startsWith('N:')&&E.CA[s.cardInstances[k].definitionId]?.effect?.handler==='build')||Object.keys(s.cardInstances).find(k=>k.startsWith('N:'))
  s.cardInstances[card].definitionId='build_spore_organ'
  for(const pile of ['hand','drawPile','discardPile'])s.players.N[pile]=s.players.N[pile].filter(k=>k!==card)
  const id=E.CA.build_spore_organ.effect.buildingId;s.buildings={'N:b1':{id:'N:b1',characterId:id,kind:E.CH[id].kind,isBuilding:true,team:'N',position:{q:0,r:1},health:E.CH[id].maxHealth,shield:0,spores:0,mark:null,cardId:card,readyAtOwnerTurn:1}}
  E.invariants(s);return {version:1,state:s,initial:structuredClone(s),log:[]}
 }
 const browser=await playwright.chromium.launch(browserLaunchOptions()),errors=[],shots=process.env.SHOTS
 const open=async(map,{width=390,height=844,motion=true,touch=false,crowded=false}={})=>{
  const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:shots?2:1,hasTouch:touch,isMobile:touch,serviceWorkers:'block',reducedMotion:motion?'no-preference':'reduce'}),p=await c.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/Cannot|undefined|not a function/.test(m.text()))errors.push(m.text())})
  await p.goto(url+'icon.svg')
  await p.evaluate(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({threat:false,coach:9,sound:false,confirmActions:false,motion:true,contrast:false,tutorialComplete:true}));localStorage.setItem('relay.match.v7',JSON.stringify(save))},melee(map,crowded))
  await p.goto(url);await p.locator('#battle').waitFor();await p.evaluate(()=>document.querySelector('#battle').click())
  await p.locator('#ff-readings .ff-hp').first().waitFor();await p.waitForTimeout(1500);return p
 }
 const at=async(p,id)=>{const r=await p.locator('[id="unit-'+id+'"] .unit-hit').boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
 const plate=p=>p.evaluate(()=>{const all=[...document.querySelectorAll('#ff-forecast')];return {n:all.length,target:all[0]?.dataset.target||null,text:all[0]?.textContent||''}})
 const quiet=p=>p.evaluate(()=>[...document.querySelectorAll('#ff-readings>.cx-quiet')].map(h=>h.dataset.actor).sort())
 const marks=p=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('#ff-readings>[data-actor]')].map(h=>[h.dataset.actor,h.textContent])))
 const snap=async(p,name)=>{if(shots)await p.screenshot({path:path.join(shots,name+'.png')})}
 const jab=async p=>{await p.evaluate(()=>document.getElementById('unit-S:ram').dispatchEvent(new MouseEvent('click',{bubbles:true})));await p.waitForTimeout(150);await p.evaluate(()=>document.querySelector('[data-basic=jab]').click());await p.waitForTimeout(250)}
 try{
  for(const size of [{width:390,height:844},{width:320,height:568},{width:1280,height:800}]){
   const p=await open('atrium',size),tag=size.width;await jab(p)
   const before=await marks(p),signals=()=>p.evaluate(()=>[...document.querySelectorAll('[data-signal=coral]')].map(t=>t.dataset.wrap).sort().join(' ')),lit=await signals()
   assert.equal((await plate(p)).n,0,'choosing Attack alone forecasts nothing')
   for(const id of ['N:carapace','N:vesper','N:stalker']){
    await p.mouse.move(...await at(p,id));await p.waitForTimeout(80)
    const f=await plate(p);assert.equal(f.n,1);assert.equal(f.target,'unit-'+id);assert.deepEqual(await marks(p),before,'real marks stay');assert.equal(await signals(),lit,'legal highlights stay')
    await snap(p,'aim-'+id.slice(2)+'-'+tag)
   }
   const b=await p.locator('[id="building-N:b1"] .building-hit').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.waitForTimeout(80)
   assert.deepEqual([(await plate(p)).n,(await plate(p)).target],[1,'building-N:b1']);assert.deepEqual(await marks(p),before)
   assert.equal(await p.evaluate(()=>{const a=document.getElementById('ff-forecast').getBoundingClientRect(),b=document.getElementById('ferry-guide')?.getBoundingClientRect();return !!b?.width&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top}),false,'clear of an open tip');await snap(p,'aim-building-'+tag)
   await p.mouse.move(...await at(p,'N:leech'));assert.equal((await plate(p)).n,0,'out of reach')
   await p.mouse.move(...await at(p,'N:vesper'));assert.equal((await plate(p)).n,1);
   // An open guide tip takes the first Escape and leaves the order, and so its forecast, alone.
   await p.keyboard.press('Escape');if(await signals())await p.keyboard.press('Escape');assert.equal(await signals(),'');assert.equal((await plate(p)).n,0,'Escape')
   await p.mouse.move(2,2);await jab(p)
   await p.locator('[id="unit-N:vesper"]').focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await p.waitForTimeout(60)
   const focused=await p.evaluate(()=>document.activeElement.id);if(focused==='unit-N:vesper')assert.equal((await plate(p)).target,focused,'keyboard focus')
   await p.evaluate(()=>document.activeElement.blur());assert.equal((await plate(p)).n,0,'focus left')
   if(size.width===390){
    await p.evaluate(()=>document.querySelector('#board-zoom').click());await p.waitForTimeout(400);await jab(p) // enlarging drops the order, as before
    const spot=await at(p,'N:vesper');await p.mouse.move(...spot);await p.waitForTimeout(80);const inside=await p.evaluate(()=>{const g=document.getElementById('ff-forecast'),r=g?.getBoundingClientRect(),v=document.querySelector('.board-wrap').getBoundingClientRect();return r&&r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1})
    await snap(p,'zoom');assert.equal(inside,true,'enlarged: the plate is on screen');await p.keyboard.press('Escape');await p.waitForTimeout(300)
   }
   await p.context().close()
  }
  {
   const p=await open('atrium',{touch:true});await jab(p)
   const [x,y]=await at(p,'N:vesper'),cdp=await p.context().newCDPSession(p),send=(type,...points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
   await send('touchStart',[x,y]);await p.waitForTimeout(60);assert.equal((await plate(p)).target,'unit-N:vesper','a pressed finger');await snap(p,'touch')
   await send('touchCancel');await p.waitForTimeout(30);assert.equal((await plate(p)).n,0,'touch cancel')
   await send('touchStart',[x,y]);await p.waitForTimeout(40);await send('touchMove',[x+34,y-30]);await p.waitForTimeout(40);assert.equal((await plate(p)).n,0,'sliding away');await send('touchEnd');await p.waitForTimeout(200)
   assert.equal((await plate(p)).n,0);await p.context().close()
  }
  for(const motion of [true,false]){
   const p=await open('atrium',{motion});await jab(p);const spot=await at(p,'N:stalker')
   await p.evaluate(()=>{window.seen=[];(function look(){const n=document.querySelector('.cx-num'),q=[...document.querySelectorAll('#ff-readings>.cx-quiet')];if(n||q.length)seen.push({n:n?.textContent||'',q:q.map(h=>h.dataset.actor).sort().join(' '),o:q.length?Math.min(...q.map(h=>+getComputedStyle(h.querySelector('.ff-stamps')).opacity)):1});requestAnimationFrame(look)})()})
   await p.mouse.click(...spot);await p.waitForFunction(()=>seen.some(f=>f.n&&f.q&&f.o<.21),null,{timeout:8000});await snap(p,'hit-'+(motion?'motion':'still'))
   await p.waitForFunction(()=>!document.querySelector('.cx-num,.cx-quiet'),null,{timeout:8000})
   const seen=await p.evaluate(()=>window.seen),q=new Set(seen.filter(f=>f.q).map(f=>f.q))
   assert.deepEqual([...q],['building-N:b1 unit-N:carapace unit-N:leech unit-N:vesper unit-S:sentinel unit-S:zip'],'everyone but the pair and the generals')
   assert(Math.min(...seen.map(f=>f.o))>.19&&Math.min(...seen.map(f=>f.o))<.21,'20%');assert.deepEqual(await quiet(p),[]);assert.equal((await plate(p)).n,0,'the spent order took its forecast with it')
   await p.context().close()
  }
  {
   // Sentinel attacks Leech on a packed board. Check rendered bounds throughout
   // the readable part of the hit, including the real mobile tap path.
   for(const [width,height,motion] of [[390,668,false],[375,667,true]]){
    const p=await open('atrium',{width,height,motion,touch:true,crowded:true})
    await p.touchscreen.tap(...await at(p,'S:sentinel'))
    const jab=p.locator('[data-basic=jab]').first()
    if(await jab.getAttribute('aria-pressed')!=='true')await jab.tap()
    await p.evaluate(()=>{
     window.impact=[]
     function sample(){
      const n=document.querySelector('#effects .cx-num.damage')
      if(n&&Number(getComputedStyle(n).opacity)>=.5){
       const b=n.getBoundingClientRect()
       const badge=document.querySelector('#ff-readings [data-actor="unit-S:sentinel"] .ff-hp')
       const m=badge.getBoundingClientRect()
       const overlap=Math.min(b.right,m.right)>Math.max(b.left,m.left)&&Math.min(b.bottom,m.bottom)>Math.max(b.top,m.top)
       impact.push({text:n.textContent,overlap,visible:m.width>0&&m.height>0})
      }
      if(n||!impact.length)requestAnimationFrame(sample)
     }
     requestAnimationFrame(sample)
    })
    await p.touchscreen.tap(...await at(p,'N:leech'))
    await p.waitForFunction(()=>impact.length>0,null,{timeout:8000})
    await snap(p,'packed-'+width)
    await p.waitForFunction(()=>!document.querySelector('.cx-num,.cx-quiet'),null,{timeout:8000})
    const frames=await p.evaluate(()=>impact)
    assert(frames.every(f=>f.text==='−2'&&f.visible&&!f.overlap),'damage must clear Sentinel’s health badge at '+width)
    await p.context().close()
   }
  }
  {
   // The 180 ms tile transition may start late during a busy render. Force
   // style resolution, then wait for the actual fill transitions to finish.
   const settleTiles=page=>page.locator('[data-signal=aqua] .ff-cell,.origin .ff-cell').evaluateAll(async cells=>{
    for(const cell of cells)getComputedStyle(cell).fill
    await Promise.all(cells.flatMap(cell=>cell.getAnimations()).filter(a=>['fill','fill-opacity'].includes(a.transitionProperty)).map(a=>a.finished))
   })
   const p=await open('narrows');await p.evaluate(()=>document.getElementById('unit-S:zip').dispatchEvent(new MouseEvent('click',{bubbles:true})));await settleTiles(p)
   const fill=sel=>p.evaluate(sel=>{const e=document.querySelector(sel+' .ff-cell');if(!e)return null;const c=getComputedStyle(e);return c.fill+' '+c.fillOpacity},sel)
   assert.equal(await fill('[data-signal=aqua]'),'rgb(95, 156, 147) 0.46');assert.equal(await fill('.origin'),'rgb(255, 255, 255) 0.8');await snap(p,'narrows');await p.context().close()
   const q=await open('atrium');await q.evaluate(()=>document.getElementById('unit-S:zip').dispatchEvent(new MouseEvent('click',{bubbles:true})));await settleTiles(q)
   assert.equal(await q.evaluate(()=>getComputedStyle(document.querySelector('[data-signal=aqua] .ff-cell')).fill),'rgb(241, 255, 248)');await q.context().close()
  }
  assert.deepEqual(errors,[]);console.log('battle hud: all passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
