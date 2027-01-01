// Two independent guest profiles on a disposable loopback server. The only
// direct API calls are read-only assertions. Every command comes from a tap.
// --motion enables motion. --counters, --heist and --restart select additional journeys.
const assert = require('node:assert/strict')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {playwright, browserLaunchOptions} = require('./browser-runtime.cjs')
const {assertOwnArmyBelow,assertOppositeBoards} = require('./friend-view.cjs')
const content = require('../dist/content.json')
const firstVisit=process.argv.includes('--fresh')
const motion = process.argv.includes('--motion')
const counters=process.argv.includes('--counters')
const heist=process.argv.includes('--heist')
const restart=process.argv.includes('--restart')
assert([heist,counters,restart].filter(Boolean).length<=1,'Choose one friend scenario')
const mapId=counters?'causeway':'atrium'
const tap = (p,selector) => p.locator(selector).first().tap()
async function openFriend(p){
  await tap(p,'#home-more')
  await tap(p,'#play-friend')
}
const options = {waitUntil:'domcontentloaded'}
const route = '**/relay-rooms*'
const frost=content.assaultPresets.find(d=>d.id==='assault_frost_hail')
const presets=heist?content.presets:content.assaultPresets
const preset=id=>presets.find(d=>d.id===(heist?'':'assault_')+id)
const deck=counters?{S:frost,N:frost}:{S:preset('first_crew'),N:preset('bramble_pack')}
const unit = id=>'[id="unit-'+id+'"]'

async function profile(browser,origin,viewport,errors){
  const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,serviceWorkers:'block',
    reducedMotion:motion?'no-preference':'reduce'})
  await ctx.route(url=>url.origin!==origin,request=>request.abort('blockedbyclient'))
  // Friend opens once First Battle is finished.
  if(!firstVisit)await ctx.addInitScript(()=>{
    const key='relay.school.1:guest:'
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({seen:['battle:1','training:ready']}))
  })
  const p=await ctx.newPage()
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(e.message))
  if(firstVisit){
    await require('./short-training-browser.cjs')(p,origin+'/')
    await p.goto('about:blank')
    p.setDefaultTimeout(20000)
  }
  const guide=p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first()
  // The room poll can replace a tip while Playwright waits for it to settle.
  // Dismiss only the current tip in one DOM task. All play still uses taps.
  await p.addLocatorHandler(guide,close=>close.evaluateAll(nodes=>nodes[0]?.click()),{noWaitAfter:true})
  return p
}

async function read(p){
  return p.evaluate(async()=>{
    const {roomId,token}=JSON.parse(localStorage.getItem('relay.online.v1'))
    const {rulesHeaders}=await import('./family/online-rules.js')
    const r=await fetch('/.netlify/functions/relay-rooms?room='+roomId,{headers:{...rulesHeaders(),authorization:'Bearer '+token}})
    if(!r.ok)throw Error('Room read failed '+r.status)
    return r.json()
  })
}

async function check(pages,revision){
  const state={}
  for(const seat of ['S','N']){
    const p=pages[seat],r=state[seat]=await read(p),other=seat==='S'?'N':'S'
    assert.equal(r.you,seat)
    assert.equal(r.mapId,mapId)
    assert.equal(r.objective,heist?'heist':'assault')
    assert.equal(r.phase,'playing')
    if(revision!==undefined)assert.equal(r.revision,revision)
    assert.deepEqual(r.players[seat].deck.characters,deck[seat].characters)
    assert.deepEqual(r.players[seat].deck.commonCards,deck[seat].commonCards)
    assert.equal(r.players[other].deck,undefined)
    const mine=r.state.players[seat],theirs=r.state.players[other]
    assert(mine.hand.length>0&&mine.hand.every(id=>r.state.cardInstances[id]?.owner===seat))
    assert(theirs.hand.length>0&&theirs.hand.every(id=>id.startsWith(other+':hidden-hand:')))
    assert(theirs.drawPile.every(id=>id.startsWith(other+':hidden-draw:')))
    assert(!Object.values(r.state.cardInstances).some(c=>c.owner===other))
    assert.deepEqual(r.state.history,[])
    await p.waitForFunction(active=>document.body.classList.contains('relay-friend-battle')&&
      !document.querySelector('#app').inert&&document.querySelector('#end-turn').disabled!==active,
      r.state.activeTeam===seat)
    assert.equal(await p.locator('#hand [data-card^="'+other+':"],[data-deploy-pick^="'+other+':"]').count(),0)
    await assertOwnArmyBelow(p)
    if(heist){
      const header=await p.locator('#ferry-head [data-entry-team]').evaluateAll(nodes=>nodes.map(n=>[
        n.dataset.entryTeam,...[...n.parentElement.querySelectorAll('text')].map(t=>t.textContent)
      ]))
      assert.deepEqual(header,[[other,String(theirs.score),'Rival cores'],[seat,String(mine.score),'Your cores']])
    }
  }
  assert(state.S.id===state.N.id,'different rooms')
  assert.equal(state.S.revision,state.N.revision)
  assert.equal(state.S.state.activeTeam,state.N.state.activeTeam)
  assert.deepEqual(state.S.state.units,state.N.state.units)
  assert.deepEqual(state.S.state.core,state.N.state.core)
  assert.deepEqual(state.S.state.extraction,state.N.state.extraction)
  await assertOppositeBoards(pages.S,pages.N)
  return state.S
}

