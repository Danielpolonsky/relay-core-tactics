import test from 'node:test'
import assert from 'node:assert/strict'
import {mount} from '../dist/ferry/harbor-king.js'
globalThis.Path2D=class{}
globalThis.DOMMatrix=class{}
function phone(loaded,calm=false,more={}){
 const buttons=[],pictures=[],arcs=[],shapes=[]
 let tex,canvas,ink=0,saves=0
 const proto={save(){saves++},restore(){assert(saves>0);saves--},fill(path){if(path)ink++},
  createPattern:()=>({}),createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
  drawImage(im,x,y,w,h,...pos){assert.equal(im,tex);assert(pos.every(Number.isFinite));pictures.push([x,y,w,h])},
  arc(...values){arcs.push(values)},
  getImageData(){throw new Error('Readback unavailable')},
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}
 const c=new Proxy(proto,{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),k);if(k==='transform')shapes.push(args)}})
 const doc={defaultView:{devicePixelRatio:3},createElement(tag){
  const el={style:{setProperty(){}},getContext(){return c},setAttribute(){},dataset:{},remove(){this.removed=true},addEventListener(){},removeEventListener(){}}
  if(tag==='img')tex=el
  return el
 }}
 const host={ownerDocument:doc,clientWidth:390,append(el){if(el.dataset.spot)buttons.push(el);else canvas=el}}
 const king=mount(host,0,{seed:7,interactive:true,calm:()=>calm,...more})
 if(loaded){tex.naturalWidth=1152;tex.naturalHeight=1711;tex.onload()}
 const at=t=>{pictures.length=arcs.length=shapes.length=ink=0;king.draw(t);assert.equal(saves,0)
  if(loaded){assert(pictures.some(([x,y])=>x===6&&y===665),'crown');assert(pictures.some(([x,y])=>x===408&&y===665),'staff');assert(pictures.length>=9)}
  else {assert(ink>22);assert.equal(pictures.length,0)}
  return JSON.stringify([shapes,arcs])}
 const tap=name=>buttons.find(b=>b.dataset.spot===name).onclick({stopPropagation(){}})
 return {at,tap,buttons,canvas,king,tex}
}
for(const loaded of [true,false])test('Phone at 3x without canvas readback, sheet '+loaded,()=>{
 const p=phone(loaded);assert.equal(p.buttons.length,4)
 for(let frame=0;frame<=400;frame++)p.at(frame/4)
 const pose=p.at(10);p.at(27);assert.equal(p.at(10),pose)
 for(let f=0;f<55;f++){p.at(109+f/15);p.tap(p.buttons[f%4].dataset.spot)}
 p.at(115);p.king.destroy();assert(p.buttons.every(b=>b.removed));assert(p.canvas.removed);assert.equal(p.tex.onload,null)
})
test('Each body part changes the pose and the buttons work in reduced motion',()=>{
 const states=new Set()
 for(const name of ['crown','face','cloak','lantern']){
  const p=phone(true);p.at(.1);p.tap(name);states.add(p.at(.9))
  const still=phone(true,true);still.tap(name);still.king.still();still.king.destroy();p.king.destroy()
 }
 assert.equal(states.size,4)
})
test('The Playbill picks his first gesture and company, and hears when he is painted',async()=>{
 const cast=['wave','bow','salute','light','chuckle','flourish','tap','bird']
 const guests=[3,8].map(seed=>phone(true,false,{seed,first:'wave',cast}))
 for(const p of guests)assert.equal(await p.king.ready,true)
 const [a,b]=guests.map(p=>p.at(4));assert.equal(a,b,'every visit opens with the wave')
 for(let f=0;f<=400;f++)guests[0].at(f/4)
 guests[0].king.destroy();assert.equal(guests[0].tex.onerror,null)
 const broken=phone(false,false,{cast});broken.tex.onerror();assert.equal(await broken.king.ready,false)
})
