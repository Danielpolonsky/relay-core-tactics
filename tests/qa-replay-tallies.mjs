// Run from local files only. Check the same board and SVG nodes a player sees.
import assert from 'node:assert/strict'
import {launch} from './ferry-crew-game.mjs'
import {build} from './ferry-crew-scenes.mjs'

for(const system of [true,false]){
 const {browser,page,errors,open,show}=await launch({motion:!system,settings:{motion:system},width:390,height:844,webgl:false})
 try{
  const heavy=build('heavy')
  await open(heavy)
  for(const [scene,numbers] of [
    [heavy,['−2']],[build('ko'),['−2']],[build('repair'),['+3','+1']],
    [build({us:[['drift',0,0]],them:[['ram',0,-1,{shield:1}]],basic:'jab'}),['−1']],
    [build('step'),[]]
  ]){
   if(scene!==heavy)await show(scene)
   const result=await page.evaluate(()=>{
    function view(){
     const labels=[...document.querySelectorAll('#effects .cx-num')]
     return {numbers:labels.map(el=>el.textContent),animations:labels.flatMap(el=>el.getAnimations()).length,
      trail:[...document.querySelectorAll('[data-walk=trail]')].map(e=>e.dataset.wrap).sort(),
      plan:document.querySelectorAll('[data-walk=plan],#route>*').length}
    }
    QA.step();const first=view()
    QA.back(0);const rewind=view()
    QA.step();const again=view()
    QA.back(1);return {first,rewind,again,same:view()}
   })
   const order=scene.commands[0]
   const trail=(order.path?[scene.initial.units[order.actorId].position,...order.path]:[]).map(p=>p.q+','+p.r).sort()
   const blank={numbers:[],animations:0,trail:[],plan:0},expected={...blank,numbers,trail}
   assert.deepEqual(result,{first:expected,rewind:blank,again:expected,same:blank})
  }
  assert.deepEqual(errors,[])
  console.log('PASS',system?'system':'game','reduced motion, damage, KO, repair, shield, trail, rewind and repeated step')
 }finally{await browser.close()}
}
