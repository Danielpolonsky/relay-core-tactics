// Combat choreography in the real battle: what the player sees changes on
// contact, while the engine, saves, AI and replays never wait for it.
// RELAY_TEST_LOCAL_ROUTE=1 runs it without a dev server.
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=process.env.RELAY_TEST_URL||'http://127.0.0.1:4173/'
const dist=path.resolve(__dirname,'../dist')

async function main(){
 const E=await import('../dist/engine.js')
 E.configure(JSON.parse(fs.readFileSync(path.join(dist,'content.json'))))
 const deck=f=>E.completeDeck(E.C.assaultPresets.find(p=>p.faction===f))
 const match=(south,north,setup)=>{
  const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:'atrium',south:deck(south),north:deck(north),firstTeam:'S',seed:11,difficulty:'easy'})
  s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=6
  const put=(team,i,q,r,more={})=>{const id=s.players[team].characterIds[i];return Object.assign(s.units[team+':'+id],{position:{q,r},deployments:1,health:E.CH[id].maxHealth,...more})}
  setup(put);E.invariants(s)
  return {version:1,state:s,initial:structuredClone(s),log:[]}
 }
 const browser=await playwright.chromium.launch(process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions())
 const errors=[]
 async function open(save,{motion=true,width=393,height=852}={}){
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:motion?'no-preference':'reduce'}),p=await context.newPage()
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'&&/combat|Cannot|undefined|not a function/.test(m.text()))errors.push(m.text())})
  await p.goto(url+'icon.svg')
  await p.evaluate(save=>{localStorage.setItem('relay.settings.v1',JSON.stringify({threat:false,coach:9,sound:false,confirmActions:false,motion:true,contrast:false,tutorialComplete:true}));localStorage.setItem('relay.match.v7',JSON.stringify(save))},save)
  await p.goto(url);await p.locator('#battle').waitFor();await p.evaluate(()=>document.querySelector('#battle').click())
  await p.locator('#ff-readings .ff-hp').first().waitFor();await p.waitForTimeout(700)
  return p
 }
 const hex=async(p,id)=>{const r=await p.locator(`[data-hex="${id}"]`).boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2)}
 const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state)
 // Every frame: the marks a player can actually see on one unit.
 const film=(p,id,ms=3000)=>p.evaluate(({id,ms})=>{
  window.reel=new Promise(done=>{
   const rows=[],original=Element.prototype.animate;let lead,start=null
   Element.prototype.animate=function(...a){const made=original.apply(this,a);if(this.closest('#ff-readings,#tokens'))lead??=made;return made}
   const begin=performance.now()
   // Times are read from the choreography's own clock, so a busy machine
   // cannot be mistaken for a badly timed blow.
   ;(function frame(){
    start??=lead?.startTime??null
    const holder=[...document.querySelectorAll('[data-actor]')].find(n=>n.dataset.actor==='unit-'+id),unit=document.getElementById('unit-'+id)
    const seen=holder&&[...holder.querySelectorAll('.ff-stamps')].filter(n=>getComputedStyle(n).opacity==='1').at(-1)
    const board=JSON.parse(localStorage.getItem('relay.match.v7')).state.units[id]
    rows.push({t:start==null?-1:Math.round(document.timeline.currentTime-start),hp:seen?.querySelector('.ff-number:not(.ff-shield)')?.textContent??null,shield:seen?.querySelector('.ff-shield')?.textContent??null,status:seen?.querySelectorAll('.ff-status').length??0,
     number:!!document.querySelector('.cx-num'),fallen:!!document.querySelector('.cx-gone'),cold:unit?getComputedStyle(unit.querySelector('.unit-art')).filter:'',saved:board.health,savedShield:board.shield,
     stamps:holder?.querySelectorAll('.ff-stamps').length||0})
    // A delayed mouse event is not part of the animation. Start the sample
    // window with the first effect and keep the pre-contact frames as evidence.
    if(start==null?performance.now()-begin<30000:document.timeline.currentTime-start<ms)requestAnimationFrame(frame)
    else{Element.prototype.animate=original;done(rows)}
   })()
  })
 },{id,ms})
 const reel=p=>p.evaluate(()=>window.reel)
 const clean=async(p,label)=>{
  await p.waitForFunction(()=>!document.querySelector('#cx-ink *,#cx-water *,.cx-held,.cx-num,[data-cx-cold]'),null,{timeout:5000}).catch(()=>{throw Error(label+': effects were left on the board')})
  const wrong=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('relay.match.v7')).state;return Object.values(s.units).filter(u=>u.position).filter(u=>{const h=[...document.querySelectorAll('#ff-readings [data-actor]')].find(n=>n.dataset.actor==='unit-'+u.id);return h?.querySelector('.ff-hp .ff-number:not(.ff-shield)')?.textContent!==String(u.health)||(h.querySelector('.ff-shield')?.textContent||'0')!==String(u.shield)||getComputedStyle(h.querySelector('.ff-stamps')).opacity!=='1'}).map(u=>u.id)})
  assert.deepEqual(wrong,[],label+': marks must equal the saved state')
 }
 const until=(rows,test)=>rows.find(r=>r.t>=0&&test(r))?.t
 try{
  // 1. A Jab: the order is saved at once, the wound is shown on contact.
  const duel=match('robots','squirrels',put=>{put('S',0,0,1);put('S',1,-1,2);put('N',0,1,0);put('N',1,0,0,{health:1})})
  const pip='N:'+duel.state.players.N.characterIds[0],weak='N:'+duel.state.players.N.characterIds[1],full=duel.state.units[pip].health
  {
   const p=await open(duel);await hex(p,'0,1');await p.locator('[data-basic=jab]').click();await film(p,pip);await hex(p,'1,0');const rows=await reel(p)
   const change=until(rows,r=>r.hp!==String(full)),number=until(rows,r=>r.number)
   // The first two frames deliberately hold the windup while the animation
   // clock is unstarted. They are visible and already have a committed save.
   const stored=rows.findIndex(r=>r.saved<full)
   const struck=rows.findIndex(r=>r.t>=0&&r.hp!==String(full))
   // The living crew wind up before they strike: the approved blow lands near 400ms.
   assert.ok(change>=300&&change<=620,'health changes on contact, not before: '+JSON.stringify({change,stored,struck,frames:rows.length,first:rows[0],last:rows.at(-1)}))
   assert.ok(Math.abs(change-number)<=60,`one blow, one moment: health ${change}, number ${number}`)
   assert.ok(stored>=0&&stored<struck,'the resolved order is saved before the blow is shown')
   assert.equal(rows[stored].hp,String(full),'the player still sees the intact unit on the first saved frame')
   assert.equal(rows[struck].hp,String(rows[stored].saved),'the impact must reveal the exact saved health')
   await clean(p,'jab');await p.context().close()
   console.log('jab: saved on frame',stored,'struck on frame',struck,'health at',change,'number at',number)
  }
  // 2. A knockout keeps the figure standing until it is struck, then clears it.
  {
   const p=await open(duel);await hex(p,'0,1');await p.locator('[data-basic=jab]').click();await film(p,weak);await hex(p,'0,0');const rows=await reel(p)
   assert.ok(rows.some(r=>r.fallen),'the fallen figure is drawn');assert.equal((await saved(p)).units[weak].position,null)
   assert.equal(await p.locator('[id="unit-'+weak+'"]').count(),0);await clean(p,'knockout')
   // Undo in the middle of a blow returns to the earlier board immediately.
   await p.context().close()
   const q=await open(duel);await hex(q,'0,1');await q.locator('[data-basic=jab]').click();await hex(q,'0,0');await q.evaluate(()=>document.querySelector('#undo').click())
   assert.equal(await q.locator('#cx-ink *').count(),0,'undo clears the blow');assert.equal((await saved(q)).units[weak].health,1);await clean(q,'undo');await q.context().close()
  }
  // 3. War Protocol: the shield and the power mark arrive together at 560ms.
  const war=match('robots','squirrels',put=>{put('S',0,0,1);put('S',1,-1,2);put('N',0,1,-1);put('N',1,0,-1)}),ally='S:'+war.state.players.S.characterIds[0]
  {
   const p=await open(war);await p.locator('#general-command').click();await film(p,ally);await hex(p,'0,1');const rows=await reel(p)
   const shield=until(rows,r=>r.shield==='1'),power=until(rows,r=>r.status>0)
   assert.ok(shield>=555&&shield<=720,'shield settles on its beat: '+shield);assert.equal(power,shield)
   assert.ok(rows.filter(r=>r.t>=0&&r.t<shield).every(r=>r.savedShield===1||r.t<120),'the engine never waits');await clean(p,'War Protocol')
   // 4. Real AI turn, then the whole recording replays to the same board.
   // The first rival order must never redraw the board under its entrance.
   await p.evaluate(()=>{
    const set=Storage.prototype.setItem
    window.earlyMoves=[]
    Storage.prototype.setItem=function(k,v){
     if(k==='relay.match.v7'&&document.querySelector('#match-turn-note[data-side="rival"]')){
      const last=JSON.parse(v).state?.history?.at(-1)
      if(last)window.earlyMoves.push(last.type)
     }
     return set.call(this,k,v)
    }
   })
   await p.evaluate(()=>{window.ribbons=[];let from=0,box,length;(function f(){const n=document.querySelector('#match-turn-note'),t=performance.now();if(n){const o=+getComputedStyle(n.firstChild).opacity;if(o>0)from||=t;length=n.firstChild.getAnimations()[0]?.effect.getTiming().duration??length;const r=n.querySelector('strong').getBoundingClientRect();if(o===1)box=[r.x,r.y,r.right,r.bottom]}else if(from){const [x,y,X,Y]=box;ribbons.push({ms:Math.round(t-from),length,over:[...document.querySelectorAll('#tiles [data-hex],#menu,#board-zoom,#ferry-reserves,#end-turn')].filter(e=>{const r=e.getBoundingClientRect(),m=e.dataset.hex?r.height*.12:0;return r.left<X-1&&r.right>x+1&&r.top+m<Y&&r.bottom>y}).map(e=>e.dataset.hex||e.id)});from=0}requestAnimationFrame(f)})()})
   await p.locator('#end-turn').click();await p.locator('body.rival-turn').waitFor();await p.locator('body:not(.rival-turn) #end-turn:enabled').waitFor({timeout:60000});await p.waitForTimeout(900)
   const ribbons=await p.evaluate(()=>ribbons);assert.equal(ribbons.length,2)
   for(const r of ribbons){assert.equal(r.length,600,'the ribbon crosses in 600ms');assert.ok(r.ms<=1000,'and leaves: '+r.ms);assert.deepEqual(r.over,[],'the ribbon covers no hex or control')}
   assert.deepEqual(await p.evaluate(()=>window.earlyMoves),[],'rival order waited for the handoff')
   await clean(p,'rival turn')
   const end=await saved(p);let again=structuredClone(war.initial);for(const c of end.history.slice(war.initial.history.length))again=E.apply(again,c)
   assert.equal(JSON.stringify(again.units),JSON.stringify(end.units),'recorded orders rebuild the same battle');assert.ok(end.history.some(c=>c.type!=='end'&&c.actorId?.startsWith('N:')||c.unitId?.startsWith('N:')),'the AI acted')
   console.log('War Protocol:',shield,'ribbons:',ribbons.map(r=>r.ms).join(', '),'AI orders:',end.history.length-2);await p.context().close()
  }
  // 5. Frozen looks frozen only when the ring has closed.
  {
   const cold=match('frost','robots',put=>{put('S',0,0,2);put('S',1,-2,3);put('N',0,0,1,{chill:1});put('N',1,0,-1)}),id='N:'+cold.state.players.N.characterIds[0]
   const p=await open(cold);await p.locator('#general-command').click();await film(p,id);await hex(p,'0,1');const rows=await reel(p)
   const look=until(rows,r=>r.cold!=='none');assert.ok(look>=555&&look<=720,'frozen look waits for the ring: '+look);await clean(p,'freeze');await p.context().close()
  }
  // 6. No motion when it is not wanted: the result is simply there.
  {
   const p=await open(duel,{motion:false});await hex(p,'0,1');await p.locator('[data-basic=jab]').click();await p.evaluate(()=>{window.moved=[];const o=Element.prototype.animate;Element.prototype.animate=function(...a){moved.push(this.id||this.getAttribute('class'));return o.apply(this,a)}})
   await hex(p,'1,0');await p.waitForTimeout(120)
   assert.deepEqual(await p.evaluate(()=>moved),[],'nothing is animated');assert.equal(await p.locator('#cx-ink *,.cx-held').count(),0)
   assert.equal(await p.locator('.cx-num').textContent(),'−1','the amount is still stated');await clean(p,'reduced motion');await p.context().close()
  }
  assert.deepEqual(errors,[])
  console.log('Ferry combat OK: contact, knockout, undo, War Protocol, freeze, AI turn, replay, 600ms ribbon, reduced motion.')
 }finally{await browser.close()}
}
main().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
