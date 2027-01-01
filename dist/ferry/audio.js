import {RelaySound} from './sound.js'

// Keep the two existing preferences independent. Nothing starts before input.
const aliases={jab:'hit',shoot:'shot',card:'play',bank:'rare',build:'deploy',evolve:'epic',hurt:'heavy'}
export function createAudio(prefs,makeSound=RelaySound){
 let ctx,kit,unlocked=false,hidden=false,battle=false,pressure=false,foot=0,epoch=0
 function sync(){
  const {sound,music}=prefs()
  if(!unlocked||hidden)return
  try{
   if(!sound&&!music&&!kit)return
   if(!kit){
    const Context=globalThis.AudioContext||globalThis.webkitAudioContext
    if(!Context)return
    ctx??=new Context()
    const c=ctx.createDynamicsCompressor(),head=ctx.createGain(),volume=ctx.createGain()
    c.threshold.value=-18;c.ratio.value=4;c.attack.value=.004;c.release.value=.2
    head.gain.value=.9;volume.gain.value=.7**1.6
    head.connect(c).connect(volume).connect(ctx.destination)
    kit=makeSound(ctx,head)
   }
   if(!sound)kit.stopEffects()
   if(!music)kit.stopMusic()
   if(!sound&&!music){ctx.suspend()?.catch(()=>{});return}
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch(()=>{})
   kit.setPressure(pressure)
   const id=battle?'battle':'menu'
   if(music&&kit.playing?.id!==id)kit.startMusic(id)
  }catch{} // Audio availability must never block input or a saved action.
 }
 function cue(kind,options){
  if(!unlocked||hidden||!prefs().sound)return
  if(!kit)sync()
  const name=aliases[kind]||kind
  if(!kit||!Object.hasOwn(kit.FX,name))return
  try{
   if(name==='general')kit.duck(.4,.9)
   if(name==='victory'||name==='defeat')kit.duck(.18,4.8)
   kit.fx(name,name==='step'?{i:foot++}:options)
  }catch{}
 }
 function later(kind,delay,options){
  if(hidden||!unlocked||!prefs().sound)return
  const token=epoch
  setTimeout(()=>{if(token===epoch)cue(kind,options)},delay)
 }
 function scene(on,state){
  if(battle!==on){epoch++;battle=on}
  pressure=!!(on&&state&&Object.values(state.units).some(u=>u.isGeneral&&u.health<=4))
  sync()
 }
 function order(command,prev,next,still){
  scene(true,next)
  if(hidden||!prefs().sound)return
  const events=next.events||[],has=kind=>events.some(e=>e.type===kind)
  if(command.type==='cycle')cue('cycle')
  if(command.type==='general')cue('general')
  if(command.type==='play'){
   if(still)cue('play')
   if(!has('move'))later('spell',260,{faction:prev.players[prev.activeTeam]?.faction})
  }
  if(has('draw'))later('draw',200)
  // With animation off the combat timeline never runs.
  if(still){
   if(has('move'))cue('step')
   const hits=events.filter(e=>e.type==='damage')
   const amount=Math.max(0,...hits.map(e=>e.amount-(e.absorbed||0)))
   if(hits.length)cue(!amount?'block':amount>=3?'heavy':'hit')
   for(const k of ['heal','shield','chill','freeze','thaw','shatter','build'])if(has(k))cue(k)
   if(has('ko')||has('buildingDestroyed'))cue('ko')
  }
 }
 function hide(value){
  if(value===hidden)return
  hidden=value
  if(!hidden){sync();return}
  epoch++
  try{kit?.stopAll(0);ctx?.suspend()?.catch(()=>{})}catch{}
 }
 return {sync,scene,order,hide,cue,result:won=>later(won?'victory':'defeat',200),
  unlock(){if(!unlocked||!kit||ctx.state!=='running'){unlocked=true;sync()}}}
}