async function open(pages,origin){
  const {S:host,N:guest}=pages
  const changeDeck=!heist&&!counters&&!restart
  await host.goto(origin,options)
  await openFriend(host)
  if(heist)await host.selectOption('#online-objective','heist')
  await host.fill('#online-name','South guest')
  await host.selectOption('#online-deck',{label:changeDeck?deck.N.name:deck.S.name})
  await host.selectOption('#online-map',mapId)
  await tap(host,'#online-create')
  const invite=new URL(await host.inputValue('#online-invite'))
  assert(invite.origin===origin&&/^#room=[A-F0-9]{16}$/.test(invite.hash),'unexpected invite format')
  assert(await host.locator('#online-start').isDisabled())
  if(changeDeck)await host.selectOption('#online-lobby-deck',{label:deck.S.name})
  await guest.goto(invite.href,options)
  assert((await guest.inputValue('#online-code'))===invite.hash.slice(6),'invitation lost on entry')
  await guest.fill('#online-name','North guest')
  await tap(guest,'#online-join')
  await guest.selectOption('#online-lobby-deck',{label:deck.N.name})
  assert.equal(await guest.locator('#online-start').count(),0)
  await tap(guest,'#online-ready')
  if(changeDeck){
    // The other player's join and ready events both refresh the lobby.
    await host.getByText('Deck ready ✓',{exact:true}).waitFor()
    const selected=await host.locator('#online-lobby-deck option:checked').textContent()
    const startBlocked=await host.isDisabled('#online-start')
    assert.deepEqual({selected,startBlocked},{selected:deck.S.name,startBlocked:true},
      'A lobby refresh must preserve the draft and block starting the previously locked deck')
    await host.selectOption('#online-lobby-deck',{label:deck.N.name})
    assert(await host.isEnabled('#online-start'),'Returning to the locked deck restores Start')
    await host.selectOption('#online-lobby-deck',{label:deck.S.name})
    assert(await host.isDisabled('#online-start'),'A new selection must be locked before starting')
    await tap(host,'#online-ready')
    console.log('PASS draft survives guest readiness and Start requires the selected deck')
  }
  await tap(host,'#online-start:enabled')
  for(const p of [host,guest]){
    await p.locator('body.relay-friend-battle #app:not([inert]) #end-turn').waitFor()
    if(!heist)await p.locator('#tokens .unit .ff-token').first().waitFor()
    assert.equal(await p.locator('#tiles [data-hex]').count(),heist?37:51)
  }
  console.log('PASS returning guest invite, independent decks, host-only start')
  return check(pages)
}

async function pass(pages,room){
  const seat=room.state.activeTeam,other=seat==='S'?'N':'S'
  await tap(pages[seat],'#end-turn:enabled')
  await pages[other].locator('#end-turn:enabled').waitFor()
  const after=await check(pages,room.revision+1)
  assert.equal(after.state.activeTeam,other)
  return after
}

async function play(pages,room,E,deployed){
  const seat=room.state.activeTeam,p=pages[seat]
  const deploy=!deployed[seat]
  let id,cell
  if(deploy){
    const pick=p.locator('.deploy-card.ready[data-deploy-pick]').first()
    if(!await pick.isVisible())await tap(p,'#hand-view-toggle')
    id=deployed[seat]=await pick.getAttribute('data-deploy-pick')
    await pick.tap()
    cell=p.locator('#tiles [data-hex].available').first()
  }else{
    id=deployed[seat]
    const mine=await read(p)
    const step=E.legalActions(mine.state,{mode:'step',actorId:id})[0]
    assert(step,'no legal step for '+seat)
    const {q,r}=step.path.at(-1)
    await tap(p,unit(id)+' .unit-hit')
    cell=p.locator('[data-hex="'+q+','+r+'"].available')
  }
  const target=await cell.getAttribute('data-hex')
  const before=await Promise.all(Object.values(pages).map(p=>p.locator(unit(id)).evaluateAll(nodes=>nodes[0]?.style.transform)))
  await cell.tap()
  if(await p.isVisible('#confirm'))await tap(p,'#confirm')
  for(const [i,client] of Object.values(pages).entries()){
    await client.waitForFunction(({id,old})=>{
      const node=document.getElementById('unit-'+id)
      return !!node&&node.style.transform!==old
    },{id,old:before[i]})
  }
  const after=await check(pages,room.revision+1)
  const {q,r}=after.state.units[id].position
  assert.equal(q+','+r,target)
  assert(after.state.players[seat].energy<room.state.players[seat].energy)
  console.log('PASS',seat,deploy?'deploy':'step','with both boards synchronized')
  return after
}

// Open an invalid invitation on the same device while the first tab plays.
// The original seat must still be available through the actual reconnect UI.
async function failedInvitation(pages,room,origin){
  const seat=room.state.activeTeam,p=pages[seat],other=await p.context().newPage()
  try{
    await other.goto(origin,options)
    await openFriend(other)
    await other.fill('#online-code',room.id==='0'.repeat(16)?'1'.repeat(16):'0'.repeat(16))
    await tap(other,'#online-join')
    await other.locator('#online-error').filter({hasText:'Room not found'}).waitFor()
    await tap(other,'#online-resume')
    await other.locator('body.relay-friend-battle #end-turn').waitFor()
    const recovered=await read(other)
    assert.equal(recovered.id,room.id)
    assert.equal(recovered.you,seat)
    assert.equal(recovered.revision,room.revision)
  }finally{await other.close()}
  console.log('PASS',seat,'original seat recovered after a failed invitation in another tab')
}

// Concessions bypass normal revision checks. A lost response must trigger
// read-only reconciliation, never an unattended second confirmation.
async function unconfirmedConcession(pages,room){
  const player=room.state.activeTeam,p=pages[player]
  let attempts=0
  const drop=link=>{
    const request=link.request()
    if(request.method()==='POST'&&request.postDataJSON().command?.type==='concede'){
      attempts++
      return link.abort('internetdisconnected')
    }
    return link.continue()
  }
  await p.route(route,drop)
  try{
    for(const button of ['#menu','#online-concede','#confirm-concede'])await tap(p,button)
    await p.locator('#toast.show').filter({hasText:'Concession unconfirmed'}).waitFor({timeout:5000})
    for(let i=0;i<2;i++)await p.waitForResponse(r=>r.url().includes('relay-rooms')&&r.request().method()==='GET')
    assert.equal(attempts,1)
    assert(await p.evaluate(()=>!JSON.parse(localStorage.getItem('relay.online.v1')).pending))
  }finally{await p.unroute(route,drop)}
  await check(pages,room.revision)
  console.log('PASS',player,'unconfirmed concession stays active after two read-only polls')
}

// Fill only the active player's temporary origin. A rejected local write
// must leave both the pending slot and the authoritative board unchanged.
async function refuseOrder(pages,room){
  const seat=room.state.activeTeam,p=pages[seat]
  let posted=0
  const observe=req=>{if(req.method()==='POST'&&req.url().includes('relay-rooms'))posted++}
  p.on('request',observe)
  try{
    assert(await p.evaluate(()=>{
      let low=0,high=8*1024*1024,full=false
      while(low+1<high){
        const size=Math.floor((low+high)/2)
        try{localStorage.setItem('qa.disposable.fill','x'.repeat(size));low=size}
        catch(error){if(error.name!=='QuotaExceededError')throw error;full=true;high=size}
      }
      return full&&low>0
    }))
    await tap(p,'#end-turn:enabled')
    await p.locator('#toast.show').filter({hasText:'Move not sent'}).waitFor({timeout:5000})
    assert(await p.evaluate(()=>!JSON.parse(localStorage.getItem('relay.online.v1')).pending))
    await p.waitForResponse(r=>r.url().includes('relay-rooms')&&r.request().method()==='GET')
    assert.equal(posted,0)
  }finally{
    p.off('request',observe)
    await p.evaluate(()=>localStorage.removeItem('qa.disposable.fill'))
  }
  const same=await check(pages,room.revision)
  assert.equal(same.state.activeTeam,seat)
  console.log('PASS',seat,'storage refusal, no phantom retry and unchanged room')
}

// Exercise both sides of a network interruption. In one case the request
// never reaches the room. In the other it commits but the response is lost.
// Hold an older tab's resume response until a move has been saved elsewhere.
async function disconnectedPass(pages,room,accepted,{origin,delayed=false}={}){
  const seat=room.state.activeTeam,p=pages[seat],other=pages[seat==='S'?'N':'S']
  const pending=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('relay.online.v1')).pending?.requestId)
  const resume=async page=>{
    await page.locator('#home-more,#online-resume').first().waitFor()
    if(!await page.locator('#online-resume').isVisible())await openFriend(page)
    await tap(page,'#online-resume')
  }
  let release,holding=false,older
  const waitForRelease=new Promise(done=>{release=done})
  const sent=[]
  let down=true,committed=false
  const intercept=async link=>{
    const req=link.request()
    if(req.method()==='POST'&&req.postDataJSON().op==='command'){
      sent.push(req.postDataJSON())
      if(down&&accepted&&sent.length===1){
        const response=await link.fetch({maxRetries:0})
        committed=response.status()===200
        await response.dispose()
      }
    }
    return down?link.abort('internetdisconnected'):link.continue()
  }
  try{
    if(delayed){
      older=await p.context().newPage()
      older.setDefaultTimeout(18000)
      await older.goto(origin,options)
      await older.route(route,async link=>{
        if(holding||link.request().method()!=='GET')return link.continue()
        const response=await link.fetch({maxRetries:0})
        holding=true
        await waitForRelease
        await link.fulfill({response})
        await response.dispose()
      })
      await resume(older)
      for(let i=0;!holding&&i<100;i++)await new Promise(done=>setTimeout(done,35))
      assert(holding,'earlier room read not captured')
    }
    await p.route(route,intercept)
    await tap(p,'#end-turn:enabled')
    await p.waitForFunction(()=>document.body.classList.contains('online-trouble')&&
      JSON.parse(localStorage.getItem('relay.online.v1')).pending?.command.type==='end')
    assert.equal(committed,accepted)
    assert.equal((await read(other)).revision,room.revision+Number(accepted))
    assert(await pending(p)===sent[0].requestId,'pending order not saved')
    if(older){
      release()
      await older.locator('body.relay-friend-battle #end-turn').waitFor()
      assert(await pending(p)===sent[0].requestId,'late room read erased the unsent move')
      await older.close();older=null
    }
    if(origin){
      await p.reload(options)
      assert(await pending(p)===sent[0].requestId,'reload lost pending order')
    }
    down=false
    if(origin)await resume(p)
    await p.waitForFunction(()=>document.body.classList.contains('relay-friend-battle')&&
      !JSON.parse(localStorage.getItem('relay.online.v1')).pending&&!document.body.classList.contains('online-trouble'))
    assert(sent.length>=2&&sent.every(x=>JSON.stringify(x)===JSON.stringify(sent[0])),'resume changed original command')
  }finally{
    release()
    await older?.close()
    await p.unroute(route,intercept)
  }
  const after=await check(pages,room.revision+1)
  assert.notEqual(after.state.activeTeam,seat)
  console.log('PASS',seat,origin?'restart after':'retry after',accepted?'lost confirmation':'offline move',delayed?'with delayed tab':'single tab','advanced once')
  return after
}

