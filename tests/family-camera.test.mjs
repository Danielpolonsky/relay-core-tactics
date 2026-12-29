import test from 'node:test'
import assert from 'node:assert/strict'
import * as F from '../dist/ferry/field.js'
test('Ice previews and occupied shelves fit both seats, then ordinary framing returns',()=>{
 const layer={children:[],getAttribute:()=>null,setAttribute(){}}
 const board={dataset:{},style:{setProperty(){},getPropertyValue(){return '1'}},classList:{remove(){}},
  getAttribute:()=>null,setAttribute(k,v){if(k==='viewBox'){const [x,y,width,height]=v.split(' ').map(Number);this.viewBox={baseVal:{x,y,width,height}}}},
  querySelector:()=>layer,querySelectorAll:()=>[]}
 const saved=Object.fromEntries(['document','ResizeObserver'].map(k=>[k,globalThis[k]]))
 try{
  globalThis.document={body:{classList:{contains:c=>c==='ferry-ui'}},getElementById:id=>id==='board'?board:layer}
  globalThis.ResizeObserver=class {observe(){}}
  const step=Math.sqrt(3)*44
  for(const seat of ['S','N'])for(const [w,h] of [[320,464],[390,632],[430,701],[820,970]]){
   const xy=p=>({x:370+(seat==='S'?1:-1)*step*(p.q+p.r/2),y:350+p.r*57})
   const draw=(present,version=1)=>F.draw({state:{mapId:'atrium',familyVersion:version,family:{ice:{shelves:present?[{tiles:[{q:-4,r:0},{q:-4,r:1}]}]:[]}}},cells:[],map:{blocked:[]},xy,viewTeam:seat,homeOf:()=>null,assault:true})
   board.clientWidth=w;board.dataset.proportion=String(w/h)
   draw(false)
   const normal=board.viewBox.baseVal
   assert.equal(normal.width,F.measure.width)
   F.previewShelf(true)
   const expanded=board.viewBox.baseVal
   for(const q of [-4,4]){
    const {x}=xy({q,r:0})
    assert(x-42>=expanded.x && x+42<=expanded.x+expanded.width)
   }
   F.previewShelf(false);assert.deepEqual(board.viewBox.baseVal,normal)
   draw(true);assert.deepEqual(board.viewBox.baseVal,expanded)
   F.previewShelf(true);F.previewShelf(false);assert.deepEqual(board.viewBox.baseVal,expanded)
   draw(false);assert.deepEqual(board.viewBox.baseVal,normal)
   draw(true,0);assert.deepEqual(board.viewBox.baseVal,normal)
  }
 }finally{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}}
})
