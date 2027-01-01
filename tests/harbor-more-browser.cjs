const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const origin=process.env.ORIGIN
assert.equal(origin,'http://127.0.0.1:4203')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const before of [true,false]){
   const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'})
   await ctx.route(url=>url.origin!==origin,r=>r.abort())
   if(before)await ctx.route('**/guides.js',r=>r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','29d0a0b:dist/guides.js'])}))
   await ctx.addInitScript(()=>{localStorage.setItem('relay.school.1:guest:',JSON.stringify({seen:['training:ready','battle:1']}))})
   const p=await ctx.newPage()
   p.setDefaultTimeout(45000)
   await p.goto(origin,{waitUntil:'domcontentloaded'})
   await p.getByText('The harbor',{exact:true}).waitFor()
   await p.tap('#home-more')
   await p.locator('#play-friend').waitFor()
   await p.waitForTimeout(700)
   const lingering=await p.locator('#ferry-guide').isVisible()
   console.log(before?'public guide':'private guide','visible after More',lingering)
   await p.screenshot({path:'launch/evidence/r2/more-'+(before?'before':'after')+'.png'})
   assert.equal(lingering,before)
   if(!before){
    assert.equal(await p.locator('.ferry-bell').count(),0)
    await p.keyboard.press('Escape')
    await p.locator('#play-friend').waitFor({state:'hidden'})
    await p.tap('#home-more')
    await p.tap('#play-friend')
    await p.locator('#online-objective').waitFor()
    console.log('PASS More closes the guide and opens Friend')
   }
   await ctx.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
