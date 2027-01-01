// A narrowly scoped read capability for the private Relay Studio host.
// No game session, user name, cookie or caller-supplied key grants access.
import {Buffer} from 'node:buffer'
import {verify,createPublicKey} from 'node:crypto'
const key=createPublicKey({key:Buffer.from('MCowBQYDK2VwAyEAwdafFWew6sWL5y8HI4yWVtb19obuTNtLBNO0T3Yi8Lw=','base64'),type:'spki',format:'der'})
const reply=(status,data={})=>Response.json(data,{status,headers:{
 'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
 'Cross-Origin-Resource-Policy':'same-origin'
}})
export async function inbox(request,database,verificationKey=key){
 const url=new URL(request.url)
 if(request.method!=='GET'||url.search||request.headers.has('origin'))return reply(404)
 const auth=/^Relay ([0-9]{13})\.(\d{1,5})\.([\w-]{86})$/.exec(request.headers.get('authorization')||'')
 if(!auth||Math.abs(Date.now()-Number(auth[1]))>30000)return reply(404)
 const [,time,page,signature]=auth
 const message=Buffer.from(['Relay Studio v1','GET',url.href,time,page].join('\n'))
 if(!verify(null,message,verificationKey,Buffer.from(signature,'base64url')))return reply(404)
 try{
  const {results}=await database.prepare(
   "SELECT substr(key,8) AS id, value FROM relay_records WHERE namespace='bug-reports' AND key LIKE 'report/%' ORDER BY json_extract(value,'$.received') DESC,key DESC LIMIT 51 OFFSET ?"
  ).bind(Number(page)*50).all()
  return reply(200,{more:results.length>50,reports:results.slice(0,50).map(({id,value})=>{
   const {received,version,screen,comment}=JSON.parse(value)
   return {id,received,version,screen,comment}
  })})
 }catch{return reply(503)}
}
