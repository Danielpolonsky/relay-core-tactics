// The board rigs, fetched one unit at a time. Nothing here loads until a match
// asks for it, and nothing waits for it: whoever has no rig yet, or never gets
// one, keeps the figure the game already draws. The worker keeps what was
// fetched, so a match played once also has its rigs offline.
import {CREW,BUILDINGS,PLANS,GENERALS} from './rig-list.js'
export {CREW,PLANS}
// The single offline file has no rigs beside it, and Node has no pictures.
const here=!globalThis.RELAY_STANDALONE&&typeof document!=='undefined',home=new URL('../../rigs/',import.meta.url).href
export const isCrew=id=>here&&Object.hasOwn(CREW,id)
export const isBuilding=id=>here&&Object.hasOwn(BUILDINGS,id)
export const buildingRise=id=>isBuilding(id)?BUILDINGS[id]:0
// Loaded players by id. Everything that draws reads from here and never waits.
export const bodies=Object.create(null)
export const sheetOf=async id=>{const image=new Image();image.decoding='async';image.src=home+id+'.webp';await image.decode();return image}
const jobs=new Map(),tries=new Map()
// A failed module can stay failed under its own name, so a later match asks anew.
export function body(id){
 if(bodies[id])return Promise.resolve(bodies[id])
 if(!jobs.has(id)){
  const n=tries.get(id)||0,job=import(home+id+'.js'+(n?'?again='+n:'')).then(m=>bodies[id]=m.default)
  jobs.set(id,job);job.catch(()=>{tries.set(id,n+1);jobs.delete(id)})
 }
 return jobs.get(id)
}
// ---- Stills: the drawn board and reduced motion
// The opening lineup is available synchronously, even without external rigs.
export const hasGeneralStill=id=>Object.hasOwn(GENERALS,id)
const stills=new Map(Object.entries(GENERALS)),wanted=new Set(stills.keys()),told=new Set()
export const onStill=fn=>{told.add(fn)}
const blob=async file=>{const r=await fetch(home+file);if(!r.ok)throw Error(file+' '+r.status);const url=URL.createObjectURL(await r.blob()),image=new Image();image.src=url;await image.decode();return url}
export function wantStill(id){
 if(wanted.has(id)||!isCrew(id)&&!isBuilding(id))return
 wanted.add(id)
 Promise.all((isCrew(id)?['front','back']:['front']).map(v=>blob(id+'-'+v+'.webp'))).then(([front,back])=>{stills.set(id,{front,back});for(const fn of told)fn(id)}).catch(()=>wanted.delete(id))
}
// A crew member on the 100 by 100 card the drawn board uses, feet where theirs are.
export function crewStill(id,front){
 const s=stills.get(id);if(!s||!Object.hasOwn(CREW,id))return ''
 const [size,fill]=CREW[id].slice(front?0:2),w=Math.min(size/3.24,94/fill) // tall horns stay inside the crew panel
 return `<image class="rig-still" x="${(50-w*.5).toFixed(2)}" y="${(97.6-w*.9375).toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" href="${front?s.front:s.back}"/>`
}
export function buildingStill(id,size){
 const s=stills.get(id);if(!s||!isBuilding(id))return ''
 return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 100 100" aria-hidden="true"><image class="rig-still" x="2" y="-1" width="96" height="96" href="${s.front}"/></svg>`
}
// Everyone in this match: who stands on the board, who can still be called, what can still be built.
export function company(state){
 const units=Object.values(state.units),up=[...units].sort((a,b)=>!!b.position-!!a.position).map(u=>u.characterId)
 const built=[...Object.values(state.buildings||{}).map(b=>b.characterId),...Object.values(state.cardInstances||{}).map(c=>PLANS[c.definitionId]).filter(Boolean)]
 return {crew:[...new Set(up)],buildings:[...new Set(built)].filter(isBuilding)}
}
