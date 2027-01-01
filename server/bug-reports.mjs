// Anonymous, write-only intake. Review is through the owner's D1 console.
const respond=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
const rejected=status=>respond(status,{saved:false})
const bytesLimit=16384
async function payload(request){
 const reader=request.body?.getReader()
 if(!reader)return null
 const bytes=new Uint8Array(bytesLimit)
 let size=0
 for(;;){
  const {done,value}=await reader.read()
  if(done)break
  if(size+value.length>bytesLimit){await reader.cancel();return null}
  bytes.set(value,size);size+=value.length
 }
 return JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)))
}
// Bound the number of counter keys. Never store the network address in a report.
async function allow(store,ip){
 const hour=Math.floor(Date.now()/3600000)
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(hour+'/'+ip))
 const key='limit/'+new DataView(hash).getUint16(0)
 for(let i=0;i<3;i++){
  const old=await store.getWithMetadata(key)
  const count=old?.data.hour===hour?old.data.count:0
  if(count>=30)return false
  if((await store.set(key,JSON.stringify({hour,count:count+1}),old?{onlyIfMatch:old.etag}:{onlyIfNew:true})).modified)return true
 }
 return false
}

export async function saveBugReport(request,store,ip){
 if(request.method!=='POST')return rejected(405)
 const origin=request.headers.get('origin')
 if(origin&&origin!==new URL(request.url).origin)return rejected(403)
 if(request.headers.get('sec-fetch-site')==='cross-site')return rejected(403)
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return rejected(415)
 if(Number(request.headers.get('content-length'))>bytesLimit)return rejected(413)
 let data
 try{data=await payload(request)}catch{return rejected(400)}
 if(!data)return rejected(400)
 const {id,screen,comment,version}=data
 if(typeof id!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(id)||
    typeof screen!=='string'||!screen.trim()||screen.length>240||/[\x00-\x1f]/.test(screen)||
    typeof version!=='string'||!/^v\d{1,4}\.\d{1,4}\.\d{1,4}(?:-private\.[1-9]\d{0,3})?$/.test(version)||
    typeof comment!=='string'||!comment.trim()||comment.length>2000)return rejected(400)
 try{
  if(!await allow(store,ip))return rejected(429)
  const key='report/'+id
  const row={received:new Date().toISOString(),version,screen,comment}
  const result=await store.set(key,JSON.stringify(row),{onlyIfNew:true})
  if(!result.modified){
   const prior=(await store.getWithMetadata(key))?.data
   if(!prior||prior.comment!==comment||prior.screen!==screen||prior.version!==version)return rejected(409)
  }
  return respond(result.modified?201:200,{saved:true})
 }catch{return rejected(503)}
}
