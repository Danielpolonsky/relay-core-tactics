import http from 'node:http'
import {readFileSync as read} from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as engine from '../../dist/engine.js'
import {createBoardTest} from '../../dist/board-test.js'
import {strict as assert} from 'node:assert'
const file=p=>new URL(p,import.meta.url)
engine.configure(JSON.parse(read(file('../../dist/content.json'))))
const s=createBoardTest()
const cells=engine.cells(s)
const blocked=engine.C.maps.find(x=>x.id===s.mapId).blocked
const crew=['patch','vesper','pip','rimeguard']
for(const character of crew){
 const north=s.units['N:'+character],south=s.units['S:'+character]
 south.position={q:-north.position.q,r:-north.position.r}
 south.health=engine.CH[character].maxHealth
 south.deployments=1
}
engine.invariants(s)
const units=Object.values(s.units).map(({team,characterId:id,position:{q,r},health})=>({team,id,q,r,health}))
const sig=({q,r})=>q+','+r
assert.equal(cells.length,51);assert.equal(new Set([...units,...blocked].map(sig)).size,12)
assert(units.every(x=>cells.some(c=>sig(x)===sig(c))&&((x.team==='N'&&x.r<0)||(x.team==='S'&&x.r>0))))
const directions=JSON.parse(read(file('directions.json')))
const header=[5.85,6.45,6.85,5.5,6.35,7.15,7.18,7.05],foot=[66.89,62.85,62.92,66.58,64.93,65.1,64.1,64.9]
const data=JSON.stringify({directions,header,foot,cells,blocked,units})
const pages=new Map([['/','review.html'],['/review.css','review.css'],['/review.js','review.js'],['/atlas.webp','../../dist/lagoon/overhead.webp'],...Array.from({length:4},(_,i)=>['/roster'+i+'.png','art/roster'+i+'.png']),...Array.from({length:8},(_,i)=>['/cast'+i+'.png','art/cast'+i+'.png']),['/env0.png','art/env0.png'],['/env1.png','art/env1.png']])
export function response(url){
 const u=new URL(url,'http://localhost')
 if(u.pathname==='/data.json')return {contentType:'application/json',body:data}
 const p=pages.get(u.pathname)
 if(!p)return {status:404,body:'Missing page'}
 return {contentType:({css:'text/css',js:'text/javascript',webp:'image/webp',html:'text/html',png:'image/png'})[p.split('.').pop()],body:read(file(p))}
}
if(process.argv[1]===fileURLToPath(import.meta.url))http.createServer((req,res)=>{
 try{const r=response(req.url);res.writeHead(r.status||200,{'Content-Type':r.contentType||'text/plain','Cache-Control':'no-cache'});res.end(r.body)}
 catch{res.writeHead(500).end('Asset unavailable')}
}).listen(4179,'127.0.0.1',()=>console.log('Relay studio at http://localhost:4179/'))
