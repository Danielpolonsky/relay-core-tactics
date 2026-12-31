import {sheet} from './cast.js'
import {look as rigged} from './actor.js'
import {prepare} from './puppet.js'
import {body,isCrew} from './rigs.js'
const pictures=new Map()
const keyFor=(id,red)=>red?id+'-red':id
function look(id,red){
 const key=keyFor(id,red)
 if(!pictures.has(key)){
  const job=(async()=>{
   const {views,svg}=sheet(id,.8,red)
   const image=new Image()
   image.decoding='async'
   image.src='data:image/svg+xml,'+encodeURIComponent(svg)
   await image.decode()
   return {views,image}
  })()
  pictures.set(key,job)
  if(pictures.size>28)pictures.delete(pictures.keys().next().value)
  job.catch(()=>pictures.delete(key))
 }
 return pictures.get(key)
}
export class Wardrobe{
 constructor(stage){this.stage=stage;this.worn=new Map()}
 // The board rig of this unit, one coat for both teams. Undefined when there is
 // none to have, null while it is on its way.
 rig(id,then){
  if(!isCrew(id))return
  const key='rig:'+id
  if(this.worn.has(key))return this.worn.get(key)
  this.worn.set(key,null)
  body(id).then(()=>rigged(id,prepare)).then(({views,image})=>{
   if(this.worn.get(key)!==null)return
   const texture=this.stage.texture(image)
   for(const rig of Object.values(views))rig.texture=texture
   this.worn.set(key,views);then?.()
  }).catch(e=>{console.warn(e);if(this.worn.get(key)===null)this.worn.set(key,undefined);then?.()})
  return null
 }
 // A new match: let go of everyone who is not in it, and ask again for whoever failed.
 keep(ids){
  for(const [key,views] of this.worn)if(key.startsWith('rig:')&&views!==null&&(!views||!ids.has(key.slice(4)))){
   if(views)this.stage.gl.deleteTexture(views.front.texture)
   this.worn.delete(key)
  }
 }
 // The drawn figure gives its picture back once nobody wears it.
 shed(id,red){
  const key=keyFor(id,red),views=this.worn.get(key);if(!views)return
  this.stage.gl.deleteTexture(Object.values(views)[0].texture);this.worn.delete(key)
 }
 get(id,then,red=false){
  const key=keyFor(id,red)
  if(this.worn.has(key))return this.worn.get(key)
  this.worn.set(key,null)
  look(id,red).then(({views,image})=>{
   const texture=this.stage.texture(image),dressed={}
   for(const [view,rig] of Object.entries(views))dressed[view]={...rig,texture}
   this.worn.set(key,dressed);then?.()
  }).catch(e=>{this.worn.delete(key);console.warn(e)})
  return null
 }
}
