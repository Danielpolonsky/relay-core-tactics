// Retain the original painted performers’ skeletons, chains and masks.
// Only the shape and UV grid of the new art differ from the packed atlas.
import {painted} from '../painted.js'
const unit=3.24,near=p=>p?.map(x=>x/unit)
function transfer(layer,chain){
 const v=layer.verts, w=chain.mask
 if(!w || w.every(x=>x===1))return
 return (x,y)=>{
  let d=Infinity,value=0
  for(let i=0;i<w.length;i++){
   const d2=(v[2*i]-x)**2+(v[2*i+1]-y)**2
   if(d2<d){d=d2;value=w[i]}
  }
  return value
 }
}
export function special(id,front){
 const r=painted(id)?.[front?'front':'back']
 if(!r)return null
 const bones={},marks={}
 for(const [name,b] of Object.entries(r.bones))bones[name]={...b,at:near(b.at),tip:near(b.tip)}
 for(const [name,p] of Object.entries(r.marks))marks[name]=near(p)
 const layers=r.layers.map(l=>({name:l.name,bone:l.bone,slot:l.slot,bulge:near(l.bulge),chains:l.chains.map(c=>{
  const {mask,angle,len,weights,local,...params}=c
  return {...params,pts:c.pts.map(near),zone:transfer(l,c)}
 })}))
 return {origin:near(r.origin),bones,marks,layers}
}
