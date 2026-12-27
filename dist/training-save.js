// Local first. Training has its own namespace and never writes a match or deck.
const prefix='relay.school.1:'
function owner(){try{return JSON.parse(localStorage.getItem('relay.account.v1'))?.username?.toLowerCase()||'guest:'}catch{return 'guest:'}}
// A page keeps its training namespace until an explicit account handoff.
// Another tab can change storage before focus or storage events are delivered.
let boundOwner=owner()
export const ownerChanged=()=>boundOwner!==owner()
function read(key=boundOwner){try{return JSON.parse(localStorage.getItem(prefix+key))||{}}catch{return {}}}
function write(data,key=boundOwner){if(key!==boundOwner||ownerChanged())return false;try{localStorage.setItem(prefix+key,JSON.stringify(data));return true}catch{return false}}
const guest='guest:'
let account,timer,inFlight=false,again=false
export const seen=()=>read().seen||[]
export const enabled=()=>read().enabled!==false
export function checkpoint(n){
 const runs=read().runs||{}
 if(n)return runs[n]?.data
 return Object.values(runs).filter(r=>r?.data).sort((x,y)=>y.at-x.at)[0]?.data
}
export const completed=n=>seen().includes('battle:'+n)
function change(update){
 if(ownerChanged())return
 const data=read()
 update(data)
 write(data)
 if(boundOwner!==guest){clearTimeout(timer);timer=setTimeout(sync,650)}
}
export function mark(key){if(!seen().includes(key))change(d=>d.seen=[...d.seen||[],key])}
export function setTips(value,reset=false){
 change(d=>{d.enabled=value;d.preferenceAt=Date.now()
  if(reset){d.resetAt=d.preferenceAt;d.seen=(d.seen||[]).filter(k=>k.startsWith('battle:')||/^skip:(invitation|[1-4])$/.test(k))}
 })
}
export function saveRun(n,data){
 // An inspection or a pause with no new order must not supersede a newer device.
 if(JSON.stringify(read().runs?.[n]?.data)===JSON.stringify(data))return
 change(d=>{d.runs??={};d.runs[n]={at:Date.now(),data};d.last=n})
}
function merge(a,b){
 const resetAt=Math.max(a.resetAt||0,b.resetAt||0)
 const keys=d=>(d.seen||[]).filter(k=>(d.resetAt||0)>=resetAt||/^(battle:[1-4]|skip:(invitation|[1-4]))$/.test(k))
 // Preserve the remote order when both devices have seen the same tips.
 const seen=[...new Set([...keys(b),...keys(a)])],runs={}
 for(const n of [1,2,3,4]){
  const left=a.runs?.[n],right=b.runs?.[n]
  const best=(left?.at||0)>(right?.at||0)?left:right
  if(best)runs[n]=best
 }
 const prefs=(a.preferenceAt||0)>(b.preferenceAt||0)?a:b
 const last=Object.keys(runs).filter(n=>runs[n].data).sort((x,y)=>runs[y].at-runs[x].at)[0]
 return {seen,runs,enabled:prefs.enabled!==false,resetAt,preferenceAt:prefs.preferenceAt||0,last}
}
export function attach(client,inherit=false){
 clearTimeout(timer)
 account=client
 boundOwner=client?.signedIn?client.name.toLowerCase():guest
 if(inherit&&boundOwner!==guest&&!ownerChanged())write(merge(read(),read(guest)))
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
  const combined=merge(read(),remote.data.training)
  write(combined,key)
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
 }catch{/* Offline and older servers retain a full local copy. */}
 finally{inFlight=false;if(again){again=false;clearTimeout(timer);timer=setTimeout(sync,1200)}}
}
if(typeof window!=='undefined')window.addEventListener('online',sync)
