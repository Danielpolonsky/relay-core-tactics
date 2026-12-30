// Version 3 lessons run on the live rules. Walk every guided choice a learner can make.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as E from '../dist/engine.js'
import {createTraining,current,advance,allowed,LESSONS,lessonVersion,nextLesson} from '../dist/training.js'

E.configureClient(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))))
const K='S:zip',R='S:ram',matriarch='N:matriarch',wintermere='N:wintermere'
const held=(s,def)=>s.players.S.hand.find(id=>s.cardInstances[id].definitionId===def)
const jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId})
const strike=(s,actorId,targetId)=>({type:'play',mode:'printed',actorId,targetId,cardId:held(s,'cmd_strike')})
const walk=(s,id,test)=>E.legalActions(s,{mode:'step',actorId:id}).filter(a=>a.path&&test(a.path.at(-1)))

// Distinct destinations are enough. Routes to the same hex leave the same board.
function choices(run){
 const spec=current(run.s,run.step,3)
 if(['next','inspect'].includes(spec.expect))return [{type:spec.expect,id:spec.id}]
 if(spec.expect==='end')return [{type:'end'}]
 if(spec.expect==='cycle')return [{type:'cycle',cardId:spec.id}]
 if(spec.expect==='ultimateSignal')return [{type:'ultimateSignal',targetId:spec.targetId}]
 const mode=spec.action||(spec.expect==='play'?'printed':spec.expect)
 const legal=E.legalActions(run.s,{mode,actorId:spec.actorId,cardId:spec.expect==='play'?spec.id:null}).filter(c=>allowed(run.s,run.step,c,3))
 assert.ok(legal.length,run.step+' has no legal guided order')
 return [...new Map(legal.map(c=>[JSON.stringify(c.path?.at(-1)||c.hex||c.targetId),c])).values()]
}
function ends(n,seed=21){
 const out=[]
 const visit=run=>{
  if(current(run.s,run.step,3).freeplay)return out.push(run)
  for(const c of choices(run))visit(advance(run.s,run.step,c,3))
 }
 visit(createTraining(n,seed,3))
 return out
}

test('Only two lessons remain for new players and both use the live rules',()=>{
 assert.deepEqual(LESSONS,[1,3])
 assert.equal(nextLesson(1),3)
 assert.equal(nextLesson(3),null)
 assert.equal(lessonVersion(2),2)
 for(const n of LESSONS){
  const {s}=createTraining(n,5,lessonVersion(n))
  assert.equal(s.familyVersion,1)
  assert.equal(s.ultimates.ultimate,true)
  for(const u of Object.values(s.units))if(!u.isGeneral)assert.equal(E.CH[u.characterId].active,true,u.characterId+' is retired')
 }
 assert.throws(()=>createTraining(2,5,3))
})

test('First Battle can be won with its hints after every possible guided choice',()=>{
 const runs=ends(1)
 assert.ok(runs.length>10)
 for(const {s,step} of runs){
  assert.equal(step,'win')
  assert.ok(s.units[K].health>0,'Kiro survives')
  assert.equal(s.ultimates.S.active?.id,K)
  let run={s,step}
  const go=c=>{run=advance(run.s,run.step,c,3)}
  while(E.dist(run.s.units[K].position,run.s.units[matriarch].position)>1){
   const near=walk(run.s,K,()=>true).sort((a,b)=>E.dist(a.path.at(-1),run.s.units[matriarch].position)-E.dist(b.path.at(-1),run.s.units[matriarch].position))
   assert.ok(near.length,'Kiro can still reach the general')
   go(near[0])
  }
  go(jab(K,matriarch));go(jab(K,matriarch))
  assert.equal(run.step,'win')
  go(strike(run.s,K,matriarch))
  assert.equal(run.s.winner,'S')
  assert.equal(run.step,null)
 }
})

