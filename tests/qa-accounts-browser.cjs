// Chromium phone emulation + SQLite-backed account and progression handlers over intercepted transport.
const assert = require('node:assert/strict')
const {playwright, browserLaunchOptions} = require('./browser-runtime.cjs')
const {localServices, username, password} = require('./ferry-journey.cjs')
const content = require('../dist/content.json')
const accountURL = 'https://relay-fixture.test/?tab=account'
const session = p => p.evaluate(() => JSON.parse(localStorage.getItem('relay.account.v1')))
const profile = (p, body) => p.evaluate(async body => {
  const {token} = JSON.parse(localStorage.getItem('relay.account.v1'))
  const r = await fetch('/api/accounts', {method:body?'POST':'GET',
    headers:{authorization:'Bearer '+token,'content-type':'application/json'},
    body:JSON.stringify(body)})
  if (!r.ok) throw Error('Account fixture response '+r.status)
  return r.json()
}, body)

async function fresh(browser,services) {
  const ctx = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    serviceWorkers:'block',reducedMotion:'reduce'})
  ctx.setDefaultTimeout(120000)
  await ctx.route('**/*',services.routeRequest)
  ctx.on('page',p => p.on('pageerror',e => services.errors.push(e.message)))
  ctx.on('response',r => {
    if (r.url().endsWith('/relay-accounts'))
      console.log(r.request().method() === 'POST' ? r.request().postDataJSON().op : 'read',r.status())
  })
  return ctx.newPage()
}

