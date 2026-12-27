// The living crew on the real board, in software WebGL, with no server.
// They stand where the engine says, strike when the blow is shown, and give the
// board back to the drawn figures whenever they cannot perform.
// node tests/ferry-crew-browser.mjs [living] [advance] [layout] [fallback] [offline]
import assert from 'node:assert/strict'
import {launch,report} from './ferry-crew-game.mjs'
import {build} from './ferry-crew-scenes.mjs'
// "offline" opens release/RELAY.html from disk, so rebuild that file first.
const parts=process.argv.slice(2),wants=p=>!parts.length||parts.includes(p)
const look=()=>({glass:!!document.getElementById('crew-stage'),marks:document.getElementById('ff-readings')?.closest('#board')?'board':'glass',drawn:[...document.querySelectorAll('#tokens>.unit')].filter(u=>getComputedStyle(u.querySelector('.unit-art')).display!=='none').length,units:document.querySelectorAll('#tokens>.unit').length,live:document.querySelectorAll('.crew-live').length,held:document.querySelectorAll('.cx-held').length,health:[...document.querySelectorAll('#ff-readings [data-actor]')].map(n=>n.dataset.actor.replace('unit-','')+'='+n.querySelector('.ff-hp .ff-number:not(.ff-shield)').textContent).sort().join()})
const truth=page=>page.evaluate(()=>Object.values(QA.state.units).filter(u=>u.position).map(u=>u.id+'='+u.health).sort().join())
const alive=async(g,label)=>{await g.page.waitForFunction(()=>{const u=document.querySelectorAll('#tokens>.unit');return u.length&&[...u].every(n=>n.classList.contains('crew-live'))&&[...QACREW.actors.values()].every(a=>a.puppet&&!a.hidden&&a.puppet.playing!=='spawn'||a.puppet&&!a.hidden&&!a.puppet.clip)},null,{timeout:15000}).catch(()=>{throw Error(label+': the crew did not come up')});const s=await g.page.evaluate(look);assert.equal(s.drawn,0,label+': nobody is drawn twice');assert.equal(s.live,s.units);assert.equal(s.marks,'glass')}
const drawn=async(g,label)=>{const s=await g.page.evaluate(look);assert.equal(s.live,0,label);assert.equal(s.glass,false,label+': the glass is gone');assert.equal(s.drawn,s.units,label+': everyone is drawn');assert.equal(s.marks,'board',label);assert.equal(s.health,await truth(g.page),label+': marks tell the truth')}
// Play the staged order and wait for the board to go quiet.
const settle=(g,label)=>g.page.waitForFunction(()=>!document.querySelector('#cx-ink>*,.cx-held,.cx-num')&&![...QACREW.actors.values()].some(a=>a.hidden||a.wait||a.slide||a.puppet?.move||a.puppet?.clip&&!['fidget','ready'].includes(a.puppet.playing))&&!QACREW.leaving.length,null,{timeout:20000}).catch(async()=>{throw Error(label+' never settled: '+JSON.stringify((await report(g.page)).playing))})
const placed=async(g,label)=>{const wrong=await g.page.evaluate(()=>Object.values(QA.state.units).filter(u=>u.position).filter(u=>{const a=QACREW.actors.get(u.id),q=QA.xy(u.position);return !a||Math.hypot(a.puppet.pos[0]-q.x,a.puppet.pos[1]-q.y-9)>2}).map(u=>u.id));assert.deepEqual(wrong,[],label+': everyone stands on their own hex');const s=await g.page.evaluate(look);assert.equal(s.health,await truth(g.page),label+': marks tell the truth');assert.equal(s.held,0)}
if(wants('living')){
 const g=await launch({scale:.5,speed:1})
 try{
  await g.open(build('heavy'));await alive(g,'opening')
  for(const name of ['heavy','shoot','ko','shove','swap','dash','freeze','deploy','royal']){
   console.log('living: checking',name);await g.show(build(name));await alive(g,name);await g.page.evaluate(()=>QA.step());await settle(g,name);await placed(g,name)
   if(name==='freeze')assert.ok(await g.page.evaluate(()=>[...QACREW.actors.values()].some(a=>a.cold&&a.puppet.look.ice>.6)),'the frozen look like ice')
  }
  // The wall clock runs out while someone is under water: they still come up.
  for(const cut of [false,true]){
   console.log('living: checking interruption',cut?'cut':'stall')
   await g.show(build('swap'));await alive(g,'swap')
   await g.page.evaluate(async cut=>{QA.step();const under=()=>[...QACREW.actors.values()].some(a=>a.puppet.playing==='plunge'&&a.puppet.clip);const deadline=performance.now()+12000;while(!under()){
    if(performance.now()>deadline)throw Error('Missed plunge before interruption')
    await new Promise(requestAnimationFrame)
   }
   if(cut)QA.crew.calm(false);else{const t=performance.now();while(performance.now()-t<2600);}},cut)
   await settle(g,cut?'cut short':'stalled');await placed(g,cut?'cut short':'stalled')
  }
  assert.deepEqual(g.errors,[]);console.log('living: nine orders, a stall and a cut all end on the right hexes')
 }finally{await g.browser.close()}
}
if(wants('advance')){
 // Rook takes the hex of whoever falls: the blow comes first, then the walk.
 const g=await launch({scale:.5,speed:1.5})
 try{
  await g.open(build({us:[['rook',0,0]],them:[['nib',-1,0,{health:1}]],basic:'jab'}));await alive(g,'advance')
  const seen=await g.page.evaluate(async()=>{
   const a=QACREW.actors.get('S:rook'),home=a.puppet.pos.slice(),far=()=>Math.hypot(a.puppet.pos[0]-home[0],a.puppet.pos[1]-home[1]),end=performance.now()+9000;let struck=null
   // Read at the instant the rival falls: on a busy machine one frame can hold the blow and the first steps.
   const foe=QACREW.actors.get('N:nib');let fell=foe.fell;Object.defineProperty(foe,'fell',{get:()=>fell,set(v){if(v&&struck==null)struck=far();fell=v}})
   QA.step();while(performance.now()<end){if(struck!=null&&far()>20)return {struck,moved:far()};await new Promise(requestAnimationFrame)}
   return {struck,moved:far()}
  })
  assert.ok(seen.struck!=null&&seen.struck<3,'the blow lands before the walk: '+JSON.stringify(seen));assert.ok(seen.moved>20,'then the hex is taken')
  await settle(g,'advance');await placed(g,'advance');assert.deepEqual(g.errors,[]);console.log('advance: strikes first, then takes the hex')
 }finally{await g.browser.close()}
}
if(wants('layout')){
 // Nothing on the glass takes a tap, and it stays over the board at any size.
 const g=await launch({scale:.5}),shots=process.env.RELAY_CAPTURE
 try{
  await g.open(build('repair'));await alive(g,'layout')
  const check=label=>g.page.evaluate(async()=>{
   for(let i=0;i<45;i++)await new Promise(requestAnimationFrame)
   const bad=[],m=document.getElementById('board').getScreenCTM(),glass=document.querySelector('#crew-stage canvas').getBoundingClientRect(),board=document.getElementById('board').getBoundingClientRect(),top=document.getElementById('board-top').getScreenCTM()
   for(const k of ['x','y','width','height'])if(Math.abs(glass[k]-board[k])>1)bad.push('glass '+k+' '+glass[k]+' for '+board[k])
   for(const k of 'adef')if(Math.abs(m[k]-top[k])>(k==='a'||k==='d'?.003:1))bad.push('marks '+k+' '+top[k]+' for '+m[k])
   const wrap=document.querySelector('.board-wrap').getBoundingClientRect()
   for(const el of document.querySelectorAll('#tiles [data-hex]')){
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;if(x<Math.max(0,wrap.left)||y<Math.max(0,wrap.top)||x>Math.min(innerWidth,wrap.right)||y>Math.min(innerHeight,wrap.bottom))continue
    const hit=document.elementFromPoint(x,y);if(hit?.closest('#crew-stage'))bad.push('the glass took '+el.dataset.hex)
   }
   for(const [id,a] of QACREW.actors){const r=document.getElementById('unit-'+id).querySelector('.unit-hit').getBoundingClientRect(),x=m.a*a.puppet.pos[0]+m.e,y=m.d*(a.puppet.pos[1]-9)+m.f;if(Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2)>3)bad.push('off its hex '+id)}
   return bad
  }).then(bad=>assert.deepEqual(bad,[],label))
  for(const [width,height] of [[390,844],[320,568],[844,390],[768,1024],[1366,900]]){await g.page.setViewportSize({width,height});await check(width+'x'+height);if(shots)await g.page.screenshot({path:`${shots}/layout-${width}.png`})}
  await g.page.setViewportSize({width:390,height:844});await g.page.evaluate(()=>document.querySelector('#board-zoom').click());await check('zoomed')
  await g.page.evaluate(()=>document.querySelector('.board-wrap').scrollBy(120,150));await check('panned');if(shots)await g.page.screenshot({path:shots+'/zoom.png'})
  await g.page.evaluate(()=>document.querySelector('#board-zoom').click());await check('back from zoom')
  assert.deepEqual(g.errors,[]);console.log('layout: five sizes, zoom and pan keep every figure over its own hex')
 }finally{await g.browser.close()}
}
if(wants('fallback')){
 for(const [label,options] of [['no WebGL 2',{webgl:false}],['reduced motion',{motion:false}]]){
  const g=await launch({scale:.5,speed:2,...options})
  try{await g.open(build('ko'));await g.page.waitForTimeout(500);await drawn(g,label);await g.page.evaluate(()=>QA.step());await g.page.waitForFunction(()=>!document.querySelector('.cx-held,#cx-ink>*'),null,{timeout:12000});await g.page.waitForTimeout(1200);await drawn(g,label+' after a knockout');assert.deepEqual(g.errors.filter(e=>!/WebGL 2 is not available/.test(e)),[],label);console.log(label+': drawn figures play the whole order')}
  finally{await g.browser.close()}
 }
 const g=await launch({scale:.5,speed:2})
 try{
  await g.open(build('heavy'));await alive(g,'heavy')
  await g.page.evaluate(async()=>{window.ext=document.querySelectorAll('#crew-stage canvas')[1].getContext('webgl2').getExtension('WEBGL_lose_context');QA.step();await new Promise(r=>setTimeout(r,350));ext.loseContext();await new Promise(r=>setTimeout(r,1800))})
  await drawn(g,'context lost during a blow')
  await g.page.evaluate(async()=>{ext.restoreContext();await new Promise(r=>setTimeout(r,300));QA.back(0)});await alive(g,'context restored')
  await g.page.evaluate(()=>document.body.classList.add('reduced-motion'));await g.page.waitForTimeout(300);await drawn(g,'motion switched off')
  await g.page.evaluate(()=>{document.body.classList.remove('reduced-motion');QA.back(0)});await alive(g,'motion switched on');await placed(g,'motion switched on')
  assert.deepEqual(g.errors,[]);console.log('lost and restored graphics, and the motion setting, swap figures both ways')
 }finally{await g.browser.close()}
}
if(wants('offline')){
 const {chromium}=await import('playwright').catch(async()=>(await import('node:module')).createRequire(import.meta.url)('playwright')),{pathToFileURL}=await import('node:url')
 const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:.5,offline:true}),p=await context.newPage(),errors=[],outside=[]
 try{
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&!/GPU stall|GL Driver/.test(m.text()))errors.push(m.text())});p.on('request',r=>{if(!/^(file|blob|data):/.test(r.url()))outside.push(r.url())});p.setDefaultTimeout(45000)
  const match=build('ko'),save={version:1,state:match.initial,initial:match.initial,log:[]},url=pathToFileURL(new URL('../release/RELAY.html',import.meta.url).pathname).href
  await p.addInitScript(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({coach:9,sound:false,confirmActions:false,motion:true,tutorialComplete:true}));localStorage.setItem('relay.match.v7',JSON.stringify(save))},save)
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('#battle').waitFor();await p.evaluate(()=>document.querySelector('#battle').click());await p.locator('#resume-match').click()
  await p.waitForFunction(()=>{const u=[...document.querySelectorAll('#tokens>.unit')];return u.length===4&&u.every(n=>n.classList.contains('crew-live'))})
  await p.waitForTimeout(2500);if(process.env.RELAY_CAPTURE)await p.screenshot({path:process.env.RELAY_CAPTURE+'/offline.png'})
  // Paint really reached the glass: neither the atlas nor the drawn sheets were refused.
  const inked=await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>{const c=document.querySelectorAll('#crew-stage canvas')[1],t=document.createElement('canvas');t.width=c.width;t.height=c.height;const x=t.getContext('2d');x.drawImage(c,0,0);done(x.getImageData(0,0,t.width,t.height).data.filter((v,i)=>i%4===3&&v>200).length)})))
  assert.ok(inked>400,'the crew are painted: '+inked);assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);console.log('offline: the single file brings the crew to life from disk,',inked,'pixels')
 }finally{await browser.close()}
}