test('First Battle shows what its prompts describe',()=>{
 let run=createTraining(1,21,3)
 const seen=[]
 while(!current(run.s,run.step,3).freeplay){
  const before=run,step=run.step
  run=advance(run.s,run.step,choices(run)[0],3);seen.push(step)
  const u=run.s.units
  if(step==='move')assert.equal(u[K].shield,1)
  if(step==='hit'){assert.equal(u['N:mycel'].position,null);assert.equal(run.s.players.S.energy,0)}
  if(step==='rest'){assert.equal(u[K].shield,0);assert.equal(u[K].health,3);assert.equal(run.s.players.S.energy,3)}
  if(step==='lend')assert.equal(u[K].shield,1)
  if(step==='refill'){assert.ok(u['N:mycel'].position);assert.equal(run.s.players.S.hand.length,5)}
  if(step==='protocol')assert.equal(u[K].shield,1)
  if(step==='crossfire'){assert.equal(run.s.ultimates.S.earned,true);assert.ok(u['N:scrapper'].position)}
  if(step==='trade')assert.equal(run.s.players.S.energy,before.s.players.S.energy)
 }
 assert.deepEqual(seen,['goal','move','hit','rest','recruit','lend','refill','protocol','crossfire','trade','ultimate','warn'])
})

test('Battle Tactics can be won with its hints after every possible guided choice',()=>{
 const runs=ends(3)
 assert.ok(runs.length>1)
 for(const {s,step} of runs){
  assert.equal(step,'victory')
  assert.equal(E.frozen(s,s.units[R]),false,'Thaw freed Ram')
  const pylon=E.structures(s,'S')[0]
  assert.ok(E.powered(s,pylon),'the Pylon is powered')
  let run={s,step}
  const go=c=>{run=advance(run.s,run.step,c,3)}
  go(walk(run.s,R,p=>E.dist(p,run.s.units[wintermere].position)===1)[0])
  go(jab(R,wintermere));go(strike(run.s,R,wintermere))
  assert.equal(run.s.winner,'S')
 }
})

test('Battle Tactics really freezes Ram before asking to thaw him',()=>{
 let run=createTraining(3,21,3)
 while(run.step!=='melt')run=advance(run.s,run.step,choices(run)[0],3)
 assert.equal(E.frozen(run.s,run.s.units[R]),true)
 assert.ok(E.structures(run.s,'S')[0].position)
})

test('Missing the win hands over to a normal battle instead of a dead end',()=>{
 for(const n of LESSONS){
  const run=ends(n)[0]
  const next=advance(run.s,run.step,{type:'end'},3)
  assert.equal(next.step,null)
  assert.equal(next.s.activeTeam,'N')
  assert.equal(next.s.winner,null)
 }
})

test('A wrong guided order is refused and changes nothing',()=>{
 let run=createTraining(1,21,3)
 run=advance(run.s,run.step,{type:'next'},3)
 const before=JSON.stringify(run.s)
 assert.throws(()=>advance(run.s,run.step,{type:'end'},3),/Tap Kiro/)
 assert.equal(JSON.stringify(run.s),before)
})

test('Lessons replay identically from their seed and orders',()=>{
 for(const n of LESSONS)for(const seed of [1,77,90210]){
  let a=createTraining(n,seed,3);const events=[]
  while(!current(a.s,a.step,3).freeplay){const e=choices(a)[0];events.push(e);a=advance(a.s,a.step,e,3)}
  let b=createTraining(n,seed,3)
  for(const e of events)b=advance(b.s,b.step,e,3)
  assert.deepEqual(b.s,a.s)
 }
})

test('Prompts stay short: one order and at most two brief reasons',()=>{
 for(const n of LESSONS){
  let run=createTraining(n,21,3)
  for(;;){
   const spec=current(run.s,run.step,3)
   for(const line of [...Object.values(spec.cues||{pick:spec.text}),...(spec.hints||[])]){
    const words=line.split(/\s+/).length
    assert.ok(words<=24,run.step+' uses '+words+' words')
    assert.doesNotMatch(line+spec.title,/undefined|NaN/)
   }
   if(spec.freeplay)break
   run=advance(run.s,run.step,choices(run)[0],3)
  }
 }
})

test('No title or sentence is ever used twice across the lessons',()=>{
 const seen=new Map()
 for(const n of LESSONS){
  let run=createTraining(n,21,3)
  for(;;){
   const spec=current(run.s,run.step,3)
   assert.equal(spec.tip,undefined,run.step+' has one line for each tap instead of a standing tip')
   const lines=[spec.title,...Object.values(spec.cues||{pick:spec.text}),...(spec.hints||[])]
   for(const said of lines.flatMap(line=>line.split(/(?<=[.!?])\s+/))){
    const key=said.toLowerCase().replace(/[.!?]+$/,'')
    assert.ok(!seen.has(key),`"${said}" is in both ${seen.get(key)} and ${run.step}`)
    seen.set(key,run.step)
   }
   if(spec.freeplay)break
   run=advance(run.s,run.step,choices(run)[0],3)
  }
 }
})
