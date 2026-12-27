import assert from 'node:assert/strict'
import test from 'node:test'
import content from '../dist/content.json' with {type:'json'}
import { Account } from '../dist/account.js'
import { createAccountsHandler } from '../server/accounts.mjs'

// Two Account instances are two tabs on the same origin, with independent
// in-memory sessions and one shared, disposable localStorage.
async function twoTabs(t) {
  const records = new Map()
  let rejectedWrites=0
  const handler = createAccountsHandler({
    async getWithMetadata(k) { return structuredClone(records.get(k)) ?? null },
    async set(k, value, opts = {}) {
      if(rejectedWrites>0){rejectedWrites--;return {modified:false}}
      const prev = records.get(k)
      if ((opts.onlyIfNew && prev) || (opts.onlyIfMatch && opts.onlyIfMatch !== prev?.etag))
        return {modified:false}
      const etag = String(Number(prev?.etag || 0) + 1)
      records.set(k,{data:JSON.parse(value),etag})
      return {modified:true,etag}
    }
  })
  const storage = new Map()
  const localStorage = {getItem:k => storage.get(k) ?? null, setItem:(k,v) => storage.set(k,v), removeItem:k => storage.delete(k)}
  for (const [key, value] of Object.entries({localStorage, location:{protocol:'https:'},
    fetch:(url, opts) => handler(new Request(new URL(url,'https://fixture.test'),opts))})) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(() => old ? Object.defineProperty(globalThis,key,old) : Reflect.deleteProperty(globalThis,key))
  }
  const credentials = {username:'fixture',password:'fixture-local-password'}
  const local = {decks:[],activeDeck:{}}
  const primary = new Account()
  await primary.signUp(credentials,local)
  const stale = new Account()
  const replace = async () => {
    await primary.signOut()
    await primary.signIn(credentials,local)
  }
  const token=primary.session.token
  const originalStatus=async()=> (await handler(new Request('https://fixture.test/',{
    headers:{authorization:'Bearer '+token}
  }))).status
  return {primary,stale,replace,local,originalStatus,rejectWrites:n=>{rejectedWrites=n},storage}
}

test('a stale tab must not replace a newer login', async t => {
  const {primary,stale,replace} = await twoTabs(t)
  await replace()
  await stale.signOut()
  assert.ok(new Account().session?.token === primary.session.token,'stale logout removed the newer login')
})

test('a delayed refresh from an old tab cannot restore a revoked session', async t => {
  const {primary,stale,replace,local} = await twoTabs(t)
  const request = globalThis.fetch
  const received = Promise.withResolvers()
  const release = Promise.withResolvers()
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async (url,opts) => {
    const response = await request(url,opts)
    if (opts.method === 'GET') {
      assert.equal(response.status,200)
      received.resolve()
      await release.promise
    }
    return response
  }})
  const pending = stale.refresh(local).catch(() => null)
  await received.promise
  try { await replace() } finally { release.resolve() }
  await pending
  assert.ok(new Account().session?.token === primary.session.token,'late refresh restored a revoked token')
})

function interceptFirst(method, respond = response => response) {
  const received = Promise.withResolvers()
  const release = Promise.withResolvers()
  const fetch = globalThis.fetch
  let held = false
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async (url,opts) => {
    if (held || opts.method !== method) return fetch(url,opts)
    held = true
    const response = await fetch(url,opts)
    received.resolve(response.status)
    await release.promise
    return respond(response)
  }})
  return {received:received.promise,release:release.resolve}
}

for(const mode of ['same tab','second tab']) test('an older successful write cannot mark a newer offline edit synced in the '+mode,async t=>{
  const {primary,stale,local}=await twoTabs(t)
  const editor=mode==='same tab'?primary:stale
  const hold=interceptFirst('POST')
  const older=primary.push(local)
  assert.equal(await hold.received,200)
  const request=globalThis.fetch
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async()=>Response.json({error:'offline'},{status:503})})
  try{
    await assert.rejects(editor.push({...local,activeDeck:{assault:'new'}}),/offline/)
  }finally{hold.release()}
  await older
  const reload=new Account()
  assert.equal(reload.session.dirty,true)
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:request})
  const latest=await reload.refresh({...local,activeDeck:{assault:'new'}})
  assert.equal(latest.activeDeck.assault,'new')
  assert.equal(new Account().session.dirty,false)
})

test('a delayed read cannot undo a later successful write',async t=>{
  const {primary,local}=await twoTabs(t)
  const hold=interceptFirst('GET')
  const older=primary.refresh(local)
  assert.equal(await hold.received,200)
  let latest
  try{ latest=await primary.push({...local,activeDeck:{assault:'new'}}) }finally{hold.release()}
  assert.equal(await older,null)
  assert.equal(new Account().session.revision,latest.revision)
})