async function enter(p, create = false) {
  console.log('Opening account',create?'creation':'login')
  await p.goto(accountURL,{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#first-tutorial-skip,#acct-user')
  if (await p.isVisible('#first-tutorial-skip')) await p.click('#first-tutorial-skip')
  if (create) await p.click('[data-account-mode="create"]')
  await p.fill('#acct-user', username)
  await p.fill('#acct-pass', password)
  const guide = p.locator('#ferry-guide button').first()
  if (await guide.isVisible()) {
    await guide.click()
  }
  await Promise.all([
    p.waitForURL(u => u.searchParams.has('onboarding'), {waitUntil:'commit'}),
    p.click('#account-submit',{timeout:20000})
  ])
  if (create) {
    await p.click('[data-pick="0"]')
    await p.click('[data-confirm]')
    await p.waitForSelector('[data-rival]')
  } else {
    await p.waitForSelector('#battle')
  }
  assert.equal((await session(p)).username, username)
}

async function openAccount(p) {
  const loaded = p.waitForResponse(r => r.url().endsWith('/relay-accounts') &&
    r.request().method() === 'GET' && r.ok())
  await p.goto(accountURL,{waitUntil:'domcontentloaded'})
  await loaded
  await p.waitForSelector('#sign-out')
}

async function sync(p) {
  const saved = p.waitForResponse(r => r.url().endsWith('/relay-accounts') &&
    r.request().method() === 'POST' && r.request().postDataJSON().op === 'save' && r.ok())
  await p.click('#sync-now')
  const {profile} = await (await saved).json()
  await p.waitForFunction(rev => JSON.parse(localStorage.getItem('relay.account.v1'))?.revision === rev,profile.revision)
  return profile
}

// Start both devices on the same revision. Seed their pending offline edits
// independently, then let the normal startup, conflict and sync paths run.
async function sameDeck(a,b,id,otherId){
  const key='relay.decks.v3:acct:'+username.toLowerCase()
  const cached=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const save=r=>r.url().endsWith('/relay-accounts')&&r.request().method()==='POST'&&r.request().postDataJSON().op==='save'
  async function reconnect(p,statuses){
    const seen=[]
    const record=r=>{if(save(r))seen.push(r.status())}
    p.on('response',record)
    try{
      await openAccount(p)
      await p.waitForSelector('.sync-dot.synced')
      assert.deepEqual(seen,statuses)
      assert.equal((await session(p)).dirty,false)
    }finally{p.off('response',record)}
  }
  async function pending(p,start,edit){
    await openAccount(p)
    await p.waitForSelector('.sync-dot.synced')
    assert.equal((await session(p)).revision,start.revision)
    assert.deepEqual(await cached(p),start.decks)
    await p.evaluate(({key,decks})=>{
      localStorage.setItem(key,JSON.stringify(decks))
      const me=JSON.parse(localStorage.getItem('relay.account.v1'))
      localStorage.setItem('relay.account.v1',JSON.stringify({...me,dirty:true}))
    },{key,decks:edit(start.decks)})
  }
  // An equal timestamp keeps the server version under the existing merge policy.
  for(const [first,last,t1,t2] of [[a,b,10,11],[b,a,13,12],[a,b,14,14]]){
    const start=await profile(a)
    for(const [p,name,updatedAt] of [[first,'First',t1],[last,'Last',t2]]){
      await pending(p,start,list=>list.map(d=>d.id===id?{...d,name,updatedAt}:d))
    }
    await reconnect(first,[200])
    await reconnect(last,[409,200])
    const merged=await profile(last)
    assert.equal(merged.revision,start.revision+2)
    assert.equal(merged.decks.length,2)
    assert.deepEqual(merged.decks.find(d=>d.id===otherId),start.decks.find(d=>d.id===otherId))
    assert.deepEqual(merged.decks.find(d=>d.id===id),{
      ...start.decks.find(d=>d.id===id),name:t1>=t2?'First':'Last',updatedAt:Math.max(t1,t2)
    })
    assert.deepEqual(await cached(last),merged.decks)
    assert.deepEqual((await sync(last)).decks,merged.decks)
    await openAccount(first)
    assert.deepEqual(await cached(first),merged.decks)
    assert.equal((await session(first)).revision,(await profile(first)).revision)
    console.log('PASS same deck conflict, reconnect timestamps',t1,t2,'and subsequent sync and reload')
  }
  for(const deleteFirst of [true,false]){
    const extra={...content.assaultPresets[13],id:'temporary',updatedAt:15}
    const profileA=await profile(a)
    const {profile:start}=await profile(a,{op:'save',revision:profileA.revision,decks:[...profileA.decks,extra]})
    const name=deleteFirst?'Remote deletion':'Pending deletion'
    await pending(a,start,list=>list.filter(d=>d.id!==extra.id))
    await pending(b,start,list=>list.map(d=>d.id===id?{...d,name,updatedAt:deleteFirst?16:17}:d))
    const [first,last]=deleteFirst?[a,b]:[b,a]
    await reconnect(first,[200])
    await reconnect(last,[409,200])
    const result=await profile(last)
    assert.deepEqual(result.decks.map(d=>d.id).sort(),[id,otherId].sort())
    assert.equal(result.decks.find(d=>d.id===id).name,name)
    assert.deepEqual(await cached(last),result.decks)
    await openAccount(first)
    assert.deepEqual(await cached(first),result.decks)
    assert.deepEqual((await sync(first)).decks,result.decks)
    console.log('PASS',name,'and unrelated edit retained through conflict, reload and resync')
  }
}

// Make a legal starter deck in the builder, then duplicate only the fixture
// setup. All actions at the limit use the real controls and account handler.
async function deckCapacity(p,services){
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.evaluateAll(bs=>bs[0]?.click()))
  const tap=s=>p.locator(s).first().tap()
  const stored=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key+':acct:'+username.toLowerCase())
  const save=r=>r.url().endsWith('/relay-accounts')&&r.request().method()==='POST'&&r.request().postDataJSON().op==='save'
  const decks=async()=>{
    await p.goto(accountURL.replace('account','decks'),{waitUntil:'domcontentloaded'})
    await tap('#relay-dc-mytab')
    await p.locator('.dc-edit:visible').first().waitFor()
  }
  async function act(selector,status=200){
    const [r]=await Promise.all([p.waitForResponse(r=>save(r)&&r.status()!==409),tap(selector)])
    assert.equal(r.status(),status,selector)
    const data=await r.json()
    if(status===400){
      assert.equal(data.deckLimit,40)
      return
    }
    await p.waitForFunction(rev=>JSON.parse(localStorage.getItem('relay.account.v1')).revision===rev,data.profile.revision)
    return data.profile
  }
  async function verify(count,expected){
    const server=await profile(p)
    assert.equal(server.decks.length,count)
    assert.deepEqual(await stored('relay.decks.v3'),server.decks)
    assert.deepEqual(await stored('relay.activeDeck.v1'),server.activeDeck)
    const selected=await p.locator('.gd-use[aria-pressed=true]').getAttribute('data-use-deck')
    assert(selected)
    assert.equal(server.activeDeck.assault,selected)
    assert.equal(await p.locator('.dc-active-name span').first().textContent(),expected)
    return selected
  }
  await decks()
  await tap('.dc-edit:visible')
  await p.locator('#deck-name').fill('Starter Crew')
  const first=await act('#save-crew')
  const list=Array.from({length:40},(_,i)=>({...first.decks[0],id:'slot-'+i,name:'Deck '+i}))
  await profile(p,{op:'save',revision:first.revision,decks:list,activeDeck:{assault:'slot-0'}})
  await decks()
  await verify(40,'Deck 0')
  await tap('[data-jump=my-decks]')
  await tap('[data-copy-deck=slot-0]')
  await p.locator('#deck-name').fill('One over')
  // Refusing just the session marker must leave the builder editable.
  await p.evaluate(()=>{
    const original=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){
      if(k==='relay.account.v1')throw new DOMException('full','QuotaExceededError')
      return original.call(this,k,v)
    }
    window.resumeStorage=()=>{Storage.prototype.setItem=original}
  })
  await tap('#save-crew')
  await p.locator('#toast.show').filter({hasText:'could not be saved'}).waitFor()
  assert.equal(await p.inputValue('#deck-name'),'One over')
  assert.equal((await stored('relay.decks.v3')).length,40)
  await p.evaluate(()=>window.resumeStorage())
  console.log('PASS marker refusal preserves the draft for retry and the prior list')
  await act('#save-crew',400)
  await p.locator('#toast.show').filter({hasText:'40-deck limit'}).waitFor()
  await openAccount(p)
  await p.waitForSelector('.sync-dot.limit')
  assert.match(await p.locator('.audit-sync-copy').innerText(),/Remove a deck.*40-deck limit/)
  assert.equal((await session(p)).dirty,true)
  assert.equal((await profile(p)).decks.length,40)
  assert.equal((await stored('relay.decks.v3')).length,41)
  console.log('PASS limit explained on save and reload, retained 41 locally and 40 remotely')
  // Another writer updates the collection while this device is over capacity.
  const before=await profile(p)
  await profile(p,{op:'save',revision:before.revision,decks:before.decks.map(d=>
    d.id==='slot-4'?{...d,name:'Remote',updatedAt:d.updatedAt+1}:d)})
  await tap('#sign-out')
  await p.waitForSelector('#acct-user')
  assert.equal(await session(p),null)
  await enter(p)
  await Promise.all([p.waitForResponse(r=>save(r)&&r.status()===400),decks()])
  await tap('[data-jump=my-decks]')
  await tap('[data-delete-deck=slot-0]')
  await act('[data-confirm-delete=slot-0]')
  const id=await verify(40,'One over')
  assert.equal((await session(p)).dirty,false)
  assert.equal((await profile(p)).decks.find(d=>d.id==='slot-4').name,'Remote')
  console.log('PASS one deletion reconciles both writers after reauthentication')
  const remove=async()=>{
    await tap('[data-jump=my-decks]')
    await tap('[data-delete-deck="'+id+'"]')
    await act('[data-confirm-delete]')
    const fallback=await p.locator('.dc-active-name span').first().textContent()
    assert.notEqual(await verify(39,fallback),id)
    assert.equal(await stored('relay.crew.v1'),null)
  }
  await remove()
  await act('[data-undo-deck]')
  assert.equal(await verify(40,'One over'),id)
  await remove()
  await tap('[data-jump=my-decks]')
  await act('[data-use-deck=slot-1]')
  await act('[data-undo-deck]')
  assert.equal(await verify(40,'Deck 1'),'slot-1')
  await decks()
  await verify(40,'Deck 1')
  console.log('PASS sync recovery, active deletion, undo, intervening choice and reload')
  // The other device deletes this phone's active deck and picks a new
  // one. This phone removes a different deck without reloading first.
  const remote=await profile(p)
  await profile(p,{op:'save',revision:remote.revision,decks:remote.decks.filter(d=>d.id!=='slot-1'),activeDeck:{assault:'slot-2'}})
  await tap('[data-jump=my-decks]')
  await tap('[data-delete-deck=slot-3]')
  const writes=[]
  const record=r=>{if(save(r))writes.push(r.status())}
  p.on('response',record)
  const saved=p.waitForResponse(r=>save(r)&&r.ok())
  await tap('[data-confirm-delete]')
  const {profile:latest}=await (await saved).json()
  p.off('response',record)
  assert.deepEqual(writes,[409,200])
  await p.waitForFunction(rev=>JSON.parse(localStorage.getItem('relay.account.v1')).revision===rev,latest.revision)
  assert.equal(await verify(38,'Deck 2'),'slot-2')
  assert.equal(await p.locator('[data-delete-deck=slot-1]').count(),0)
  assert.equal(await p.locator('[data-delete-deck=slot-3]').count(),0)
  console.log('PASS two deletions and replacement selection visible without reload')

  // Hold the successful SQLite reply while the player taps Undo.
  const ready=Promise.withResolvers(),release=Promise.withResolvers()
  let hold=true
  await p.route('**/relay-accounts',route=>{
    const req=route.request()
    if(!hold||req.method()!=='POST'||req.postDataJSON().op!=='save')return route.fallback()
    hold=false
    return services.routeRequest({request:()=>req,fulfill:async response=>{
      ready.resolve(response.status)
      await release.promise
      await route.fulfill(response)
    }})
  })
  await tap('[data-jump=my-decks]')
  await tap('[data-delete-deck=slot-2]')
  await tap('[data-confirm-delete]')
  try{
    assert.equal(await ready.promise,200)
    await act('[data-undo-deck]')
    await verify(38,'Deck 2')
  }finally{release.resolve()}
  await decks()
  await verify(38,'Deck 2')
  console.log('PASS Undo overtakes delete reply and still restores the selected deck on reload')
}

