// Offline browser proof. Every request stays inside this test process.
// The account, saved practice game and settled rank loss are disposable fixtures.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')

async function main(){
 const {createAccountsHandler,memory,account,origin}=await import('./chest-ui-qa-harness.mjs')
 const {createProgressionAuthority}=await import('../server/progression-authority.mjs')
 const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs')
 const engine=await import('../dist/engine.js')
 const accounts=createAccountsHandler(memory()),username='trial_crew',token=await account(accounts,username)
 const authority=createProgressionAuthority({store:memory(),accountsHandler:accounts,catalog:releaseProgressionCatalog()})
 const profile=async()=>await(await authority.handler(new Request(origin+'/api/progression',{headers:{authorization:'Bearer '+token}}))).json()
 const before=await profile()
 assert.equal(before.campaign.needsStarter,true)
 const initial=engine.createMatch({mode:'solo',objective:'assault',seed:95254})
 const saved=JSON.stringify({version:1,initial,state:initial,log:['An earlier practice match']})
 const keys=['relay.match.v7','relay.match.v7:acct:'+username]
 const options=process.env.RELAY_BROWSER_EXE?{headless:true,executablePath:process.env.RELAY_BROWSER_EXE}:browserLaunchOptions()
 const dist=path.resolve(__dirname,'../dist'),errors=[],commands=[],rankedActions=[]
 const browser=await playwright.chromium.launch(options)
 let page,ranked=false,kind='ranked'
 try{
  const ctx=await browser.newContext({viewport:{width:375,height:667},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),name=url.pathname
   if(url.origin!==origin)return route.abort('blockedbyclient')
   if(name==='/api/auth/google/status')return route.fulfill({json:{enabled:false}})
   if(name==='/api/ranked'){
    const op=req.postData()?req.postDataJSON().op:'snapshot'
    rankedActions.push(op)
    if(op==='leave')ranked=false
    if(!ranked)return route.fulfill({json:{status:'idle'}})
    const state=engine.apply(initial,{type:'concede',team:'S'})
    return route.fulfill({json:{status:'matched',rewardPending:false,room:{id:'rankproof',kind,
     revision:2,you:'S',objective:'assault',phase:'ended',players:{S:{name:username},N:{name:'Rival'}},state}}})
   }
   if(name.startsWith('/api/')||name.startsWith('/.netlify/')){
    const handler=name.endsWith('accounts')?accounts:authority.handler,body=req.postDataBuffer()
    if(body){
     const data=req.postDataJSON()
     // Training reads also use POST. A trial must not write even an empty checkpoint.
     const trainingRead=handler===accounts&&data.op==='training'&&Object.keys(data).length===1
     if(!trainingRead)commands.push(data.command??data.op)
    }
    const out=await handler(new Request(url,{method:req.method(),headers:req.headers(),...(body?{body}:{})}))
    if(name==='/api/progression'&&!body&&ranked){
     const data=await out.json()
     return route.fulfill({json:{...data,ranked:{status:'matched'}}})
    }
    return route.fulfill({status:out.status,headers:Object.fromEntries(out.headers),body:await out.text()})
   }
   const file=path.resolve(dist,'.'+name+(name.endsWith('/')?'index.html':''))
   if(!file.startsWith(dist+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    errors.push('Missing '+name);return route.fulfill({status:404,body:''})
   }
   return route.fulfill({path:file})
  })
  await ctx.addInitScript(({origin,user,keys,saved})=>{
   if(location.origin!==origin)return
   if(localStorage.getItem('relay.account.v1'))return
   localStorage.setItem('relay.account.v1',JSON.stringify(user))
   localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:7}))
   for(const key of keys)localStorage.setItem(key,saved)
  },{origin,keys,saved,user:{token,username,displayName:username,revision:0,dirty:false}})
  page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(55000)
  const get=q=>page.locator(q).first(),click=q=>get(q).click()
  const shot=name=>process.env.TRIAL_SHOTS?page.screenshot({path:path.join(artifacts,'starter-trial-'+name+'.png')}):null
  const unchanged=async()=>{
   assert.deepEqual(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),keys),[saved,saved])
   assert.deepEqual((await profile()).profile,before.profile)
   assert.deepEqual(commands,[])
   assert.deepEqual(rankedActions,[])
  }
  await page.goto(origin+'/campaign/?play=ranked',{waitUntil:'domcontentloaded'})
  await get('.codex-stage').waitFor()
  assert.equal(await get('[data-trial]').count(),0)
  await click('[data-pick="3"]')
  await get('[data-trial="frost"]').waitFor()
  await shot('pick')
  await page.setViewportSize({width:320,height:568})
  await page.evaluate(()=>document.fonts.ready)
  await shot('short')
  assert.equal(await page.evaluate(()=>{
   const controls=document.querySelector('.codex-decide').getBoundingClientRect()
   const dock=document.querySelector('.campaign-dock').getBoundingClientRect()
   return controls.left>=0&&controls.right<=innerWidth+1&&controls.bottom<=dock.top+1
  }),true,'Starter choice and trial must stay accessible on short phones')
  await page.setViewportSize({width:375,height:667})
  await click('.codex-preview summary')
  assert.match(await get('.codex-preview-panel').innerText(),/Hail/)
  await click('.codex-preview summary')
  await click('[data-trial="frost"]')
  await get('[data-deploy-pick="S:hail"]').waitFor()
  assert.match(page.url(),/starter-trial=frost&play=ranked/)
  await click('[data-deploy-pick="S:flurry"]')
  await click('[data-hex].available')
  if(await get('#confirm').isVisible())await click('#confirm')
  await get('[id="unit-S:flurry"]').waitFor()
  await click('#end-turn')
  await get('body:not(.rival-turn) #end-turn:enabled').waitFor()
  await click('#menu')
  await get('#trial-back').waitFor()
  await shot('pause')
  await click('#trial-resume')
  await click('#menu')
  await click('#trial-back')
  await get('[data-pick="3"][aria-pressed="true"]').waitFor()
  assert.match(page.url(),/campaign\/\?play=ranked#starter:frost$/)
  await unchanged()
  // A Back gesture also preserves the second choice and never claims it.
  await click('[data-pick="0"]')
  await click('[data-trial="robots"]')
  await get('[data-deploy-pick="S:patch"]').waitFor()
  await page.goBack({waitUntil:'domcontentloaded'})
  await get('[data-pick="0"][aria-pressed="true"]').waitFor()
  await unchanged()
  await click('[data-pick="3"]')
  ranked=true
  await click('[data-confirm]')
  await get('#online-campaign').waitFor()
  assert.match(page.url(),/play=ranked/)
  await shot('loss')
  assert.match(await get('.result-sheet').innerText(),/earn The Bramblefolk/i)
  assert.deepEqual(commands,[{type:'starter',faction:'frost'}])
  const chosen=await profile()
  assert.equal(chosen.profile.items.hail.level,1)
  assert.equal(chosen.profile.items.sig_hail_storm.level,1)
  assert.equal(chosen.campaign.starterFaction,'frost')
  await click('#online-campaign')
  await get('[data-trail-faction="squirrels"][aria-pressed="true"]').waitFor()
  assert.match(page.url(),/campaign\/#campaign:squirrels/)
  assert.deepEqual(rankedActions.filter(op=>op!=='snapshot'),['leave'])
  assert.deepEqual((await profile()).profile,chosen.profile)
  kind='ranked-ai';ranked=true
  await page.goto(origin+'/?play=ranked',{waitUntil:'domcontentloaded'})
  await get('#online-campaign').waitFor()
  assert.match(await get('.result-sheet').innerText(),/AI RIVAL/i)
  assert.match(await get('.result-sheet').innerText(),/earn The Bramblefolk/i)
  assert.equal(await page.locator('#online-retry').count(),0)
  await click('#online-campaign')
  await get('[data-trail-faction="squirrels"][aria-pressed="true"]').waitFor()
  assert.deepEqual(rankedActions.filter(op=>op!=='snapshot'),['leave','leave'])
  assert.deepEqual((await profile()).profile,chosen.profile)
  console.log('Both ranked loss routes reached the intended Campaign without a deck change')
  assert.deepEqual(errors,[])
  console.log('Starter trial, Back gesture, saved games, Frost confirmation, ranked intent and voluntary Campaign return passed')
 }catch(e){if(page&&process.env.TRIAL_SHOTS)await page.screenshot({path:path.join(artifacts,'starter-trial-error.png')}).catch(()=>{});console.error(errors);throw e}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