// Mirrored Causeway lanes keep both Flurries clear of each other. Two
// consecutive Winter's Grasp commands per team overcome natural Chill decay.
async function frozenSeats(pages,room,E){
  const chip=(seat,team)=>(seat===team?'#own-chip':'#rival-chip')+' .side-chip.team-'+team
  const other=t=>t==='S'?'N':'S'
  async function inspect(seat,team){
    const p=pages[seat],selector=chip(seat,team)
    await p.locator(selector).waitFor()
    const label=await p.getAttribute(selector,'aria-label')
    assert(label.startsWith(seat===team?'Your general':'Rival general'))
    assert.match(label,/1 Frozen enemy crew/)
    await tap(p,selector)
    const roster=p.locator('.faction-sheet [data-fx-unit]')
    await roster.first().waitFor()
    const ids=await roster.evaluateAll(els=>els.map(e=>e.dataset.fxUnit))
    assert(ids.includes(team+':flurry')&&ids.every(id=>id.startsWith(team+':')))
    await tap(p,'.faction-sheet [data-close]')
    await roster.first().waitFor({state:'hidden'})
  }
  async function targets(p){
    const blocked=await p.evaluate(()=>{
      const cells=[...document.querySelectorAll('#tiles [data-hex]')].map(t=>t.getBoundingClientRect())
      if(cells.length!==51)return ['tile count']
      const issues=[]
      for(const id of ['cycle-side','thaw-command','general-command','threat-toggle','ferry-reserves']){
        const b=document.getElementById(id),r=b.getBoundingClientRect()
        if(!r.height)continue
        if(cells.some(t=>t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top))issues.push(id+' overlaps board')
        if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))issues.push(id+' center obstructed')
      }
      return issues
    })
    assert.deepEqual(blocked,[])
  }
  for(let i=0;i<=10;i++){
    const t=room.state.activeTeam,p=pages[t],d=t==='S'?1:-1
    const own=t+':flurry',rival=other(t)+':flurry'
    if(i<10){
      if(i<2){
        const sel='[data-deploy-pick="'+own+'"]'
        if(!await p.isVisible(sel))await tap(p,'#hand-view-toggle')
        await tap(p,sel)
        await tap(p,'[data-hex="0,'+3*d+'"].available')
      }else if(i<6){
        await tap(p,unit(own)+' .unit-hit')
        await tap(p,'[data-hex="'+2*d+','+(i<4?0:-2*d)+'"].available')
      }else{
        await tap(p,'#general-command')
        await tap(p,unit(rival)+' .unit-hit')
      }
      if(await p.isVisible('#confirm'))await tap(p,'#confirm')
      for(const [seat,q] of Object.entries(pages)){
        if(i<2)await q.locator(unit(own)).waitFor()
        if(i>=8)await q.locator(chip(seat,t)).waitFor()
      }
      const next=await read(p)
      assert.equal(next.revision,room.revision+1)
      if(i<6)assert.deepEqual(next.state.units[own].position,{q:i<2?0:2*d,r:i<2?3*d:i<4?0:-2*d})
      else if(i<8)assert.equal(next.state.units[rival].chill,2)
      else assert(E.frozen(next.state,next.state.units[rival]))
      room=next
    }
    if(i===9){
      for(const [seat,q] of Object.entries(pages)){
        await inspect(seat,seat)
        await inspect(seat,other(seat))
        assert.equal(await q.locator('#thaw-command').isEnabled(),seat===t)
        await targets(q)
      }
      await check(pages,room.revision)
      console.log('PASS both public counters open the correct team on both phones without issuing a command')
    }
    if(i>=9){
      assert(E.frozen(room.state,room.state.units[own]))
      if(!await p.isVisible('#cycle-side'))await tap(p,'#hand-view-toggle')
      await p.locator('#cycle-side').waitFor()
      if(i===10&&motion){
        await p.locator('#match-turn-note').waitFor({state:'detached'})
        const report=p.locator('#turn-recap')
        await report.waitFor()
        const overlaps=await report.evaluate(b=>{
          const r=b.getBoundingClientRect(),blocked=[]
          if(b.scrollWidth>b.clientWidth+1)blocked.push('report overflow')
          for(const el of document.querySelectorAll('#cycle-side,#thaw-command,#tiles [data-hex]')){
            const t=el.getBoundingClientRect()
            if(t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top)blocked.push(el.id||el.dataset.hex)
          }
          return blocked
        })
        assert.deepEqual(overlaps,[])
        await targets(p)
        await tap(p,'#turn-recap')
        await p.locator('.journal-sheet').waitFor()
        await tap(p,'.journal-sheet [data-close]')
        await p.locator('.journal-sheet').waitFor({state:'hidden'})
        await check(pages,room.revision)
        console.log('PASS turn report clear of controls and board, opens journal without changing room')
      }
      await targets(p)
      await tap(p,'#cycle-side')
      assert.equal(await p.getAttribute('#cycle-side','aria-pressed'),'true')
      await tap(p,'#cycle-side')
      assert.equal(await p.getAttribute('#cycle-side','aria-pressed'),'false')
      await tap(p,'#thaw-command')
      await tap(p,unit(own)+' .unit-hit')
      for(const [seat,q] of Object.entries(pages))await q.locator(chip(seat,other(t))).waitFor({state:'hidden'})
      const next=await check(pages,room.revision+1)
      assert.equal(next.state.players[t].energy,room.state.players[t].energy-1)
      assert(E.warmed(next.state,next.state.units[own]))
      assert(!E.frozen(next.state,next.state.units[own]))
      assert.equal(E.frozen(next.state,next.state.units[rival]),i===9)
      room=next
      console.log('PASS',t,'Thaw spent one energy and removed only the corresponding counter')
    }
    if(i<10)room=await pass(pages,room)
  }
  return room
}

