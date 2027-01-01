import test from 'node:test'
import assert from 'node:assert/strict'
async function fixture(t,seen=[]){
 const store=new Map([['relay.school.1:guest:',JSON.stringify({seen})]])
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)
 }})
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage})
 let rev=0
 const reload=()=>import('../dist/training-save.js?path='+encodeURIComponent(t.name)+'-'+rev++)
 return {store,reload,s:await reload()}
}
const loss={mode:'solo',phase:'ended',winner:'N'}
test('Graduation opens Decks. Distinct regular wins, losses and draws survive reload and reset, up to five',async t=>{
 const {s,reload}=await fixture(t)
 s.beginPath()
 assert.equal(s.finishBattle(loss,'early'),false)
 s.mark('battle:1')
 assert.equal(s.battlesPlayed(),0)
 for(const skip of [{mode:'lesson'},{phase:'actions'},{boardTest:true},{practiceSession:{}},{resultReason:'concession'}])
  assert.equal(s.finishBattle({...loss,...skip},'skip'),false)
 for(const [i,winner] of ['N',null,'S','N','N'].entries()){
  const id='room:'+i
  assert.equal(s.finishBattle({...loss,winner},id),true)
  assert.equal(s.finishBattle({...loss,winner},id),false)
  assert.equal((await reload()).battlesPlayed(),i+1)
 }
 s.setTips(true,true)
 assert.equal(s.battlesPlayed(),5)
 assert.equal(s.finishBattle(loss,'sixth'),false)
})
test('Existing players keep access. Switching players cannot write a result into the new profile',async t=>{
 const {s,store}=await fixture(t,['battle:1'])
 assert.equal(s.battlesPlayed(),null)
 assert.equal(s.finishBattle(loss,'old'),false)
 s.beginPath()
 store.set('relay.account.v1',JSON.stringify({username:'Another'}))
 assert.equal(s.finishBattle(loss,'stale'),false)
 assert.equal(store.has('relay.school.1:another'),false)
})
test('Signup preserves the longer local path without adding two sets of results',async t=>{
 const keys=['path:start','battle:1','path:game:guest1','path:game:guest2']
 const {s,store}=await fixture(t,keys)
 store.set('relay.account.v1',JSON.stringify({username:'New'}))
 store.set('relay.school.1:new',JSON.stringify({seen:['path:start','battle:1','path:game:new1']}))
 let saved
 await s.attach({name:'New',signedIn:true,request:async req=>{
  if(req.training)saved=req.training
  return {status:200,data:{training:{},version:0}}
 }},true)
 assert.equal(s.battlesPlayed(),2)
 assert.ok(saved.seen.includes('path:game:guest2'))
 assert.ok(!saved.seen.includes('path:game:new1'))
})
