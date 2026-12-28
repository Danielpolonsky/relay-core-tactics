import test from 'node:test'
import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {installReplayClock} from '../tools/replay-frames.mjs'

for(const fps of [25,30])test('replay clock reproduces a second at '+fps+' frames per second',async()=>{
 const animation={currentTime:0,playbackRate:1,pause(){},playState:'running'}
 const window={requestAnimationFrame(){},cancelAnimationFrame(){},setTimeout,clearTimeout,setInterval,clearInterval}
 const context={window,document:{getAnimations:()=>[animation]},performance:{now:()=>100}}
 runInNewContext('('+installReplayClock.toString()+')('+fps+')',context)
 window.replayClock.hold()
 const ticks=[]
 function frame(time){ticks.push(time);window.requestAnimationFrame(frame)}
 window.requestAnimationFrame(frame)
 let timer
 window.setTimeout(()=>timer=context.performance.now(),475)
 for(let i=1;i<=fps;i++){
  const time=await window.replayClock.next()
  assert(Math.abs(time-100-i*1000/fps)<1e-6)
  assert.equal(ticks.length,i*2)
  assert(Math.abs(animation.currentTime-(i*2-1)*500/fps)<1e-6)
 }
 assert(timer>=575&&timer<=575+500/fps)
})
