// Battle cues in the real game: the board holds still, taps still reach it,
// everything is cleared away, stepping back mid-order is clean and reduced
// motion says the same thing without moving.
//   PLAYWRIGHT_FROM=<package.json next to playwright> node tests/ferry-battle-cues-browser.mjs
import assert from 'node:assert/strict'
import {launch} from './ferry-crew-game.mjs'
import {build} from './ferry-crew-scenes.mjs'
const crowd=[['rook',1,1],['zip',-1,2],['coil',1,0]]
const counter=build({us:[['patch',0,1],...crowd],them:[['thorn',0,0],['stalker',-1,0],['vesper',1,-1]],basic:'jab'})
const spot=counter.initial.units[counter.commands[0].targetId].position,target=spot.q+','+spot.r
const armor=build({us:[['drift',0,0]],them:[['bastion',0,-1]],basic:'jab'})
// The tap targets themselves: reeds and lanterns beside them sway on purpose.
const shape=()=>[...document.querySelectorAll('#tiles .hex[data-hex]')].map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10).join()}).join('|')
const marks=()=>Object.values(QA.state.units).filter(u=>u.position).filter(u=>{const h=[...document.querySelectorAll('#ff-readings [data-actor]')].find(n=>n.dataset.actor==='unit-'+u.id);return h?.querySelector('.ff-stamps:not(.cx-held) .ff-hp .ff-number:not(.ff-shield)')?.textContent!==String(u.health)}).map(u=>u.id)
const empty=()=>!document.querySelector('#cx-ink *,#cx-water *,.cx-held,.cx-num,.cx-quiet')
async function moving(width,height){
 const g=await launch({width,height}),{page}=g
 try{
  await g.open(counter);await page.waitForFunction(()=>[...QACREW.actors.values()].every(a=>a.puppet&&!a.hidden&&!a.wait),null,{timeout:45000})
  const before=await page.evaluate(shape)
  // Sampled inside the page, so a slow machine cannot miss a short cue.
  const seen=await page.evaluate(([shape,target])=>new Promise(done=>{
   const look=eval(shape),seen={shapes:new Set(),origins:0,aims:0,numbers:new Set(),blockers:new Set(),frames:0},t0=performance.now()
   QA.step()
   ;(function frame(){
    const q=document.querySelector(`#board [data-hex="${target}"]`)?.getBoundingClientRect(),hit=q&&document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)
    if(document.querySelector('.cx-aim')&&(!hit||hit.closest('#cx-ink,#cx-water,#effects,#crew-stage')))seen.blockers.add(hit?.outerHTML.slice(0,80)||'none')
    seen.frames++;if(seen.frames%4===1)seen.shapes.add(look())
    seen.origins=Math.max(seen.origins,document.querySelectorAll('.cx-origin').length);seen.aims=Math.max(seen.aims,document.querySelectorAll('.cx-aim').length)
    for(const n of document.querySelectorAll('.cx-num'))seen.numbers.add(n)
    if(performance.now()-t0<15000&&!(seen.numbers.size>1&&!document.querySelector('.cx-num')))requestAnimationFrame(frame)
    else done({...seen,shapes:[...seen.shapes],numbers:[...seen.numbers].map(n=>n.textContent),blockers:[...seen.blockers]})
   })()
  }),['('+shape+')',target])
  assert.deepEqual(seen.shapes,[before],'the board never moves or resizes')
  assert.equal(seen.origins,1);assert.equal(seen.aims,1);assert.deepEqual(seen.blockers,[],'a tap on the target still reaches the board')
  assert.deepEqual(seen.numbers,['−1','−1'],'both blows are counted')
  await page.waitForFunction(empty,null,{timeout:9000});assert.deepEqual(await page.evaluate(marks),[])
  // Back out in the middle, then play it again.
  await page.evaluate(()=>QA.back(0));await page.evaluate(()=>QA.step());await page.waitForFunction(()=>document.querySelector('#cx-ink *'),null,{timeout:5000,polling:16})
  await page.evaluate(()=>QA.back(0));assert.equal(await page.evaluate(empty),true,'an interrupted order leaves nothing');assert.deepEqual(await page.evaluate(marks),[])
  assert.deepEqual(g.errors,[]);console.log('PASS moving',width,height,seen.frames+' frames',seen.numbers.join(' '))
 }finally{await g.browser.close()}
}
async function calm(){
 const g=await launch({width:390,height:844,motion:false}),{page}=g
 try{
  await g.open(armor);const before=await page.evaluate(shape)
  // Read in the same task: a still number is only shown for 0.9 s.
  const now=await page.evaluate(()=>{QA.step();return {text:[...document.querySelectorAll('.cx-num')].map(n=>[n.textContent,n.getAnimations().length]),cues:document.querySelectorAll('.cx-aim,.cx-origin').length}})
  assert.deepEqual(now,{text:[['Blocked',0]],cues:0});assert.equal(await page.evaluate(shape),before)
  await page.waitForFunction(empty,null,{timeout:5000});assert.deepEqual(g.errors,[]);console.log('PASS reduced motion')
 }finally{await g.browser.close()}
}
await calm();await moving(390,844);await moving(320,568)
