// Local test only. The browser sees the shipped collection and a fresh account
// on an in-memory authority. The only pin mutation comes from a button click.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {playwright,browserLaunchOptions,artifacts}=require('./browser-runtime.cjs')

async function main(){
 const {createAccountsHandler,memory,account,origin}=await import('./chest-ui-qa-harness.mjs')
 const {createProgressionAuthority}=await import('../server/progression-authority.mjs')
 const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs')
 const {researchUnlock}=await import('../dist/progression/research-view.js')
 const {readArenaView}=await import('../dist/progression/arena-route-view.js')
 const {RANKED_ARENAS,rewardCardAvailable}=await import('../server/release-economy.mjs')
 const catalog=releaseProgressionCatalog(),accountsHandler=createAccountsHandler(memory())
 const username='crew_guide',token=await account(accountsHandler,username)
 const store=memory(),authority=createProgressionAuthority({store,accountsHandler,catalog})
 const profile=async()=>await (await authority.handler(new Request(origin+'/api/progression',{headers:{authorization:'Bearer '+token}}))).json()
 const p0=await profile()
 const crew=Object.values(catalog.byId).filter(c=>c.kind==='crew'&&c.collectible)
 for(const [i,arena] of RANKED_ARENAS.entries()){
  const view=readArenaView({available:true,current:arena,next:RANKED_ARENAS[i+1]})
  const api={authoritative:true,getArenaView:()=>view}
  for(const c of crew){
   const gate=researchUnlock(c,c,p0.profile,api)
   assert.equal(!gate,rewardCardAvailable(catalog,p0.profile,c.id,{arena}),arena.id+' '+c.id)
   if(gate){
     const first=RANKED_ARENAS.find(a=>rewardCardAvailable(catalog,p0.profile,c.id,{arena:a}))
     assert.equal(gate.id,first.id)
     assert.equal(gate.name,first.name)
     assert.equal(gate.threshold,first.threshold)
     assert.equal(researchUnlock(c,c,{items:{[c.id]:{level:1}}},api),null)
   }
  }
 }
 console.log(crew.length+' crew × '+RANKED_ARENAS.length+' arenas match authority, including prior ownership')
 const dist=path.resolve(__dirname,'../dist'),errors=[],pins=[]
 const browser=await playwright.chromium.launch(browserLaunchOptions())
 let page
 try{
  const ctx=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
  await ctx.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),name=url.pathname
   if(url.origin!==origin)return route.abort('blockedbyclient')
   if(name==='/api/auth/google/status')return route.fulfill({json:{enabled:false}})
   if(name.startsWith('/api/')||name.startsWith('/.netlify/')){
    const h=name.endsWith('accounts')?accountsHandler:authority.handler
    const body=req.postDataBuffer()
    if(body&&req.postDataJSON()?.command?.type==='track')pins.push(req.postDataJSON().command.id)
    const out=await h(new Request(url,{method:req.method(),headers:req.headers(),...(body?{body}:{})}))
    return route.fulfill({status:out.status,headers:Object.fromEntries(out.headers),body:await out.text()})
   }
   const file=path.resolve(dist,'.'+name+(name.endsWith('/')?'index.html':''))
   if(!file.startsWith(dist+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    errors.push('Missing '+name);return route.fulfill({status:404,body:''})
   }
   return route.fulfill({path:file})
  })
  await ctx.addInitScript(({origin,user:s})=>{
   if(location.origin!==origin)return
   if(!localStorage.getItem('relay.account.v1'))localStorage.setItem('relay.account.v1',JSON.stringify(s))
   localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false}))
  },{origin,user:{token,username,displayName:username,revision:0,dirty:false}})
  page=await ctx.newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(60000)
  const dismiss=page.locator('#ferry-guide:not([hidden]) [data-fg-close]').first()
  await page.addLocatorHandler(dismiss,button=>button.tap())
  const get=q=>page.locator(q).first(),click=q=>get(q).click()
  const shot=name=>page.screenshot({path:path.join(artifacts,'research-'+name+'.png')})
  await page.goto(origin+'/campaign/',{waitUntil:'domcontentloaded'})
  await click('[data-pick="1"]')
  await click('.codex-preview summary')
  assert.match(await get('.codex-preview').innerText(),/Vesper.*Wisp/)
  await click('[data-pick="3"]')
  await click('.codex-preview summary')
  assert.match(await get('.codex-preview').innerText(),/Hail/)
  await click('[data-confirm]')
  await get('[data-rival]').waitFor()
  const starter=await profile()
  assert.equal(starter.profile.tracked,null)
  assert.equal(starter.profile.campaign.starterFaction,'frost')
  assert.equal(starter.profile.items.hail.level,1)
  assert.equal(starter.profile.items.sleet,undefined)
  const checkLayout=async()=>{
   const state=await page.evaluate(()=>{
    const scroll=document.querySelector('.body')
    return [document.documentElement.scrollWidth<=innerWidth+1,scroll.scrollWidth<=scroll.clientWidth+1]
   })
   assert.deepEqual(state,[true,true])
  }
  await checkLayout()
  await shot('trail-320')
  await click('[data-trail-faction="frost"]')
  await click('[data-go="mastery"]')
  const challenge='[data-rival="frost-icebound-gate"]'
  await get(challenge).waitFor()
  await checkLayout()
  assert.match(await get('.rival-meta').innerText(),/Narrows.*Normal/)
  const visible=await get(challenge).boundingBox()
  assert.ok(visible.y+visible.height<=(await get('.campaign-dock').boundingBox()).y+1,'Mastery requires no scroll')
  await shot('mastery-320')
  await get('[data-trail-faction="robots"]').press('Enter')
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.trailFaction),'robots')
  await click('.stop-mastery')
  await get('.stop-mastery[aria-pressed="true"]').waitFor()
  assert.equal(await page.locator('[data-rival]').count(),0)
  assert.match(await get('.rival-meta').innerText(),/Causeway.*Normal/)
  await click('[data-preview-faction="robots"]')
  await get('.squad-member .cardimage').waitFor()
  assert.match(await get('.gtitle').innerText(),/First Steps awaits/)
  await click('[data-go="campaign"]')
  await get('.research-shortcut').waitFor()
  await click('.research-shortcut')
  await get('[data-research-pin]').waitFor()
  // Research trains owned cards, so only a crew member already here is offered.
  const pick=await get('[data-research-pin]').getAttribute('data-research-pin'),pickName=catalog.byId[pick].name
  assert.ok(starter.profile.items[pick])
  await checkLayout()
  const pinRect=await get('[data-research-pin]').boundingBox(),dock=await get('.campaign-dock').boundingBox()
  assert.ok(pinRect.y+pinRect.height<=dock.y+1,'The pin button fits above the smallest phone dock')
  await shot('suggestion-320')
  assert.deepEqual(pins,[])
  await click('.research-back')
  assert.equal((await profile()).profile.tracked,null)
  await page.setViewportSize({width:390,height:844})
  await get('.research-shortcut').waitFor()
  await shot('trail-390')
  await click('[data-trail-faction="frost"]')
  await get(challenge).waitFor()
  await checkLayout()
  await shot('mastery-390')
  await click('.research-shortcut')
  await get('[data-research-pin]').waitFor()
  await shot('suggestion-390')
  await click('[data-research-pin]')
  await get('.research-delivery:not(.research-first) .research-target').waitFor()
  await click('.research-back')
  await get('.research-shortcut').waitFor()
  await page.reload({waitUntil:'domcontentloaded'})
  await get('.research-shortcut').waitFor()
  assert.match(await get('.research-shortcut').innerText(),new RegExp(pickName+'.*0\\s*/\\s*3','is'))
  const after=await profile()
  assert.deepEqual(pins,[pick])
  assert.equal(after.profile.tracked,pick)
  assert.equal(after.profile.stamps,0)
  assert.deepEqual(after.profile.items,starter.profile.items)
  assert.deepEqual(after.decks,starter.decks)
  console.log('Starter preview, skip, explicit pin of an owned card, persistence, cards and deck preservation passed')
  await page.goto(origin+'/?tab=factions',{waitUntil:'domcontentloaded'})
  await get('[data-open-faction="frost"]').waitFor()
  for(const faction of ['robots','aliens','squirrels','frost']){
   await click('[data-open-faction="'+faction+'"]')
   await get('[data-gallery="'+faction+'"] .gallery-pick').waitFor()
   if(faction!=='frost')await click('[data-faction-index]')
  }
  await click('[data-unit-info="permafrost"]')
  await click('[data-cp-tab="research"]')
  const gate=get('[data-research-state="locked"]')
  await gate.waitFor()
  assert.match(await gate.innerText(),/Unlock Permafrost from chests first/i)
  assert.match(await get('.crew-progression-host').innerText(),/Permafrost starts to drop after you enter Mushroom Grotto \(500 trophies\)/i)
  assert.equal(await page.locator('[data-cp-action="track"]').count(),0)
  await shot('gate-390')
  assert.deepEqual(pins,[pick])
  // Simulate a returning Frost owner who kept the first roster. Choice of
  // the newly available Hail Guard deck must be explicit, even on touch.
  const {grantMissing}=await import('../dist/progression/collection.js')
  const saved=store.rows.get('collections/'+username).data.profile
  grantMissing(catalog,saved,['snowcap'])
  await page.goto(origin+'/?tab=decks',{waitUntil:'domcontentloaded'})
  await click('#relay-dc-mytab')
  await click('[data-use-deck="assault_frost_easy"]')
  const active=get('[data-use-deck="assault_frost_easy"][aria-pressed=true]')
  await active.waitFor({state:'attached'})
  await click('[data-review-lineup="assault_frost_hail"]')
  await get('[data-use-deck="assault_frost_hail"]').waitFor()
  assert.equal(await active.count(),1)
  assert.equal(await get('.fc-new-lineup').count(),0)
  await page.reload({waitUntil:'domcontentloaded'})
  await click('#relay-dc-mytab')
  await active.waitFor({state:'attached'})
  assert.equal(await get('.fc-new-lineup').count(),0)
  console.log('Original Frost deck retained after viewing Hail Guard, once per account')
  await page.goto(origin+'/campaign/#mastery:frost',{waitUntil:'domcontentloaded'})
  await click(challenge)
  await page.waitForURL(u=>u.searchParams.get('campaign')==='battle',{waitUntil:'domcontentloaded'})
  await get('#tokens .unit .ff-token').waitFor()
  assert.equal((await profile()).campaign.active.opponentId,'frost-icebound-gate')
  console.log('Campaign mastery reachable on starter faction, other challenges locked until earned')
  assert.deepEqual(errors,[])
  console.log('Permafrost requires Mushroom Grotto, no rejected or automatic pin attempts')
 }catch(e){
  console.error(e.stack,errors.slice(0,4))
  if(page)console.error(await page.evaluate(()=>[document.body.innerText.slice(-520),[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).map(b=>b.id||b.className).slice(-15)]).catch(()=>[]))
  process.exitCode=1
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
