process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs'),assert=require('node:assert/strict')
;(async()=>{const b=await playwright.chromium.launch(browserLaunchOptions());try{
const fs=require('node:fs')
const E=await import(process.cwd()+'/dist/engine.js')
E.configure(JSON.parse(fs.readFileSync('dist/content.json')))
const deck=f=>E.completeDeck(E.C.assaultPresets.find(p=>p.faction===f))
const s=E.createMatch({objective:'assault',deploymentMode:'paid',mode:'solo',mapId:'atrium',south:deck('robots'),north:deck('squirrels'),firstTeam:'S',seed:11,difficulty:'easy'})
s.globalTurn=9;s.players.S.turnsStarted=5;s.players.N.turnsStarted=4;s.players.S.energy=5
const put=(team,i,q,r)=>{const id=s.players[team].characterIds[i];Object.assign(s.units[team+':'+id],{position:{q,r},deployments:1,health:E.CH[id].maxHealth})}
put('S',0,0,1);put('S',1,-1,2);put('N',0,1,0);put('N',1,0,0);E.invariants(s)
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message))
const url='http://127.0.0.1:4173/'
await p.goto(url+'icon.svg');await p.evaluate(s=>{localStorage.setItem('relay.match.v7',JSON.stringify(s));localStorage.setItem('relay.settings.v1',JSON.stringify({tutorialComplete:true,coach:99,sound:false,music:false,motion:false}))},{version:1,state:s,initial:s,log:[]})
await p.goto(url);await p.tap('#battle');if(await p.isVisible('#resume-match'))await p.tap('#resume-match');await p.waitForSelector('#ff-readings .ff-hp')
const session=await p.context().newCDPSession(p),u=id=>'[id="unit-'+id+'"] .unit-hit',tap=id=>p.tap(u(id))
const hold=async(id,forecast)=>{
const r=await p.locator(u(id)).boundingBox()
await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]})
await p.waitForTimeout(860)
console.log(id,await p.isVisible('#ff-forecast'),await p.isVisible('#modal-root .modal'))
assert.equal(await p.isVisible('#ff-forecast'),forecast);assert.equal(await p.isVisible('#modal-root .modal'),!forecast)
await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(350)
if(!forecast)await p.locator('#modal-root .close,#modal-root [aria-label="Close"],#modal-root [data-close]').first().tap()
}
const history=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('relay.match.v7')).state.history)
assert.equal(await p.locator('[data-basic=step]:visible,[data-basic=jab]:visible').count(),0)
await hold('N:pip',false);await tap('S:patch');
assert.equal(await p.locator('[data-signal=coral]').count(),2)
assert.equal(await p.locator('[data-signal=aqua]').count(),3)
await hold('N:pip',true);assert.equal((await history()).length,0)
await hold('N:kingbriar',false);await tap('S:coil');await p.waitForSelector('[data-wrap="-1,2"].origin')
await p.tap('[data-hex="0,-2"]');assert.equal(await p.locator('[data-wrap].available').count(),0)
if(!await p.isVisible('#cycle-side'))await p.tap('#hand-view-toggle')
await p.tap('#cycle-side');assert.equal(await p.textContent('#cycle-side span'),'Cancel');await p.tap('#cycle-side')
await tap('S:patch');await tap('N:pip');await p.waitForTimeout(500);assert.equal((await history())[0].action,'jab')
await tap('S:patch');await hold('N:pip',false)
assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}})()
