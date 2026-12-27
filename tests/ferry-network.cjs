// Run with RELAY_TEST_BROWSER=chrome node tests/ferry-network.cjs.
// A single Chromium process with separate storage, real UI, handlers, SQLite
// and release economy. No listener, production account or external transport.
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
const password='offline-fixture-password'
const delayedPosts=new WeakMap()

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
  let time=Date.now(),n=0
  const now=()=>time
  const store=id=>cloudflareStore(db,id)
  const accounts=createAccountsHandler(store('accounts'),{now})
  const google=createGoogleAuthHandler({accountStore:store('accounts'),providerStore:store('google'),config:null})
  const catalog=releaseProgressionCatalog()
  const authority=createProgressionAuthority({store:store('progression'),accountsHandler:accounts,catalog,
    policy:LIVE_REWARD_POLICY,now,rng:()=>0,
    journalOptions:{seedFor:()=>1357,firstFor:()=>'N'},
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
      if(rq.method()==='POST')await delayedPosts.get(rq.frame().page())
      // Advance the fixture clock when a player commits an action. Queue
      // polling is independent of host load and never triggers an AI fallback.
      time+=rq.method()==='POST'&&rq.postDataJSON()?.op==='command'?2400:20
      try{
        const body=rq.postDataBuffer()
        const res=await handler(new Request(url,{method:rq.method(),headers:rq.headers(),...(body?{body}:{})}))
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
  return {routeRequest,errors,catalog,journal:authority.journal,close:()=>sqlite.close()}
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

async function fresh(browser,services,mobile){

  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1365,height:950},isMobile:mobile,hasTouch:mobile,
    serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:1})
  await ctx.route('**/*',services.routeRequest)
  const p=await ctx.newPage()
  p.setDefaultTimeout(60000)
  // Both devices are fresh. Dismiss first-visit guides using their visible control.
  const dismiss=p.locator('#ferry-guide:not([hidden]) [data-fg-close]')
  await p.addLocatorHandler(dismiss,async button=>button.evaluateAll(nodes=>nodes[0]?.click()),{noWaitAfter:true})
  p.setDefaultNavigationTimeout(90000)
  p.on('pageerror',e=>services.errors.push(e.message))
  await ctx.addInitScript(()=>{
    window.versusCount=0
    new MutationObserver(list=>{
      for(const c of list)for(const el of c.addedNodes)if(el.id==='battle-entry')window.versusCount++
    }).observe(document,{subtree:true,childList:true})
    if(!localStorage.getItem('relay.settings.v1'))localStorage.setItem('relay.settings.v1',JSON.stringify({coach:99,motion:false,confirmActions:true}))
  })
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
  await visible(p,'#battle')
  return p
}
const button=(p,q)=>p.locator(q).first()
const click=(p,q)=>button(p,q).click()
const visible=(p,q)=>button(p,q).waitFor({state:'visible'})
async function account(p,username){
  await click(p,'#battle')
  await click(p,'#play-create')
  await p.fill('#acct-user',username)
  await p.fill('#acct-pass',password)
  await click(p,'#account-submit')
  await p.waitForFunction(()=>!!JSON.parse(localStorage.getItem('relay.account.v1')||'null')?.token)
  await p.waitForURL(u=>u.pathname==='/campaign/',{waitUntil:'domcontentloaded'})
  await click(p,'[data-pick="0"]')
  await click(p,'[data-confirm]')
  await visible(p,'[data-rival]')
  const initial=await api(p)
  assert.equal(initial.owner,username)
  assert.equal(initial.campaign.needsStarter,false)
  await p.goto(origin+'/',{waitUntil:'domcontentloaded'})
  await visible(p,'#battle')
  console.log('Starter chosen',username)
}

