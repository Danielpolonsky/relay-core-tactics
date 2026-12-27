// Offline guest deck storage with a failed write at Delete and Undo.
const {playwright:{chromium},browserLaunchOptions}=require('./browser-runtime.cjs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
// Accept a fresh standalone file without replacing an existing release.
const file=process.argv[2]||path.resolve(__dirname,'../release/RELAY.html')
const url=pathToFileURL(path.resolve(file)).href
;(async()=>{
 const b=await chromium.launch(browserLaunchOptions())
 try{
  for(const [width,height] of [[320,568],[375,667],[430,932]]){
   const c=await b.newContext({offline:true,isMobile:true,hasTouch:true,viewport:{width,height},reducedMotion:'reduce'})
   const p=await c.newPage(),errors=[]
   p.on('request',r=>{if(r.url()!==url&&!/^(blob|data):/.test(r.url()))errors.push('external request')})
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(22000)
   const tap=s=>p.locator(s).first().tap()
   const decks=async()=>{await tap('[data-home-tab=decks]');await tap('#relay-dc-mytab')}
   await p.addLocatorHandler(p.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.evaluateAll(bs=>bs[0]?.click()))
   await p.goto(url)
   await tap('#first-tutorial-skip')
   await decks()
   await tap('.dc-edit:visible')
   await p.fill('#deck-name','North Gate')
   await tap('#save-crew')
   const state=()=>p.evaluate(()=>['relay.decks.v3','relay.crew.v1','relay.settings.v1','relay.activeDeck.v1'].map(k=>JSON.parse(localStorage.getItem(k))))
   const original=await state(),id=original[0][0].id
   await p.evaluate(()=>{
     const set=Storage.prototype.setItem
     Storage.prototype.setItem=function(k,v){
       if(k===window.blocked)throw new DOMException('Storage full','QuotaExceededError')
       return set.call(this,k,v)
     }
     window.blocked='relay.decks.v3'
   })
   const change=on=>p.evaluate(b=>{window.blocked=b===true?'relay.decks.v3':b},on)
   const fail=async selector=>{
     await tap(selector)
     await p.locator('#toast.show').filter({hasText:'could not be saved'}).waitFor()
   }
   await tap('[data-jump=my-decks]')
   await tap('[data-delete-deck]')
   await fail('[data-confirm-delete]')
   assert.deepEqual(await state(),original)
   assert.equal(await p.locator('[data-confirm-delete]').count(),1)
   console.log('PASS refused deletion keeps the previous deck and the confirmation')
   for(const key of ['relay.activeDeck.v1','relay.crew.v1']){
     await change(key)
     await fail('[data-confirm-delete]')
     assert.deepEqual(await state(),original)
     assert.equal(await p.locator('[data-confirm-delete]').count(),1)
     console.log('PASS refused',key,'write keeps the previous recipe and selection')
   }
   await change(false)
   await tap('[data-confirm-delete]')
   const removed=await state()
   assert.equal(removed[0].length,0)
   assert.equal(removed[1],null)
   assert.notEqual(removed[2].activeDeck.assault,id)
   await change(true)
   await fail('[data-undo-deck]')
   assert.deepEqual(await state(),removed)
   await change(false)
   await tap('[data-undo-deck]')
   assert.deepEqual(await state(),original)
   console.log('PASS refused undo keeps the deletion, retry restores recipe and selection')
   await tap('[data-jump=my-decks]')
   await tap('[data-delete-deck]')
   await tap('[data-confirm-delete]')
   await p.reload()
   await decks()
   assert.equal(await p.locator('[data-use-deck="'+id+'"]').count(),0)
   assert.equal(await p.locator('[data-delete-deck]').count(),0)
   assert.notEqual(await p.locator('.dc-active-name span').first().textContent(),'North Gate')
   assert.deepEqual(errors,[])
   console.log('PASS',width,height,'final deletion survives offline reload without legacy copy')
   if(width===375){
    // A keeps the Assault editor open while B creates a Heist deck.
    await tap('.dc-edit:visible')
    await p.fill('#deck-name','Stale Assault')
    const q=await c.newPage()
    q.on('pageerror',e=>errors.push(e.message))
    q.on('request',r=>{if(r.url()!==url&&!/^(blob|data):/.test(r.url()))errors.push('external request')})
    q.setDefaultTimeout(16000)
    await q.addLocatorHandler(q.locator('#ferry-guide:not([hidden]) [data-fg-close]').first(),el=>el.evaluateAll(bs=>bs[0]?.click()))
    await q.goto(url)
    const second=s=>q.locator(s).first().tap()
    await second('[data-home-tab=decks]')
    await second('#relay-dc-mytab')
    await second('[data-objective=heist]')
    await second('.dc-edit:visible')
    await q.fill('#deck-name','Second tab Heist')
    await second('#save-crew')
    await q.locator('.dc-active-name span').first().waitFor()
    const newer=await state()
    assert.equal(newer[0][0].name,'Second tab Heist')
    assert.equal(newer[0][0].id,newer[3].heist)
    await q.close()
    await tap('#save-crew')
    const after=await state()
    assert.deepEqual(after[0].map(d=>d.name),['Second tab Heist'])
    assert.deepEqual(after,newer)
    await p.locator('#toast.show').filter({hasText:'another tab'}).waitFor()
    await p.reload()
    await decks()
    await tap('.dc-edit:visible')
    await p.fill('#deck-name','Fresh Assault')
    await tap('#save-crew')
    await p.locator('.dc-active-name span').first().waitFor()
    const retried=await state()
    assert.deepEqual(retried[0].map(d=>d.name),['Second tab Heist','Fresh Assault'])
    assert.equal(retried[3].heist,newer[3].heist)
    assert.equal(retried[3].assault,retried[0][1].id)
    console.log('PASS stale tab blocked, reload and retry keep both modes')
    // If the list fails and storage stays read-only, reload must
    // still show the prior selection until the device accepts writes.
    await tap('[data-objective=heist]')
    await tap('.dc-edit:visible')
    await p.fill('#deck-name','Uncommitted Heist')
    await p.addInitScript(()=>{
     const set=Storage.prototype.setItem
     Storage.prototype.setItem=function(k,v){
      if(sessionStorage.getItem('readOnly')&&['relay.activeDeck.v1','relay.crew.v1'].includes(k))throw Error('Storage unavailable')
      return set.call(this,k,v)
     }
    })
    await p.evaluate(()=>{
     const set=Storage.prototype.setItem
     Storage.prototype.setItem=function(k,v){
      if(k==='relay.decks.v3')sessionStorage.setItem('readOnly','yes')
      if(sessionStorage.getItem('readOnly'))throw Error('Storage unavailable')
      return set.call(this,k,v)
     }
    })
    await fail('#save-crew')
    const partial=await state()
    assert.deepEqual(partial[0],retried[0])
    assert.equal(partial[1].name,'Uncommitted Heist')
    await p.reload()
    await decks()
    await tap('[data-objective=heist]')
    assert.equal(await p.locator('.dc-active-name span').first().textContent(),'Second tab Heist')
    await tap('[data-objective=assault]')
    assert.equal(await p.locator('.dc-active-name span').first().textContent(),'Fresh Assault')
    await p.evaluate(()=>sessionStorage.removeItem('readOnly'))
    await p.reload()
    await decks()
    const recovered=await state()
    assert.deepEqual(recovered[0],retried[0])
    assert.deepEqual(recovered[1],retried[1])
    assert.deepEqual(recovered[3],retried[3])
    assert.equal(await p.evaluate(()=>localStorage.getItem('relay.decks.recovery.v1')),null)
    console.log('PASS interrupted rollback recovers prior guest deck and choice on reload')
    // A partly unreadable list must not be silently replaced by its valid subset.
    const raw=JSON.stringify([...original[0],{id:'unfinished'}])
    await p.evaluate(raw=>localStorage.setItem('relay.decks.v3',raw),raw)
    await p.reload()
    await decks()
    await tap('[data-jump=my-decks]')
    await tap('[data-delete-deck]')
    await tap('[data-confirm-delete]')
    await p.locator('#toast.show').filter({hasText:'Guest decks could not be read'}).waitFor()
    assert.equal(await p.evaluate(()=>localStorage.getItem('relay.decks.v3')),raw)
    assert.deepEqual(errors,[])
    console.log('PASS invalid guest entry preserves the original list byte for byte')
   }
   await c.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
