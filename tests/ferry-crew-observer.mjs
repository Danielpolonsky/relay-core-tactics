// Installed only in the isolated browser, after game startup.
export async function trackCrew(){
 const {Stage}=await import('/ferry/crew/stage.js')
 const original=Stage.prototype.blit
 window.draws={}
 Stage.prototype.blit=function(p,verts,look,options){
  const result=original.call(this,p,verts,look,options)
  if(!options&&p.id&&this.surfaces.has(p)&&look.alpha>.01){
   if(!verts.every(Number.isFinite))throw Error('Invalid vertices for '+p.id)
   const poses=window.draws[p.id]??={}
   // The puppet can play a fidget while a move is already in progress.
   if(p.move)poses.walk=(poses.walk||0)+1
   if(p.clip||!p.move){
    const action=p.clip?(typeof p.playing==='string'?p.playing:'royal'):'idle'
    poses[action]=(poses[action]||0)+1
   }
  }
  return result
 }
}

export async function readBoard({step,seek,nextButton}){
 window.draws={}
 if(seek!=null)QA.back(seek)
 if(nextButton)document.getElementById('rb-next').click()
 else if(step)QA.step()
 const frame=()=>new Promise(requestAnimationFrame)
 // Combat queues an invisible Web Animation on the water plane for
 // each cue. Its first two frames can be quiet before a strike starts.
 const busy=()=>document.getElementById('cx-water')?.getAnimations().length||
  document.querySelector('#cx-ink>*,.cx-held,.cx-num')||QACREW.leaving.length||
  [...QACREW.actors.values()].some(a=>!a.puppet||a.hidden||a.wait||a.fresh||a.slide||a.puppet.move||
    a.puppet.clip&&!['fidget','ready'].includes(a.puppet.playing))
 const start=performance.now()
 let quiet=0
 for(let f=0;f<200;f++){
  await frame()
  quiet=busy()?0:quiet+1
  if(quiet>=3&&performance.now()-start>=350)break
 }
 const issues=[]
 if(quiet<3)issues.push('did not settle')
 const units=Object.values(QA.state.units).filter(u=>u.position)
 if(QACREW.actors.size!==units.length)issues.push('actor count')
 for(const u of units){
  const actor=QACREW.actors.get(u.id),p=actor?.puppet,q=QA.xy(u.position)
  const el=document.getElementById('unit-'+u.id)
  const hp=document.querySelector('#ff-readings [data-actor="unit-'+u.id+'"] .ff-hp .ff-number:not(.ff-shield)')
  if(!p||p.id!==u.characterId||!window.draws[p.id])issues.push(u.id+' not drawn')
  else if(Math.hypot(p.pos[0]-q.x,p.pos[1]-q.y-9)>2)issues.push(u.id+' wrong hex')
  if(!el?.classList.contains('crew-live')||getComputedStyle(el.querySelector('.unit-art')).display!=='none')issues.push(u.id+' duplicate or absent')
  if(hp?.textContent!==String(u.health))issues.push(u.id+' HP')
 }
 for(const u of Object.values(QA.state.units).filter(u=>!u.position)){
  if(QACREW.actors.has(u.id)||document.getElementById('unit-'+u.id)||
     document.querySelector('#ff-readings [data-actor="unit-'+u.id+'"]'))issues.push(u.id+' stale figure or HP')
 }
 return {index:QA.index,units:QA.state.units,players:QA.state.players,issues,draws:window.draws}
}
