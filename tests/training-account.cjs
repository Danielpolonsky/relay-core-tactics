// Use the real account handler with an isolated local store on two devices.
process.env.RELAY_TEST_BROWSER ||= 'chrome'
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const assert=require('node:assert/strict')
;(async()=>{
 const {createAccountsHandler}=await import('../server/accounts.mjs')
 const entries=new Map()
 const handler=createAccountsHandler({
  async getWithMetadata(key){return structuredClone(entries.get(key))||null},
  async set(key,value,opts={}){
   const old=entries.get(key)
   if(opts.onlyIfNew&&old||opts.onlyIfMatch!==undefined&&old?.etag!==opts.onlyIfMatch)return {modified:false}
   const etag=String(Number(old?.etag||0)+1)
   entries.set(key,{data:JSON.parse(value),etag})
   return {modified:true,etag}
  }
 })
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 const errors=[]
 async function device(width,height){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'})
  const p=await ctx.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/.netlify/functions/relay-accounts',async route=>{
   const r=route.request(),response=await handler(new Request(r.url(),{method:r.method(),headers:r.headers(),body:r.postData()}))
   await route.fulfill({status:response.status,body:await response.text(),contentType:'application/json'})
  })
  await p.goto('http://127.0.0.1:4173/?entry=tutorial',{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#lesson-next')
  await p.evaluate(async()=>{
   window.school=await import('/training-save.js')
   window.client=new (await import('/account.js')).Account()
  })
  return p
 }
 try{
  const a=await device(390,844)
  await a.locator('#lesson-next').tap()
  const who={username:'HarborPlayer',password:'local disposable fixture'}
  const seed=await a.evaluate(async who=>{
   school.mark('battle:2')
   await client.signUp(who,{decks:[],activeDeck:{}})
   school.attach(client,true)
   return school.checkpoint(1).seed
  },who)
  await a.waitForFunction(async()=>!!(await client.request({op:'training'})).data.training.runs?.[1])
  const b=await device(320,568)
  await b.evaluate(async who=>{
   await client.signIn(who,{decks:[],activeDeck:{}})
   school.attach(client)
  },who)
  await b.waitForFunction(()=>school.completed(2))
  assert.equal(await b.evaluate(()=>school.checkpoint(1).seed),seed)
  assert.equal(await b.evaluate(()=>school.checkpoint(1).events.length),1)
  await b.evaluate(()=>{school.saveRun(3,null);school.setTips(false);school.mark('screen:campaign')})
  assert.equal(await b.evaluate(()=>school.checkpoint().n),1)
  await b.evaluate(()=>school.sync())
  await a.evaluate(()=>school.sync())
  assert.equal(await a.evaluate(()=>school.enabled()),false)
  assert.ok(await a.evaluate(()=>school.seen().includes('screen:campaign')))
  const version=entries.get('users/harborplayer').data.trainingVersion
  await a.evaluate(()=>school.sync())
  assert.equal(entries.get('users/harborplayer').data.trainingVersion,version,'read-only reconnect must not rewrite the account')
  // A direct tutorial link on a new device must not replace a cloud checkpoint.
  await b.evaluate(()=>localStorage.removeItem('relay.school.1:harborplayer'))
  await b.reload({waitUntil:'domcontentloaded'})
  await b.locator('#continue-tutorial').tap({timeout:20000})
  await b.waitForSelector('#ferry-lesson[data-step="protect"]')
  assert.equal(await b.evaluate(async()=>(await import('/training-save.js')).checkpoint(1).seed),seed)
  // The same name can have a newly issued login. An old page must not
  // silently use the new credentials or save its own lesson under them.
  await b.evaluate(async user=>{
   const next=new (await import('/account.js')).Account()
   await next.signIn(user,{decks:[],activeDeck:{}})
  },who)
  await b.locator('#lesson-next').tap()
  await b.waitForSelector('#training-reconnect')
  assert.equal(await b.locator('#training-reconnect').textContent(),'Reload')
  const stored=()=>b.evaluate(()=>JSON.parse(localStorage.getItem('relay.school.1:harborplayer')).runs[1].data)
  assert.equal((await stored()).events.length,1)
  await b.locator('#training-reconnect').tap()
  await b.waitForSelector('#ferry-lesson[data-step="protect"]')
  assert.equal((await stored()).seed,seed)
  await a.evaluate(async()=>{await client.signOut();await client.signUp({username:'Different',password:'disposable fixture'},{decks:[],activeDeck:{}});school.attach(client)})
  assert.equal(await a.evaluate(()=>school.completed(2)),false)
  assert.deepEqual(errors,[])
  console.log('PASS guest → signup → second device → preferences → reconnect → account isolation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
