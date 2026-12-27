const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const offline=process.argv.includes('--offline')
const url=offline?require('node:url').pathToFileURL(path.resolve(__dirname,'../release/RELAY.html')).href:'http://127.0.0.1:4173'
const out=process.env.RELAY_AUTH_QA_OUT||artifacts
fs.mkdirSync(out,{recursive:true})

function frozenBoard(E,assaultFixture){
 const initial=assaultFixture({mapId:'causeway',seed:4100,seats:['robots','frost'],firstTeam:'S'})
 const target='S:zip',general='N:wintermere'
 let state=initial
 const play=command=>{state=E.apply(state,command);E.invariants(state)}
 const end=()=>play({type:'end'})
 const deploy=(unitId,q)=>play({type:'deploy',unitId,hex:{q,r:3}})
 const step=path=>play({type:'basic',action:'step',actorId:target,path:path.map(([q,r])=>({q,r}))})
 const cold=()=>play({type:'general',actorId:general,targetId:target})
 deploy(target,-2);end();end()
 step([[-1,2],[0,1],[1,0]]);deploy('S:patch',-3);end();end()
 step([[2,-1],[2,-2],[2,-3]]);deploy('S:ram',-1);end();end()
 deploy('S:sentinel',0);end();cold();end();end();cold();end()
 assert.equal(state.activeTeam,'S')
 assert(E.units(state).every(u=>u.team!=='S'||u.position))
 assert(E.frozen(state,state.units[target]))
 return {initial,state,target}
}

async function main(){
 const E=await import('../dist/engine.js')
 const {assaultFixture}=await import('../tools/assault-fixture.mjs')
 const fixture=frozenBoard(E,assaultFixture)
 const browser=offline?null:await playwright.chromium.launch(browserLaunchOptions()),errors=[]
 try{
  for(const [width,height,synthetic] of [[390,759],[320,568],[375,667],[360,800],[390,844],[430,932],[390,759,true],[320,568,true]]){
   const {initial,state}=structuredClone(fixture)
   const target=synthetic?'S:patch':fixture.target
   // Keep the older simultaneous Chill and Spore regression as a separate fixture.
   if(synthetic){
    Object.assign(state.units[target],{chill:1,spores:1})
    E.invariants(state)
   }
   const options={viewport:{width,height},isMobile:true,hasTouch:true,offline,serviceWorkers:'block'}
   // Use a fresh disposable on-disk profile for each file URL reload check.
   const ctx=offline?await playwright.chromium.launchPersistentContext('',{...browserLaunchOptions(),...options}):await browser.newContext(options)
   try{
    const p=ctx.pages()[0]||await ctx.newPage()
    p.on('pageerror',e=>errors.push(e.message))
    const tap=sel=>p.locator(sel).tap()
    const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
    await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.tap())
    if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected network request')})
    const resume=async()=>{
     await tap('#battle')
     if(await p.locator('#resume-match').isVisible())await tap('#resume-match')
    }
    await p.goto(url)
    await tap('#first-tutorial-skip')
    await p.locator('#battle').waitFor()
    // Seed once from the loaded origin, leaving every reload uninstrumented.
    await p.evaluate(({state,initial})=>{
     localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,tutorialComplete:true}))
     localStorage.setItem('relay.match.v7',JSON.stringify({version:1,state,initial,log:[]}))
    },{state,initial})
    const loadSave=async want=>{
     await p.reload()
     assert.deepEqual(await saved(),want,'Saved state missing after reload at '+width+' x '+height)
     await resume()
    }
    await loadSave(state)
    await p.locator('#battle-entry').waitFor({state:'hidden'})
    if(!(await p.locator('#return-status').isVisible()))await tap('#hand-view-toggle')
    await p.locator('.deploy-back-actions').waitFor()
    const name=(offline?'offline-':'')+width+'x'+height+(synthetic?'-spore':'')
    await p.screenshot({path:path.join(out,'empty-reserves-'+name+'.png')})
    await tap('.deploy-back-actions')
    assert(await p.locator('#hand').isVisible())
    const thaw=p.locator('#thaw-command')
    await thaw.waitFor()
    await p.screenshot({path:path.join(out,'thaw-ready-'+name+'.png')})
    const r=await thaw.boundingBox()
    assert(r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1)
    const overlaps=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y
    for(const sel of ['#art-north','#battle-seat-north','#battle-seat-south','#rival-chip .side-chip','#cycle-side']){
     const el=p.locator(sel)
     if(await el.isVisible())assert(!overlaps(r,await el.boundingBox()),'Thaw overlaps '+sel)
    }
    const tiles=await p.locator('#tiles [data-hex]').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON()))
    assert.equal(tiles.length,51)
    const app=await p.locator('#app').boundingBox()
    const clearTarget=async selector=>{
     const el=p.locator(selector),box=await el.boundingBox()
     assert(box&&box.x>=app.x&&box.x+box.width<=app.x+app.width,selector+' missing or clipped')
     assert(!tiles.some(t=>overlaps(box,t)),selector+' overlaps board tile')
     assert(await el.evaluate(e=>{
      const r=e.getBoundingClientRect()
      return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     }),selector+' center intercepted')
    }
    for(const selector of ['#thaw-command','#cycle-side','#rival-chip .side-chip','#threat-toggle','#ferry-reserves','#general-command'])await clearTarget(selector)
    for(const sel of ['#cycle-side','#thaw-command']){
     const hit=await p.locator(sel).boundingBox()
     assert(hit.width>=44&&hit.height>=44,sel+' should retain a phone-sized target')
    }
    await tap('[data-card="'+state.players.S.hand[0]+'"]')
    await p.locator('#cycle-selected').waitFor()
    await clearTarget('#cycle-selected')
    await clearTarget('#cancel')
    await tap('#cancel')
    await tap('#cycle-side')
    assert.equal(await p.locator('#cycle-side').getAttribute('aria-pressed'),'true')
    await tap('#cycle-side')
    assert.equal(await p.locator('#cycle-side').getAttribute('aria-pressed'),'false')
    assert.equal((await saved()).history.length,state.history.length)
    await tap('#thaw-command')
    await tap('[id="unit-'+target+'"] .unit-hit')
    // Choosing the recipient commits Thaw immediately in the current controls.
    await p.waitForFunction(n=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history.length>n,state.history.length)
    const after=await saved()
    assert.equal(after.history.length,state.history.length+1)
    assert.deepEqual(after.history.at(-1),{type:'thaw',targetId:target})
    assert.equal(after.players.S.energy,state.players.S.energy-1)
    assert.equal(after.units[target].chill,0)
    if(synthetic)assert.equal(after.units[target].spores,1)
    assert(!E.frozen(after,after.units[target]))
    assert(E.warmed(after,after.units[target]))
    await loadSave(after)
    await p.locator('[id="unit-'+target+'"]').waitFor()
    assert.deepEqual(await saved(),after)
    console.log('PASS',name,'empty reserves, 51 hexes, Thaw and Warm restored on reload')
   }finally{await ctx.close()}
  }
 }finally{await browser?.close()}
 assert.deepEqual(errors,[])
}
main().catch(e=>{console.error(e);process.exitCode=1})
