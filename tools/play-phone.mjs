// Opt-in local Wi-Fi playtest for T3. Serve only the standalone game, never
// the checkout, service endpoints, live sessions or PC account saves.
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {randomBytes} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {pathToFileURL} from 'node:url'

function octets(address) {
 const parts=address.split('.').map(Number)
 if(parts.length!==4||parts.some(n=>!Number.isInteger(n)||n<0||n>255))return null
 if(parts[0]===10||parts[0]===192&&parts[1]===168||parts[0]===172&&parts[1]>=16&&parts[1]<=31)return parts
 return null
}
export function wifi(interfaces=networkInterfaces()) {
 const entries=Object.entries(interfaces).filter(([name])=>/^(Wi-?Fi|Wireless LAN|WLAN|en0)( \d+)?$/i.test(name))
 const choices=entries.flatMap(([,a])=>a.filter(x=>x.family==='IPv4'&&!x.internal&&octets(x.address)&&x.netmask))
 if(choices.length!==1)throw new Error('Connect this PC to one private Wi-Fi network, then start the phone playtest again.')
 return choices[0]
}
export function playPhone({address,netmask}=wifi(),hours=12) {
 const ip=octets(address),mask=netmask.split('.').map(Number)
 if(!ip||mask.length!==4||!mask.some(Boolean))throw Error('Private Wi-Fi required.')
 const path='/play/'+randomBytes(20).toString('base64url')
 const html=readFileSync(new URL('../release/phone-upload/index.html',import.meta.url))
 const compressed=gzipSync(html,{level:3})
 const server=http.createServer((req,res)=>{
  const peer=octets(req.socket.remoteAddress)
  const ok=peer&&ip.every((v,i)=>(v&mask[i])===(peer[i]&mask[i]))
  if(!ok||req.headers.host!==address+':'+server.address().port||req.url!==path||!['GET','HEAD'].includes(req.method)){
   res.writeHead(404,{'Cache-Control':'no-store'}).end()
   return
  }
  const zipped=/\bgzip\b/.test(req.headers['accept-encoding']||'')
  const bytes=zipped?compressed:html
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':bytes.length,
   'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
   'X-Frame-Options':'DENY','Vary':'Accept-Encoding',...(zipped?{'Content-Encoding':'gzip'}:{})})
  res.end(req.method==='HEAD'?undefined:bytes)
 })
 server.maxConnections=16
 server.listen(0,address,()=>{
  console.log('Relay phone playtest | Tutorial and practice only')
  console.log('Open in Safari on the same Wi-Fi. Keep this PC awake.')
  console.log('http://'+address+':'+server.address().port+path)
  console.log('The link expires in '+hours+' hours or when you stop the playtest.')
 })
 setTimeout(()=>server.close(),hours*3600*1000).unref()
 return {server,path}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)playPhone()
