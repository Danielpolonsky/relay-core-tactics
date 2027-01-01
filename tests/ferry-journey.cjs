// Offline end-to-end journey. Only the transport, clock, seed and random
// source are controlled. The real handlers own the profile, bot and rewards.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { DatabaseSync } = require('node:sqlite')
const { playwright, browserLaunchOptions } = require('./browser-runtime.cjs')
const stages = ['squirrels-stash-keepers','squirrels-burrow-watch']
const origin = 'https://relay-fixture.test'
const dist = path.resolve(__dirname,'../dist')
const mime = {'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.ttf':'font/ttf','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'}
const username='ferry_journey',password='offline-fixture-password'
// --brief-win compresses only the fixture clock so a contested Campaign win
// clears its stage but misses the minimum elapsed time for an earned chest.
const unlock=process.argv.includes('--unlock')
async function campaignShot(p,name){
  const dir=process.env.RELAY_CAMPAIGN_OUT
  if(!dir)return
  fs.mkdirSync(dir,{recursive:true})
  await p.screenshot({path:path.join(dir,name+'.png')})
}
const briefWin=process.argv.includes('--brief-win')

async function localServices(){
  const {createProgressionAuthority}=await import('../server/progression-authority.mjs')
  const {createAccountsHandler}=await import('../server/accounts.mjs')
  const {createRoomsHandler}=await import('../server/rooms.mjs')
  const {cloudflareStore}=await import('../server/cloudflare-store.mjs')
  const {releaseProgressionCatalog}=await import('../server/progression-catalog.mjs')
  const {createGoogleAuthHandler}=await import('../server/google-auth.mjs')
  const {LIVE_REWARD_POLICY}=await import('../server/release-economy.mjs')
  const sqlite=new DatabaseSync(':memory:')
  sqlite.exec(fs.readFileSync(path.join(__dirname,'../migrations/0001_relay_records.sql'),'utf8'))
  const db={withSession(){return this},prepare(sql){
    return {bind(...args){return {async first(){return sqlite.prepare(sql).get(...args)||null}}}}
  }}
  let time=Date.now(),n=0,seed=1357
  const now=()=>time
  const store=id=>cloudflareStore(db,id)
  const accounts=createAccountsHandler(store('accounts'),{now})
  const google=createGoogleAuthHandler({accountStore:store('accounts'),providerStore:store('google'),config:null})
  const catalog=releaseProgressionCatalog()
  const authority=createProgressionAuthority({store:store('progression'),accountsHandler:accounts,catalog,
    policy:LIVE_REWARD_POLICY,now,rng:()=>0,
    journalOptions:{seedFor:()=>seed,firstFor:()=>seed%2?'N':'S'},
    matchmakerOptions:{idFor:()=>('journey-'+String(++n).padStart(10,'0')),coin:()=>0}})
  const rooms=createRoomsHandler(store('rooms'),{now,collectionService:authority.collectionRoomService})
  const handlers={'/api/auth/google/status':google,'/.netlify/functions/relay-accounts':accounts,'/api/accounts':accounts,
    '/.netlify/functions/relay-rooms':rooms,'/api/rooms':rooms,'/api/progression':authority.handler,
    '/api/ranked':authority.handler,'/api/chests':authority.handler}
  const errors=[]
  async function routeRequest(route){
    const rq=route.request(),url=new URL(rq.url())
    if(url.origin!==origin)return route.abort('blockedbyclient')
    const handler=handlers[url.pathname]
    if(handler){
      time+=briefWin?25:1600
      try{
        const body=rq.postDataBuffer()
        const res=await handler(new Request(url,{method:rq.method(),headers:rq.headers(),...(body?{body}:{})}))
        // Reproduce a concession during the interval between the server move
        // and its response arriving at the phone.
        if(process.argv.includes('--slow-ai')&&url.pathname==='/api/ranked'&&body&&rq.postDataJSON().op==='advance'&&rq.postDataJSON().revision===0){
          await new Promise(done=>setTimeout(done,4300))
        }
        return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())})
      }catch(e){
        errors.push(url.pathname+' '+e.message)
        return route.fulfill({status:500,body:'Local test handler error'})
      }
    }
    const name=decodeURIComponent(url.pathname)
    const file=path.resolve(dist,'.'+name+(name.endsWith('/')?'index.html':''))
    if(!file.startsWith(dist+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      errors.push('Unexpected request: '+name)
      return route.fulfill({status:404,body:'Not found'})
    }
    return route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)})
  }
  return {routeRequest,errors,catalog,journal:authority.journal,nextSeed:()=>seed++,close:()=>sqlite.close()}
}

