// Recorded footage must keep its own commands even if today's bot plays differently.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {assaultFixture} from '../tools/assault-fixture.mjs'
import {edgeBotOrder} from '../server/edge-bot.mjs'
import * as E from '../dist/engine.js'

test('private replay accepts full legal orders and rejects missing, extra or misreported results',t=>{
 const dir=mkdtempSync(join(tmpdir(),'relay-replay-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'order-test.jsonl')
 const cli=fileURLToPath(new URL('../tools/replay-moments.mjs',import.meta.url))
 const row={seed:312336,mapId:'depot',seats:['frost','squirrels'],firstTeam:'N',rankedOpening:true}
 let s=assaultFixture(row)
 // Deliberately pass the first turn so regenerating the match would lose this opening.
 s=E.apply(s,{type:'end'})
 while(s.phase!=='ended'){
  assert(s.history.length<600)
  s=E.apply(s,edgeBotOrder(s))
 }
 Object.assign(row,{winner:s.winner,reason:s.resultReason,
  turns:s.completedPlayerTurns+(s.history.at(-1).type==='end'?0:1),recordedOrders:s.history})
 const run=patch=>{
  writeFileSync(file,JSON.stringify({...row,...patch})+'\n')
  const result=spawnSync(process.execPath,[cli,file,'0'],{encoding:'utf8',timeout:20000})
  assert.ifError(result.error)
  return result
 }
 const ok=run({})
 assert.equal(ok.status,0,ok.stderr)
 assert.match(ok.stdout,/recorded: true/)
 assert.match(run({recordedOrders:s.history.slice(0,-1)}).stderr,/orders ended before/)
 assert.match(run({recordedOrders:[...s.history,{type:'end'}]}).stderr,/extra recorded orders/)
 assert.notEqual(run({winner:E.other(s.winner)}).status,0)
})
