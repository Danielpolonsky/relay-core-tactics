import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../server/cloudflare-worker.mjs'

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
function setup(t){
 const sqlite=new DatabaseSync(':memory:')
 t.after(()=>sqlite.close())
 sqlite.exec(read('migrations/0001_relay_records.sql'))
 const env={RELAY_DB:{withSession(){return this},prepare(sql){return {bind(...args){return {async first(){return sqlite.prepare(sql).get(...args)}}}}}}}
 function send(data,headers={},method='POST'){
  return worker.fetch(new Request('https://relay.test/api/bug-reports',{method,
   headers:{origin:'https://relay.test','content-type':'application/json','cf-connecting-ip':'192.0.2.35',...headers},
   body:method==='POST'?JSON.stringify(data):undefined}),env)
 }
 return {send,list:()=>sqlite.prepare(read('tools/review-bugs.sql')).all()}
}
const report={id:crypto.randomUUID(),screen:'Tutorial 1 / goal',version:'v0.15.8',comment:'  The general\nflashes “old” art <b>🐞</b>  '}
test('private bug review preserves the exact comment and original screen, without exposing a list or accepting overwrite',async t=>{
 const {send,list}=setup(t)
 const r=await send({...report,account:'ignored',url:'ignored',received:'fake'})
 assert.equal(r.status,201)
 assert.deepEqual(await r.json(),{saved:true})
 assert.equal((await send(report)).status,200)
 assert.equal((await send({...report,screen:'new'})).status,409)
 assert.equal((await send(null,{},'GET')).status,405)
 const rows=list()
 assert.equal(rows.length,1)
 const {received_utc,...row}=rows[0]
 assert.ok(Number.isFinite(Date.parse(received_utc)))
 assert.deepEqual(row,{report_id:report.id,comment:report.comment,screen:report.screen,version:report.version})
})
test('bug reports reject cross-origin requests, malformed fields, oversize bodies and spam',async t=>{
 const {send,list}=setup(t)
 assert.equal((await send(report,{origin:'https://elsewhere.test'})).status,403)
 assert.equal((await send(report,{origin:'null'})).status,403)
 assert.equal((await send(report,{'content-type':'text/plain'})).status,415)
 for(const bad of [{id:'../x'},{screen:''},{version:1},{comment:'  '},{comment:'a'.repeat(2001)},{extra:'a'.repeat(17000)}])
  assert.equal((await send({...report,...bad})).status,400)
 assert.deepEqual(list(),[])
 for(let i=0;i<30;i++)assert.equal((await send({...report,id:crypto.randomUUID()})).status,201)
 assert.equal((await send(report)).status,429)
 assert.equal(list().length,30)
})
