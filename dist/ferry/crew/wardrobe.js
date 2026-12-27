// Turns a character into something the stage can draw: rigs for both views and
// the textures behind them. Pictures are kept so a lost graphics context can be
// dressed again without asking the network or the drawing code twice.
import {sheet} from './cast.js'
import {painted,art} from './painted.js'
const picture=src=>{const image=new Image();image.decoding='async';image.src=src;return image.decode().then(()=>image)}
const QUALITY=.8
const pictures=new Map()
function look(id){
 if(pictures.has(id))return pictures.get(id)
 const job=(async()=>{
  const ink=painted(id),drawn=ink?.front&&ink.back?null:sheet(id,QUALITY),out=[]
  if(ink)out.push({key:'atlas',views:ink,image:await (pictures.atlas||=picture(art))})
  if(drawn)out.push({key:id,views:drawn.views,image:await picture('data:image/svg+xml,'+encodeURIComponent(drawn.svg))})
  return out
 })()
 job.catch(()=>{pictures.delete(id);pictures.atlas=null})
 pictures.set(id,job);return job
}
export class Wardrobe{
 constructor(stage){this.stage=stage;this.worn=new Map();this.textures=new Map()}
 // The rigs for a character, or null while they are being drawn.
 get(id,then){
  if(this.worn.has(id))return this.worn.get(id)
  this.worn.set(id,null)
  look(id).then(parts=>{
   const views={}
   for(const {key,views:set,image} of parts){
    if(!this.textures.has(key))this.textures.set(key,this.stage.texture(image))
    for(const v in set){set[v].texture=this.textures.get(key);views[v]=set[v]}
   }
   this.worn.set(id,views);then?.()
  }).catch(e=>{console.warn(e)})
  return null
 }
}
