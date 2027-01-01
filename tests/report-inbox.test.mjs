import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {generateKeyPairSync} from 'node:crypto'
import {inbox} from '../server/report-inbox.mjs'
import worker from '../server/cloudflare-worker.mjs'
import {readReports,snapshot} from '../tools/studio-inbox.mjs'
const url='https://relay-core-tactics.daniel-polonsky22.workers.dev/api/studio/reports'
test('anonymous reports never grant read access, even with an account cookie or a different signing key',async()=>{
 for(const options of [{},{method:'POST'},{headers:{Cookie:'player=1',Authorization:'Bearer token'}}]){
  const res=await worker.fetch(new Request(url,options),{})
  assert.equal(res.status,404)
  assert.match(res.headers.get('Cache-Control'),/no-store/)
 }
 const {privateKey}=generateKeyPairSync('ed25519')
 await assert.rejects(readReports(privateKey,(url,init)=>worker.fetch(new Request(url,init),{})),/404/)
})
test('Studio signature covers path, time, origin and page, reads only reports and preserves exact text',async t=>{
 const {privateKey,publicKey}=generateKeyPairSync('ed25519')
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync(new URL('../migrations/0001_relay_records.sql',import.meta.url),'utf8'))
 const insert=db.prepare('INSERT INTO relay_records (namespace,key,value,version) VALUES (?,?,?,1)')
 const comment='  </script><img onerror="alert(1)"> 🐞\nNext  '
 for(let i=0;i<52;i++)insert.run('bug-reports','report/'+i,JSON.stringify({received:new Date(i*1000).toISOString(),version:'v0.15.10',screen:'Home',comment,private:'must not leak'}))
 insert.run('accounts','report/ignored','{}')
 insert.run('bug-reports','limit/1','{}')
 const adapter={prepare:sql=>({bind:n=>({all:()=>({results:db.prepare(sql).all(n)})})})}
 let count=0
 const reports=await readReports(privateKey,async(endpoint,options)=>{
  const auth=options.headers.Authorization
  for(const path of [endpoint+'?page=2',endpoint.replace('https://','https://other.'),endpoint+'/extra']){
   assert.equal((await inbox(new Request(path,options),adapter,publicKey)).status,404)
  }
  for(const token of [auth.replace(/\.\d+\./,'.7.'),auth.replace(/\d{13}/,'1000000000000')]){
   assert.equal((await inbox(new Request(endpoint,{headers:{Authorization:token}}),adapter,publicKey)).status,404)
  }
  assert.equal((await inbox(new Request(endpoint,{headers:{Authorization:auth,Origin:'https://elsewhere.test'}}),adapter,publicKey)).status,404)
  count++
  return inbox(new Request(endpoint,options),adapter,publicKey)
 })
 assert.equal(count,2)
 assert.equal(reports.length,52)
 assert.equal(reports[0].id,'51')
 assert.equal(reports.at(-1).id,'0')
 assert.equal(reports[0].comment,comment)
 assert.ok(!JSON.stringify(reports).includes('must not leak'))
 const html=snapshot('<!--PRIVATE-INBOX-->',reports)
 assert.equal(html.includes('<img'),false)
 assert.equal(JSON.parse(html.match(/>(.+)</)[1]).reports[0].comment,comment)
})
