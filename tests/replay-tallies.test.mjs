// Exercise the actual replay handler and crew tally with a tiny SVG surface.
// The real replay cursor reconstructs legal commands, including a reversing seek.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import * as X from '../dist/extras.js'
import * as Spells from '../dist/ferry/spells/index.js'
import * as Combat from '../dist/ferry/combat.js'
import {build} from './ferry-crew-scenes.mjs'

const source=readFileSync(new URL('../dist/app.js',import.meta.url),'utf8')
const start=source.indexOf('function replayStep('),end=source.indexOf('\nfunction leaveReplay(',start)
assert(start>0&&end>start)
const handler=new Function('E','X','Combat','Spells','replay','settings','animateCommand',`
 let state=replay.initial, animK
 const Ult={played(){}},Field={clearRoute(){}},followWalk=()=>null,Action={reset(){}},Pond={clear(){}},Crew={clear(){}},render=()=>{}
 const $=id=>document.getElementById(id.slice(1))
 const xy=p=>({x:100+p.q*40,y:100+p.r*40})
 ${source.slice(start,end)}
 return i=>{replayStep(i);return state}
`)

function setup(t,scene,{motion=false,system=false}={}){
 const m=build(scene),texts=[],shown=[]
 const effects={querySelectorAll:q=>q==='.cx-num'?texts:[],append:n=>texts.push(n),replaceChildren:()=>{texts.length=0}}
 // The still picture of a painted spell needs somewhere to be put down.
 const plane={append(){},after(){},before(){}},board={querySelector:()=>plane,replaceChildren(){}}
 const doc={
  activeElement:null,body:{classList:{contains:k=>k==='ferry-ui'||(k==='reduced-motion'&&(!motion||system))}},
  querySelectorAll:()=>[],getElementById:id=>id==='effects'?effects:id==='ff-readings'?null:id==='board'?board:{...plane,replaceChildren(){}},
  createElementNS:()=>({setAttribute(k,v){this[k]=v},remove(){},append(){},removeAttribute(){},animate(){assert.fail('static numbers must not move')}})
 }
 const previous=Object.getOwnPropertyDescriptor(globalThis,'document')
 Object.defineProperty(globalThis,'document',{value:doc,configurable:true})
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'document',previous);else delete globalThis.document})
 const step=handler(E,X,Combat,Spells,{initial:m.initial,commands:m.commands,index:0},{motion},a=>shown.push(a))
 return {m,step,shown,texts}
}

for(const [name,scene,expected] of [
 ['damage','heavy',['−2']],
 ['knockout at the vacated hex','ko',['−2']],
 ['healing and shield on the same target','repair',['+3','+1']],
 ['shield gain on two targets','brace',['+2','+1']],
 ['fully absorbed hit',{us:[['drift',0,0]],them:[['ram',0,-1,{shield:1}]],basic:'jab'},['−1']]
]){
 test('reduced replay shows '+name+' once on each forward step',t=>{
  const {m,step,shown,texts}=setup(t,scene)
  const before=structuredClone(m.initial)
  assert.deepEqual(step(1),m.state)
  assert.deepEqual(texts.map(n=>n.textContent),expected)
  if(name==='fully absorbed hit')assert.equal(texts[0].class,'cx-num shield')
  if(name.startsWith('healing'))assert.notEqual(texts[0].y,texts[1].y)
  assert.deepEqual(step(0),before);assert.equal(texts.length,0)
  step(1);assert.equal(texts.length,expected.length)
  step(1);assert.equal(texts.length,0)
  assert.deepEqual(m.initial,before);assert.deepEqual(shown,[])
 })
}
test('system reduced motion overrides enabled game animations',t=>{
 const {step,shown,texts}=setup(t,'heavy',{motion:true,system:true})
 step(1);assert.equal(shown.length,0);assert.equal(texts.length,1)
})
test('animated replay leaves all numbers to the combat timeline',t=>{
 const {step,shown,texts}=setup(t,'heavy',{motion:true})
 step(1);assert.equal(shown.length,1);assert.equal(texts.length,0)
})
