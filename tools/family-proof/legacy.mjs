// Re-run the recorded 80182a0 suites against this candidate's real engine.
// Only the original content view changes. Never substitute a previous engine.
import assert from 'node:assert/strict'
import {cpSync,copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {hash} from './context.mjs'

export async function verifyLegacy(ctx){
 const {root,E,base,input,verifyProgressionCases}=ctx
 const {canonical}=await ctx.load('dist/progression/evidence.js')
 // SHA-256 of canonical git show 80182a0 inputs. Exact prior evidence
 // applies only to this original design, rules and card/General set.
 const pins=[
  [base.content,'5c4c815aabe19379b359949be3632fd075567f684d49510d64c97b0448bed64b'],
  [input.rules,'b2a4d2c62fda6162f88bc5192fa04adb6b93c0f8db62b84a2ed52141ffd80ff4'],
  [input.rows,'d687777598abf1d24a824e457cf3baec877b33f6a510d495695dbe15367d5ed1'],
  [input.evidence,'8f2dc65ddce17c3b1600e632e612f412438c76e5c1f0448d1db927c9504f50c2']
 ]
 for(const [object,pin] of pins)assert.equal(hash(canonical(object)),pin,'Original progression input drifted')
 const tmp=mkdtempSync(join(root,'tools/.legacy-proof-')),testDir=join(tmp,'tests')
 const link=path=>symlinkSync(join(root,path),join(tmp,path))
 const duplicate=path=>copyFileSync(join(root,path),join(tmp,path))
 const load=path=>import(pathToFileURL(join(tmp,path)))
 try{
  for(const dir of ['dist','tests','tools','server'])mkdirSync(join(tmp,dir))
  for(const path of ['tests/fixtures','tests/legacy-content.mjs','private-progression','dist/campaign','dist/progression','dist/engine.js','dist/rarity.js','server/battle-command-schema.mjs','server/progression-evidence.json','tools/verify-progression-cases.mjs'])link(path)
  if(existsSync(join(root,'server/family-evidence.json')))link('server/family-evidence.json')
  duplicate('server/progression-catalog.mjs')
  duplicate('tools/verify-final-circuit-branches.mjs')
  for(const name of ['root-bramble-last-fixture.mjs','burrow-real-trip-fixture.mjs','mantle-fixture.mjs','mantle-scenarios.mjs','mantle-combat.json','progression-circuit-final-quarantine-fixtures.mjs'])duplicate('tests/'+name)
  writeFileSync(join(tmp,'dist/content.json'),JSON.stringify(base.content))
  for(const name of readdirSync(join(root,'tests')).filter(n=>n.startsWith('strict-'))){
   cpSync(join(root,'tests',name),join(testDir,name),{recursive:true,dereference:true})
  }
  const files=readdirSync(testDir,{recursive:true}).filter(n=>n.startsWith('strict-')&&n.endsWith('.mjs')&&
   !n.endsWith('structures-base.mjs')&&/export default/.test(readFileSync(join(testDir,n),'utf8'))).sort()
  E.configure(base.content)
  const seen=new Set()
  function compare(doc){
   assert.equal(doc.version,input.evidence.version)
   assert.equal(doc.engineProtocol,input.evidence.engineProtocol)
   assert.equal(doc.rulesId,input.rules.id)
   for(const [id,r] of Object.entries(doc.cases)){
    assert.ok(!seen.has(id),'Duplicate original combat case '+id)
    assert.deepEqual(r,input.evidence.cases[id],'Original combat receipt changed '+id)
    seen.add(id)
   }
  }
  for(const name of files){
   try{
    const spec=(await load('tests/'+name)).default
    assert.equal(spec.engine.apply,E.apply)
    compare(verifyProgressionCases(spec))
   }catch(e){throw new Error(name+' '+e.message,{cause:e})}
  }
  compare((await load('tools/verify-final-circuit-branches.mjs')).finalCircuitReceipts())
  assert.deepEqual(seen,new Set(Object.keys(input.evidence.cases)))
  return seen.size
 }finally{
  E.configure(ctx.content)
  rmSync(tmp,{recursive:true,force:true})
 }
}
