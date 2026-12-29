// The family rules share the native command choice tree, board and damage ports.
// Older snapshots continue to use the original mantle reactions unchanged.
import * as circuit from './circuit.js'
import * as bloom from './bloom.js'
import * as bramblefolk from './bramblefolk.js'
import * as rimebound from './rimebound.js'
import * as neutral from './neutral.js'
import * as ice from './ice.js'
import {roster} from './catalog.js'

const modules = {circuit,bloom,bramblefolk,rimebound,neutral,ice}
const handlers = Object.values(modules)
export const conducts=(s,a,b)=>!!circuit.conducts?.(s,a,b)
export const powers=(s,nodes)=>!!circuit.powers?.(s,nodes)
export const blocks = (s,p,u) => s.familyVersion===1 && !!ice.blocks?.(s,p,u)
export const travel = (s,u,n) => handlers.reduce((v,m)=>m.travel?.(s,u,v) ?? v,n)
export const extraRange = (s,u) => handlers.reduce((v,m)=>v+(m.extraRange?.(s,u) || 0),0)
export function* actions(s,u) {
 for(const m of handlers) if(m.actions) for(const action of m.actions(s,u)){
  yield {...action,type:'mantleOrder',actorId:u.id}
 }
}
export function cast(r) {
 const row=roster(r.a.characterId)
 const m=modules[row?.faction.toLowerCase()]
 r.need(row && row.signature.id===r.card.definitionId && m?.cast,'Unknown family signature')
 m.cast(r)
}
export function dispatch(r,event,data) {
 if(event==='canShift'&&(ice.blocks(r.s,data.to)||ice.ice(r.s,data.unit.position)))data.allowed=false
 for(const m of handlers)m.onEvent?.(r,event,data)
 return data
}
export const familyRules={
 roster,
 dispatch(event,data){return dispatch(this,event,data)},
 deploy(unit){
  if(unit.isGeneral)return
  unit.spores??=0
  unit.chill??=0
  unit.m={seq:++this.s.mantle.sequence,once:unit.m?.once||{}}
  if(this.c.type!=='deploy')this.dispatch('deploy',{unit})
 },
 early(){},
 start(){this.dispatch('startTurn',{team:this.s.activeTeam})},
 end(){this.dispatch('endTurn',{team:this.s.activeTeam})},
 beforeWalk(){},
 cross(){return false},
 entry(unit,from,opts){this.dispatch('enter',{unit,from,opts})},
 afterWalk(unit,from,path){
  if(path.length){
   this.E.stat(unit).moved=this.turn()
   this.dispatch('afterMove',{unit,from,path})
  }
 },
 collision(actor,target,position){this.dispatch('collision',{actor,target,position})},
 forced(unit,from,direction){this.dispatch('forced',{unit,from,direction})},
 resist(actor,target,kind){return this.dispatch('resist',{actor,target,kind,cancel:false}).cancel},
 allowed(actor,target,basic){
  return !!target?.position&&!target.stasis&&!this.dispatch('target',{actor,target,basic,cancel:false}).cancel
 },
 direct(a,t,basic){this.need(this.allowed(a,t,basic),'Protected target')},
 before(actor,def){
  this.need(!actor.stasis,'Unavailable actor')
  this.dispatch('beforeAction',{actor,def})
 },
 alternate(){return false},
 after(actor,def){this.dispatch('afterAction',{actor,def})},
 jab(source,target,amount,ctx){
  this.E.stat(source).jab=this.turn()
  const position={...target.position}
  this.from(source,()=>this.E.hit(this.s,source,target,amount,true,ctx))
  this.dispatch('afterAttack',{actor:source,target,position,ctx})
  this.dispatch('afterJab',{source,target,ctx})
 },
 defend(a,t,n){return n},
 health(a,t,n){return n},
 damaged(){},
 gain(unit,amount,kind){return this.dispatch('beforeGain',{unit,amount,kind}).amount},
 beforeMark(unit,team){return this.dispatch('beforeMark',{unit,team,cancel:false}).cancel},
 beforeSpore(){return false},
 beforeChill(unit,amount){return this.dispatch('beforeChill',{unit,amount}).amount},
 thawed(unit){this.dispatch('thawed',{unit})},
 ko(unit,position){this.dispatch('removed',{unit,position})},
 orderAction(){
  const {E,a,s,c}=this
  this.need(E.isCrew(a)&&a.team===s.activeTeam&&(!E.frozen(s,a)||c.kind==='bloom:release')&&a.m.command!==this.turn())
  if(c.kind==='bloom:release')this.need(Object.keys(c).every(k=>['type','actorId','kind','mantle'].includes(k)),'Unexpected release option')
  if(c.kind==='Plan'){
   this.need(['first','decline',...this.crew().map(v=>v.id),...this.beside(a).map(E.key)].includes(c.plan))
   a.m.plan=c.plan
   this.notes.push('Reaction '+c.plan)
  }else{
   const name=typeof c.kind==='string'&&c.kind.split(':')[0]
   this.need(Object.prototype.hasOwnProperty.call(modules,name)&&modules[name].order,'Unknown crew command')
   modules[name].order(this)
  }
  a.m.command=this.turn()
 }
}