// A single browser profile can hold a guest lineup and a different signed-in
// one. Check what a returning player sees in each mode, not just list lengths.
async function deckScope(p){
  const tap=selector=>p.locator(selector).first().tap()
  const read=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const choices='relay.activeDeck.v1',settings='relay.settings.v1',recipes='relay.decks.v3'
  const owner=':acct:'+username.toLowerCase()
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.evaluateAll(bs=>bs[0]?.click()))
  async function decks(){
    await p.goto(accountURL.replace('account','decks'),{waitUntil:'domcontentloaded'})
    await tap('#relay-dc-mytab')
    await p.locator('.dc-edit:visible').first().waitFor()
  }
  async function mode(m){
    const selector='[data-objective="'+m+'"]'
    if(await p.getAttribute(selector,'aria-checked')!=='true')await tap(selector)
    await p.locator(selector+'[aria-checked=true]').first().waitFor()
  }
  async function verify(label,expected){
    for(const [key,title] of [['assault','Assault'],['heist','Heist']]){
      await mode(key)
      assert.equal(await p.locator('.dc-active-name span').first().textContent(),label+' '+title)
      assert.equal(await p.locator('.gd-use[aria-pressed=true]').getAttribute('data-use-deck'),expected[key])
      assert.equal(await p.locator('[data-delete-deck]').count(),1)
    }
  }
  async function create(label,suffix){
    await decks()
    for(const [key,title] of [['assault','Assault'],['heist','Heist']]){
      await mode(key)
      await tap('.dc-edit:visible')
      await p.locator('#deck-name').fill(label+' '+title)
      await tap('#save-crew')
      await p.locator('.dc-active-name span').first().waitFor()
      await p.waitForFunction(()=>!JSON.parse(localStorage.getItem('relay.account.v1'))?.dirty)
    }
    const selected=await read(choices+suffix)
    const saved=await read(recipes+suffix)
    assert.equal(saved.length,2)
    assert.equal(saved.find(d=>d.id===selected.assault).characters.length,4)
    assert.equal(saved.find(d=>d.id===selected.heist).characters.length,3)
    await decks()
    await verify(label,selected)
    return selected
  }
  await p.goto(accountURL,{waitUntil:'domcontentloaded'})
  await tap('#first-tutorial-skip')
  const guest=await create('Guest','')
  const originals=await read(recipes)
  console.log('PASS guest Assault and Heist recipes and active choices through reload')
  await enter(p,true)
  const signed=await create('Account',owner)
  assert.deepEqual((await profile(p)).activeDeck,signed)
  assert.deepEqual(await read(choices),guest)
  assert.deepEqual((await read(settings)).activeDeck,guest)
  await openAccount(p)
  await tap('#sign-out')
  await p.waitForSelector('#acct-user')
  assert.equal(await session(p),null)
  await decks()
  await verify('Guest',guest)
  assert.deepEqual(await read(recipes),originals)
  assert.deepEqual(await read(choices+owner),signed)
  console.log('PASS sign-out restores both guest choices and keeps the account separate')

  // Older clients could leave account IDs in device preferences, even though
  // the dedicated guest choices and recipes were still on disk.
  await p.evaluate(({settings,signed})=>{
    const value=JSON.parse(localStorage.getItem(settings))
    localStorage.setItem(settings,JSON.stringify({...value,activeDeck:signed}))
  },{settings,signed})
  await decks()
  await verify('Guest',guest)
  await p.evaluate(({settings,choices,guest})=>{
    const value=JSON.parse(localStorage.getItem(settings))
    localStorage.setItem(settings,JSON.stringify({...value,activeDeck:guest}))
    localStorage.removeItem(choices)
  },{settings,choices,guest})
  await decks()
  await verify('Guest',guest)
  await p.evaluate(key=>localStorage.setItem(key,'bad json'),choices)
  await decks()
  await verify('Guest',guest)
  assert.deepEqual(await read(recipes),originals)
  console.log('PASS stale preferences, settings-only save and unreadable selection cache')
  await p.evaluate(({key,guest})=>localStorage.setItem(key,JSON.stringify(guest)),{key:choices,guest})
  await enter(p)
  await decks()
  await verify('Account',signed)
  assert.deepEqual((await profile(p)).activeDeck,signed)
  console.log('PASS both account lineups return on sign-in')

  // Revoke only this fixture's server session. The expired save must be
  // recoverable without ever writing the account's list into guest storage.
  await mode('assault')
  await tap('.dc-edit:visible')
  await p.locator('#deck-name').fill('Pending at expiry')
  await profile(p,{op:'logout'})
  const lost=p.waitForResponse(r=>r.url().endsWith('/relay-accounts')&&
    r.request().method()==='POST'&&r.request().postDataJSON().op==='save')
  await tap('#save-crew')
  assert.equal((await lost).status(),401)
  await p.waitForSelector('#acct-user')
  assert.match(await p.innerText('#account-error'),/session expired/i)
  assert.equal(await session(p),null)
  assert.deepEqual(await read(recipes),originals)
  assert.equal((await read(recipes+owner)).find(d=>d.id===signed.assault).name,'Pending at expiry')
  // Remain in the same document, where the obsolete account deck used to
  // remain visible even as the first guest write replaced all prior recipes.
  await tap('[data-home-tab=decks]')
  await tap('#relay-dc-mytab')
  await verify('Guest',guest)
  await tap('.dc-edit:visible')
  await p.locator('#deck-name').fill('Revised guest')
  await tap('#save-crew')
  await p.locator('.dc-active-name span').first().waitFor()
  const revised=await read(recipes)
  assert.equal(revised.length,2)
  assert.equal(revised.find(d=>d.id===guest.heist).name,'Revised guest')
  assert.deepEqual(revised.find(d=>d.id===guest.assault),originals.find(d=>d.id===guest.assault))
  console.log('PASS expired session restores both guest decks before a same-page Heist edit')
  await enter(p)
  await decks()
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('relay.account.v1'))?.dirty===false)
  const restored=await profile(p)
  assert.deepEqual(restored.activeDeck,signed)
  assert.equal(restored.decks.length,2)
  assert.equal(restored.decks.find(d=>d.id===signed.assault).name,'Pending at expiry')
  assert.equal(restored.decks.find(d=>d.id===signed.heist).name,'Account Heist')
  assert.deepEqual(await read(recipes),revised)
  console.log('PASS rejected account save recovered on login, guest edits remain private')
}