test('a superseded conflict response cannot retry over a newer edit',async t=>{
  const {primary,local}=await twoTabs(t)
  await primary.request({op:'save',revision:primary.session.revision,activeDeck:{assault:'remote'}})
  const hold=interceptFirst('POST')
  const older=primary.push({...local,activeDeck:{assault:'old'}})
  assert.equal(await hold.received,409)
  try{await primary.push({...local,activeDeck:{assault:'new'}})}finally{hold.release()}
  assert.equal(await older,null)
  assert.equal((await primary.request()).data.activeDeck.assault,'new')
})

test('a late 401 from another tab leaves a replacement login intact',async t=>{
  const {primary,stale,local,replace}=await twoTabs(t)
  const hold=interceptFirst('GET',()=>Response.json({error:'expired'},{status:401}))
  const older=stale.refresh(local)
  assert.equal(await hold.received,200)
  try{await replace()}finally{hold.release()}
  await assert.rejects(older)
  assert.ok(new Account().session?.token === primary.session.token)
})

test('reauthentication recovers unsynced edits only for their owner and keeps their base revision',async t=>{
  const {primary,local}=await twoTabs(t)
  const credentials={username:'fixture',password:'fixture-local-password'}
  const other={username:'separate',password:'other-local-password'}
  const initial=primary.session.revision
  const request=globalThis.fetch
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async()=>Response.json({error:'offline'},{status:503})})
  await assert.rejects(primary.push({...local,activeDeck:{assault:'new'}}),/offline/)
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:request})
  await primary.request({op:'save',revision:initial,activeDeck:{assault:'remote'}})
  await primary.signOut()
  await primary.signUp(other,local)
  assert.equal(primary.session.dirty,false)
  await primary.signOut()
  await primary.signIn(credentials,local)
  assert.equal(primary.session.dirty,true)
  assert.equal(primary.session.revision,initial)
  const recovered=await primary.refresh({...local,activeDeck:{assault:'new'}})
  assert.equal(recovered.activeDeck.assault,'new')
  assert.equal(recovered.revision,initial+2)
  await primary.signOut()
  await primary.signIn(credentials,local)
  assert.equal(primary.session.dirty,false)
  assert.equal(primary.session.revision,recovered.revision)
})


test('logout reports sustained server contention immediately after clearing local access',async t=>{
  const {primary,rejectWrites,originalStatus,storage}=await twoTabs(t)
  rejectWrites(4)
  const pending=primary.signOut()
  assert.equal(primary.signedIn,false)
  assert.equal(new Account().signedIn,false)
  assert.equal(storage.size,0)
  const result=await pending
  assert.equal(await originalStatus(),200,'fixture did not reproduce failed server revocation')
  assert.deepEqual(result,{confirmed:false})
})

test('logout retries only on request and only revokes the original session',async t=>{
  const {primary,rejectWrites,originalStatus,storage,local}=await twoTabs(t)
  rejectWrites(4)
  let other,prompts=0
  const result=await primary.signOut({retry:async()=>{
    prompts++
    assert.equal(storage.size,0)
    assert.equal(await originalStatus(),200)
    other=new Account()
    await other.signIn({username:'fixture',password:'fixture-local-password'},local)
    return true
  }})
  assert.equal(prompts,1)
  assert.deepEqual(result,{confirmed:true})
  assert.equal(await originalStatus(),401)
  assert.ok(other.session.token===new Account().session?.token)
  assert.equal((await other.request()).status,200)
})

test('logout recognizes successful revocation and an already inactive session',async t=>{
  const {primary,stale,rejectWrites,originalStatus}=await twoTabs(t)
  rejectWrites(1)
  assert.deepEqual(await primary.signOut(),{confirmed:true})
  assert.equal(await originalStatus(),401)
  assert.deepEqual(await stale.signOut(),{confirmed:true})
})

for(const scenario of ['HTML 401','missing authorization','generic success']){
  test('logout stays unconfirmed after '+scenario+' on both attempts',async t=>{
    const {primary,originalStatus,storage}=await twoTabs(t)
    const direct=globalThis.fetch
    let calls=0,prompts=0
    Object.defineProperty(globalThis,'fetch',{configurable:true,value:async(url,opts)=>{
      calls++
      if(scenario==='HTML 401')return new Response('<html>Sign in</html>',{status:401})
      if(scenario==='generic success')return Response.json({ok:true})
      return direct(url,{...opts,headers:{'Content-Type':'application/json'}})
    }})
    const result=await primary.signOut({retry:()=>{
      prompts++
      assert.equal(new Account().signedIn,false)
      return true
    }})
    assert.equal(await originalStatus(),200)
    assert.deepEqual(result,{confirmed:false})
    assert.equal(prompts,1)
    assert.equal(calls,2)
    assert.equal(storage.size,0)
  })
}

