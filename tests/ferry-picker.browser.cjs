// Choose your battle, with an isolated account and the real handlers.
// RELAY_PICKER_OUT=<dir> saves pictures of every state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const {localServices,fresh,username,password}=require('./ferry-journey.cjs')
const sizes=[[390,844],[320,568],[375,667],[844,390]],out=process.env.RELAY_PICKER_OUT

async function check(p,name,ids){
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>document.fonts.ready)
  if(width>height){const turn=p.getByRole('button',{name:'Play in landscape'});await turn.click({timeout:1500}).catch(()=>{})}
  await p.waitForTimeout(250)
  if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.join(out,`${name}-${width}x${height}.png`)})}
  const seen=await p.evaluate(()=>{
   const root=document.querySelector('.battle-picker'),body=root.querySelector('.bp-body')
   return {scroll:body.scrollHeight-body.clientHeight,over:[...root.querySelectorAll('b,small,h2')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent),
    font:Math.min(...[...root.querySelectorAll('small,p')].map(e=>parseFloat(getComputedStyle(e).fontSize))),
    buttons:[...root.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();return {id:e.id,x:r.x,y:r.y,w:r.width,h:r.height,r:r.right,b:r.bottom,hit:e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}})}
  })
  console.log(name,width+'x'+height,'scroll',seen.scroll,'min text',seen.font.toFixed(1),'over',seen.over.join('|')||'none')
  assert.deepEqual(seen.buttons.map(b=>b.id).filter(Boolean),ids)
  for(const b of seen.buttons)assert.ok(b.hit&&b.w>=44&&b.h>=44&&b.x>=0&&b.y>=0&&b.r<=width&&b.b<=height,`${name} ${width}x${height} `+JSON.stringify(b))
  assert.deepEqual(seen.over,[]);assert.ok(seen.scroll<=1,name+' fits without scrolling');assert.ok(seen.font>=11)
 }
 await p.setViewportSize({width:390,height:844})
}

const tools=p=>({tap:q=>p.locator(q).first().click(),
 open:async()=>{await p.locator('#battle').first().click();await p.locator('.battle-picker').waitFor()},
 home:async()=>{await p.goto('https://relay-fixture.test/',{waitUntil:'domcontentloaded'});await p.locator('#battle').waitFor()}})

async function guest(browser){
 const services=await localServices()
 try{
  const p=await fresh(browser,services),{tap,open,home}=tools(p)
  await tap('#first-tutorial-skip');await open()
  await check(p,'guest',['play-create','play-signin','play-practice'])
  await tap('.battle-picker [data-close]');await p.locator('.battle-picker').waitFor({state:'detached'})
  await open();await tap('#play-signin');await p.locator('#acct-user').waitFor()
  await home();await open();await tap('#play-practice');await p.locator('.battle-picker').waitFor({state:'detached'})
  assert.equal(await p.locator('.match-setup,#tokens .ff-token').first().isVisible(),true)
  assert.deepEqual(services.errors,[])
  console.log('PASS guest picker')
 }finally{services.close()}
}

async function member(browser){
 const services=await localServices()
 try{
  const p=await fresh(browser,services),{tap,open,home}=tools(p)
  await tap('#first-tutorial-skip');await open();await tap('#play-create')
  await p.fill('#acct-user',username);await p.fill('#acct-pass',password);await tap('#account-submit')
  await tap('[data-pick="0"]');await tap('[data-confirm]');await p.locator('[data-rival]').first().waitFor()
  const four=['battle-ranked','battle-collection','battle-campaign','battle-practice']
  await home();await open();await check(p,'signed',four)
  await p.context().setOffline(true)
  await p.waitForFunction(()=>/offline/.test(document.querySelector('.bp-tip').textContent))
  if(out)await p.screenshot({path:path.join(out,'offline-390x844.png')})
  await tap('#battle-practice');await p.locator('.match-setup').waitFor()
  await p.context().setOffline(false)
  await home();await open();await tap('#battle-ranked');await p.locator('#ranked-start').waitFor()
  await home();await open();await tap('#battle-campaign');await p.waitForURL(u=>u.pathname==='/campaign/')
  await home();await open();await tap('#battle-collection')
  await p.locator('#tokens .ff-token').first().waitFor()
  await home();await open();await check(p,'resume',['battle-resume',...four])
  await tap('#battle-resume');await p.locator('.battle-picker').waitFor({state:'detached'})
  await p.locator('#tokens .ff-token').first().waitFor()
  assert.deepEqual(services.errors,[])
  console.log('PASS signed-in picker: offline, resume and every route')
 }finally{services.close()}
}

async function main(){
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 try{
  // Separate stores, so the two players can run side by side.
  const results=await Promise.allSettled([guest(browser),member(browser)])
  for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
