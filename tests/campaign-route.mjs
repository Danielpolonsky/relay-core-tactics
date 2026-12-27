// A complete, disposable progression journey. This runs the real account,
// reward and match handlers. No browser, remote authority, direct grants,
// collection edits or simulated results. Explicit opt-in as it can take minutes.
// node tests/campaign-route.mjs [starter faction] [single opposing faction]
import assert from 'node:assert/strict'
import {account,memory,origin,createAccountsHandler} from './chest-ui-qa-harness.mjs'
import {createProgressionAuthority} from '../server/progression-authority.mjs'
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs'
import {createBot} from '../dist/bot.js'
import {TRACKS} from '../dist/progression/campaign.js'

const [starter='robots',focus]=process.argv.slice(2)
assert(TRACKS.some(t=>t.faction===starter))
if(focus)assert(focus!==starter&&TRACKS.some(t=>t.faction===focus))
const store=memory(),catalog=releaseProgressionCatalog()
let now=Date.parse('2026-12-23T12:00:00Z'),seed=1357,serial=0
const accountsHandler=createAccountsHandler(memory(),{now:()=>now})
const token=await account(accountsHandler,'routecheck')
const open=()=>createProgressionAuthority({store,catalog,accountsHandler,now:()=>now,rng:()=>0,
 journalOptions:{seedFor:()=>seed,firstFor:()=>seed%2?'N':'S'}})
let game=open()
async function call(path,body){
 now+=1600
 const res=await game.handler(new Request(origin+'/api/'+path,{method:body?'POST':'GET',
  headers:{origin,authorization:'Bearer '+token,'content-type':'application/json'},
  body:body?JSON.stringify(body):undefined}))
 const data=await res.json()
 assert.equal(res.status,200,[path,body?.op,data.error].join(' '))
 return data
}
const read=()=>call('progression'),ranked=body=>call('ranked',body)
const start=await read()
assert(start.campaign.needsStarter)
await call('progression',{op:'mutate',command:{type:'starter',faction:starter},
 requestId:'route-starter',expectedRevision:start.profile.revision})
const track=(packet,f)=>packet.campaign.tracks.find(t=>t.faction===f)
const deckId=track(await read(),starter).deckId
const status=(t,id)=>[...t.opponents,t.mastery].find(o=>o.id===id).status
const clears=new Set()
for(const f of (focus?[focus]:['squirrels','aliens','frost','robots'])){
 const route=track(await read(),f)
 const targets=focus?route.opponents:route.owned?[route.mastery]:[...route.opponents,route.mastery]
 for(const {id} of targets){
  for(let attempt=1;attempt<=6;attempt++){
   const before=await read()
   assert.equal(status(track(before,f),id),'ready')
   let packet=await ranked({op:'start',mode:'campaign',stageId:id,deckId})
   const {id:matchId}=packet.room,choose=createBot()
   let orders=0
   while(packet.room.phase==='playing'){
    assert(++orders<=600)
    const {revision,state}=packet.room
    if(state.activeTeam==='N')packet=await ranked({op:'advance',matchId,revision})
    else{
     const full=await game.journal.serverSnapshot(matchId)
     const command=choose({...full.state,difficulty:'standard',botOpponentId:null})
     packet=await ranked({op:'command',matchId,revision,requestId:'route-command-'+(++serial),command})
    }
   }
   assert.equal(packet.room.phase,'ended')
   for(let n=0;n<100&&packet.rewardPending;n++)packet=await call('ranked?snapshot=1')
   assert.equal(packet.rewardPending,false)
   const won=packet.room.state.winner==='S',receipt=packet.reward.receipt
   const after=await read(),next=track(after,f)
   if(won){
    assert.equal(receipt.campaign.firstClear,true)
    assert.equal(status(next,id),'cleared')
    assert.equal(next.owned,route.owned||next.cleared===next.total)
    assert.equal(after.decks.find(d=>d.id===route.deckId)?.owned===true,next.owned)
    clears.add(id)
   }else{
    assert.equal(receipt.chestId,null)
    assert.deepEqual(after.campaign.tracks,before.campaign.tracks)
   }
   // Recreate the service after each match. Recovery is a read, never a
   // second unlock, chest, XP or point award.
   game=open()
   assert.deepEqual((await ranked({op:'recover',matchId})).receipt,receipt)
   const restored=await read()
   assert.deepEqual(restored.profile,after.profile)
   assert.deepEqual(restored.inventory,after.inventory)
   await ranked({op:'leave'})
   console.log(JSON.stringify({starter,id,attempt,seed,orders,won,owned:next.owned,cleared:next.cleared,chest:!!receipt.chestId}))
   seed++
   if(won)break
  }
  assert(clears.has(id),'No clear within six attempts at '+id)
 }
}
const finished=await read()
if(!focus){
 assert.equal(clears.size,10)
 for(const t of finished.campaign.tracks){assert(t.owned);assert.equal(t.mastery.status,'cleared')}
}
console.log('PASS',starter,'unique first clears',clears.size,'owned',finished.campaign.tracks.filter(t=>t.owned).map(t=>t.faction))
