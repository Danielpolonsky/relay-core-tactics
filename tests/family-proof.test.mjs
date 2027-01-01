import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {context} from '../tools/family-proof/context.mjs'
import {familyCatalog} from '../dist/progression/family-economy.js'
import {validateFamilyProof,familyBindings} from '../dist/progression/family-proof.js'
import {familyProofPin} from '../dist/progression/family-proof-pin.js'
import {digestJSON,portableDigest} from '../dist/progression/family-digest.js'
import {ENGINE_HOOKS} from '../dist/progression/release.js'
import {releaseProgressionCatalog,stagingProgressionCatalog} from '../server/progression-catalog.mjs'
import {validateRewardPolicy} from '../server/chest-economy.mjs'
import {LIVE_REWARD_POLICY} from '../server/release-economy.mjs'
import familyEvidence from '../server/family-evidence.json' with {type:'json'}

const ctx=await context(fileURLToPath(new URL('../',import.meta.url)))
const {input,base,content,catalog,compileRelease,compileStagingCatalog,E}=ctx
const compile=proof=>compileRelease({...input,familyEvidence:proof})
const corrupt=(fn,re)=>{const p=structuredClone(familyEvidence);fn(p);assert.throws(()=>compile(p),re)}
const key=Object.keys(familyEvidence.cases)[0]
const signature=Object.keys(familyEvidence.cases).find(k=>k.startsWith('family_'))
const validate=c=>validateFamilyProof(c,base,familyEvidence,familyProofPin,E.COLLECTION_RULES_PROTOCOL,new Set(ENGINE_HOOKS))

test('Only the full family release passes approved rewards',()=>{
 assert.equal(LIVE_REWARD_POLICY.status,'approved')
 const c=releaseProgressionCatalog()
 assert.equal(c.familyVersion,1)
 assert.equal(c.releaseChecked,true)
 assert.equal(c.playable.length,284)
 assert.equal(Object.keys(familyEvidence.cases).length,1152)
 assert.equal(Object.keys(familyEvidence.plays).length,90)
 assert.equal(Object.keys(familyEvidence.growth).length,326)
 assert.deepEqual(validateRewardPolicy(LIVE_REWARD_POLICY,c),LIVE_REWARD_POLICY)
 const staging=stagingProgressionCatalog()
 assert.equal(staging.releaseChecked,false)
 assert.equal(staging.stageReport.enabled.length,1728)
 for(const unverified of [catalog,staging])assert.throws(()=>validateRewardPolicy(LIVE_REWARD_POLICY,unverified),/release-checked/)
 assert.equal(compileRelease({...input,content:base.content}).releaseChecked,true)
 assert.equal(compileStagingCatalog({...input,content:base.content,acceptedChoices:[]}).stageReport.enabled.length,0)
 assert.equal(compileStagingCatalog({...input,acceptedChoices:[]}).stageReport.enabled.length,0)
})
test('The merged engine and progression sources match the exercised revision',()=>{
 execFileSync(process.execPath,['tools/family-proof/generate.mjs','--check-inputs'],{cwd:ctx.root})
})
test('A partial staging list enables precisely its corresponding slots',()=>{
 const acceptedChoices=['cmd_guard.1.a','patch.1.a','sig_patch_up.1.b','coil.2.b']
 const c=compileStagingCatalog({...input,acceptedChoices})
 const expected=acceptedChoices.map(id=>Object.values(c.byId).filter(r=>!r.legacy)
  .flatMap(r=>r.milestones.flatMap(m=>m.choices)).find(e=>(e.replaces??e.id)===id).id)
 assert.deepEqual(c.stageReport.enabled.sort(),expected.sort())
 assert.equal(c.releaseChecked,false)
})
test('Original receipts and independent native family arms are both required',()=>{
 assert.throws(()=>compileRelease(input),/Missing or incompatible family/)
 assert.throws(()=>compile(null),/Missing or incompatible family/)
 assert.throws(()=>compile(input.evidence),/Missing or incompatible family/)
 const partial=structuredClone(input.evidence)
 delete partial.cases['cmd_guard.1.a']
 assert.throws(()=>compileRelease({...input,evidence:partial,familyEvidence}),/Missing independently exercised combat cases/)
 for(const k of [key,signature])corrupt(p=>delete p.cases[k],/coverage/)
 for(const field of ['positive','negative','replay','invariants'])corrupt(p=>{p.cases[signature][field]=false},/independently exercised family/)
 corrupt(p=>{p.cases[key].definition+=' '},/independently exercised family/)
 corrupt(p=>{p.cases[key].outcome='0'.repeat(64)},/Unpinned/)
 for(const group of ['growth','plays','excluded'])corrupt(p=>delete p[group][Object.keys(p[group])[0]],/coverage/)
 corrupt(p=>{p.plays.family_patch.plays=0},/signature outcome/)
 corrupt(p=>{p.sources='f'.repeat(64)},/Unpinned/)
 corrupt(p=>{p.engineProtocol++},/incompatible/)
})
test('Content, same-ID rules edits, upgrade drift, disabled options and stale archives fail closed',()=>{
 const changed=structuredClone(content)
 changed.cards.find(c=>c.id==='family_patch').energy++
 assert.throws(()=>compileRelease({...input,content:changed,familyEvidence}),/Stale family/)
 const rules=structuredClone(input.rules)
 rules.costs.common[0]++
 assert.throws(()=>compileRelease({...input,rules,familyEvidence}),/Stale family/)
 const reject=(fn,re)=>{const c=familyCatalog({base,content});fn(c.byId);assert.throws(()=>validate(c),re)}
 reject(rows=>{rows.family_patch.grows[0].values[8]=1},/independently exercised family/)
 reject(rows=>{rows.family_patch.milestones[0].choices[0].disabled=true},/disabled/)
 reject(rows=>{rows.patch.milestones[0].choices.pop()},/Missing paired choices/)
 reject(rows=>{rows.family_patch.milestones[0].choices[0].params.action='thaw'},/independently exercised family|Invalid/)
 reject(rows=>{rows.sig_patch_up.milestones[0].choices[0].disabled=false},/Altered archived/)
})
test('Portable digest matches the native SHA-256 of UTF-8 inputs and generated proof',()=>{
 for(const v of [null,'⚙️',...Array.from({length:70},(_,i)=>'x'.repeat(i)),familyBindings(catalog),familyEvidence]){
  assert.equal(portableDigest(v),createHash('sha256').update(JSON.stringify(v)).digest('hex'))
 }
 assert.equal(digestJSON(familyEvidence),familyProofPin)
})