// Both players bank through the center lane. Wait one opposing turn
// at each home edge to score, then collect the respawned core.
async function twoCores(pages,room){
  const first=room.state.activeTeam
  const second=first==='S'?'N':'S'
  for(let i=0;i<28;i++){
    const seat=room.state.activeTeam,p=pages[seat],d=seat==='S'?1:-1
    const actor=seat==='S'?'S:zip':'N:pip'
    // First seat collects, then second, then first again. The pickup
    // turn and the next three carrier turns each require a real tap.
    const step=[2,11,20].map(start=>i-start).find(n=>[0,2,4,6].includes(n))
    if(i<2||step!==undefined){
      const hex={q:0,r:(i<2?2:step/2)*d||0}
      if(i<2){
        const sel='[data-deploy-pick="'+actor+'"]'
        if(!await p.isVisible(sel))await tap(p,'#hand-view-toggle')
        await tap(p,sel)
      }else{
        await tap(p,unit(actor)+' .unit-hit')
      }
      await tap(p,'[data-hex="0,'+hex.r+'"].available')
      if(await p.isVisible('#confirm'))await tap(p,'#confirm')
      const after=await read(p)
      assert.equal(after.revision,room.revision+1)
      assert.deepEqual(after.state.units[actor].position,hex)
      if(i>=2)assert.equal(after.state.core.carrierId,actor)
      for(const q of Object.values(pages))await q.locator(unit(actor)).waitFor()
      room=after
      console.log('PASS',actor,'row',hex.r,room.state.core.mode)
      if(i===2){
        // Resume while still carrying, before any turn change can mask a stale read.
        for(const [side,q] of Object.entries(pages)){
          await q.reload(options)
          // The host entered from home. Only the guest has an invite URL.
          if(side==='S')await openFriend(q)
          await tap(q,'#online-resume')
          const resumed=await check(pages,room.revision)
          assert.equal(resumed.id,room.id)
          assert.deepEqual(resumed.state.core,room.state.core)
          assert.deepEqual(resumed.state.units,room.state.units)
          console.log('PASS',side,'resume with core carried at the same room revision')
        }
      }
    }
    if(i===27){
      await tap(p,'#end-turn:enabled')
      return {winner:first,revision:room.revision+1}
    }
    room=await pass(pages,room)
    if(i===9||i===18){
      assert.equal(room.state.players[first].score,1)
      assert.equal(room.state.players[second].score,Number(i===18))
      assert.equal(room.state.core.mode,'pendingRespawn')
      console.log('PASS pending respawn',room.state.players.S.score,room.state.players.N.score)
    }
    if(i===10||i===19)assert.deepEqual(room.state.core,{mode:'ground',position:{q:0,r:0}})
  }
}

