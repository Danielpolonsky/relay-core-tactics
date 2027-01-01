// Run from the combined candidate. Keep the private test runner out of dist.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,readdirSync,realpathSync,renameSync,rmSync} from 'node:fs'
import {dirname,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {hash,context} from './context.mjs'
import {verifyLegacy} from './legacy.mjs'
import {exerciseGrowth} from './growth.mjs'
import {signatures} from './signatures.mjs'
import {verifyBranches,verifyExclusions} from './branches.mjs'
import {signatureCases} from './signature-cases.mjs'
import {fortCases} from '../../tests/fort-ledger-cases.mjs'
import {crewCases} from './crew-cases.mjs'
import {retainedCases} from './retained.mjs'

const root=fileURLToPath(new URL('../../',import.meta.url)),[mode,...rest]=process.argv.slice(2)
assert.ok(['--write','--check','--check-inputs'].includes(mode)&&!rest.length,
 'node tools/family-proof/generate.mjs --check | --write | --check-inputs')
const path=name=>resolve(root,name)
const raw=name=>readFileSync(path(name),'utf8').replaceAll('\r\n','\n')
const proofFile='server/family-evidence.json',pinFile='dist/progression/family-proof-pin.js'
function write(name,text){
 const dest=path(name),temp=dest+'.'+process.pid+'.tmp'
 assert.equal(realpathSync(dirname(dest)),dirname(dest),'Unsafe destination')
 try{
  writeFileSync(temp,text,{flag:'wx'})
  renameSync(temp,dest)
 }finally{rmSync(temp,{force:true})}
}
function sourceHash(){
 // Bind the transitive native rule modules, projection, verifier, recipes
 // and release audit. Generated files themselves are pinned separately.
 const inputs=new Map()
 function add(file){
  if(inputs.has(file)||file===pinFile)return
  const src=raw(file)
  inputs.set(file,hash(src))
  if(file.startsWith('dist/')&&file.endsWith('.js')){
   for(const [,p] of src.matchAll(/(?:from\s*|import\s*)['"](\.[^'"]+\.js)['"]/g))
    add(relative(root,resolve(dirname(path(file)),p)))
  }
 }
 for(const file of ['tests/fort-ledger-cases.mjs','dist/engine.js','dist/rarity.js','dist/progression/release.js','dist/progression/match.js',
  'dist/content.json','dist/campaign/catalog.private.json','server/progression-evidence.json',
  'tools/verify-progression-cases.mjs','tools/verify-final-circuit-branches.mjs'])add(file)
 for(const file of readdirSync(path('tools/family-proof')).filter(f=>/\.(mjs|json)$/.test(f)))add('tools/family-proof/'+file)
 assert.equal(inputs.get('tools/verify-progression-cases.mjs'),'3f1329c0c829fba8fbc2d8790936db64922e596e21c82e39ea4f36ffe0a75ba8','Official verifier changed')
 for(const file of ['family-branches','family-economy','signature-growth'])assert.ok(inputs.has('dist/progression/'+file+'.js'),'Missing '+file)
 for(const file of ['circuit','bloom','bramblefolk','rimebound','neutral','ice'])assert.ok(inputs.has('dist/family/'+file+'.js'),'Missing '+file)
 return hash([...inputs].sort(([a],[b])=>a<b?-1:a>b?1:0))
}
const sources=sourceHash()
const ctx=await context(root)
const {catalog,base,E,input}=ctx
const {ENGINE_HOOKS}=await ctx.load('dist/progression/release.js')
const {familyRequirements,familyBindings,validateFamilyProof}=await ctx.load('dist/progression/family-proof.js')
const {digestJSON}=await ctx.load('dist/progression/family-digest.js')
const hooks=new Set(ENGINE_HOOKS),req=familyRequirements(catalog,base,hooks)
const definitions=hash(familyBindings(catalog))
assert.equal(digestJSON(familyBindings(catalog)),definitions)
if(mode!=='--write'){
 const familyEvidence=ctx.read(proofFile)
 assert.equal(familyEvidence.sources,sources,'Stale family engine or verifier sources')
 assert.equal(ctx.compileRelease({...input,familyEvidence}).releaseChecked,true)
 console.error('Family release bindings checked',sources)
}
if(mode!=='--check-inputs'){
 const legacy=await verifyLegacy(ctx)
 console.error('Original combat cases replayed',legacy,'including unchanged common/General',req.shared.size)
 const {plays,growth:signatureGrowth}=signatures(ctx)
 const steps=Object.values(plays).reduce((n,r)=>n+r.plays,0)
 console.error('Native signatures',Object.keys(plays).length,'printed commands',steps)
 const growth={...exerciseGrowth(ctx),...signatureGrowth}
 const excluded=verifyExclusions(ctx,req.excluded)
 console.error('Growth paths',Object.keys(growth).length,'retired/replaced controls',Object.keys(excluded).length)
 const retained=retainedCases(ctx),crew=crewCases(ctx),orders=signatureCases(ctx)
 const evidence=verifyBranches(ctx,req.native,[...retained,...crew,...orders,...fortCases(ctx)])
 console.error('Family combat cases',Object.keys(evidence.cases).length,'retained',retained.length,'new crew',crew.length,'orders',orders.length)
 assert.equal(sourceHash(),sources,'Candidate changed during verification')
 assert.equal(hash(familyBindings(catalog)),definitions,'Fixture mutated candidate')
 const doc={...evidence,familyVersion:1,definitions,sources,plays,growth,excluded}
 const pin=hash(doc)
 validateFamilyProof(catalog,base,doc,pin,E.COLLECTION_RULES_PROTOCOL,hooks)
 const moduleText="// Generated by tools/family-proof/generate.mjs\nexport const familyProofPin='"+pin+"';\n"
 const json=JSON.stringify(doc)+'\n'
 if(mode==='--write'){
  write(proofFile,json)
  write(pinFile,moduleText)
 }else{
  assert.equal(raw(pinFile)===moduleText,true,'Pin differs from fresh combat run')
  assert.equal(raw(proofFile)===json,true,'Stored combat proof differs from fresh run')
 }
 console.error('Verified family proof',pin)
}
