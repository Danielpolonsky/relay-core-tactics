// Test the static candidate in a new, offline context. Account-view fixtures
// are populated from the real published catalog without a login or mutation.
process.env.RELAY_TEST_LOCAL_ROUTE='1'
const assert=require('node:assert/strict')
const {playwright,browserLaunchOptions}=require('./browser-runtime.cjs')
const origin='http://127.0.0.1:4173/'

async function checkDecks(p) {
  const first=q=>p.locator(q).first(), click=q=>first(q).click()
  await p.goto(origin+'?tab=decks',{waitUntil:'domcontentloaded'})
  await first('.dc-card').waitFor()
  const query='.dc-catalog-pane .dc-card'
  const counts=await p.evaluate(async()=> (await (await fetch('/content.json')).json()).cards.length)
  assert.equal(await p.locator(query+' .ferry-card').count(),counts)
  assert.equal(await p.locator('.dl-shelf:not([hidden]) .dc-card:first-child').count(),5)
  const shelf=first('[data-shelf=neutral-orders]')
  await shelf.locator('[data-shelf-all]').click()
  assert.equal(await shelf.locator('.dl-board').evaluate(el=>getComputedStyle(el).position),'sticky')
  assert.equal(await shelf.locator('[data-shelf-all]').getAttribute('aria-expanded'),'true')
  await shelf.locator('[data-shelf-all]').click()
  assert.ok(await p.locator(query+' .ferry-card-name').evaluateAll(names=>
    names.every(el=>parseFloat(getComputedStyle(el).fontSize)>=11.99)),'Every catalog title should be at least 12px')
  const select=first('.dc-select select')
  await select.selectOption('frost')
  assert.equal(await p.locator('.dl-shelf:not([hidden])').count(),2)
  const shown=await p.locator(query+':visible').evaluateAll(cards=>cards.map(el=>el.dataset.catalogFaction))
  assert.ok(shown.length>0&&shown.every(kind=>kind==='frost'))
  await select.selectOption('all')
  await click('.dc-catalog-pane [data-def-info=cmd_dash]')
  await first('.fc-detail[data-card-inspected="cmd_dash"] .ferry-card').waitFor()
  await click('#def-back')
  await click('#relay-dc-mytab')
  await click('.dl-edit-ledger')
  const footer=await first('.builder-footer').boundingBox()
  assert.ok(footer.y+footer.height<=p.viewportSize().height+.5,'Save deck footer must fit the viewport')
  const name=p.viewportSize().width<=390?'W'.repeat(32):'Ferry crew'
  await first('#deck-name').fill(name)
  await click('#wb-collapse')
  await click('[data-slot-card]')
  await first('.wb-sheet-why').waitFor()
  assert.ok(await first('.wb-sheet-why').evaluate(n=>Array.from(n.querySelectorAll('[data-kw]')).every(k=>
    getComputedStyle(k).color===getComputedStyle(n).color)),'Slot keywords must retain the warning color')
  await click('[data-sheet-minus]')
  assert.match(await first('#wb-collapse').innerText(),/13\s*\/\s*14/)
  assert.ok(await first('#save-crew').isDisabled())
  await click('[data-sheet-plus]')
  assert.match(await first('#wb-collapse').innerText(),/14\s*\/\s*14/)
  await click('.wb-sheet-close')
  await click('[data-peek=patch]')
  await first('.fc-detail[data-card-inspected="patch"] .fc-stats').waitFor()
  await click('#back-builder')
  await click('#save-crew')
  await first('.dc-active-name').waitFor()
  const activeName=first('.dc-active-name span')
  assert.equal(await activeName.textContent(),name)
  assert.ok(await activeName.evaluate(n=>{
    // Exclude the painted sign's descender padding from the two lines of text.
    const c=getComputedStyle(n),h=n.getBoundingClientRect().height-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)
    return c.webkitLineClamp==='2'&&c.overflow==='hidden'&&h<=2*parseFloat(c.lineHeight)+1
  }),
    'Long active titles must be clamped to two lines')
  await p.getByText('Switch deck',{exact:false}).first().click()
  assert.equal(await p.locator('#toast.show').count(),0)
  await click('[data-delete-deck]')
  assert.equal(await p.locator('#toast.show').count(),0)
  for(const q of ['.dc-active-name','.gd-title','.gd-confirm','.dc-legacy']){
    assert.ok(await first(q).evaluate(n=>n.scrollWidth<=n.clientWidth+1),q+' should fit a long deck name')
  }
  await click('[data-cancel-delete]')
  assert.equal(await first('.gd-use[aria-pressed=true] .gd-title').textContent(),name)
  assert.equal(await p.locator('.ferry-card-name button,.ferry-card-name [role=button]').count(),0)
}

