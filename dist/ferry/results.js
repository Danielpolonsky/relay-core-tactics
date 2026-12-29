// The painting above a match result. A win is dusk with the lamps lit and the
// crew out front; a loss is the same quay by night. Your own side stands here
// in both, so the picture never contradicts the word underneath it.
import {crewPortrait} from './field.js'
import {still} from './crew/mantle/index.js'
function winningCrew(id){
 const unit=still(id,true,false)
 return unit?`<svg class="ff-portrait" viewBox="0 0 100 100" overflow="visible" aria-hidden="true">${unit}</svg>`:crewPortrait(id)
}

const lamps=[[9,25],[21,28],[79.5,28],[91,25]]
const lantern='<svg viewBox="-20 -18 40 40" width="100%" height="100%"><path fill="#af482d" d="M-6 -10Q-18 0 -6 10L6 10Q18 1 6 -10Z"/><path fill="#fb9951" d="M-5 -10Q-14 0 -6 10L6 10Q14 0 5 -10Z"/><path fill="#ffe28c" d="M-4 -10Q-12.5 0 -4 10L4 10Q12.5 -2 4 -10Z"/><path fill="#fff3ae" d="M-1.5 -9.6Q-7.5 0 -1.5 9.6H1.5Q7.5 0 1.5 -9.6Z"/><path fill="none" stroke="#682f2c" stroke-width="2.4" stroke-linecap="round" d="M-5 -11H5M-5 11H5"/><path fill="none" stroke="#f4b163" stroke-width=".9" d="M-5 -11.8H4M-4 10.6H3"/><path fill="#d36b33" d="M-1 12L-2.6 18L0 17L2 18.6L1 12Z"/></svg>'
const petals=[[8,34,20],[17,14,70],[26,52,10],[38,10,40],[58,17,80],[66,46,15],[76,9,50],[84,38,5],[93,24,30],[47,30,60]]

export function resultScene({mood,lead,crew=[]}){
 const figure=(id,i)=>`<i class="rv-crew" style="--i:${i}">${winningCrew(id)}</i>`
 const general=!lead?'':lead==='mechanarch'?'<i class="rv-lead rv-king"></i>':`<i class="rv-lead">${crewPortrait(lead)}</i>`
 return `<div class="rv-scene rv-${mood}" aria-hidden="true">
  <div class="rv-window"><i class="rv-light"></i><i class="rv-water"></i><i class="rv-town"></i><i class="rv-deck"></i>
   <svg class="rv-line" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 24.5Q21 35 50 26.5T100 24.5"/></svg>
   ${lamps.map(([x,y],i)=>`<i class="rv-lamp" style="--x:${x}%;--y:${y}%;--s:${1-i*.2}">${lantern}</i>`).join('')}
   ${mood==='win'?petals.map(([x,y,r],i)=>`<i class="rv-petal" style="--x:${x}%;--y:${y}%;--r:${r}deg;--i:${i}"></i>`).join(''):''}
  </div>
  <div class="rv-cast">${crew.slice(0,2).map(figure).join('')}${general}${crew.slice(2,4).map((id,i)=>figure(id,i+2)).join('')}</div>
 </div>`
}
