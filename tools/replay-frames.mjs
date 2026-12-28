// Private diagnostic capture only. Advance browser animation time uniformly
// while the software compositor takes as long as it needs for each JPEG.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export function installReplayClock(fps=25){
 // Two physics updates per frame. Wall-clock delays during capture must never
 // change the duration of an attack or the order of the recorded commands.
 const dt=500/fps
 const now=performance.now.bind(performance),epoch=Date.now()-now()
 const {requestAnimationFrame:frame,cancelAnimationFrame:cancel,setTimeout:delay,
  setInterval:interval,clearTimeout:clear,clearInterval:stop}=window
 const timers=new Map(),frames=new Map(),seen=new WeakMap()
 let held=false,time=0,id=0
 performance.now=()=>held?time:now()
 Date.now=()=>Math.floor(epoch+performance.now())
 const schedule=(repeat,fn,ms,args)=>{
  const key=--id
  timers.set(key,{due:time+Math.max(0,+ms||0),repeat,run:()=>fn(...args)})
  return key
 }
 window.setTimeout=(fn,ms,...args)=>held?schedule(0,fn,ms,args):delay(fn,ms,...args)
 window.setInterval=(fn,ms,...args)=>held?schedule(Math.max(1,+ms||0),fn,ms,args):interval(fn,ms,...args)
 window.clearTimeout=i=>i<0?timers.delete(i):clear(i)
 window.clearInterval=i=>i<0?timers.delete(i):stop(i)
 window.requestAnimationFrame=fn=>{
  if(held){frames.set(--id,fn);return id}
  const key=frame(t=>held?frames.set(key,fn):fn(t))
  return key
 }
 window.cancelAnimationFrame=i=>{frames.delete(i);if(i>=0)cancel(i)}
 const tick=async()=>{
  time+=dt
  for(let count=0;;count++){
   const next=[...timers].filter(([,t])=>t.due<=time).sort((a,b)=>a[1].due-b[1].due)[0]
   if(!next)break
   if(count>=1000)throw Error('Timer loop in replay')
   const [key,t]=next
   if(t.repeat)t.due+=t.repeat
   else timers.delete(key)
   t.run()
  }
  for(const key of [...frames.keys()]){
   const fn=frames.get(key)
   frames.delete(key)
   if(fn)fn(time)
  }
  await Promise.resolve()
  for(const a of document.getAnimations()){
   if(a.playState==='finished'||a.playState==='idle')continue
   if(!seen.has(a)){a.pause();seen.set(a,+a.currentTime||0);continue}
   const next=seen.get(a)+dt*a.playbackRate
   if(next>=a.effect?.getComputedTiming().endTime&&a.playbackRate>0)a.finish()
   else {seen.set(a,next);a.currentTime=next}
  }
 }
 window.replayClock={
  hold(){time=now();held=true},
  async next(){await tick();await tick();return time}
 }
}

export async function captureFrames({page,check,first,last,path,row,commands,fps=25,scale=1}){
 const frames=ms=>Math.ceil(ms*fps/1000)
 mkdirSync(path,{mode:0o700})
 // Keep only the exact fixture and legal orders. No browser storage or profile.
 const {seed,mapId,seats,firstTeam,rankedOpening,winner,reason,turns}=row
 const fixture={seed,mapId,seats,firstTeam,rankedOpening,winner,reason,turns,recordedOrders:commands}
 if(row.levelOnePresets)fixture.levelOnePresets=row.levelOnePresets
 writeFileSync(join(path,'match.jsonl'),JSON.stringify(fixture)+'\n',{flag:'wx',mode:0o600})
 const trace=[],orders=[]
 await page.evaluate(()=>replayClock.hold())
 // Flush any native callbacks requested before hold().
 await page.screenshot({type:'jpeg'})
 async function sample(){
  const info=await page.evaluate(async()=>{
   const ms=await replayClock.next()
   const busy=document.querySelector('#cx-ink>*,.cx-held,.cx-num')||
    [...QACREW.actors.values()].some(a=>a.hidden||a.wait||a.fresh||a.slide||a.puppet?.move||
      a.puppet?.clip&&!['fidget','ready'].includes(a.puppet.playing))||QACREW.leaving.length
   return {ms,order:QA.index,crew:QACREW.clock,busy:!!busy}
  })
  const prev=trace.at(-1)
  if(prev){
   assert(Math.abs(info.ms-prev.ms-1000/fps)<.001)
   assert(info.crew>=prev.crew,'Crew clock reversed')
  }
  const name=String(trace.length).padStart(5,'0')+'.jpg'
  await page.screenshot({path:join(path,name),type:'jpeg',quality:96,timeout:15000})
  trace.push(info)
  return info.busy
 }
 for(let i=0;i<frames(320);i++)await sample()
 for(let i=first;i<=last;i++){
  orders.push({order:i,frame:trace.length,command:commands[i-1]})
  await page.evaluate(()=>QA.step())
  let quiet=0
  for(let f=0;f<frames(6000);f++){
   quiet=await sample()?0:quiet+1
   if(f+1>=frames(600)&&quiet>=frames(280))break
  }
  assert(quiet>=frames(280),'Unsettled order '+i)
  await check(i)
  // Compare visible crew and status to the engine once movement has stopped.
  const board=await page.evaluate(()=>{
   const readings=new Map([...document.querySelectorAll('#ff-readings [data-actor]')].map(el=>[
    el.dataset.actor,el.querySelector('.ff-hp .ff-number:not(.ff-shield)')?.textContent]))
   return Object.values(QA.state.units).filter(u=>u.position).map(u=>{
    const a=QACREW.actors.get(u.id),q=QA.xy(u.position),p=a.puppet
    return {id:u.id,offset:Math.hypot(p.pos[0]-q.x,p.pos[1]-q.y-9),hp:u.health,
     shown:readings.get('unit-'+u.id),frozen:!!QA.E.frozen(QA.state,u),cold:!!a.cold,ice:p.look.ice}
   })
  })
  for(const u of board){
   assert(u.offset<=2,'Off hex '+u.id+' after '+i)
   assert.equal(u.shown,String(u.hp),'Wrong HP for '+u.id+' after '+i)
   assert.equal(u.cold,u.frozen,'Freeze mismatch for '+u.id+' after '+i)
   if(u.frozen)assert(u.ice>.6,'Missing ice on '+u.id+' after '+i)
  }
  orders.at(-1).board=board
  console.log('Verified order',i,'at frame',trace.length-1)
 }
 for(let i=0;i<frames(640);i++)await sample()
 assert(trace.at(-1).crew>trace[0].crew,'No crew motion')
 writeFileSync(join(path,'trace.json'),JSON.stringify({seed,orders,fps,scale,trace}))
 console.log(trace.length,'frames at',fps,'fps')
}
