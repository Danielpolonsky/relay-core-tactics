// Only run on the private Studio host. Never copy the output into release files.
import {sign,createPrivateKey} from 'node:crypto'
import {readFileSync,writeFileSync,mkdirSync,renameSync,statSync} from 'node:fs'
import {homedir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const endpoint='https://relay-core-tactics.daniel-polonsky22.workers.dev/api/studio/reports'
export async function readReports(key,send=fetch){
 const rows=new Map()
 for(let page=0;page<100;page++){
  const time=Date.now()
  const message=Buffer.from(['Relay Studio v1','GET',endpoint,time,page].join('\n'))
  const auth='Relay '+time+'.'+page+'.'+sign(null,message,key).toString('base64url')
  const response=await send(endpoint,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:auth}})
  if(!response.ok)throw Error('Inbox unavailable ('+response.status+'). Previous snapshot unchanged.')
  const {reports,more}=await response.json()
  if(!Array.isArray(reports)||typeof more!=='boolean')throw Error('Invalid report response')
  for(const row of reports)rows.set(row.id,row)
  if(!more)return [...rows.values()]
 }
 throw Error('Too many pages. Previous snapshot unchanged.')
}
export function snapshot(html,reports){
 const marker='<!--PRIVATE-INBOX-->'
 if(!html.includes(marker))throw Error('Use the private Relay Studio template with the Bugs tab')
 const data=JSON.stringify({reports,updated:new Date().toISOString()}).replaceAll('<','\\u003c')
 return html.replace(marker,()=>'<script id="inbox-data" type="application/json">'+data+'</script>')
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const home=homedir(),dir=home+'/.local/share/relay-studio'
 const path=home+'/.config/relay-studio/inbox.pem'
 if(statSync(path).mode&0o077)throw Error('Expected a private, owner-only Studio key')
 const html=readFileSync(process.argv[2]||home+'/checks/sprint2958/output/Relay-Studio.html','utf8')
 const reports=await readReports(createPrivateKey(readFileSync(path)))
 mkdirSync(dir,{mode:0o700,recursive:true})
 if(statSync(dir).mode&0o077)throw Error('Expected owner-only Studio folder')
 const save=(file,data)=>{
  const temp=dir+'/'+file+'.'+process.pid
  writeFileSync(temp,data,{mode:0o600,flag:'wx'})
  renameSync(temp,dir+'/'+file)
 }
 save('Relay-Studio.html',snapshot(html,reports))
 save('reports.json',JSON.stringify(reports,null,2))
 console.log(reports.length+' reports · '+dir+'/Relay-Studio.html#bugs')
}
