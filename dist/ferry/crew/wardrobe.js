import {sheet} from './cast.js'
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
