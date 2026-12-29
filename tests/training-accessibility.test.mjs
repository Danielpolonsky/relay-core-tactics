import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as E from '../dist/engine.js'
import {instruction,Lantern} from '../dist/training-view.js'

const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
E.configureClient(JSON.parse(read('content.json')))
const source=read('app.js')
function section(start,end){
 const i=source.indexOf(start),j=source.indexOf(end,i)
 assert.ok(i>=0&&j>i,start)
 return source.slice(i,j)
}

test('I, hold and Inspect each open one detail and report one event',()=>{
 const handlers={},events=[],spotlight={},doc={addEventListener:(type,fn)=>handlers[type]=fn}
 const state={units:{kiro:{},reserve:{}},cardInstances:{formation:{owner:'S'}},players:{S:{hand:['formation']}}}
 let timer
 const install=section('function installHoldInspection()', '\n// A hold,')
 new Function('window','document','state','spotlight','events','setTimeout',`
  const modalOpen=false,tutorial={},actorId=null,warmRegalDetail=()=>{},cardDef=()=>({})
  const inspect=id=>events.push(['unit',id]),inspectCard=id=>events.push(['card',id])
  const lessonInput=(type,id)=>events.push([type,id])
  ${install}
  installHoldInspection()
 `)(doc,doc,state,spotlight,events,fn=>{timer=fn})
 for(const [id,dataset] of [['kiro',{}],['reserve',{returnId:'reserve'}],['formation',{card:'formation'}]]){
  const target={id:'unit-'+id,dataset,isConnected:true,matches:()=>false,closest:s=>s.includes('#tokens .unit')?target:null}
  const expected=[[dataset.card?'card':'unit',id],['inspect',id]]
  const key={key:'I',target,preventDefault(){}}
  handlers.keydown({...key,repeat:true})
  handlers.keydown({...key,ctrlKey:true})
  handlers.keydown(key)
  assert.deepEqual(events.splice(0),expected)
  handlers.pointerdown({target,pointerId:1,button:0})
  timer()
  assert.deepEqual(events.splice(0),expected)
  spotlight.inspect(id)
  assert.deepEqual(events.splice(0),expected)
 }
})

test('lesson controls preserve a selected unit and an armed Cycle, outside clicks still dismiss',()=>{
 const handler=section('const orderExplanation=',"document.addEventListener('click',outsideOrder")
 for(const cycleMode of [true,false]){
  const outside=new Function('cycleMode',`
   let dismissed=0
   const state={},actorId=cycleMode?null:'kiro',modalOpen=false,humanTurn=()=>true,hasSelection=()=>!!actorId,dismissOrder=()=>dismissed++
   ${handler}
   return lesson=>{outsideOrder({target:{closest:s=>lesson&&s.includes('#ferry-lesson')}});return dismissed}
  `)(cycleMode)
  assert.equal(outside(true),0)
  assert.equal(outside(true),0)
  assert.equal(outside(false),1)
 }
})

test('Cycle hints follow the selected card, Cancel and the return to the goal',()=>{
 const spec={expect:'cycle',id:'slip',text:'Trade a card.',hints:['Check the owner.','Look for Kiro.','Tap Free Cycle.']}
 const ui={step:'cycle',hand:'actions',cards:{slip:{definitionId:'sig_slipstream'},other:{definitionId:'cmd_guard'}}}
 const cue=changes=>instruction(spec,{...ui,hint:0,...changes})
 assert.match(cue({cycling:true}),/Cancel/)
 assert.match(cue({cycling:true,hint:3}),/Tap Slipstream/)
 assert.match(cue({card:'other',hint:3}),/Select Slipstream instead/)
 assert.match(cue({card:'slip',hint:3}),/Cycle to trade Slipstream/)
 assert.match(cue({card:'slip'}),/Cycle trades Slipstream immediately/)
 assert.equal(cue({}),spec.text)
})

test('guided instructions identify the next input and keep failure feedback',()=>{
 const play={expect:'play',id:'guard',text:'Open Actions. Tap Formation, then Kiro.'}
 const ui={step:'cast',hand:'actions'}
 assert.equal(instruction(play,ui),'Tap Formation, then Kiro.')
 assert.match(instruction(play,{...ui,card:'guard'}),/^Tap Kiro/)
 assert.equal(instruction(play,{...ui,feedback:'Try again.'}),'Try again.')
 assert.match(instruction({hints:['Range','Sentinel','Tap Sentinel, then the enemy general.']},{step:'finish',mode:'step',actor:'S:sentinel',hint:3}),/^Tap the enemy general/)
})

test('guided Next stays in the dialog for each step and the same panel returns to play',t=>{
 const parent=()=>({append(el){el.parentElement=this}})
 const body=parent(),dialog=parent(),title={},task={}
 const previous=globalThis.document
 globalThis.document={body,querySelector:s=>s.includes('.painted-inspector')?dialog:null}
 const lesson=Object.assign(Object.create(Lantern.prototype),{
  root:{dataset:{},hidden:true,toggleAttribute(){}},
  panel:{children:[title,task],querySelector:()=>title},
  button:{toggleAttribute(){},removeAttribute(){},focus(){document.activeElement=this}},
  room(){},layout(){},reflow(){}
 })
 t.after(()=>{clearTimeout(lesson.timer);globalThis.document=previous})
 for(const step of ['health','range']){
  document.activeElement=null
  lesson.show({expect:'next',inspectId:'S:zip',text:step},{step,n:1,hint:0})
  assert.equal(lesson.root.parentElement,dialog)
  assert.equal(document.activeElement,lesson.button)
  assert.equal(task.textContent,step)
 }
 lesson.show({expect:'any',independent:true,hints:['a','b','c'],text:'Goal'},{step:'finish',n:1,hint:3})
 assert.equal(lesson.root.parentElement,body)
 assert.equal(title.textContent,'Hint 3 of 3')
 assert.equal(lesson.button.textContent,'Show goal')
})

test('Cycle focuses only a newly drawn card and respects a new modal',()=>{
 const focused=[]
 const focus=new Function('focused',`
  const requestAnimationFrame=fn=>fn(),$=selector=>({focus(){focused.push(selector)}})
  const state={players:{S:{}}}
  let modalOpen=false
  ${section('function focusDrawn(', '\n// A movement card')}
  return (hand,open)=>{state.players.S.hand=hand;modalOpen=open;focusDrawn('S',['a','b'])}
 `)(focused)
 focus(['a','b'],false)
 focus(['a','c'],true)
 focus(['a','c'],false)
 assert.deepEqual(focused,['#hand [data-card="c"]'])
})
