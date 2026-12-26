// Start a guest match through the picker for every field. Run against the
// local static build with RELAY_TEST_LOCAL_ROUTE=1, or use a local server.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const maps=[
 ['atrium',0,'hull'], ['depot',2,'cat'], ['crosscut',3,'mill'],
 ['causeway',4,'aurora'], ['narrows',1,'bell']
]
const sizes=[{width:375,height:667},{width:393,height:852}]

async function main(){
 const config=process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions()
 const browser=await playwright.chromium.launch(config)
 try{
  const errors=[]
  const c=await browser.newContext({viewport:sizes[0],serviceWorkers:'block',reducedMotion:'no-preference'})
  const p=await c.newPage()
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   localStorage.setItem('relay.first-visit-tutorial.v1','1')
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion:true,coach:99,music:false,sound:false}))
  })
  const click=q=>p.locator(q).first().click()
  const readings=()=>p.locator('#ff-readings .ff-hp').evaluateAll(nodes=>{
   const boxes=nodes.map(n=>n.getBoundingClientRect())
   return [boxes.length,boxes.every(b=>b.height>=19.9),boxes.every((b,i)=>boxes.slice(i+1).every(d=>
    Math.min(b.right,d.right)<=Math.max(b.x,d.x)||Math.min(b.bottom,d.bottom)<=Math.max(b.y,d.y)))]
  })
  for(const [i,[id,field,prop]] of maps.entries()){
   if(i)await p.evaluate(()=>localStorage.removeItem('relay.match.v7'))
   await p.emulateMedia({reducedMotion:'no-preference'})
   await p.setViewportSize(sizes[i%2])
   await p.goto(url)
   await click('#quick-play')
   await click('[data-seg="map-select"] [data-val="'+id+'"]')
   await click('#start-match')
   await p.locator('[data-deploy-pick]').first().waitFor()
   await p.locator('#battle-entry').waitFor({state:'hidden'})
   const metrics=await p.evaluate(async()=>{
    const E=await import('./engine.js')
    const saved=JSON.parse(localStorage.getItem('relay.match.v7')).state
    return [saved.mapId,Number(document.querySelector('#board').dataset.field),
     document.querySelectorAll('#tiles [data-hex]').length,
     document.querySelectorAll('#tiles .blocked').length===E.C.maps.find(m=>m.id===saved.mapId).blocked.length]
   })
   assert.deepEqual(metrics,[id,field,51,true])
   const motion=()=>p.evaluate(prop=>['.ff-idle .ff-joint','.ff-'+prop].map(sel=>
    [...document.querySelectorAll('#board '+sel)].some(n=>n.getAnimations().length>0)),prop)
   assert.deepEqual(await motion(),[true,true],id+' missing active character or location motion')
   await p.emulateMedia({reducedMotion:'reduce'})
   assert.deepEqual(await motion(),[false,false],id+' still animating under reduced motion')
  }
  // Adjacent ranks and files, with opposing units directly in front of
  // each other. The health overlay must remain legible even on short phones.
  await p.goto(url+'content.json')
  await p.evaluate(async()=>{
   const E=await import('./engine.js')
   E.configure(await fetch('./content.json').then(r=>r.json()))
   const initial=E.createMatch({mode:'solo',objective:'assault',mapId:'atrium'})
   const spots=[[-1,-1],[0,-1],[1,-1],[-1,0],[0,0],[1,0],[-1,1],[0,1]]
   const units=Object.values(initial.units).filter(u=>!u.isGeneral)
   units.sort((x,y)=>x.team.localeCompare(y.team)).forEach((u,i)=>{
    const [q,r]=spots[i]
    u.position={q,r}
   })
   localStorage.setItem('relay.match.v7',JSON.stringify({version:1,initial,state:initial,log:[]}))
  })
  await p.goto(url)
  await p.locator('#battle').waitFor()
  await click(await p.locator('#resume').isVisible()?'#resume':'#battle')
  if(await p.locator('#resume-match').isVisible())await click('#resume-match')
  await p.locator('#ff-readings .ff-hp').nth(9).waitFor()
  for(const size of sizes){
   await p.setViewportSize(size)
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
   assert.deepEqual(await readings(),[10,true,true],'Overlapping or unreadable health at '+size.width)
  }
  assert.deepEqual(errors,[])
  console.log('Field tour OK: five guest matches, map selection, blockers, character and scenery motion, reduced motion, crowded health overlay.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
