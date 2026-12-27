process.env.RELAY_TEST_LOCAL_ROUTE='1'
process.env.RELAY_TEST_BROWSER='chrome'
const {playwright,browserLaunchOptions}=require('../tests/browser-runtime.cjs')
const out='./artifacts/'
require('node:fs').mkdirSync(out,{recursive:true})
const assert=require('node:assert/strict')
;(async()=>{
const browser=await playwright.chromium.launch(browserLaunchOptions())
const n=Number(process.argv[2]||1),width=Number(process.argv[3]||390),height=Number(process.argv[4]||844)
const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:width<600,reducedMotion:'reduce',serviceWorkers:'block'})
const p=await ctx.newPage()
p.setDefaultTimeout(9000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('pageerror',e=>console.log('ERROR',e.stack))
p.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,140))})
let step='open'
const snap=async tag=>p.screenshot({path:out+width+'-'+n+'-'+tag+'.png'})
const tap=async s=>{await p.locator(s).first().tap();await p.waitForTimeout(140)}
const hold=async s=>{const l=p.locator(s).first();await l.waitFor();let r=await l.boundingBox();await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down();await p.waitForTimeout(670);await p.mouse.up();await p.waitForTimeout(220)}
const u=id=>'[id="unit-'+id+'"] .unit-hit',c=id=>'#hand [data-design="'+id+'"]',r=id=>'[data-deploy-pick="S:'+id+'"]',b=id=>'[data-basic="'+id+'"]'
const hex='[data-hex].available'
try{
const offline=process.argv.includes('--offline')
const requests=[]
if(offline){await ctx.setOffline(true);p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})}
const address=offline?require('node:url').pathToFileURL(require('node:path').resolve('release/RELAY.html')).href:'http://127.0.0.1:4173/'
await p.goto(address+'?entry=tutorial',{waitUntil:'domcontentloaded',timeout:60000})
await p.waitForSelector('#ferry-lesson:not([hidden])',{timeout:22000})
if(n!==1){
 await tap('#lesson-pause');await tap('#ask-skip-training');await tap('#skip-training');await p.waitForTimeout(400);await snap('home')
 await tap('.art-settings summary');await snap('settings');await tap('#learn');await snap('hub')
 if(!n)return
 await tap('[data-training="'+n+'"]')
}
let last=''
for(let i=0;i<50;i++){
 await p.waitForTimeout(260)
 step=await p.locator('#ferry-lesson').evaluate(e=>e.hidden?'done':e.dataset.step)
 console.log(step,await p.locator('#ferry-lesson [role=status]').textContent())
 if(last===step)throw Error('stuck')
 if(step==='done')assert.equal(last,[null,'finish','exchanged','release'][n])
 last=step;await snap(step)
 if(step==='kiro')await tap(u('S:zip'))
 if(step==='finish'||step==='cycle'){
   for(let j=1;j<=3;j++){
    await tap('#lesson-next')
    assert.match(await p.locator('.lesson-kicker').innerText(),new RegExp('hint '+j,'i'))
   }
   await tap('#lesson-next')
 }
 let exp=await p.locator('#ferry-lesson').getAttribute('data-expect')
 if(step==='done')break
 if(exp==='next'){await tap('#lesson-next');continue}
 if(exp==='inspect'){await hold(({kiro:u('S:zip'),sentinel:u('S:sentinel'),reserve:r('zip'),scout:r('zip'),enemy:u('N:sleet'),ice:u('S:ram'),formation:c('cmd_guard'),personal:c('sig_volt_capacitor')})[step]);if(step==='scout')await tap('.fc-close');continue}
 if(exp==='end'){await tap('#end-turn');continue}
 if(exp==='actions'||exp==='crew'){await tap('#hand-view-toggle');continue}
 if(exp==='eye'){await tap('#threat-toggle');continue}
 if(exp==='cycle'){await tap('#cycle-side');await tap(c('sig_slipstream'));continue}
 if(exp==='deploy'){await tap(r(step==='volt'?'volt':'zip'));await snap(step+'-tiles');await tap(hex);continue}
 if(step==='command'){await tap('#general-command');await tap(u('S:ram'));continue}
 if(step==='thaw'){await tap('#thaw-command');if(await p.locator('#ferry-lesson').getAttribute('data-step')==='thaw')await tap(u('S:ram'));continue}
 if(exp==='play'){
 await tap(c(({cast:'cmd_guard',charge:'sig_volt_capacitor',build:'build_relay_pylon'})[step]));await snap(step+'-select')
 await tap(u(step==='build'?'S:ram':'S:zip'))
 if(step==='build')await tap(hex)
 continue
 }
 if(['approach','forward','angle'].includes(step)){
 await tap(u(step==='angle'?'S:ram':'S:zip'));await snap(step+'-tiles')
 if(step==='angle')console.log(await p.locator(hex).evaluateAll(a=>a.map(e=>e.dataset.hex)))
 await tap(hex);continue
 }
 if(['strike','finish','engage'].includes(step)){
 if(step==='finish')await tap(u('S:sentinel'))
 await tap(b('jab'));await snap(step+'-aim');await tap(u(step==='engage'?'N:ram':'N:matriarch'));await p.waitForTimeout(500);continue
 }
 throw Error('missing step '+step)
}
assert.equal(last,'done')
if(n===1){
 await p.waitForSelector('#next-training',{timeout:12000})
 assert.equal(await p.locator('#tutorial-done,#review-training').count(),0)
 await tap('#ask-skip-training');await tap('#keep-training')
 await p.waitForSelector('#next-training')
 await p.reload({waitUntil:'domcontentloaded',timeout:60000})
 await p.waitForSelector('#ferry-lesson[data-step="reserve"]',{timeout:30000})
 await tap('#lesson-pause');await tap('#ask-skip-training');await tap('#skip-training')
 await tap('.art-settings summary');await tap('#learn')
 await tap('#all-training');await tap('#continue-tutorial')
 await p.waitForSelector('#ferry-lesson[data-step="reserve"]')
 assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:guest:')).seen.includes('battle:1')))
 console.log('PASS victory, reload to next chapter, Help resume',width,offline?'offline':'web')
}
assert.deepEqual(requests,[])
assert.deepEqual(errors,[])
}catch(e){console.log(e.message.slice(0,780));await snap('error');process.exitCode=1}finally{await browser.close()}
})()