async function api(p,endpoint='/api/progression',body){
  const {code,payload}=await p.evaluate(async({endpoint,body})=>{
    const session=JSON.parse(localStorage.getItem('relay.account.v1'))
    const response=await fetch(endpoint,{method:body?'POST':'GET',
      headers:{authorization:'Bearer '+session.token,'content-type':'application/json'},
      ...(body?{body:JSON.stringify(body)}:{})})
    return {code:response.status,payload:await response.json()}
  },{endpoint,body})
  assert.equal(code,200,endpoint+' '+(payload.error||payload.message||code))
  return payload
}

async function fresh(browser,services){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,
    serviceWorkers:'block',reducedMotion:process.argv.includes('--full-motion')?'no-preference':'reduce',deviceScaleFactor:1})
  await ctx.route('**/*',services.routeRequest)
  const p=await ctx.newPage()
  p.setDefaultTimeout(25000)
  // First-visit guides can cover the stage selector. Dismiss through the
  // same control a player uses, without modifying their onboarding record.
  const dismiss=p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first()
  await p.addLocatorHandler(dismiss,async button=>button.tap())
  p.on('pageerror',e=>services.errors.push(e.message))
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
  return p
}
const button=(p,q)=>p.locator(q).first()
const click=(p,q)=>button(p,q).click()
const visible=(p,q)=>button(p,q).waitFor({state:'visible'})
async function account(p,create){
  await click(p,'#home-account-entry')
  if(create)await click(p,'[data-account-mode=create]')
  await p.fill('#acct-user',username)
  await p.fill('#acct-pass',password)
  await click(p,'#account-submit')
  await p.waitForFunction(()=>!!JSON.parse(localStorage.getItem('relay.account.v1')||'null')?.token)
}

async function play(p,services,game){
  const {createBot}=await import('../dist/bot.js')
  const player=createBot()
  console.log('Campaign',stages[game])
  const target='[data-rival="'+stages[game]+'"]'
  if(!await button(p,target).isVisible())await click(p,'[data-trail-faction="squirrels"]')
  if(unlock)await campaignShot(p,'campaign-'+game)
  await click(p,target)
  await p.waitForURL(u=>u.searchParams.get('campaign')==='battle',{waitUntil:'domcontentloaded'})
  await visible(p,'#tokens .ff-token')
  if(unlock){
    const before=(await api(p,'/api/ranked?snapshot=1')).room
    await p.reload({waitUntil:'domcontentloaded'})
    await visible(p,'#tokens .ff-token')
    const resumed=(await api(p,'/api/ranked?snapshot=1')).room
    assert.equal(resumed.id,before.id)
    assert.equal(resumed.stageId,stages[game])
    assert.ok(resumed.revision>=before.revision)
    console.log('Campaign battle resumed',resumed.stageId)
  }
  await click(p,'#menu')
  await click(p,'#online-home')
  await visible(p,'#battle')
  return finishStage(p,services,game,player,0)
}

