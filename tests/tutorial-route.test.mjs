import test from 'node:test'
import assert from 'node:assert/strict'
import {Lantern} from '../dist/training-view.js'

// Simulate Kiro on the starting hex. The intended route passes through a hex
// that is not itself a destination offered by the current lesson.
test('a lesson lights the walker alone, then the whole path while it is planned',t=>{
 const point=q=>({q,r:0}),hero='S:zip',token={id:'unit-'+hero,querySelector:()=>null,getBoundingClientRect:()=>({left:0,top:0,width:40,height:46})}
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
 const scene=()=>Lantern.prototype.scene.call({root:{hidden:false},spec,ui}),read=()=>scene().hexes
 assert.deepEqual(read().map(h=>h.x),[80],'only the destination hex, no tile under the unit')
 assert.deepEqual(scene().figures.map(f=>f.token),[token],'the unit itself is lit once')
 cells[0].walk='trail';cells[1].walk='plan';cells[2].walk='plan'
 assert.deepEqual([...new Set(read().map(h=>h.x))].sort((a,b)=>a-b),[0,40,80])
 assert.equal(scene().figures.length,1)
 spec.action='jab'
 assert(!read().some(h=>h.x===40),'no stale trail behind the attack prompt')
})
