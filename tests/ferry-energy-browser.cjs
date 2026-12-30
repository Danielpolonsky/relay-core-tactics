// RELAY_TEST_LOCAL_ROUTE=1 node tests/ferry-energy-browser.cjs
// RELAY_FACTIONS=aliens,squirrels runs a part of it.
// Isolated touch matches use the real app, renderer, save format and rival AI.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const capture=process.env.RELAY_HUD_CAPTURE

async function main(){
 const E=await import('../dist/engine.js')
 E.configure(JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/content.json'))))
 const deck=f=>E.completeDeck(E.C.assaultPresets.find(p=>p.faction===f))
 function fixture(faction,opening){
  const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:'atrium',
   south:deck(faction),north:deck(faction==='squirrels'?'robots':'squirrels'),firstTeam:'S',seed:11,difficulty:'easy'})
  if(!opening){s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6}
  const put=(team,i,q,r)=>{
   const id=s.players[team].characterIds[i]
   Object.assign(s.units[team+':'+id],{position:{q,r},deployments:1,health:E.CH[id].maxHealth})
  }
  put('S',0,0,1);put('S',1,-1,2);put('N',0,1,0);put('N',1,0,2)
  E.invariants(s)
  return {version:1,state:s,initial:structuredClone(s),log:[]}
 }
 if(capture)fs.mkdirSync(capture,{recursive:true})
 const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 const errors=[]
 try{
  for(const faction of (process.env.RELAY_FACTIONS||'frost,robots,aliens,squirrels').split(','))for(const opening of [false,true]){
   const save=fixture(faction,opening)
   const key=faction+(opening?'-opening':'-late')
   const full=E.energyAllowance(save.state,'S')
   let amount=full
   const viewport=opening?{width:320,height:568}:{width:390,height:844}
   const confirmActions=opening||faction==='frost'
   const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,serviceWorkers:'block',
    reducedMotion:opening?'reduce':'no-preference'})
   const p=await context.newPage()
   p.setDefaultTimeout(60000)
   p.on('pageerror',e=>errors.push(key+' '+e.message))
   await p.goto(url+'icon.svg')
   await p.evaluate(({save,confirmActions})=>{
    localStorage.setItem('relay.settings.v1',JSON.stringify({threat:false,coach:9,sound:false,confirmActions,motion:true,contrast:false,tutorialComplete:true}))
    localStorage.setItem('relay.match.v7',JSON.stringify(save))
   },{save,confirmActions})
   await p.goto(url)
   await p.locator('#battle').tap()
   if(await p.locator('#resume-match').isVisible())await p.locator('#resume-match').tap()
   try{
    await p.locator('#ff-readings .ff-hp').first().waitFor()
    assert.equal(await p.locator('#app').evaluate(n=>getComputedStyle(n).contentVisibility),'visible',key+' should leave the suspended home board')
   }catch(e){
    if(capture)await p.screenshot({path:path.join(capture,'hud-'+key+'-startup.png')})
    console.error(key,errors,await p.evaluate(()=>['html','body','#app','#board','#ferry-dock','.modal'].map(q=>{
     const el=document.querySelector(q)
     if(!el)return null
     const cs=getComputedStyle(el)
     return [q,el.className,cs.contentVisibility,cs.visibility,cs.display,cs.opacity,cs.width,cs.height]
    })))
    throw e
   }
   if(opening)await p.addStyleTag({content:'@layer ferryLayout{html body.ferry-ui #app #ferry-dock .f-lamp {filter:none!important}}'})
   await p.evaluate(()=>{
    // Observe all intermediate renders, including bot thinking and all bot actions.
    window.meterHistory=[]
    const update=()=>{
     const s=JSON.parse(localStorage.getItem('relay.match.v7')).state
     const lamps=Array.from(document.querySelectorAll('#ferry-dock .f-lamp'))
     window.meterHistory.push({turn:s.globalTurn,team:s.activeTeam,saved:s.players.S.energy,
      count:document.querySelector('.f-energy-count')?.textContent,
      lamps:lamps.length,wicks:lamps.filter(n=>n.querySelector('[fill="#fff8ba"]')).length})
    }
    new MutationObserver(update).observe(document.querySelector('#ferry-dock'),{childList:true})
    update()
   })
   const tap=async s=>{
    const l=p.locator(s).first()
    if(!s.startsWith('[data-hex'))return l.tap()
    await l.waitFor()
    const r=await l.boundingBox()
    await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
   }
   const check=async(label,expected=amount)=>{
    const state=await p.evaluate(()=>{
     const count=document.querySelector('.f-energy-count')
     const lamps=Array.from(document.querySelectorAll('#ferry-dock .f-lamp'))
     const visible=n=>{
      const r=n.getBoundingClientRect(),style=getComputedStyle(n)
      return style.visibility==='visible'&&style.opacity==='1'&&r.top>=0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&r.width>0&&r.height>0
     }
     const box=count.getBoundingClientRect()
     const overlap=Array.from(document.querySelectorAll('#ff-readings .ff-hp')).some(node=>{
      const r=node.getBoundingClientRect()
      return box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top
     })
     const match=JSON.parse(localStorage.getItem('relay.match.v7')).state
     return {match,count:count.textContent,accessible:document.querySelector('#energy').getAttribute('aria-label'),
      // The translucent halo may bleed into the margin. The glass itself must fit.
      visible:visible(count)&&lamps.length===(document.body.matches('.f-slip,.f-confirm')?6:0)&&lamps.every(n=>visible(n.querySelector('path'))),overlap,
      on:lamps.filter(n=>n.matches('.burning,.marked')).length,
      wicks:lamps.filter(n=>n.querySelector('[fill="#fff8ba"]')&&visible(n.querySelector('[fill="#fff8ba"]'))).length,
      dim:lamps.filter(n=>n.matches('.spent')).length,sealed:lamps.filter(n=>n.matches('.sealed')).length,
      wrong:lamps.filter(n=>n.matches('.spent,.sealed')&&n.querySelector('[fill="#fff8ba"],[fill="#ffd3800b"]')).length,
      strip:document.body.matches('.f-slip,.f-confirm'),
      perpetual:document.querySelector('#ferry-dock').getAnimations({subtree:true}).some(a=>a.effect.getTiming().iterations===Infinity)}
    })
    // Lanterns come out beside an order. At rest the number stands alone.
    const {match,strip,...readout}=state
    const budget=E.energyAllowance(match,'S'),energy=match.players.S.energy
    const id=key+' '+label
    assert.equal(energy,expected,id+' saved')
    assert.ok(readout.accessible.includes(energy+' energy left of '+budget),id+' accessible count')
    assert.deepEqual(readout,{count:energy+'/'+budget,accessible:readout.accessible,visible:true,overlap:false,
     on:strip?energy:0,wicks:strip?energy:0,dim:strip?budget-energy:0,sealed:strip?6-budget:0,wrong:0,perpetual:false},id)
    if(capture&&faction==='frost')await p.screenshot({path:path.join(capture,'hud-'+key+'-'+label+'.png')})
    console.log(id,readout.count)
   }
   const finish=async(name,cost)=>{
    assert.equal(await p.locator('#confirm').isVisible(),false,name+' applies directly even with legacy preferences')
    amount-=cost
    await check(name)
    await p.waitForFunction(()=>!document.querySelector('#cx-ink *,#cx-water *,.cx-held,.cx-num'))
   }
   const move=async()=>{
    await tap('[data-hex="0,1"]')
    assert.equal(await p.locator('[data-basic=step]').isEnabled(),true)
    await tap('[data-signal=aqua] [data-hex].available')
    await finish('move',1)
   }
   await check('start')
   const basics=async() => p.locator('[data-basic=step],[data-basic=jab]').evaluateAll(els=>els.map(e=>e.disabled))
   assert.deepEqual(await basics(),[true,true],key+' select first')
   assert.doesNotMatch(await p.locator('#ferry-dock').textContent(),/Move|Attack/)
   await tap('[data-hex="-1,2"]')
   await tap('[data-hex="0,1"]')
   assert.deepEqual(await basics(),[false,false],key+' switch active crew')
   await tap('[data-hex="0,1"]')
   assert.deepEqual(await basics(),[true,true],key+' deselection')
   await tap('[data-hex="0,1"]')
   await check('target')
   await tap('[data-hex="1,0"]');await finish('jab',1)
   assert.deepEqual(await basics(),[false,true],key+' Attack spent, same crew can move')
   await move()
   assert.deepEqual(await basics(),[true,true],key+' both spent')
   await tap('#undo');amount++;await check('undo')
   if(!opening){
    const ability=E.CH[E.general(save.state,'S').characterId].ability
    await tap('#general-command');await check('general-target')
    await tap('[data-hex].available');await finish('general',ability.energy)
    if(faction==='squirrels')await move()
    else{
     await tap('[data-design="cmd_guard"]')
     await tap('[data-hex="0,1"]')
     await finish('card',1)
    }
    const crew=E.units(save.state).find(u=>u.team==='S'&&!u.position&&E.deployCost(save.state,u)===amount)
    assert.ok(crew,key+' has matching deploy cost')
    await tap('[data-deploy-pick="'+crew.id+'"]');await check('deploy-target')
    await tap('[data-hex].available');await finish('deploy',amount)
   }else await move()
   assert.equal(amount,0)
   await tap('#end-turn')
   await p.waitForFunction(turn=>JSON.parse(localStorage.getItem('relay.match.v7')).state.globalTurn>=turn+2,save.state.globalTurn)
   await check('refill',Math.min(6,full+1))
   assert.deepEqual(await basics(),[true,true],key+' new turn resets selection')
   const history=await p.evaluate(()=>window.meterHistory)
   assert.ok(history.some(row=>row.team==='N'),key+' observed rival turn')
   for(const row of history){
    if(row.lamps)assert.equal(row.wicks,row.saved,key+' intermediate wick count '+JSON.stringify(row))
    assert.equal(Number(row.count.split('/')[0]),row.saved,key+' intermediate numeric count')
   }
   await context.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