async function setupAfterEditor(p) {
  p.setDefaultTimeout(15000)
  const tap=s=>p.locator(s).first().tap()
  const choose=(group,value)=>tap('[data-choice-group="'+group+'"][data-val="'+value+'"]')
  const options=()=>p.evaluate(()=>Object.fromEntries(['collection-mode','mode-select','first-select','map-select','rival-select','difficulty-select'].map(id=>[id,document.getElementById(id).value])))
  await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),b=>b.evaluate(e=>e.click()))
  await p.goto(new URL('/',accountURL).href)
  if(!await p.isVisible('#quick-play'))await tap('#home-more')
  await tap('#quick-play')
  assert.equal((await options())['collection-mode'],'owned')
  for(const [rule,opponent] of [['practice','solo'],['practice','local'],['local','local']]){
    await choose('collection-mode',rule)
    await choose('first-select','N')
    if(rule==='practice')await choose('mode-select',opponent)
    const before=await options()
    await tap('#setup-ai-opponents')
    await tap('#ai-rival-back')
    assert.deepEqual(await options(),before,'opponent picker preserves all setup options')
    assert.equal(before['collection-mode'],rule)
    assert.equal(before['mode-select'],opponent)
    for(const action of ['back-setup','save-crew']){
      await tap('#edit-crew')
      const name=rule+' '+opponent+' test'
      if(action==='save-crew')await p.fill('#deck-name',name)
      await tap('#'+action)
      await p.waitForSelector('#start-match')
      const after=await options()
      console.log(rule,action,'returned to',after['collection-mode'],after['mode-select'])
      assert.deepEqual(after,before)
      if(action==='save-crew')assert.ok((await p.innerText('#squad-select option:checked')).includes(name))
      assert.equal(await p.locator('[data-choice-group=collection-mode][aria-checked=true]').getAttribute('data-val'),rule)
      assert.match(await p.innerText('#collection-mode-note'),/no rewards/i)
    }
  }
  await tap('#start-match')
  await p.locator('#battle-entry').waitFor({state:'detached'})
  const game=await p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('relay.match.v7')).map(k=>JSON.parse(localStorage.getItem(k))?.state).find(s=>s?.mode==='local'))
  assert.equal(game?.firstTeam,'N')
  assert.equal(game?.activeTeam,'N')
  assert.ok(!game.cabinetRun)
  await tap('#end-turn')
  if(await p.isVisible('#confirm'))await tap('#confirm')
  await p.waitForSelector('.handover #ready')
  assert.match(await p.innerText('.handover h2'),/South/)
  await tap('#ready')
  await p.waitForSelector('.handover',{state:'detached'})
  console.log('PASS local match starts North and hands over to South after a saved edit')
}

