import test from 'node:test'
import assert from 'node:assert/strict'
import {Lantern} from '../dist/training-view.js'

// Simulate Kiro on the starting hex. The intended route passes through a hex
// that is not itself a destination offered by the current lesson.
test('a lesson keeps the path in colour without double painting the starting hex',t=>{
 const point=q=>({q,r:0}),hero='S:zip',token={id:'unit-'+hero}
 const cells=[0,1,2].map(q=>({
  closest(selector){return selector==='[data-hex]'?this:selector==='[data-walk]'&&this.walk?this:null},
  getBoundingClientRect(){return {left:40*q,top:0,width:40,height:46}}
 }))
 const old=Object.getOwnPropertyDescriptor(globalThis,'document')
 Object.defineProperty(globalThis,'document',{configurable:true,value:{
  querySelector:s=>cells.find((_,i)=>s==='[data-hex="'+i+',0"]'),
  getElementById:id=>id===token.id&&token,
  querySelectorAll:s=>s==='#tiles [data-walk] [data-hex]'?cells.filter(c=>c.walk):[]
 }})
 t.after(()=>{if(old)Object.defineProperty(globalThis,'document',old);else delete globalThis.document})
 const ui={actor:hero,mode:'step',units:{[hero]:{id:hero,position:point(0)}}}
 const spec={expect:'basic',actorId:hero,action:'step',hexes:[point(2)]}
 const read=()=>Lantern.prototype.scene.call({root:{hidden:false},spec,ui}).hexes
 assert.deepEqual(read().map(h=>h.x),[80,0])
 assert(read().find(h=>h.x===0).tint)
 cells[0].walk='trail';cells[1].walk='plan';cells[2].walk='plan'
 assert.deepEqual([...new Set(read().map(h=>h.x))].sort(),[0,40,80])
 assert(!read().some(h=>h.tint))
 ui.mode=spec.action='jab'
 assert(!read().some(h=>h.x===40),'no stale trail behind the attack prompt')
})