async function finishStage(p,services,game,player,attempt){
  // The same strategy used by ferry-progress-account.test.mjs adapts to
  // current balance. The player bot searches only the acting seat's visible
  // cards. Its commands travel through the authenticated browser endpoint.
  let packet=await api(p,'/api/ranked?snapshot=1'),step=0
  for(let i=0;i<600&&packet.room.phase==='playing';i++){
    const live=packet.room
    if(live.state.activeTeam==='S'){
      const {state}=await services.journal.serverSnapshot(live.id)
      const command=player({...state,difficulty:'standard',botOpponentId:null})
      step++
      packet=await api(p,'/api/ranked',{op:'command',matchId:live.id,revision:live.revision,
        requestId:'ferry-move-'+game+'-'+attempt+'-'+String(step).padStart(6,'0'),command})
    }else packet=await api(p,'/api/ranked',{op:'advance',matchId:live.id,revision:live.revision})
  }
  assert.equal(packet.room.phase,'ended')
  for(let n=0;n<100&&packet.rewardPending;n++)packet=await api(p,'/api/ranked?snapshot=1')
  assert.equal(packet.rewardPending,false)
  if(unlock&&packet.room.state.winner!=='S'&&attempt<2){
    const current=await api(p),track=current.campaign.tracks.find(t=>t.faction==='squirrels')
    assert.deepEqual(current.profile.campaign.clears,stages.slice(0,game))
    assert.equal(track.owned,false)
    assert.equal(track.mastery.status,'locked')
    assert.equal(packet.reward.receipt.chestId,null)
    console.log('Loss retained prior clears, no chest, faction and mastery still locked')
    await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
    await visible(p,'#battle')
    if(!await button(p,'#resume-online').isVisible())await click(p,'.art-settings summary')
    await click(p,'#resume-online')
    await visible(p,'#online-retry')
    await campaignShot(p,'lost-'+game)
    services.nextSeed()
    await click(p,'#online-retry')
    await p.locator('#online-retry').waitFor({state:'detached'})
    await visible(p,'#tokens .ff-token')
    const retry=(await api(p,'/api/ranked?snapshot=1')).room
    assert.notEqual(retry.id,packet.room.id)
    assert.equal(retry.stageId,stages[game])
    await click(p,'#menu')
    await click(p,'#online-home')
    await visible(p,'#battle')
    const {createBot}=await import('../dist/bot.js')
    return finishStage(p,services,game,createBot(),attempt+1)
  }
  assert.equal(packet.room.state.winner,'S')
  assert.ok(packet.reward.receipt.campaign.firstClear)
  if(briefWin){
    assert.equal(packet.reward.receipt.reason,'insufficient-participation')
    assert.equal(packet.reward.receipt.chestId,null)
  }
  console.log('First clear awarded after '+step+' commands')
  const profile=await api(p)
  assert.equal(profile.campaign.tracks.find(t=>t.faction==='squirrels').cleared,game+1)
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
  await visible(p,'#battle')
  if(!await button(p,'#resume-online').isVisible())await click(p,'.art-settings summary')
  await click(p,'#resume-online')
  if(packet.reward.receipt.chestId){
    await visible(p,'[data-chest-view="victory"]')
    if(unlock)await campaignShot(p,'victory-'+game)
    await click(p,'[data-ch-action="open"]')
    await visible(p,'[data-chest-view="reveal"] .ferry-card')
    await click(p,'[data-ch-action="continue"]')
    await visible(p,'[data-chest-view="recap"]')
    assert.ok((await api(p)).inventory.chests.some(c=>c.status==='opened'))
    await click(p,'[data-ch-action="done"]')
    console.log('Earned chest opened in UI')
  }else{
    if(briefWin){
      await p.setViewportSize({width:320,height:568})
      await visible(p,'#online-home')
      const text=await button(p,'.result-sheet').innerText()
      assert.match(text,/Rival cleared.*No chest.*too short.*too little combat/i)
      assert.equal(await p.locator('#online-retry').count(),0)
      const back=await button(p,'#online-home').boundingBox()
      assert.ok(back.y+back.height<=568,'Back to Campaign must fit on a short phone')
      if(process.env.RELAY_RECEIPT_SHOT)await p.screenshot({path:process.env.RELAY_RECEIPT_SHOT})
    }
    await click(p,'#online-home')
  }
  // Leaving the receipt reloads the campaign route. Keep subsequent reads
  // on that new document, after navigation and account restoration.
  await p.waitForURL(url=>url.pathname==='/campaign/',{waitUntil:'domcontentloaded'})
}