async function checkProgression(p){
  const first=q=>p.locator(q).first(), click=q=>first(q).click()
  await p.goto(origin+'?tab=decks',{waitUntil:'domcontentloaded'})
  await first('.dc-select select').selectOption('robots')
  await click('[data-catalog-crew=robots]')
  await click('.gallery-pick')
  await first('.gallery-stage .ferry-card').waitFor()
  assert.ok(await first('.gallery-stage h2').evaluate(n=>n.getBoundingClientRect().height<2&&n.textContent==='Patch'),
    'Crew heading is accessible without repeating the printed card title')
  assert.equal(await p.locator('.gallery-stats .fc-glyph').count(),4)
  await p.evaluate(async()=>{
    const {compileStagingCatalog}=await import('/progression/release.js')
    const {newCollection,viewItem}=await import('/progression/collection.js')
    const {mountCrew}=await import('/progression/crew-view.js')
    const {getRarity}=await import('/rarity.js')
    const content=await (await fetch('/content.json')).json()
    const data=await (await fetch('/campaign/catalog.private.json')).json()
    const rarities=Object.fromEntries(data.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))
    const catalog=compileStagingCatalog({rows:data.rows,content,rules:data.rules,acceptedChoices:data.acceptedChoices,rarities})
    const local=newCollection(catalog,{starters:['patch','sig_patch_up','cmd_dash']})
    const api={catalog,content,view:id=>viewItem(catalog,local,id),snapshot:()=>local,campaign:()=>null}
    const host=document.querySelector('.gallery-copy')
    host.setAttribute('data-crew-progression','')
    mountCrew(host,api,{crewId:'patch'})
    window.testCollection=api
  })
  assert.ok(await first('[data-cp-action=upgrade]').isDisabled())
  await click('[data-cp-action=passive-details]')
  await first('.cp-expanded .cp-signature').waitFor()
  assert.match(await first('.cp-expanded').innerText(),/End your turn beside the ally/)
  assert.doesNotMatch(await first('.cp-expanded').innerText(),/heal the most wounded adjacent/)
  await click('[data-cp-action=close-passive]')
  await click('[data-cp-tab=evolution]')
  await click('[data-cp-detail]')
  await click('[data-cp-action=close-details]')
  await click('[data-cp-tab=research]')
  await first('.cp-research-portrait .fc-portrait svg').waitFor()
  assert.match(await first('.cp-results').textContent(),/Qualifying loss or draw/)
  const pin=first('[data-cp-action=track]')
  assert.equal(await pin.innerText(),'Pin Patch')
  await pin.scrollIntoViewIfNeeded()
  await p.evaluate(async()=>{
    const {presentResearchCompletion}=await import('/progression/research-view.js')
    presentResearchCompletion(window.testCollection,{matchId:'sample',tracked:'patch',goal:3,pointsEarned:1,
      alreadyAwarded:true,rewards:[{kind:'crew',id:'patch',count:3,copiesAdded:3}]})
  })
  assert.match(await first('.rp-reward-message').innerText(),/3 Patch copies added/)
  await click('[data-rp-close]')
  const mountSpell=id=>p.evaluate(async id=>{
    const {mountSpellDetail}=await import('/progression/catalog-view.js')
    const {collectionFace}=await import('/ferry/collection.js')
    const api=window.testCollection
    const root=document.querySelector('#modal-root')
    root.innerHTML='<div class="overlay"><div class="modal welcome home progression-spell-page"><div class="progression-spell-host"></div></div></div>'
    const card=api.content.cards.find(c=>c.id===id)
    mountSpellDetail(root.querySelector('.progression-spell-host'),api,
      {id,faceHTML:()=>collectionFace(card,card.energy,api.view(id).level===0)})
  },id)
  const paperFits=async()=>assert.ok(await first('.sp-paper').evaluate(n=>n.scrollWidth===n.clientWidth),
    'Spell details must fit horizontally')
  await mountSpell('sig_patch_up')
  await first('.sp-face .ferry-card[data-id=sig_patch_up]').waitFor()
  await paperFits()
  assert.ok(await first('[data-sp-upgrade]').isDisabled())
  await click('[data-sp-tab=evolution]')
  const other=await first('[data-sp-choice][aria-pressed=false]').getAttribute('data-sp-choice')
  await click('[data-sp-choice][aria-pressed=false]')
  assert.equal(await first('[data-sp-choice][aria-pressed=true]').getAttribute('data-sp-choice'),other)
  assert.equal(await p.locator('.sp-choice .sp-read-hint:visible').count(),2)
  assert.equal(await first('[data-sp-choice][aria-pressed=true] .sp-read-hint').innerText(),'Previewing')
  assert.equal(await first('[data-sp-choice][aria-pressed=false] .sp-read-hint').innerText(),'Tap to preview')
  await paperFits()
  await click('[data-sp-read-rule]')
  await click('[data-sp-close-rule]')
  await mountSpell('sig_wisp_rift')
  await first('.sp-face .ferry-card[data-id=locked]').waitFor()
  await paperFits()
  assert.equal(await p.locator('.sp-face [data-id=sig_wisp_rift]').count(),0)
  await first('[data-sp-go-campaign]').waitFor()
}