test('logout bounds retries and rejects unverified success pages and network failures',async t=>{
  const {primary,originalStatus,storage}=await twoTabs(t)
  let calls=0,prompts=0
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async()=>{
    if(++calls===1)throw TypeError('offline')
    return new Response('<html>Connection required</html>',{status:200})
  }})
  const result=await primary.signOut({retry:()=>{prompts++;return true}})
  assert.deepEqual(result,{confirmed:false})
  assert.equal(calls,2)
  assert.equal(prompts,1)
  assert.equal(await originalStatus(),200)
  assert.equal(storage.size,0)
})

test('declining an offline logout retry leaves no credentials queued',async t=>{
  const {primary,storage}=await twoTabs(t)
  let calls=0
  Object.defineProperty(globalThis,'fetch',{configurable:true,value:async()=>{calls++;throw TypeError('offline')}})
  assert.deepEqual(await primary.signOut({retry:()=>false}),{confirmed:false})
  assert.equal(calls,1)
  assert.equal(storage.size,0)
  assert.equal(new Account().signedIn,false)
})

for(const remoteDeletes of [true,false])test('an unrelated deck edit must not undo a deletion made '+(remoteDeletes?'remotely':'locally'),async t=>{
  const {primary}=await twoTabs(t)
  const one={...content.assaultPresets[11],id:'one',updatedAt:5}
  const two={...content.assaultPresets[12],id:'two',updatedAt:5}
  const addition={...content.assaultPresets[13],id:'three',updatedAt:6}
  const initial=await primary.push({decks:[one,two]})
  const deletion=[two]
  const edit=[one,{...two,name:'Updated',updatedAt:6},addition]
  // A separate writer advances the server. Start from a persisted session.
  await primary.request({op:'save',revision:initial.revision,decks:remoteDeletes?deletion:edit})
  const reader=new Account()
  const merged=await reader.push({decks:remoteDeletes?edit:deletion})
  assert.equal(merged.revision,initial.revision+2)
  assert.deepEqual(merged.decks.map(d=>d.id).sort(),['three','two'])
  assert.equal(merged.decks.find(d=>d.id==='two').name,'Updated')
  assert.deepEqual((await new Account().refresh()).decks,merged.decks)
})

for(const remoteDeletes of [true,false])test('an actual change to the '+(remoteDeletes?'local':'remote')+' recipe survives a simultaneous deletion',async t=>{
  const {primary}=await twoTabs(t)
  const one={...content.assaultPresets[11],id:'one',updatedAt:5}
  const replacement={...content.assaultPresets[12],id:'one',name:one.name,updatedAt:5}
  const initial=await primary.push({decks:[one]})
  await primary.request({op:'save',revision:initial.revision,decks:remoteDeletes?[]:[replacement]})
  const merged=await primary.push({decks:remoteDeletes?[replacement]:[]})
  assert.equal(merged.decks.length,1)
  assert.deepEqual(merged.decks[0].characters,replacement.characters)
})

test('no deletion is inferred from a legacy session without a deck baseline',async t=>{
  const {primary,storage}=await twoTabs(t)
  const one={...content.assaultPresets[11],id:'one',updatedAt:5}
  const initial=await primary.push({decks:[one]})
  const legacy={...primary.session}
  delete legacy.deckBase
  storage.set('relay.account.v1',JSON.stringify(legacy))
  await primary.request({op:'save',revision:initial.revision,decks:[]})
  assert.deepEqual((await new Account().push({decks:[one]})).decks.map(d=>d.id),['one'])
})

test('two writers at 39 decks can free one slot to sync both additions',async t=>{
  const {primary}=await twoTabs(t)
  const decks=Array.from({length:39},(_,i)=>({...content.assaultPresets[11],id:'slot-'+i,updatedAt:1}))
  const initial=await primary.push({decks})
  const here=[...decks,{...decks[0],id:'device-a'}]
  const there=[...decks,{...decks[0],id:'device-b'}]
  await primary.request({op:'save',revision:initial.revision,decks:there})
  await assert.rejects(primary.push({decks:here}),{status:400,deckLimit:40})
  const reload=new Account()
  assert.equal(reload.session.dirty,true)
  assert.equal(reload.session.revision,initial.revision)
  const server=(await reload.request()).data
  assert.deepEqual(server.decks.map(d=>d.id),there.map(d=>d.id))
  const recovered=await reload.refresh({decks:here.slice(1)})
  assert.deepEqual(recovered.decks.map(d=>d.id).sort(),[...here.slice(1).map(d=>d.id),'device-b'].sort())
  assert.equal(new Account().session.dirty,false)
})