const ranked=p=>api(p,'/api/ranked?snapshot=1')
async function friend(p){
  const data=await p.evaluate(async()=>{
    const s=JSON.parse(localStorage.getItem('relay.online.v1'))
    const response=await fetch('/.netlify/functions/relay-rooms?room='+s.roomId,{headers:{authorization:'Bearer '+s.token}})
    return {status:response.status,room:await response.json()}
  })
  assert.equal(data.status,200)
  return data.room
}
const read=(p,isRanked)=>isRanked?ranked(p).then(v=>v.room):friend(p)
async function inMatch(p){
  await visible(p,'#tokens .unit .ff-token')
  await p.waitForFunction(()=>!document.querySelector('#app').inert&&document.body.classList.contains('paid-deployment'))
  await visible(p,'#menu')
  await visible(p,'#ferry-reserves')
}
async function verifySeats(pages,isRanked){
  const rooms=[]
  for(const p of pages){
    await inMatch(p)
    const r=await read(p,isRanked)
    rooms.push(r)
    assert.equal(r.phase,'playing')
    const mine=r.you,opposite=mine==='S'?'N':'S'
    assert.ok(r.state.players[opposite].hand.every(id=>id.includes(':hidden-hand:')))
    assert.ok(r.state.players[mine].hand.every(id=>!id.includes(':hidden-hand:')))
    assert.ok(r.state.players[mine].hand.length>0)
    const expected=Object.values(r.state.units).filter(u=>u.position).map(u=>u.id).sort()
    await p.waitForFunction(ids=>ids.every(id=>document.getElementById('unit-'+id)?.querySelector('.ff-token')),expected)
    const tokens=await p.locator('#tokens .unit').evaluateAll(nodes=>nodes.map(el=>{
      const m=new DOMMatrix(getComputedStyle(el).transform)
      return {id:el.id.slice(5),rival:el.classList.contains('rival'),portrait:el.dataset.portrait,x:m.e,y:m.f}
    }))
    assert.deepEqual(tokens.map(token=>token.id).sort(),expected)
    const generals={}
    for(const token of tokens){
      const u=r.state.units[token.id],rival=u.team!==mine
      assert.equal(token.rival,rival,'Team banner relative to owning seat '+token.id)
      assert.equal(token.portrait,u.characterId+'-'+rival,'Owner looks up the field, rival looks down')
      if(u.isGeneral)generals[u.team]=token
      if(u.isGeneral&&r.state.globalTurn===1){
        const expectedShield=isRanked&&u.team!==r.state.firstTeam?1:0
        assert.equal(u.shield,expectedShield)
        // Health and status badges are rendered above the moving unit layer.
        const value=await p.evaluate(id=>{
          const badges=Array.from(document.querySelectorAll('#ff-readings [data-actor]'))
          return badges.find(n=>n.dataset.actor==='unit-'+id)?.querySelector('.ff-shield')?.textContent??''
        },u.id)
        assert.equal(value,expectedShield?'1':'')
      }
    }
    assert.ok(generals[mine].y>generals[opposite].y,'Own general below opponent on '+mine)
    await p.waitForFunction(turn=>document.querySelector('#end-turn').disabled!==turn,r.state.activeTeam===mine)
    if(isRanked){
      assert.equal(r.kind,'ranked')
      assert.equal(r.progression.cap,4)
    }
  }
  const [a,b]=rooms
  assert.equal(a.id,b.id);assert.equal(a.revision,b.revision)
  assert.notEqual(a.you,b.you)
  assert.deepEqual(a.state.units,b.state.units)
  return rooms
}

async function deployAndPass(pages,isRanked){
  const rooms=await verifySeats(pages,isRanked)
  const i=rooms[0].you===rooms[0].state.activeTeam?0:1,active=pages[i],waiting=pages[1-i]
  const r=rooms[i]
  const card=button(active,'.deploy-card.ready[data-deploy-pick]')
  if(!await card.isVisible()&&await active.locator('#hand').isVisible())await click(active,'#hand-view-toggle')
  await card.waitFor()
  const unitId=await card.getAttribute('data-deploy-pick')
  await card.click()
  const target=button(active,'[data-wrap].available [data-hex]')
  const hex=await target.getAttribute('data-hex')
  if(!isRanked&&r.you==='S'){
    // Hold the POST for a single frame of real network feedback. A poll or a
    // reload must not be required to show that the command is still pending.
    let release
    const pending=new Promise(resolve=>{release=resolve})
    delayedPosts.set(active,pending)
    try{
      await target.click()
      const note=active.locator('#battle-network-note')
      await note.waitFor({state:'visible',timeout:15000})
      assert.match(await note.innerText(),/Sending move/)
      const center=await note.evaluate(e=>{
        const r=e.getBoundingClientRect(),app=e.closest('#app').getBoundingClientRect()
        return Math.abs(r.left+r.width/2-app.left-app.width/2)
      })
      assert(center<2,'Network note centered over the board')
    } finally {
      release()
      delayedPosts.delete(active)
    }
  }else await target.click()
  assert.equal(await active.locator('#confirm').isVisible(),false,'Deployment needs no second confirmation')
  for(const p of [active,waiting])await visible(p,'[id="unit-'+unitId+'"] .ff-token')
  const deployed=await read(active,isRanked)
  assert.equal(deployed.revision,r.revision+1)
  const pos=deployed.state.units[unitId].position
  assert.equal(pos.q+','+pos.r,hex)
  assert.ok(deployed.state.players[r.you].energy<r.state.players[r.you].energy)
  await click(active,'#end-turn')
  await waiting.waitForFunction(()=>!document.querySelector('#end-turn').disabled)
  const after=await verifySeats(pages,isRanked)
  assert.equal(after[i].revision,r.revision+2)
  assert.notEqual(after[i].state.activeTeam,r.you)
  console.log(isRanked?'Ranked':'Friend',r.you,'deployed',unitId,'to',hex,'and passed control')
  return after
}

