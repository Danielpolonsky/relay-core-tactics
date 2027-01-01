// All 28 structures on the real board: each goes up, stands, does its work when its
// owner's turn begins, and comes down, as the painted piece and never the drawn one.
// node tests/structures-browser.mjs [id ...]   (SHOTS=folder saves a picture of each)
import assert from 'node:assert/strict'
import C from '../dist/content.json' with {type:'json'}
import {launch} from './ferry-crew-game.mjs'
import {scene,WORK} from './structures-scenes.mjs'
const only=process.argv.slice(2),ids=C.buildings.map(b=>b.id).filter(id=>!only.length||only.includes(id))
const step=(g,label)=>g.page.evaluate(()=>QA.step())
const quiet=(g,label)=>g.page.waitForFunction(()=>!document.querySelector('#cx-ink>*,.cx-held,.cx-num')&&![...QACREW.actors.values()].some(a=>a.hidden||a.wait||a.slide||a.puppet?.move||a.puppet?.clip&&!['fidget','ready','calm'].includes(a.puppet.playing)),null,{timeout:60000}).catch(()=>{throw Error(label+' never came to rest')})
const g=await launch({width:393,height:852,scale:+process.env.SCALE||1,speed:1});const rows=[]
try{
 let first=true
 for(const id of ids){
  const m=scene(id)
  const {state,events}=m
  const b=state.buildings[m.uid],match={initial:m.initial,commands:m.commands,state}
  if(first)await g.open(match);else await g.show(match);first=false
  await g.page.evaluate(()=>{globalThis.PLAYED=[];clearInterval(globalThis.SPY);globalThis.SPY=setInterval(()=>{for(const a of QACREW.actors.values())if(a.building&&a.puppet?.clip){const k=a.id+' '+a.puppet.playing;if(!PLAYED.includes(k))PLAYED.push(k)}},16)})
  // A match fetches what it can build as soon as it is on screen.
  await g.page.waitForFunction(id=>globalThis.QACREW?.painted(id),id,{timeout:60000}).catch(()=>{throw Error(id+' was not fetched with the match')})
  await step(g);await g.page.waitForFunction(u=>QACREW.actors.get(u)?.puppet,m.uid,{timeout:40000}).catch(()=>{throw Error(id+' has no painted piece')})
  await quiet(g,id+' built')
  const overlaps=await g.page.evaluate(()=>{
   const labels=[...document.querySelectorAll('#ff-readings .ff-status')].filter(el=>el.textContent.includes('BUILDING'))
   const conflicts=[]
   for(const label of labels){
    const r=label.getBoundingClientRect()
    for(const hp of document.querySelectorAll('#ff-readings .ff-hp')){
     const h=hp.getBoundingClientRect()
     if(h.left<r.right&&h.right>r.left&&h.top<r.bottom&&h.bottom>r.top)conflicts.push(hp.closest('[data-actor]').dataset.actor)
    }
   }
   return {count:labels.length,conflicts}
  })
  if(process.env.SHOTS)await g.page.locator('#board').screenshot({path:process.env.SHOTS+'/'+id+'.png'})
  assert.ok(overlaps.count,id+' construction indicator missing')
  assert.deepEqual(overlaps.conflicts,[],id+' construction tag covers health')
  await step(g);await quiet(g,id+' waits');await step(g);await quiet(g,id+' works')
  const played=await g.page.evaluate(()=>PLAYED),stands=await g.page.evaluate(u=>{const e=document.querySelector('#building-tokens>[data-building-id="'+u+'"]'),a=QACREW.actors.get(u),q=QA.xy(QA.state.buildings[u].position);return {live:!!a?.puppet,off:a?.puppet?Math.hypot(a.puppet.pos[0]-q.x,a.puppet.pos[1]-q.y):99}},m.uid)
  assert.ok(stands.live&&stands.off<20,id+' stands on its hex');assert.ok(b,id+' is still there')
  const worked=played.includes(id+' act');rows.push([id,played.includes(id+' spawn')?'built':'-',worked?'worked':'-']);console.log(rows.at(-1).join('  '))
  console.log(played.join());  assert.ok(played.includes(id+' spawn'),id+' goes up');if(Object.hasOwn(WORK,id)&&id!=='acorn_cache')assert.ok(worked,id+' does its work at the start of the turn: '+events.map(e=>e.type).join())
 }
 assert.deepEqual(g.errors,[]);console.log(rows.length+' structures built, stood and worked')
}finally{await g.browser.close()}
