// The board rigs, fetched one unit at a time. Nothing here loads until a match
// asks for it, and nothing waits for it: whoever has no rig yet, or never gets
// one, keeps the figure the game already draws. The worker keeps what was
// fetched, so a match played once also has its rigs offline.
import {CREW,BUILDINGS,PLANS,BUILDERS,GENERALS} from './rig-list.js'
import {opening} from './lesson-stills.js'
export {CREW,PLANS}
// Node has no pictures. A single file either carries its rigs (RELAY_RIGS, from
// build-standalone.mjs --rigs) or only stills of some of the crew.
const packed=globalThis.RELAY_RIGS,here=(!!packed||!globalThis.RELAY_STANDALONE)&&typeof document!=='undefined',home=new URL('../../rigs/',import.meta.url).href
const picture=file=>packed&&globalThis.RELAY_MEDIA['rigs/'+file]||home+file
export const isCrew=id=>here&&Object.hasOwn(CREW,id)
// Buildings with a painted piece; only the hosted game has them in motion.
export const isBuilding=id=>here&&Object.hasOwn(BUILDINGS,id)
export const buildingRise=id=>isBuilding(id)||stills.has(id)&&Object.hasOwn(BUILDINGS,id)?BUILDINGS[id]:0
// Loaded players by id. Everything that draws reads from here and never waits.
export const bodies=Object.create(null)
export const sheetOf=async id=>{const image=new Image();image.decoding='async';image.src=picture(id+'.webp');await image.decode();return image}
const jobs=new Map(),tries=new Map()
// A failed module can stay failed under its own name, so a later match asks anew.
export function body(id){
 if(bodies[id])return Promise.resolve(bodies[id])
 if(!jobs.has(id)){
  const n=tries.get(id)||0,job=import(packed?.[id]||home+id+'.js'+(n?'?again='+n:'')).then(m=>bodies[id]=m.default)
  jobs.set(id,job);job.catch(()=>{tries.set(id,n+1);jobs.delete(id)})
 }
 return jobs.get(id)
}
// ---- Stills: the drawn board and reduced motion
// The opening lineup is available synchronously, even without external rigs.
export const hasGeneralStill=id=>Object.hasOwn(GENERALS,id)
const stills=new Map(Object.entries(GENERALS)),wanted=new Set(stills.keys()),told=new Set()
if(globalThis.RELAY_STANDALONE)for(const id of Object.keys(CREW)){
 const front=globalThis.RELAY_MEDIA?.['rigs/'+id+'-front.webp']
 const back=globalThis.RELAY_MEDIA?.['rigs/'+id+'-back.webp']
 if(front&&back)stills.set(id,{front,back})
}
if(globalThis.RELAY_STANDALONE)for(const id of Object.keys(BUILDINGS)){
 const front=globalThis.RELAY_MEDIA?.['rigs/'+id+'-front.webp']
 if(front)stills.set(id,{front})
}
// A figure in the current art that can stand in until a rig comes, or instead of one.
export const hasStill=(id,front=true)=>hasGeneralStill(id)||!!stills.get(id)?.[front?'front':'back']||Object.hasOwn(opening,id+(front?'-front':'-back'))
export const onStill=fn=>{told.add(fn)}
const blob=async file=>{if(packed)return picture(file);const r=await fetch(home+file);if(!r.ok)throw Error(file+' '+r.status);const url=URL.createObjectURL(await r.blob()),image=new Image();image.src=url;await image.decode();return url}
export function wantStill(id){
 if(wanted.has(id)||!isCrew(id)&&!isBuilding(id))return
 wanted.add(id)
 Promise.all((isCrew(id)?['front','back']:['front']).map(v=>blob(id+'-'+v+'.webp'))).then(([front,back])=>{stills.set(id,{front,back});for(const fn of told)fn(id)}).catch(()=>wanted.delete(id))
}
// Seen from above, wide and narrow bodies are shown at the same painted area: how much larger than a plain rig this one stands.
export const crewGrow=id=>CREW[id]?.[4]||1
// A crew member on the 100 by 100 card the drawn board uses, feet where theirs are.
// On the board itself they stand at full size and may reach past the card.
export function crewStill(id,front,board=false){
 if(!Object.hasOwn(CREW,id))return ''
 // The opening frame must not mark a full rig as loaded or suppress its fetch.
 const face=front?'front':'back'
 const src=stills.get(id)?.[face]||(board&&opening[id+'-'+face])
 if(!src)return ''
 const [size,fill]=CREW[id].slice(front?0:2),w=board?size*crewGrow(id)/3.24:Math.min(size/3.24,94/fill) // tall horns stay inside the crew panel
 return `<image class="rig-still" x="${(50-w*.5).toFixed(2)}" y="${(97.6-w*.9375).toFixed(2)}" width="${w.toFixed(2)}" height="${w.toFixed(2)}" href="${src}"/>`
}
export function buildingStill(id,size){
 if(!Object.hasOwn(BUILDINGS,id))return ''
 const src=stills.get(id)?.front||(here&&opening[id+'-front'])
 if(!src)return ''
 return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 100 100" aria-hidden="true"><image class="rig-still" x="2" y="-1" width="96" height="96" href="${src}"/></svg>`
}
// Everyone in this match: who stands on the board, who can still be called, what can still be built.
export function company(state){
 const units=Object.values(state.units),up=[...units].sort((a,b)=>!!b.position-!!a.position).map(u=>u.characterId)
 const built=[...Object.values(state.buildings||{}).map(b=>b.characterId),...Object.values(state.cardInstances||{}).map(c=>PLANS[c.definitionId]).filter(Boolean),...(state.familyVersion===1&&state.objective==='assault'?units.map(u=>BUILDERS[u.characterId]).filter(Boolean):[])]
 return {crew:[...new Set(up)],buildings:[...new Set(built)].filter(isBuilding)}
}