async function run(){
  const E=await import('../dist/engine.js')
  E.configure(content)
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'relay-guest-'))
  const server=spawn(process.execPath,['server.mjs'],{cwd:path.join(__dirname,'..'),
    env:{PORT:'4200',RELAY_LOCAL_PROGRESSION:'release',RELAY_LOCAL_DATA_DIR:dir},stdio:['ignore','pipe','inherit']})
  // Also stop this disposable server if a browser callback fails outside run().
  const stop=()=>{if(server.exitCode===null&&!server.killed)server.kill()}
  process.once('exit',stop)
  let browser
  try{
    const [line]=await once(server.stdout,'data',{signal:AbortSignal.timeout(20000)})
    const origin=String(line).trim().split(' ').at(-1)
    assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
    browser=await playwright.chromium.launch(browserLaunchOptions())
    const errors=[]
    const pages={S:await profile(browser,origin,counters?{width:320,height:568}:{width:390,height:844},errors),
                 N:await profile(browser,origin,{width:375,height:667},errors)}
    let room=await open(pages,origin)
    let completed
    if(restart){
      await failedInvitation(pages,room,origin)
      await refuseOrder(pages,room)
      await unconfirmedConcession(pages,room)
      // Alternate first seats so each player sees both kinds of interruption.
      for(const delayed of [false,true])for(const accepted of [false,true,true,false]){
        room=await disconnectedPass(pages,room,accepted,{origin,delayed})
      }
    }
    else if(heist)completed=await twoCores(pages,room)
    else if(counters)room=await frozenSeats(pages,room,E)
    else{
      const deployed={}
      for(let i=0;i<2;i++){
        room=await play(pages,room,E,deployed)
        room=await pass(pages,room)
      }
      await pages.N.reload(options)
      await tap(pages.N,'#online-resume')
      const restored=await check(pages,room.revision)
      assert(restored.id===room.id,'resumed a different room')
      assert.deepEqual(restored.state.units,room.state.units)
      console.log('PASS North reload and resume with privacy and orientation intact')
      for(const accepted of [false,true]){
        room=await play(pages,room,E,deployed)
        room=await disconnectedPass(pages,room,accepted)
      }
    }
    const winner=completed?.winner??room.state.activeTeam,loser=winner==='S'?'N':'S'
    if(!completed)for(const button of ['#menu','#online-concede','#confirm-concede'])await tap(pages[loser],button)
    for(const [seat,p] of Object.entries(pages)){
      await p.locator('.result #online-home').waitFor()
      assert.match(await p.innerText('.result'),seat===winner?/Victory!/i:/Defeat/i)
      const final=await read(p)
      assert.equal(final.revision,completed?.revision??room.revision+1)
      assert.equal(final.state.resultReason,heist?'twoCores':'concession')
      if(heist){
        assert.equal(final.state.players[winner].score,2)
        assert.equal(final.state.players[loser].score,1)
      }
      assert.equal(final.state.winner,winner)
      if(!completed)assert.equal(final.state.activeTeam,room.state.activeTeam,'waiting player concession must preserve the turn')
    }
    if(heist){
      const {S:host,N:guest}=pages
      await tap(host,'#online-rematch')
      const invite=await host.inputValue('#online-invite')
      await tap(guest,'#online-home')
      await guest.goto(invite,options)
      await guest.reload(options)
      await guest.fill('#online-name','North guest')
      await tap(guest,'#online-join')
      await guest.selectOption('#online-lobby-deck',{label:deck.N.name})
      await tap(guest,'#online-ready')
      await tap(host,'#online-start:enabled')
      const next=await check(pages)
      assert.notEqual(next.id,room.id)
      assert.equal(next.state.players.S.score+next.state.players.N.score,0)
      await pass(pages,next)
      console.log('PASS separate rematch, reset score and first turn on both clients')
      for(const button of ['#menu','#online-concede','#confirm-concede'])await tap(guest,button)
    }
    for(const p of Object.values(pages)){
      await tap(p,'.result #online-home')
      await p.locator('#battle').waitFor()
      assert(await p.evaluate(()=>!localStorage.getItem('relay.account.v1')&&!localStorage.getItem('relay.match.v7')))
    }
    assert.deepEqual(errors,[])
    console.log('PASS',heist?'second bank':'waiting seat concession','result on both phones, return home, no account or solo save')
  }finally{
    await browser?.close()
    if(server.exitCode===null&&server.signalCode===null){const stopped=once(server,'exit');stop();await stopped}
    process.removeListener('exit',stop)
    fs.rmSync(dir,{recursive:true,force:true})
  }
}
run().catch(e=>{
  console.error(String(e.stack).replace(/https?:\/\/[^\s]+/g,'[local]').replace(/[a-f0-9]{16,}/ig,'[redacted]'))
  process.exitCode=1
})