async function main(){
  const {viewItem}=await import('../dist/progression/collection.js')
  const services=await localServices()
  const executablePath=process.env.RELAY_BROWSER_EXE
  const browser=await playwright.chromium.launch(executablePath?{executablePath,headless:true}:browserLaunchOptions())
  let p
  try {
    p=await fresh(browser,services)
    console.log('Opening new player prompt')
    await visible(p,'#first-tutorial-start')
    await click(p,'#first-tutorial-skip')
    await visible(p,'#battle')
    assert.equal(await p.evaluate(()=>localStorage.getItem('relay.first-visit-tutorial.v1')),'skip')
    await p.reload({waitUntil:'domcontentloaded'})
    await visible(p,'#battle')
    assert.equal(await p.locator('#first-tutorial-start').count(),0)
    console.log('Skip persisted. Creating isolated account')
    await account(p,true)
    await visible(p,'[data-pick="0"]')
    if(unlock)await campaignShot(p,'starter')
    assert.ok((await api(p)).campaign.needsStarter)
    await click(p,'[data-pick="0"]')
    await click(p,'[data-confirm]')
    await visible(p,'[data-rival]')
    const initial=await api(p)
    assert.deepEqual(initial.campaign.tracks.filter(t=>t.owned).map(t=>t.faction),['robots'])
    if(briefWin){
      await play(p,services,0)
      await visible(p,'[data-rival="'+stages[1]+'"]')
      const after=await api(p)
      assert.equal(after.inventory.chests.length,0)
      assert.deepEqual(after.profile.campaign.clears,[stages[0]])
      assert.deepEqual(services.errors,[])
      console.log('Brief win explained at 320px. Second rival available without a chest or upgrade.')
      return
    }
    if(process.argv.includes('--retry')){
      const stage=stages[0],target='[data-rival="'+stage+'"]'
      if(!await button(p,target).isVisible())await click(p,'[data-trail-faction="squirrels"]')
      await p.addInitScript(()=>{
       const events=window.presented=[]
       const note=name=>events.push({name,ms:Math.round(performance.now())})
       const io=window.fetch
       window.fetch=function(path,init){
        if(init?.body&&typeof init.body==='string'&&init.body.includes('"op":"advance"'))note('advance')
        return io.apply(this,arguments)
       }
       new MutationObserver(changes=>{
        for(const c of changes){
         for(const n of c.addedNodes)if(['battle-entry','match-turn-note'].includes(n.id))note(n.id+' in')
         for(const n of c.removedNodes)if(['battle-entry','match-turn-note','relay-boot'].includes(n.id))note(n.id+' out')
        }
       }).observe(document,{subtree:true,childList:true})
      })
      await click(p,target)
      await p.waitForURL(u=>u.searchParams.get('campaign')==='battle',{waitUntil:'domcontentloaded'})
      await visible(p,'#tokens .ff-token')
      const prior=(await api(p,'/api/ranked?snapshot=1')).room
      assert.equal(prior.stageId,stage)
      assert.equal(prior.revision,0)
      assert.equal(prior.aiAdvance,true)
      await p.waitForFunction(()=>window.presented.some(e=>e.name==='advance'))
      const timeline=await p.evaluate(()=>window.presented)
      assert.deepEqual(timeline.slice(0,6).map(e=>e.name),['relay-boot out','battle-entry in','battle-entry out','match-turn-note in','match-turn-note out','advance'])
      console.log('Campaign opening',timeline.slice(0,6))
      await click(p,'#menu')
      await click(p,'#online-concede')
      await click(p,'#confirm-concede')
      await visible(p,'#online-retry')
      assert.match(await p.locator('.result-sheet').innerText(),/You conceded/i)
      assert.equal(await p.locator('#online-campaign').count(),0)
      await p.screenshot({path:path.resolve(__dirname,'../artifacts/studio/first-loss.png')})
      await click(p,'#online-retry')
      await p.locator('#online-retry').waitFor({state:'detached'})
      await visible(p,'#tokens .ff-token')
      const next=(await api(p,'/api/ranked?snapshot=1')).room
      assert.equal(next.kind,'campaign')
      assert.equal(next.stageId,stage)
      assert.notEqual(next.id,prior.id)
      await p.waitForFunction(()=>window.presented.filter(e=>e.name==='battle-entry in').length===2)
      await p.reload({waitUntil:'domcontentloaded'})
      await visible(p,'#tokens .ff-token')
      await p.locator('#relay-boot').waitFor({state:'detached'})
      assert.equal(await p.evaluate(()=>window.presented.some(e=>e.name==='battle-entry in')),false,'resume does not repeat the intro')
      assert.equal((await api(p,'/api/ranked?snapshot=1')).room.id,next.id)
      assert.equal(next.phase,'playing')
      assert.equal((await api(p)).campaign.tracks.find(t=>t.faction==='squirrels').cleared,0)
      assert.deepEqual(services.errors,[])
      console.log('A settled loss starts exactly the same stage with a fresh assignment and no clear')
      return
    }
    let ready
    for(let i=0;i<stages.length&&(unlock||!ready);i++){
      if(i)await p.goto(origin+'/campaign/',{waitUntil:'domcontentloaded'})
      await visible(p,'[data-rival]')
      await play(p,services,i)
      const {profile,campaign,decks}=await api(p)
      if(unlock){
        const t=campaign.tracks.find(track=>track.faction==='squirrels')
        const complete=i===stages.length-1
        assert.equal(t.owned,complete)
        assert.equal(t.mastery.status,complete?'ready':'locked')
        assert.equal(decks.find(d=>d.id===t.deckId)?.owned===true,complete)
        assert.deepEqual(profile.campaign.clears,stages.slice(0,i+1))
      }
      ready=Object.keys(profile.items).find(id=>services.catalog.byId[id]?.kind==='spell'&&
        viewItem(services.catalog,profile,id).status==='ready')
      console.log('Reward copies',Object.entries(profile.items).filter(([,v])=>v.copies).map(([k,v])=>[k,v.copies]))
    }
    if(unlock){
      await visible(p,'.reward-actions [data-go="mastery:squirrels"]')
      await campaignShot(p,'unlocked')
      await click(p,'[data-go="mastery:squirrels"]')
      const {mastery}= (await api(p)).campaign.tracks.find(t=>t.faction==='squirrels')
      await visible(p,'[data-rival="'+mastery.id+'"]')
      await campaignShot(p,'mastery')
      console.log('Both rivals cleared, new deck and mastery challenge available')
    }
    assert.ok(ready,'No spell earned enough copies after the recorded campaign victories')
    const earned=(await api(p)).profile.items[ready]
    await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
    await click(p,'[data-home-tab="decks"]')
    await click(p,'.dc-catalog-pane [data-def-info="'+ready+'"]')
    await click(p,'[data-sp-upgrade]')
    await p.waitForFunction(async({ready,before})=>{
      const session=JSON.parse(localStorage.getItem('relay.account.v1'))
      const response=await fetch('/api/progression',{headers:{authorization:'Bearer '+session.token}})
      return (await response.json()).profile.items[ready].level>before
    },{ready,before:earned.level},{polling:300})
    const upgraded=(await api(p)).profile.items[ready]
    assert.equal(upgraded.level,earned.level+1)
    assert.ok(upgraded.copies<earned.copies)
    console.log('Earned upgrade',ready,earned.level,'→',upgraded.level)
    await p.context().close()
    p=await fresh(browser,services)
    await click(p,'#first-tutorial-start')
    await click(p,'#lesson-pause')
    await click(p,'#ask-skip-training')
    await click(p,'#skip-training')
    console.log('Tutorial started and explicitly skipped. Signing in from clean storage')
    await account(p,false)
    await visible(p,'#battle')
    const restored=await api(p)
    assert.equal(restored.owner,username)
    if(unlock){
      const track=restored.campaign.tracks.find(t=>t.faction==='squirrels')
      assert.ok(track.owned)
      assert.equal(track.mastery.status,'ready')
      assert.deepEqual(restored.profile.campaign.clears,stages)
      assert.ok(restored.decks.some(d=>d.id===track.deckId&&d.owned))
    }
    assert.equal(restored.campaign.needsStarter,false)
    assert.ok(restored.campaign.tracks.find(t=>t.faction==='squirrels').cleared>=1)
    assert.equal(restored.profile.items[ready].level,upgraded.level)
    assert.equal(restored.profile.items[ready].copies,upgraded.copies)
    assert.deepEqual(services.errors,[])
    console.log('Campaign and upgraded card persisted across sign-in')
  }catch(e){
    if(p&&!p.isClosed())console.error('Last screen',new URL(p.url()).pathname,
      await p.evaluate(()=>Array.from(document.querySelectorAll('button')).filter(b=>b.getClientRects().length)
        .slice(0,28).map(b=>b.id||b.className)).catch(()=>[]))
    console.error(services.errors.slice(0,8))
    throw e
  }finally{await browser.close();services.close()}
}
module.exports={localServices,fresh,username,password,stages}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