async function privateMatch(pages){
  const [host,guest]=pages
  await click(host,'#play-friend')
  await host.fill('#online-name','South Harbor')
  await host.selectOption('#online-map','narrows')
  await click(host,'#online-create')
  await visible(host,'#online-invite')
  const link=await host.inputValue('#online-invite')
  assert.match(link,/#room=[A-F0-9]{16}$/)
  assert.equal(new URL(link).origin,origin)
  await guest.goto(link,{waitUntil:'domcontentloaded'})
  if(!await button(guest,'#online-join').isVisible()&&await button(guest,'#play-friend').isVisible())await click(guest,'#play-friend')
  await guest.fill('#online-name','North Harbor')
  if(!await guest.inputValue('#online-code'))await guest.fill('#online-code',link)
  await click(guest,'#online-join')
  await visible(guest,'#online-lobby-deck')
  await guest.selectOption('#online-lobby-deck',{index:1})
  await click(guest,'#online-ready')
  await click(host,'#online-start:enabled')
  console.log('Friend created, joined, decks ready and match started')
  const [south,north]=await deployAndPass(pages,false)
  assert.equal(south.you,'S');assert.equal(north.you,'N')
  assert.equal(south.mapId,'narrows')
  await guest.reload({waitUntil:'domcontentloaded'})
  await guest.locator('#online-resume,#play-friend').first().waitFor()
  if(!await guest.locator('#online-resume').isVisible())await click(guest,'#play-friend')
  await click(guest,'#online-resume')
  const resumed=await verifySeats(pages,false)
  assert.equal(resumed[1].you,north.you)
  assert.equal(resumed[1].id,north.id)
  assert.deepEqual(resumed[1].state.units,north.state.units)
  await deployAndPass(pages,false)
  await click(guest,'#menu')
  await click(guest,'#online-concede')
  await click(guest,'#confirm-concede')
  for(const p of pages){
    await visible(p,'.result #online-home')
    const room=await friend(p)
    assert.equal(room.state.winner,'S')
    assert.equal(room.phase,'ended')
    assert.match(await p.locator('.result').innerText(),p===host?/You win/i:/friend wins/i)
    await click(p,'#online-home')
    await visible(p,'#battle')
  }
  console.log('Friend North reconnected, both players saw the correct result and returned home')
}

async function rankedMatch(pages,services){
  const [a,b]=pages
  await account(a,'ferry_first')
  await account(b,'ferry_second')
  console.log('Two independent accounts created and starters chosen')
  for(const p of pages)await click(p,'#home-ranked')
  for(const p of pages){
    const copy=await p.locator('.rk-info').innerText()
    assert.match(copy,/starts with 1 shield/)
    assert.match(copy,/second player starts with 1 shield on their general and 1 extra energy/i)
    const btn=await p.locator('#ranked-start').boundingBox()
    assert.ok(btn&&btn.y>=0&&btn.y+btn.height<=p.viewportSize().height)
  }
  await click(a,'#ranked-start')
  await visible(a,'#ranked-queue')
  await click(b,'#ranked-start')
  const rooms=await deployAndPass(pages,true)
  for(const p of pages)assert.equal(await p.evaluate(()=>window.versusCount),1,'one introduction for each new ranked seat')
  const id=rooms[0].id
  const rejoining=pages.find((_,i)=>rooms[i].you==='N')
  await click(rejoining,'#menu')
  await click(rejoining,'#online-home')
  await visible(rejoining,'#battle')
  assert.equal((await ranked(rejoining)).room.id,id,'Leaving for home keeps the ranked seat')
  await rejoining.reload({waitUntil:'domcontentloaded'})
  await visible(rejoining,'#battle')
  if(!await button(rejoining,'#resume-online').isVisible())await click(rejoining,'.art-settings summary')
  await click(rejoining,'#resume-online')
  const restored=await verifySeats(pages,true)
  assert.equal(await rejoining.evaluate(()=>window.versusCount),0,'no introduction after rejoining ranked')
  assert.deepEqual(restored.map(r=>[r.id,r.you,r.revision]),rooms.map(r=>[r.id,r.you,r.revision]))
  const after=await deployAndPass(pages,true)
  console.log('Ranked stayed assigned through home, reload and rejoin')
  // After two fully manual turns, finish via authenticated browser commands.
  // The local planner needs a complete engine model, never a redacted hand.
  // No server snapshot goes into either page. Each receives only its command.
  const {createBot}=await import('../dist/bot.js')
  const choose=createBot()
  let r=after[0],step=0
  for(;r.phase==='playing'&&step<450;step++){
    const p=pages[after.findIndex(info=>info.you===r.state.activeTeam)]
    const {state}=await services.journal.serverSnapshot(id)
    assert.equal(state.activeTeam,r.state.activeTeam)
    const command=choose({...state,difficulty:'standard',botOpponentId:null})
    assert.ok(command,'A legal ranked command exists')
    const response=await api(p,'/api/ranked',{op:'command',matchId:id,revision:r.revision,
      requestId:'network-legal-'+String(step+1).padStart(6,'0'),command})
    r=response.room
  }
  assert.equal(r.phase,'ended')
  assert.ok(r.state.winner)
  console.log('Ranked completed',step,'authenticated follow-up commands, winner',r.state.winner)
  for(const p of pages){
    let packet=await ranked(p)
    for(let n=0;packet.rewardPending&&n<50;n++)packet=await ranked(p)
    assert.equal(packet.room.id,id)
    assert.equal(packet.rewardPending,false)
    const receipt=packet.reward.receipt,won=packet.room.you===r.state.winner
    assert.equal(receipt.eligible,true,'Rewards require a genuinely contested match')
    const profile=await api(p)
    assert.equal(profile.arena.trophies,receipt.ranked.change)
    if(won){
      assert.ok(receipt.ranked.change>0)
      assert.ok(receipt.chestId)
      assert.ok(profile.inventory.chests.some(c=>c.id===receipt.chestId))
      await visible(p,'[data-chest-view="victory"]')
      await click(p,'[data-ch-action="later"]')
    }else{
      await visible(p,'.result #online-home')
      assert.match(await p.locator('.result').innerText(),/rival wins/i)
      await click(p,'#online-home')
    }
    await visible(p,'#battle')
    assert.equal((await ranked(p)).status,'idle')
    const saved=await api(p)
    assert.equal(saved.arena.trophies,profile.arena.trophies)
    if(won)assert.equal(saved.inventory.chests.filter(c=>c.id===receipt.chestId).length,1)
    console.log(profile.owner,won?'winner':'runner-up','retained',saved.arena.trophies,'trophies after return')
  }
}

async function main(){
  const services=await localServices()
  const browser=await playwright.chromium.launch(browserLaunchOptions())
  const pages=[]
  try{
    pages.push(await fresh(browser,services,false))
    pages.push(await fresh(browser,services,true))
    if(!process.argv.includes('--ranked-only'))await privateMatch(pages)
    if(!process.argv.includes('--friend-only'))await rankedMatch(pages,services)
    assert.deepEqual(services.errors,[])
  }catch(error){
    console.error(error.stack)
    for(const p of pages)console.error(new URL(p.url()).pathname,await p.evaluate(()=>({
      visible:[...document.querySelectorAll('.modal button,#app button')].filter(b=>b.getClientRects().length).map(b=>b.id||b.className).slice(0,29),
      text:document.body.innerText.slice(-430)
    })).catch(()=>[]))
    console.error(services.errors.slice(0,5))
    process.exitCode=1
  }finally{
    await browser.close()
    services.close()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