test('a stale edit to another mode keeps the remote replacement for a deleted active deck',async t=>{
  const {primary}=await twoTabs(t)
  const [one,two]=content.assaultPresets.slice(0,2).map((d,i)=>({...d,id:'draft-'+i}))
  const initial=await primary.push({decks:[one,two],activeDeck:{assault:one.id}})
  await primary.request({op:'save',revision:initial.revision,decks:[two],activeDeck:{assault:two.id}})
  const merged=await primary.push({decks:initial.decks,activeDeck:{assault:one.id,heist:'first_crew'}})
  assert.deepEqual(merged.decks.map(d=>d.id),[two.id])
  assert.deepEqual(merged.activeDeck,{assault:two.id,heist:'first_crew'})
})

test('a failed 41-deck merge can be resolved after switching accounts and coming back',async t=>{
  const {primary,storage,local}=await twoTabs(t)
  const decks=Array.from({length:39},(_,i)=>({...content.assaultPresets[0],id:'d'+i,updatedAt:5}))
  const initial=await primary.push({decks})
  const client=[...decks,{...decks[0],id:'mine'}]
  const server=[...decks,{...decks[0],id:'theirs'}]
  await primary.request({op:'save',revision:initial.revision,decks:server})
  await assert.rejects(primary.push({decks:client,activeDeck:{assault:'mine'}}),{deckLimit:40})
  const token=primary.session.token
  await primary.signOut()
  const marker=storage.get('relay.decks.pending.v1:acct:fixture')
  assert.ok(marker&&!marker.includes(token))
  assert.deepEqual(Object.keys(JSON.parse(marker)).sort(),['activeBase','deckBase','pendingActive','revision'])
  await primary.signUp({username:'separate',password:'other-local-password'},local)
  assert.equal(primary.session.dirty,false)
  await primary.signOut()
  await primary.signIn({username:'fixture',password:'fixture-local-password'},local)
  const merged=await primary.refresh({decks:client.slice(1),activeDeck:primary.session.pendingActive})
  assert.equal(merged.decks.length,40)
  assert.ok(merged.decks.some(d=>d.id==='mine')&&merged.decks.some(d=>d.id==='theirs'))
  assert.equal(merged.decks.some(d=>d.id==='d0'),false)
  assert.equal(merged.activeDeck.assault,'mine')
  assert.equal(storage.has('relay.decks.pending.v1:acct:fixture'),false)
})

test('explicit Undo before the delete response survives a retry and a reload',async t=>{
  const {primary}=await twoTabs(t)
  const activeDeck={assault:'mine'}
  const {decks}=await primary.push({decks:[{...content.assaultPresets[0],id:'mine'}],activeDeck})
  const hold=interceptFirst('POST')
  const deletion=primary.push({decks:[],activeDeck:{assault:'assault_first_crew'}})
  try{
    assert.equal(await hold.received,200)
    assert.ok(primary.storeLocalEdit(activeDeck,'mine',()=>true))
    const restored=await new Account().refresh({decks,activeDeck})
    assert.deepEqual(restored.decks,decks)
    assert.equal(restored.activeDeck.assault,'mine')
  }finally{hold.release()}
  assert.equal(await deletion,null)
  const reloaded=new Account()
  assert.deepEqual((await reloaded.refresh()).decks,decks)
  assert.equal(reloaded.session.restored,undefined)
})

test('an unchanged recipe cannot erase the other device’s edit despite clock skew',async t=>{
  const {primary}=await twoTabs(t)
  const future=Date.now()+60000
  const initial=await primary.push({decks:content.assaultPresets.slice(0,2).map((d,i)=>({...d,id:'d'+i,updatedAt:future}))})
  const edit=index=>initial.decks.map((d,i)=>i===index?{...d,name:'Rename '+i,updatedAt:future-60000}:d)
  await primary.request({op:'save',revision:initial.revision,decks:edit(1)})
  const merged=await primary.push({decks:edit(0)})
  assert.deepEqual(merged.decks.map(d=>d.name),['Rename 0','Rename 1'])
})

test('clean sync follows remote selection and a crossed deletion cannot point to a removed recipe',async t=>{
  const {primary}=await twoTabs(t)
  const [a,b,c]=content.assaultPresets.slice(0,3).map((d,i)=>({...d,id:'d'+i,updatedAt:1}))
  const start=await primary.push({decks:[a,b,c],activeDeck:{assault:a.id}})
  await primary.request({op:'save',revision:start.revision,activeDeck:{assault:b.id}})
  const synced=await primary.push({decks:start.decks,activeDeck:start.activeDeck})
  assert.equal(synced.activeDeck.assault,b.id)
  await primary.request({op:'save',revision:synced.revision,decks:[a,c],activeDeck:{assault:a.id}})
  const merged=await primary.push({decks:[b,c],activeDeck:synced.activeDeck})
  assert.deepEqual(merged.decks.map(d=>d.id),[c.id])
  assert.equal(merged.activeDeck.assault,null)
})
