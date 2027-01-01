// Local first. Training has its own namespace and never writes a match or deck.
const prefix='relay.school.1:'
function owner(){try{return JSON.parse(localStorage.getItem('relay.account.v1'))?.username?.toLowerCase()||'guest:'}catch{return 'guest:'}}
// A page keeps its training namespace until an explicit account handoff.
// Another tab can change storage before focus or storage events are delivered.
let boundOwner=owner()
// A replacement login for the same name invalidates Account.request too.
// Compare credentials only. Deck edits under this login do not change ownership.
export const ownerChanged=()=>boundOwner!==owner()||
 !!(account?.signedIn&&account.session&&account.session.token!==account.read()?.token)
function read(key=boundOwner,fallback={}){
 try{
  const data=JSON.parse(localStorage.getItem(prefix+key)??'{}')
  if(data&&typeof data==='object'&&!Array.isArray(data))return data
 }catch{}
 return fallback
}
function write(data,key=boundOwner){
 if(key!==boundOwner||ownerChanged())return false
 try{
  const value=JSON.stringify(data)
  localStorage.setItem(prefix+key,value)
  return localStorage.getItem(prefix+key)===value
 }catch{return false}
}
const guest='guest:'
let account,timer,inFlight=false,again=false,retrySync=false
export const seen=()=>read().seen||[]
export const enabled=()=>read().enabled!==false
export function checkpoint(n){
 const runs=read().runs||{}
 if(n)return runs[n]?.data
 return Object.values(runs).filter(r=>r?.data).sort((x,y)=>y.at-x.at)[0]?.data
}
export const completed=n=>seen().includes('battle:'+n)
const ready='training:ready'
const keepOnReset=key=>key===ready||key.startsWith('path:')||/^(battle:[1-4]|skip:(invitation|[1-4]))$/.test(key)
// Winning any lesson opens the game, including one won under older scripts.
export const graduated=()=>seen().some(k=>k===ready||/^battle:[1-4]$/.test(k))
function queueSync(){
 if(boundOwner!==guest){clearTimeout(timer);timer=setTimeout(sync,650)}
}
function commit(data){
 if(!write(data))return false
 queueSync()
 return true
}
function change(update){
 if(ownerChanged())return false
 const data=read(boundOwner,null)
 if(!data)return false
 update(data)
 return commit(data)
}
export function mark(key){if(!seen().includes(key))change(d=>d.seen=[...d.seen||[],key])}
// A menu cue only. Never grants a card, currency or server permission.
// Absence means the profile predates staged unlocks. A signed-in player
// inherits the guest record only through the existing one-time handoff.
const pathStart='path:start'
export function beginPath(){mark(pathStart)}
export function battlesPlayed(){
 const keys=seen()
 return keys.includes(pathStart)?Math.min(5,new Set(keys.filter(k=>k.startsWith('path:game:'))).size):null
}
export function finishBattle(board,id){
 const n=battlesPlayed()
 if(n===null||n>=5||!graduated()||ownerChanged()||!id||board?.phase!=='ended'||
    board.mode==='lesson'||board.boardTest||board.practiceSession||board.resultReason==='concession')return false
 const key='path:game:'+id
 if(key.length>120||seen().includes(key))return false
 return change(d=>{d.seen=[...new Set([...d.seen,key])]})
}
export function setTips(value,reset=false){
 change(d=>{d.enabled=value;d.preferenceAt=Date.now()
  if(reset){d.resetAt=d.preferenceAt;d.seen=(d.seen||[]).filter(keepOnReset)}
 })
}
// Orders only identify progress within the same script and seed.
export const progress=run=>JSON.stringify([run.v,run.seed,run.events])
// A new attempt uses the checkpoint present when Restart was chosen. Keep
// that same expectation across a failed write and its later retry.
export const baseOf=run=>run?progress(run):null
const roundOf=run=>Number.isSafeInteger(run?.round)&&run.round>0?run.round:0
// true = durable, false = storage unavailable, null = superseded.
// undefined means a stale view-only change was safely ignored.
export function saveRun(n,data,base,won=false,graduate=false){
 if(ownerChanged())return false
 const record=read(boundOwner,null)
 if(!record)return false
 const stored=record.runs?.[n],current=baseOf(stored?.data),next=baseOf(data)
 const addReady=graduate&&!record.seen?.includes(ready)
 // Stage graduation in the same write as the order, independently of a win.
 if(addReady)(record.seen??=[]).push(ready)
 if(!data&&stored?.data===null&&(!won||record.seen?.includes('battle:'+n))&&!addReady)return true
 if(data&&current===next){
  // Another tab can have played this very order first. Acknowledge it
  // without advancing its timestamp, even if this tab had an older base.
  if(JSON.stringify(stored.data)===JSON.stringify(data)){
   if(addReady)return commit(record)
   if(retrySync)queueSync()
   return true
  }
  const viewAt=Math.max(Date.now(),(stored.viewAt||stored.at)+1)
  record.runs[n]={...stored,data,viewAt}
 }else{
  if(base!==undefined&&current!==base){
   if(data&&base===next&&!addReady)return
   return null
  }
  // A clear ends this attempt even if an offline device plays on with
  // a later clock. Deliberate replays inherit the observed clear.
  // Undo deliberately shortens a saved history. It must survive merging
  // with the longer, now obsolete version on the server, just like Restart.
  const restart=stored?.data&&data&&(data.v!==stored.data.v||data.events.length===0||
   data.seed===stored.data.seed&&data.events.length<stored.data.events.length)
  const round=roundOf(stored)+(!data||restart?1:0)
  const at=Math.max(Date.now(),(stored?.at||0)+1)
  record.runs??={}
  record.runs[n]={at,data,...(round?{round}:{})}
  record.last=n
  if(won&&!data)record.seen=[...new Set([...(record.seen||[]),'battle:'+n])]
 }
 return commit(record)
}
function mergeRun(left,right,signedSync){
 if(roundOf(left)!==roundOf(right))return roundOf(left)>roundOf(right)?left:right
 // A clear increments the round. An active run with the same positive
 // round is a concurrent restart or a replay after that clear. Keep it
 // even if the device finishing the previous attempt has a faster clock.
 if(signedSync&&roundOf(left)>0&&!!left.data!==!!right.data)return left.data?left:right
 const [best,other]=(left?.at||0)>(right?.at||0)?[left,right]:[right,left]
 if(Array.isArray(best?.data?.events)&&Array.isArray(other?.data?.events)&&best.data.v===other.data.v&&best.data.seed===other.data.seed){
  // A lagging offline tab can play a shorter prefix at a later time.
  // A deliberate restart above begins a new round even with the same seed.
  const length=best.data.events.length
  if(other.data.events.length>length&&JSON.stringify(other.data.events.slice(0,length))===JSON.stringify(best.data.events))return other
  if((other.viewAt||0)>(best.viewAt||best.at)&&progress(best.data)===progress(other.data))
   return {...best,data:other.data,viewAt:other.viewAt}
 }
 return best
}
function merge(a,b,signedSync=false){
 const resetAt=Math.max(a.resetAt||0,b.resetAt||0)
 const keys=d=>(d.seen||[]).filter(k=>(d.resetAt||0)>=resetAt||keepOnReset(k))
 // Preserve the remote order when both devices have seen the same tips.
 const seen=[...new Set([...keys(b),...keys(a)])],runs={}
 for(const n of [1,2,3,4]){
  const best=mergeRun(a.runs?.[n],b.runs?.[n],signedSync)
  if(best)runs[n]=best
 }
 const prefs=(a.preferenceAt||0)>(b.preferenceAt||0)?a:b
 const last=Object.keys(runs).filter(n=>runs[n].data).sort((x,y)=>runs[y].at-runs[x].at)[0]
 return {seen,runs,enabled:prefs.enabled!==false,resetAt,preferenceAt:prefs.preferenceAt||0,last}
}
export function attach(client,inherit=false){
 clearTimeout(timer)
 retrySync=false
 account=client
 boundOwner=client?.signedIn?client.name.toLowerCase():guest
 if(inherit&&boundOwner!==guest&&!ownerChanged()){
  const local=read(boundOwner,null)
  // Keep the guest's lessons on this device, but only let one account import them.
  // Reserve before writing so interrupted migrations cannot leak into another login.
  const source=read(guest,null),claim=prefix+'guest:claimed'
  if(local&&source&&Object.keys(source).length)try{
   if(localStorage.getItem(claim)===null&&!ownerChanged())localStorage.setItem(claim,boundOwner)
   if(localStorage.getItem(claim)===boundOwner){
    // Keep the longer path. A guest and a login may have played the same matches.
    const path=d=>(d.seen||[]).filter(k=>k.startsWith('path:game:'))
    const combined=merge(local,source)
    const longest=path(local).length>=path(source).length?path(local):path(source)
    combined.seen=[...combined.seen.filter(k=>!k.startsWith('path:game:')),...longest]
    write(combined)
   }
  }catch{/* Storage unavailable. Leave both records intact. */}
 }
 return sync()
}
export async function sync(){
 const key=boundOwner,client=account
 if(ownerChanged()||!account?.signedIn||key===guest||account.name.toLowerCase()!==key)return
 if(inFlight){again=true;return}
 inFlight=true
 try{
  const remote=await account.request({op:'training'})
  if(remote.status!==200||account!==client||key!==boundOwner||ownerChanged()||!remote.data.training)return
  const local=read(key,null)
  if(!local)return
  const combined=merge(local,remote.data.training,true)
  if(!write(combined,key)){retrySync=true;return}
  retrySync=false
  // Oversized replays stay local. Never sacrifice another battle's progress.
  const payload=structuredClone(combined)
  for(const id of Object.keys(payload.runs).sort((a,b)=>payload.runs[a].at-payload.runs[b].at)){
   if(JSON.stringify(payload).length<60000)break
   if(remote.data.training.runs?.[id])payload.runs[id]=remote.data.training.runs[id]
   else delete payload.runs[id]
  }
  const {last,...record}=payload
  // The server returns {} before the first checkpoint. Compare like-for-like
  // defaults so a read-only visit cannot create a new account revision.
  const {last:unused,...stored}=merge({},remote.data.training)
  if(JSON.stringify(stored)===JSON.stringify(record))return
  const response=await account.request({op:'training',version:remote.data.version,training:record})
  if(response.status===409)again=true
 }catch{
  // A subsequent explicit save can retry a failed transfer without
  // scheduling background retries on idle or offline pages.
  if(account===client&&key===boundOwner&&!ownerChanged())retrySync=true
 }
 finally{inFlight=false;if(again){again=false;clearTimeout(timer);timer=setTimeout(sync,1200)}}
}
if(typeof window!=='undefined')window.addEventListener('online',sync)