async function main() {
  const services = await localServices()
  const browser = await playwright.chromium.launch(browserLaunchOptions())
  try {
    const a = await fresh(browser, services)
    if(process.argv.includes('--scope')){
      await deckScope(a)
      assert.deepEqual(services.errors,[])
      return
    }
    await enter(a, true)
    if(process.argv.includes('--setup')){
      await setupAfterEditor(a)
      assert.deepEqual(services.errors,[])
      return
    }
    if(process.argv.includes('--capacity')){
      await deckCapacity(a,services)
      assert.deepEqual(services.errors,[])
      return
    }
    await openAccount(a)
    const deck = {...content.assaultPresets[11], id:'deck-11', updatedAt:5}
    const before = await profile(a)
    await profile(a,{op:'save',revision:before.revision,decks:[deck],activeDeck:{assault:deck.id}})
    const b = await fresh(browser, services)
    await enter(b)
    await openAccount(b)
    assert.ok((await session(a)).token !== (await session(b)).token,'device sessions must differ')
    assert.deepEqual((await profile(b)).decks.map(d=>d.id),[deck.id])
    console.log('PASS registration, starter, second device login and existing deck')
    await openAccount(a)
    const stale = await a.context().newPage()
    await openAccount(stale)
    const old = await session(a)
    // Inject sustained contention for the first request only. The explicit
    // retry must revoke the original session without touching device B.
    let attempts=0
    await a.route('**/relay-accounts',route=>{
      const r=route.request()
      if(r.method()==='POST' && r.postDataJSON().op==='logout' && ++attempts===1)
        return route.fulfill({status:409,json:{error:'Simulated write conflict'}})
      return route.fallback()
    })
    await a.tap('#sign-out')
    await a.waitForSelector('#logout-retry',{timeout:15000})
    assert.equal(await session(a),null)
    assert.match(await a.locator('#modal-root [role=alert]').innerText(),/may still be active/)
    const checkOld=()=>a.evaluate(async token=>(await fetch('/api/accounts',{
      headers:{authorization:'Bearer '+token},cache:'no-store'
    })).status,old.token)
    assert.equal(await checkOld(),200)
    await a.tap('#logout-retry')
    await a.waitForSelector('#acct-user')
    assert.equal(attempts,2)
    assert.equal(await checkOld(),401)
    console.log('PASS unconfirmed logout warned, explicit retry revoked original session')
    assert.ok((await session(a)) === null,'local sign-out left a session')
    assert.equal((await profile(b)).username, username)
    await enter(a)
    await openAccount(a)
    const replacement = await session(a)
    assert.ok(old.token !== replacement.token,'replacement login must rotate the session')
    console.log('PASS sign out, independent device remains signed in, sign back in')
    if (await stale.isVisible('#sign-out')) await stale.click('#sign-out')
    await stale.waitForLoadState('domcontentloaded')
    const survived = (await session(a))?.token === replacement.token
    console.log('Stale tab sign-out preserved replacement session:',survived)
    const extra = {...content.assaultPresets[12], id:'deck-12',updatedAt:6}
    const current = await profile(b)
    await profile(b,{op:'save',revision:current.revision,decks:[deck,extra],activeDeck:{assault:extra.id}})
    const first = await sync(b)
    const second = await sync(b)
    console.log('Deck IDs after conflict then repeated Sync now:',first.decks.map(d=>d.id),second.decks.map(d=>d.id))
    assert.deepEqual(first.decks.map(d=>d.id).sort(),[deck.id,extra.id])
    assert.deepEqual(second.decks.map(d=>d.id).sort(),[deck.id,extra.id])
    assert.ok(survived,'Stale tab erased the newer login')
    await openAccount(b)
    assert.deepEqual((await profile(b)).decks.map(d=>d.id).sort(),[deck.id,extra.id])

    await sameDeck(a,b,deck.id,extra.id)

    // Seed the legacy dirty flag and its per-account deck cache, without relying on
    // a successful prior upload. The server and the guest have different decks.
    const pending = {...content.assaultPresets[13],id:'deck-13',updatedAt:7}
    const guest = {...content.assaultPresets[14],id:'guest-deck',updatedAt:8}
    const scoped = 'relay.decks.v3:acct:'+username.toLowerCase()
    const readLocal = () => b.evaluate(key=>JSON.parse(localStorage.getItem(key)).map(d=>d.id),scoped)
    await b.evaluate(({key,pending,guest})=>{
      const me=JSON.parse(localStorage.getItem('relay.account.v1'))
      localStorage.setItem(key,JSON.stringify([...JSON.parse(localStorage.getItem(key)),pending]))
      localStorage.setItem('relay.decks.v3',JSON.stringify([guest]))
      localStorage.setItem('relay.activeDeck.v1:acct:'+me.username.toLowerCase(),JSON.stringify({assault:pending.id}))
      localStorage.setItem('relay.account.v1',JSON.stringify({...me,dirty:true}))
    },{key:scoped,pending,guest})
    const isSave = r=>r.url().endsWith('/relay-accounts') && r.method()==='POST' && r.postDataJSON().op==='save'
    const offline = route => isSave(route.request()) ? route.fulfill({status:503,json:{error:'fixture offline'}}) : route.fallback()
    await b.route('**/relay-accounts',offline)
    const attempt = b.waitForRequest(isSave)
    await openAccount(b)
    const expected = [deck.id,extra.id,pending.id]
    assert.deepEqual((await attempt).postDataJSON().decks.map(d=>d.id).sort(),expected)
    assert.deepEqual((await readLocal()).sort(),expected)
    await b.waitForSelector('.sync-dot.offline')
    assert.equal((await session(b)).dirty,true)
    await b.unroute('**/relay-accounts',offline)
    const remote = {...content.assaultPresets[14],id:'deck-14',updatedAt:9}
    const server = await profile(a)
    await profile(a,{op:'save',revision:server.revision,decks:[...server.decks,remote]})
    const resumed = b.waitForResponse(r=>isSave(r.request()) && r.ok())
    await openAccount(b)
    await resumed
    await b.waitForFunction(()=>!JSON.parse(localStorage.getItem('relay.account.v1')).dirty)
    const all=[...expected,remote.id]
    assert.deepEqual((await readLocal()).sort(),all)
    assert.deepEqual((await sync(b)).decks.map(d=>d.id).sort(),all)
    await openAccount(b)
    const restored=await profile(b)
    assert.deepEqual(restored.decks.map(d=>d.id).sort(),all)
    assert.equal(restored.activeDeck.assault,pending.id)
    assert.deepEqual((await readLocal()).sort(),all)
    assert.equal((await session(b)).revision,restored.revision)
    console.log('PASS dirty startup, offline failure, conflict, repeated sync, isolated guest and reload')
    await b.waitForSelector('.sync-dot.synced')
    assert.match(await b.innerText('.audit-sync-copy'),/4 saved deck recipes synced/)

    // An invalid or missing list must not be mistaken for an intentional delete.
    const prime = list=>b.evaluate(({key,list})=>{
      const me=JSON.parse(localStorage.getItem('relay.account.v1'))
      localStorage.setItem(key,JSON.stringify(list))
      localStorage.setItem('relay.account.v1',JSON.stringify({...me,dirty:true}))
    },{key:scoped,list})
    const broken=[pending,{id:'incomplete'}]
    await prime(broken)
    await openAccount(b)
    await b.waitForSelector('.sync-dot.blocked')
    await b.click('#sync-now')
    assert.deepEqual(await readLocal(),broken.map(d=>d.id))
    assert.equal((await profile(b)).revision,restored.revision)
    assert.equal((await session(b)).dirty,true)
    await prime([])
    await openAccount(b)
    await b.waitForSelector('.sync-dot.synced')
    assert.deepEqual((await profile(b)).decks,[])
    assert.equal((await session(b)).dirty,false)
    console.log('PASS invalid cache held for recovery, explicit empty list respected')
    assert.deepEqual(services.errors,[])
  } finally {
    await browser.close()
    services.close()
  }
}
main().catch(e => {console.error(e);process.exitCode=1})