async function checkChestRetry(p){
  await p.evaluate(async()=>{
    const {mountChestUI}=await import('/chest-ui.js')
    const root=document.querySelector('#modal-root')
    root.innerHTML='<div class="overlay"><section class="modal relay-chest-page"><div class="relay-chest-page-host"></div></section></div>'
    window.chestRequests=0
    mountChestUI(root.querySelector('.relay-chest-page-host'),{
      getChests:async()=>{window.chestRequests++;throw Error('Chest inventory unavailable. Please retry.')},
      openChest:async()=>{}
    },{onBack(){}})
  })
  const panel=p.locator('.ch-load-panel')
  await panel.locator('[data-ch-action=retry]').waitFor()
  assert.equal(await panel.locator('[role=status]').innerText(),'Couldn’t load your chests. Check your connection and try again.')
  assert.doesNotMatch(await panel.innerText(),/Chest inventory unavailable/)
  await panel.locator('[data-ch-action=retry]').click()
  assert.equal(await p.evaluate(()=>window.chestRequests),2)
}

async function main(){
  const executablePath=process.env.RELAY_BROWSER_EXE
  const browser=await playwright.chromium.launch(executablePath?{executablePath,headless:true}:browserLaunchOptions())
  try {
    for(const [width,height] of [[320,568],[393,852]]) {
      const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'})
      const p=await ctx.newPage(),errors=[]
      p.setDefaultTimeout(15000)
      p.on('pageerror',e=>errors.push(e.message))
      await p.route('**/*',r=>r.request().url().startsWith(origin)?r.fallback():r.abort())
      await p.addInitScript(()=>localStorage.setItem('relay.settings.v1',JSON.stringify({motion:false,coach:99,confirmActions:true,tutorialComplete:true})))
      // This suite exercises the underlying controls. The separate first-visit flow covers the guide.
      await p.addInitScript(()=>localStorage.setItem('relay.school.1:guest:',JSON.stringify({enabled:false,seen:[]})))
      await checkDecks(p)
      await checkProgression(p)
      await checkChestRetry(p)
      assert.deepEqual(errors,[])
      console.log(width+'×'+height+' catalog, edit/save, cancel deletion, gallery, progression, research and chest retry passed')
      await ctx.close()
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
