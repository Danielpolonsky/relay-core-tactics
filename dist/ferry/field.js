import { facePortrait } from './faces.js'
import {familyFigure} from './crew/families.js'
import {still as mantleArt,newcomers} from './crew/mantle/index.js'
import {livingBoard} from './living-board.js'
import {crewStill,buildingRise,buildingStill,wantStill,onStill} from './crew/rigs.js'
// Relay's battle renderer. Keep gameplay in axial coordinates. The projection below
// matches the two painted axes in the 400 x 852 H02 composition, including its
// slightly taller paper surface. Art and health stamps are counter-scaled.
const stepX = Math.sqrt(3) * 44
const stepY = 66 * Math.sin(Math.PI / 3)
const width = stepX / (.1368 * 1.033)
const height = stepY / (.1368 * 1.103 * .75)
const unitScale = height / width
const scenes = {atrium:0, narrows:1, depot:2, crosscut:3, causeway:4}
const names = ['Last Ferry','The Bell Keeper','The Lamplighter','Windfall','Beacon Sound']
const obstacles = ['Reeds','Snowbound rocks','Crates','Haystack','Basalt']
const colors = ['#214b50','#63758b','#3c2138','#694420','#153346']
const frontSlots = {patch:0,vesper:1,pip:2,rimeguard:3,matriarch:4}
const backSlots = {patch:5,vesper:6,pip:7,rimeguard:8,mechanarch:9}
// The original approved E01 atlas. Per-frame registration and safe insets keep
// the tips of the neighboring cloaks out of the crop on fractional device pixels.
const frames = [
 [.727,4.249,4.49,6.89],[26.473,3.869,11.70,3.21],[49.503,3.414,1.76,9.29],
 [72.456,5.235,5.61,8.33],[98.087,4.401,4.17,4.49],[-.191,51.517,2.08,13.62],
 [26.090,50.152,11.06,4.49],[49.044,51.366,3.04,7.37],[72.800,51.897,2.56,6.89],
 [96.174,51.593,1.92,6.09]
]
// Local joints in the 100-unit cropped E01 frames. These masks cut cloth,
// antennae, tails and carried equipment away from the still torso. The
// reflection remains a single muted silhouette at water level.
const joints = [
 [[37,48,'hem','M0 39Q19 46 38 44L31 61L33 86H0Z'],[58,39,'head','M44 0H73L69 38Q57 48 46 38Z'],[53,78,'leg','M45 78L61 80 66 100H41Z']],
 [[49,46,'ribbon','M29 48Q42 50 65 43L72 98H28Z'],[25,49,'fin','M0 48Q15 43 28 47L27 75H0Z']],
 [[42,38,'tail','M19 0H100V39L48 36 29 32Z'],[44,75,'leg','M37 72L56 75V100H38Z']],
 [[59,56,'gear','M58 48Q65 39 96 40V86L60 84Q49 62 58 48Z'],[57,36,'head','M38 0H81L73 36Q58 48 43 35Z'],[30,45,'hem','M0 37L36 43 23 82H0Z']],
 [[48,48,'ribbon','M0 42L34 46Q44 48 49 42L42 76 27 86H0Z'],[55,47,'fin','M54 44Q74 46 100 33V85H73Z'],[52,32,'head','M39 0H66L62 30 52 37 40 32Z']],
 [[42,55,'hem','M0 45Q22 52 42 53L32 85H0Z'],[56,26,'head','M43 0H70L68 26H45Z'],[54,79,'leg','M43 80L62 80 66 100H43Z']],
 [[49,48,'ribbon','M32 44Q45 48 62 46L72 98H31Z'],[28,46,'fin','M0 44H31L30 68H0Z']],
 [[46,38,'tail','M51 36Q62 30 100 38V100H45Q51 80 47 60Z'],[49,23,'head','M36 0H64L60 23Q49 20 39 24Z'],[28,36,'hem','M0 28L34 33 30 68H0Z']],
 [[50,45,'hem','M0 44L52 43Q50 64 35 82H0Z'],[59,22,'head','M41 0H76L72 23Q59 20 43 24Z'],[56,82,'leg','M46 81H66V100H45Z']],
 [[47,48,'hem','M0 37H42L52 51 43 86 16 91H0Z'],[85,39,'staff','M78 7H94V39H78Z'],[61,27,'head','M45 0H76L74 29Q60 24 46 29Z']]
]
function cutsFor(i,prefix){
 const parts=joints[i]
 const cuts=parts.map(p=>p[3])
 // The underlying torso extends only to the hinge at each seam. Leaving a
 // second copy of the entire limb behind it creates a phantom foot on turns.
 // Trap the paint on both sides of the joint. Backing only the fold keeps
 // the water from peeking through without printing a second moving limb.
 const seams=parts.map(([x,y,part])=>{
  const radius={staff:[7,6],leg:[10,6],head:[18,8],tail:[16,9],gear:[14,10],fin:[11,8],ribbon:[18,8],hem:[17,9]}[part]||[11,7]
  return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+radius[0]+'" ry="'+radius[1]+'"/>'
 }).join('')+(i===9?'<path d="M8 33H45L57 49 49 85 39 87 46 52 39 41H8Z"/>':i===2?'<path d="M22 26L100 35V45L45 40 22 36Z"/>':'')
 return `<clipPath id="${prefix}-torso-${i}"><path clip-rule="evenodd" d="M0 0H100V100H0Z ${cuts.join(' ')}"/>${seams}</clipPath>`+
  cuts.map((d,j)=>`<clipPath id="${prefix}-joint-${i}-${j}"><path d="${d}"/></clipPath>`).join('')
}
const rigDefs=()=>joints.map((_,i)=>cutsFor(i,'ff')).join('')
const hexKey = p => `${p.q},${p.r}`
const center = {q:0,r:0}
const getBoard = () => document.getElementById('board')
const tiles = new Map()
const ink = '#153640', paper='#f8e8ca', sand='#d7b275', rust='#b34a2d', mint='#58867a'
const path = (fill,d,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`
const disc = (fill,x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const group = (transform,body)=>`<g transform="${transform}">${body}</g>`
const repeat = (count,draw)=>Array.from({length:count},(_,i)=>draw(i)).join('')
const enabled = ()=>document.body.classList.contains('ferry-ui')
const still = ()=>document.body.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches
const hex = radius=>{
 const x = radius*Math.sqrt(3)/2, y=radius*Math.sin(Math.PI/3)
 return `M0 ${-y}L${x} ${-y/2}V${y/2}L0 ${y} ${-x} ${y/2}V${-y/2}Z`
}
let focusedBoard=null
let scaleObserver
// Observe the actual projected width, including a narrow frame on a short
// handset. Recompute badge sizes on a device rotation, never in the tick loop.
function observeFrame(board){
 if(scaleObserver)return
 scaleObserver=new ResizeObserver(([{contentRect:{width:w}}])=>{
  if(!w)return
  const size=stampScale(board,w)
  if(size!==board.healthScale){board.healthScale=size;settleStamps()}
 })
 scaleObserver.observe(board)
}
// An outer ice hex can be four columns from the center. Keep the
// board centered through preview, cast, movement, replay and rotation.
const shelfWidth = 9*stepX+10
const frameWidth = board=>board.iceShelf || board.icePreview ? shelfWidth : width
const stampScale = (board,w)=>Math.max(1,Math.min(1.43,20*frameWidth(board)/(28*w)))
export function previewShelf(active){
 if(!enabled())return
 const board=getBoard()
 if(!!board.icePreview===active)return
 board.icePreview=active
 arrange()
 settleStamps()
}
function arrange(){
 if(!enabled())return false
 const board=getBoard()
 if(!board?.dataset.fieldBox)return false
 // One 60° projection at every size. Only the sky and water scale with
 // aspect ratio. The hit paths, order effects and crew share a single scale.
 const ratio=Number(board.dataset.proportion)||1/1.53
 const span=frameWidth(board)
 const h=span/ratio,top=Number(board.dataset.fieldCenter)-h*94/153
 const left=Number(board.dataset.fieldBox.split(' ')[0])-(span-width)*.5
 const box=[left,top,span,h].join(' ')
 if(board.getAttribute('viewBox')!==box){
  if(board.clientWidth)board.healthScale=stampScale(board,board.clientWidth)
  board.setAttribute('viewBox',box)
  board.setAttribute('preserveAspectRatio','xMidYMid meet')
  board.style.setProperty('--ff-scale-y','1')
 }
 const scene=board.querySelector('.ff-land')
 const backdrop=`translate(${left} ${top}) scale(${span/100} ${h/153})`
 if(scene&&scene.getAttribute('transform')!==backdrop)scene.setAttribute('transform',backdrop)
 board.classList.remove('side-plates')
 // The center hex is 94/153 of the way down the projected field. Recenter
 // only on entry. Rendering a target, changing the hint or dragging must
 // never snap a player's pan position back to the middle.
 const focus=document.body.classList.contains('board-focus')
 if(focus&&focusedBoard!==board){
  focusedBoard=board
  requestAnimationFrame(()=>{
   if(focusedBoard!==board||!document.body.classList.contains('board-focus'))return
   const wrap=board.closest('.board-wrap')
   if(!wrap)return
   wrap.scrollLeft=(board.clientWidth-wrap.clientWidth)*.5
   wrap.scrollTop=board.clientHeight*94/153-wrap.clientHeight*.5
  })
 }else if(!focus&&focusedBoard){
  focusedBoard=null
  board.closest('.board-wrap')?.scrollTo(0,0)
 }
 return true
}

const props = [
 '<path d="M2 40Q26 33 51 38Q28 37 2 40M22 45Q46 40 62 44" stroke="currentColor" fill="none"/><path class="ff-wind" d="M26 40Q11 29 12 13Q19 29 26 40M29 40Q30 8 34 6L31 40M32 40Q41 17 53 20Q40 29 32 40M24 40L22 8L27 40M34 38Q39 22 41 11Q42 28 34 38"/><path class="ff-wind" d="M21 5l3 12m17-9-2 10" stroke="#944e2a" stroke-width="4" stroke-linecap="round"/>',
 '<path d="M2 37l16-12 16 6 27-5-12 12-30 3Z" opacity=".4"/><path d="M14 33L20 12 34 7 44 18 39 36 23 38Z M38 38l7-14 9 1 5 12-12 3Z"/><path d="M16 21Q16 8 32 7L44 18 27 17Z M42 28l6-5 11 5-1 3Z" fill="#fff5df"/>',
 '<path d="M7 33L40 31 57 38 18 44 2 42Z" opacity=".4"/><path d="M10 15Q25 10 40 15L38 37Q21 42 12 36Z M39 24L53 22 56 36 39 40Z"/><path d="M12 16Q28 9 39 15L25 20Z M40 25l6-5 8 2-8 5Z" fill="#df9763"/><path d="M17 21L17 35M34 20L32 36M45 29L45 36" stroke="#9f6764" fill="none" stroke-width="2"/>',
 '<ellipse cx="37" cy="36" rx="24" ry="5" opacity=".38"/><path d="M8 37 Q12 21 27 9 L29 3 34 7 31 12 Q31 20 48 33 L43 37 34 36 29 39 23 36 16 39Z" fill="#996333"/><path d="M8 37Q13 20 26 9L31 5Q25 23 27 34L20 29 18 36 17 33Z" fill="#eed28c"/><path d="M31 13Q34 24 48 33L36 29 32 31Z" fill="#bd8643"/><path d="M25 12L34 14" stroke="#884635" stroke-width="3"/><path d="M36 34Q42 28 49 18Q51 27 60 35L51 37Z" fill="#8d6635"/><path d="M35 34L49 17 45 32Z" fill="#f3cd7a"/>',
 '<path d="M1 40Q11 32 52 35L64 41Q30 48 1 40Z" opacity=".32"/><path d="M4 36L10 20 19 17 21 25 27 6 38 4 44 28 51 14 58 18 61 37 37 42 16 41Z"/><path d="M10 20L18 18 12 37ZM27 6L35 5 28 37 21 35ZM51 14L55 17 47 39Z" fill="#537382"/><path d="M0 39Q25 43 36 41Q21 46 0 39M32 45Q55 41 64 37Q62 43 32 45" fill="#cde4c9"/>'
]
function air(i) {
 if(i===0) return `<circle class="ff-light" cx="65.1" cy="18.3" r="2.9" fill-opacity=".65" fill="url(#ff-glow)"/>
 ${repeat(4,j=>`<path class="ff-wake" style="--delay:${-j*1.6}s" d="M52 24q9 2 16 -1" stroke="#fff1b5" stroke-width=".25" fill="none"/>`)}`
 const frost=i===1,lamp=i===2
 return (lamp?'<circle class="ff-light" cx="60" cy="8" r="11" fill="url(#ff-glow)"/>':'')+
 repeat(frost?22:11,j=>`<g transform="translate(${(j*39+7)%97} ${12+(j*29+4)%117})">
 <ellipse class="${frost?'ff-snow':lamp?'ff-firefly':'ff-leaf'}" fill="${lamp?'#ffe09c':'#fffbe2'}" rx="${frost||lamp?.36:.74}" ry=".31" style="--delay:${-j*1.77}s;--wind:${7+j%7}s"/></g>`)
}
// Articulated scenery stays behind the hex hit plane. Every cut is drawn in
// the source painting's 1024×1536 coordinate system. Pivots are the lantern
// hook, mast foot, mill spindle and bell pin, rather than the image center.
function scenery(i,h){
 const cut=(id,d,cls=id)=>`<clipPath id="ff-cut-${id}"><path d="${d}"/></clipPath>
  <g class="ff-${cls}"><g clip-path="url(#ff-cut-${id})"><use href="#ff-paint"/></g></g>`
 let parts=''
 if(i===0){
  const deck=cut('boat','M270 177L312 164 324 182Q365 138 431 173L495 201 600 270 622 263Q611 184 693 201L700 277 673 286 629 367Q450 356 296 276Z')
  const sail=cut('sail','M276 50L288 6Q420 -10 480 61L478 28H506L511 67Q567 129 615 296L579 277Q492 230 401 256Q452 108 350 44Z')
  const lamp=cut('pendant','M659 213L690 215 696 263 682 282 644 277 638 234Z')
  parts=`<g class="ff-hull">${deck}${sail}${lamp}</g>`+
   cut('brook','M293 329Q482 369 677 352L697 494 347 553Z')
 }else if(i===1){
  parts=cut('bell','M463 31H552L618 57 608 223 554 223 557 298 603 302 610 324 491 344 395 307 395 182 421 69Z')+
   cut('streamer','M642 225Q689 166 739 188Q792 190 847 114Q875 94 937 117L1024 68V150Q975 206 894 169Q860 155 830 201Q799 231 716 215L651 237Z')
 }else if(i===2){
  parts=cut('scarf','M536 137L536 156 517 180 490 168 494 143Z')+
   cut('cat','M587 268L553 268 554 236 584 238Z')+
   `<g class="ff-lamp-glint"><ellipse cx="598" cy="256" rx="103" ry="21" fill="#ffde7c" opacity=".15"/><circle fill="url(#ff-glow)" cx="613" cy="85" r="95"/></g>`
 }else if(i===3){
  // Restore the tiles and foliage behind the turning vanes.
  const uncover='M409 25L449-9H476L550 97 644 3 687 58 562 129 668 218 611 258 548 140 449 245 404 191 533 119Z'
  const rotors=repeat(4,j=>group(`rotate(${-38+90*j} 548 119)`,
   path('#885026','M545 114L687 115 693 122 545 123Z')+
   path('#e5b865','M572 102L704 88 704 150 572 134Z')+
   path('#ffe4a0','M572 101L704 87 701 147 572 131Z')+
   path('#fff3ba','M574 101L701 87 695 100 581 110Z')+
   path('#f6d18a','M575 130L701 147 701 141 590 127Z')
  ))
  parts=`<clipPath id="ff-clear"><path d="${uncover}"/></clipPath>
   <g clip-path="url(#ff-clear)">
    <rect x="398" y="-15" width="300" height="295" fill="#60622e"/>
    <path fill="#777436" d="M367 10Q436-45 494 18L449 74 362 64Z M593 11Q687-25 695 54L620 78Z"/>
    <path fill="#8b6636" d="M415 115H622V256H414Z"/>
    <path fill="#dca754" d="M446 128H600V254H446Z"/>
    <path fill="#5c391b" d="M410 128L535 11 643 143 531 153Z"/>
    <path fill="#ba622d" d="M406 128L538 8 643 135 549 112 486 139Z"/>
    <path fill="#d98839" d="M406 128L538 8 552 113 496 139Z"/>
    <path fill="none" stroke="#945325" stroke-width="2" d="M432 110L546 93 620 109M453 87L545 71 605 86M484 61L541 46 588 63"/>
    <path fill="#664823" d="M389 266Q470 211 431 127L480 185 430 273ZM602 264Q605 196 678 118L686 151Q639 194 648 274Z"/>
    <path fill="#798136" d="M409 129Q439 139 472 168L425 213H403ZM602 204Q626 167 688 156L655 230Z"/>
   </g>
   <g class="ff-mill">${rotors}${disc('#8a4c26',548,119,9)}${disc('#ffe09a',548,119,5)}</g>`+
   cut('laundry','M651 267Q690 278 772 252L781 338 644 351Z')
 }
 return `<g transform="scale(${100/1024} ${h/1536})"><image id="ff-paint" width="1024" height="1536" href="ferry/land${i}.png"/>${parts}</g>`
}
function shoreline(){
 return `<clipPath id="ff-reed-cut"><path d="M0 104Q24 104 40 146H0Z M70 146Q87 114 100 107V146Z"/></clipPath>
  <g class="ff-marsh" clip-path="url(#ff-reed-cut)"><image href="ferry/land0.png" width="100" height="146.5" y="1.5" preserveAspectRatio="none"/></g>`
}
// Headers use the same art as the actual board. Scope IDs so a dialog
// over a paused match never changes the active field's SVG paint servers.
export function fieldVignette(mapId){
 const i=scenes[mapId]??0
 const mural=i===4?beacon():`<defs><radialGradient id="ff-glow"><stop stop-color="#ffebac"/><stop offset="1" stop-color="#ffcb53" stop-opacity="0"/></radialGradient></defs>`+scenery(i,150)
 const art=mural.replaceAll('id="ff-','id="trail-').replaceAll('#ff-','#trail-')
 return `<svg class="trail-picture" viewBox="0 0 100 ${i===4?25:39}" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${art}</svg>`
}
function landscape(i,x,y){
 const origin = `translate(${x-width*.5} ${y-height*.94}) scale(${width/100} ${height/100})`
 const picture = (h,layer='')=>`<image href="ferry/land${i}.png" x="0" y="0" width="100" height="${h}" preserveAspectRatio="none" ${layer}/>`
 return `<defs>
 ${frames.map((_,slot)=>`<pattern id="ff-art-${slot}" patternUnits="userSpaceOnUse" width="100" height="100">${atlas(slot)}</pattern>`).join('')}
 ${rigDefs()}
 <radialGradient id="ff-ground"><stop stop-color="#091821" stop-opacity=".54"/><stop offset="1" stop-color="#091821" stop-opacity="0"/></radialGradient>
 <radialGradient id="ff-glow"><stop stop-color="#ffebac"/><stop offset="1" stop-color="#ffcb53" stop-opacity="0"/></radialGradient>
 <linearGradient id="ff-feather" x1="0" x2="0" y1="0" y2="1"><stop offset=".29" stop-color="white" stop-opacity="0"/><stop offset=".46" stop-color="white"/></linearGradient>
 <mask id="ff-blend"><rect width="100" height="148" fill="url(#ff-feather)"/></mask>
 <linearGradient id="ff-fade" x1="0" x2="0" y1="0" y2="1"><stop offset=".76" stop-color="#18383d" stop-opacity="0"/><stop offset=".92" stop-color="#18383d"/></linearGradient>
 </defs><g class="ff-land" transform="${origin}" aria-hidden="true" pointer-events="none">
 <g transform="translate(0 10)">
 ${i===4?beacon():scenery(i,[112,116,130,93][i])+`<g mask="url(#ff-blend)">${i===1||i===3?picture(133)+'<rect width="100" height="148" fill="url(#ff-fade)"/>':picture(146.5,'transform="translate(0 1.5)"')}</g>`+(i===0?shoreline():'')+air(i)}
 ${livingBoard(i)}
 </g></g>`
}

function draw({state,cells,map,xy,viewTeam,homeOf,assault}){
 const board=getBoard(),{x,y}=xy(center)
 // Both practice and custom games draw the actual selected map. Collection
 // tier is independent of this match's terrain and obstacle pattern.
 const i=state.boardTest?0:(scenes[state.mapId]??0)
 board.icePreview=false
 board.iceShelf=state.familyVersion===1 && !!state.family?.ice?.shelves?.length
 board.dataset.fieldCenter=String(y)
 board.dataset.fieldBox=[x-width*.5,y-height*.94,width,height*1.53].join(' ')
 board.dataset.field=String(i)
 // The rules' own map, even when a test battle borrows another landscape.
 board.dataset.map=state.mapId
 board.setAttribute('aria-label',`${names[i]} · ${cells.length} hex battle board`)
 board.querySelector('#island').innerHTML=landscape(i,x,y)
 observeFrame(board)
 arrange()
 // The reeds sway on both the bank and the stalk. Leave headroom for their combined lean.
 const propY=i===0?-36:-42
 const blocked=new Set(map.blocked.map(hexKey))
 const layer=board.querySelector('#tiles')
 layer.innerHTML=cells.map(p=>{
  const k=hexKey(p),rock=blocked.has(k),pad=homeOf(p),pos=xy(p)
  const label=rock?`${obstacles[i]}, blocked`:pad?assault?(pad===viewTeam?'Your':'Rival')+' general home zone':`${pad==='S'?'South':'North'} extraction pad`:'Hex'
  const padArt=!assault&&pad?`<path d="M-14 -6L0 3 14 -6M-14 5L0 14 14 5" transform="scale(1 ${pad===viewTeam?1:-1})" stroke="${pad===viewTeam?'#145564':'#9d3726'}" stroke-width="4" fill="none"/>`:''
  return `<g class="hex-wrap ${rock?'blocked':pad?'base-'+pad:''}" data-wrap="${k}" transform="translate(${pos.x} ${pos.y})">
  <g><path class="ff-cell" d="${hex(44)}" stroke="${colors[i]}" stroke-opacity=".245" stroke-width=".85" fill="#fffbdc" fill-opacity="${.035+((p.q*3+p.r+30)%5)*.025}"/></g>
  ${padArt}${rock?`<svg x="-34" y="${propY}" width="68" height="68" viewBox="0 0 64 48" class="living-prop" fill="currentColor" color="${i===1?'#51606c':'#173841'}">${props[i]}</svg>`:''}
  <path class="hex" data-hex="${k}" d="${hex(44)}" fill="transparent" role="button" tabindex="${rock?-1:0}" data-home="${assault&&pad?pad:''}" aria-label="${label} ${p.q}, ${p.r}"/></g>`
 }).join('')
 tiles.clear();aimed=[];trek=null
 for(const el of layer.children)tiles.set(el.dataset.wrap,el)
}
// ---- The route of a walk ---------------------------------------------------
// Pale violet hexes are still ahead of a unit. Deep violet ones are behind it.
// The finished trail stays until another order is aimed or given. It belongs to
// one unit: if that unit is no longer where its walk ended, the trail is stale.
let aimed=[],trek=null
function paintRoute(){
 for(const [id,el] of tiles){
  const n=trek?trek.keys.indexOf(id):-1
  const mark=n>=0&&n<=trek.at?'trail':n>=0&&!trek.halted||aimed.includes(id)?'plan':''
  if((el.dataset.walk||'')===mark)continue
  if(mark)el.dataset.walk=mark;else delete el.dataset.walk
 }
}
// The legal path being considered, without its starting hex.
export function aim(path=[]){
 if(!path.length&&!aimed.length)return
 aimed=path.map(hexKey);if(aimed.length)trek=null
 paintRoute()
}
// A committed walk. The handle keeps a cancelled animation from touching the
// walk that replaced it. Reach the last hex at once when nothing is animated.
export function depart(id,path){
 const mine=trek={id,keys:path.map(hexKey),at:0,halted:false}
 aimed=[];paintRoute()
 return {id,path,
  reach(n){if(trek===mine&&!mine.halted&&n>mine.at){mine.at=Math.min(n,mine.keys.length-1);paintRoute()}},
  halt(){if(trek===mine&&!mine.halted){mine.halted=true;paintRoute()}}}
}
export function clearRoute(){if(trek||aimed.length){trek=null;aimed=[];paintRoute()}}
// The in-game guide illustrates the same ink, tile geometry and readiness
// markers used on the live field. Descriptions pass through the game's
// normal glossary renderer so the interactive terms remain available.
export function boardKey(points){
 const tile=(tone,opacity,stroke='#785938')=>path(tone,hex(19),`fill-opacity="${opacity}" stroke="${stroke}" stroke-width="1.25"`)
 const line=(title,picture,...notes)=>`<div class="legend-row">
  <svg width="42" height="42" viewBox="-21 -21 42 42" aria-hidden="true">${picture}</svg>
  <span><b>${title}</b>${points(notes)}</span></div>`
 const wash=(tone,opacity)=>tile('#689486',1)+path(tone,hex(18.4),`fill-opacity="${opacity}"`)
 const ready='<rect x="-18" y="-10" width="36" height="20" rx="10" fill="#143540"/>'+disc('#fee289',-8,0,5.4)+disc('#496669',8,0,5.4)
 const badge=disc('#133d49',0,4,13)+'<text fill="#fff7e6" font-family="Space,sans-serif" font-size="17" text-anchor="middle" y="10">5</text>'+path('#235675','M6-18H20V-10Q20-4 13-1Q6-4 6-10Z','stroke="#cdf1f6" stroke-width="1.6"')
 const hatch=tile('#c490a2',.72,'#834d63')+'<path d="M-16 2L-2-17 M-11 12L10-15 M-2 17L16-7 M8 14L16 4" stroke="#884e66" stroke-width="2.3"/>'
 const wire='<path d="M-19-5H19" stroke="#5e4937" stroke-width="6"/><path d="M-19-5H19" stroke="#f4c443" stroke-width="3"/><path d="M-19 6H19" stroke="#617477" stroke-width="3" stroke-dasharray="5 3"/>'
 const snow=getBoard()?.dataset.map==='narrows'
 return line('Available space',snow?tile('#eddec9',1)+path('#5f9c93',hex(18.4),'fill-opacity=".46"'):wash('#f1fff8',.34),`A ${snow?'sea-green':'pale'} hex marks a legal move, deployment or ability target.`)+
  line('Enemy target',wash('#f4553d',.86),'Tap a red enemy to attack. Hold it to preview damage without spending energy.')+
  line('Selected space',wash('#fff',.8),'White marks the acting unit or chosen target.')+
  line('Planned path',wash('#cdb6ff',.86),'Pale violet hexes show the path a unit is about to walk.')+
  line('Path walked',wash('#6d35e8',.95),'Deep violet hexes show where a unit just walked. They clear with the next order.')+
  line('Readiness',ready,'After a basic action, check the dots at your feet. Left is Move. Right is Attack. Gold is ready and dim is spent.')+
  line('Health and shields',badge,'Teal shows your health. Red shows rival health. Blue marks a shield.')+
  line('Enemy reach',hatch,'The eye shades spaces a rival could reach with Move and Attack. It ignores line of sight and some cards and abilities.')+
  line('Circuit links',wire,'Gold links carry power. A dashed line means the link is unpowered.')+
  '<p class="sb-foot">Hold any unit or building for half a second to inspect its stats and abilities.</p>'
}
function dragColors(sites,key){
 for(const [id,el] of tiles){
  el.classList.toggle('ff-drop',!!sites?.has(id))
  el.classList.toggle('ff-over',id===key)
 }
}
function highlight(marks,state){
 if(!enabled())return
 settleStamps()
 const end=trek&&state.units[trek.id]?.position
 if(trek&&(!end||hexKey(end)!==trek.keys.at(-1)))clearRoute()
 const cold=new Set()
 for(const g of getBoard().querySelectorAll('#tokens .unit')){
  const u=state.units[g.id.slice(5)]
  if(!u?.position)continue
  const id=hexKey(u.position)
  if(g.classList.contains('frozen'))cold.add(id)
  g.classList.toggle('ff-chosen',!!tiles.get(id)?.classList.contains('chosen'))
 }
 for(const [id,el] of tiles){
  el.classList.toggle('ff-ice',cold.has(id))
  const mark=marks.get(id)||''
  if(el.dataset.signal!==mark)el.dataset.signal=mark
 }
}
function atlas(slot){
 const [x,y,dy,dx]=frames[slot]
 return `<svg x="${dx}" y="${dy}" width="${100-2*dx}" height="${100-2*dy}" overflow="hidden" viewBox="${dx} ${dy} ${100-2*dx} ${100-2*dy}"><image href="ferry/e0.png" x="${-4.1891*x}" y="${-2.11218*y}" width="518.91" height="311.218" preserveAspectRatio="none"/></svg>`
}
const leaders=new Set(['mechanarch','matriarch','kingbriar','wintermere'])
// The ground stays registered to the hex. Feet, hands and cloth use pivots
// inside the 100-unit illustration, in both the atlas and vector casts.
const joint=(part,x,y,ink)=>`<g class="ff-joint ff-${part}" style="transform-origin:${x}px ${y}px">${ink}</g>`
function articulated(slot,paint,prefix='ff'){
 const still=`<g clip-path="url(#${prefix}-torso-${slot})">${paint}</g>`
 return still+joints[slot].map(([x,y,part],i)=>
  joint(part,x,y,`<g class="ff-cut" clip-path="url(#${prefix}-joint-${slot}-${i})">${paint}</g>`)
 ).join('')
}
function gait(id){
 const [guild,,,tool,hat]=profiles[id]||[]
 if(id==='wintermere'||hat==='wing'||hat==='wings')return 'wings'
 if(id==='vesper'||guild==='bloom')return 'tide'
 if(id==='rimeguard'||['hammer','tower','aegis','buckler'].includes(tool))return 'armour'
 if(id==='pip'||guild==='grove')return 'scout'
 if(guild==='snow')return 'ice'
 if(id==='mechanarch')return 'regent'
 return 'march'
}
function rhythm(id,key){
 const seed=Array.from(key).reduce((s,ch)=>(s*31+ch.charCodeAt(0))%173,0)
 const role=gait(id)
 const tempo={scout:2.35,march:2.8,wings:2.45,tide:3.3,ice:3.2,armour:3.55,regent:3.7}[role]
 return `data-gait="${role}" data-actor-art="${id}" style="--delay:-${(seed*.047).toFixed(2)}s;--breath:${(tempo+(seed%11)*.085).toFixed(2)}s"`
}
function figure(id,front,moving=false,red=front){
 const slot=(front?frontSlots:backSlots)[id]
 const size=width*1.033*(leaders.has(id)?.157:.143)
 // A pattern contains the whole texture without enlarging the unit's SVG
 // bounds. Browser focus, press-and-hold and drag all use these bounds.
 const texture=`<rect width="100" height="100" fill="url(#ff-art-${slot})"/>`
 const art=crewStill(id,front,true)||familyFigure(id,front,red)||mantleArt(id,front,red)||(slot==null?character(id,front):moving?articulated(slot,texture):texture)
 return `<svg class="board-skin" x="${-size*.5}" y="${-size*.78}" width="${size}" height="${size}" viewBox="0 0 100 100" overflow="visible" data-facing="${front?'front':'back'}" data-slot="${slot??id}">${art}</svg>`
}
// A still arrives after the board was drawn: swap the painted part in place.
onStill(id=>{
 for(const g of document.querySelectorAll('#tokens>.unit')){
  const front=g.dataset.portrait===id+'-true'
  if(front||g.dataset.portrait===id+'-false')for(const skin of g.querySelectorAll('.board-skin'))skin.outerHTML=figure(id,front)
 }
 for(const g of document.querySelectorAll('#building-tokens>[data-building-art="'+id+'"] .building-art'))g.innerHTML=boardBuilding(id,'S',75)
 for(const svg of document.querySelectorAll('svg[data-structure="'+id+'"]')){const still=buildingStill(id,svg.getAttribute('width'));if(still)svg.outerHTML=still}
})
const boardBuilding=(id,team,size)=>buildingStill(id,size)||buildingArt(id,team,size,true)
let portraitSerial=0
function crewPortrait(id,moving=false){
 const face=facePortrait(id)
 if(face)return face
 const artFamily=familyFigure(id,true,false)
 if(artFamily){
  const inside=moving?`<g class="ff-idle" ${rhythm(id,id)}>${artFamily}</g>`:artFamily
  return '<svg class="ff-portrait" viewBox="0 0 100 100" aria-hidden="true">'+inside+'</svg>'
 }
 const slot=frontSlots[id]
 if(moving){
  const prefix='ff-portrait-'+(++portraitSerial)
  const art=slot==null?character(id,true):`<defs>${cutsFor(slot,prefix)}</defs>`+articulated(slot,atlas(slot),prefix)
  return art?`<svg class="ff-portrait" viewBox="0 0 100 100" aria-hidden="true"><g class="ff-idle" ${rhythm(id,id)}>${art}</g></svg>`:''
 }
 const art=slot==null?character(id,true):atlas(slot)
 return art?`<svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>`:''
}
// Keep one copy of each label above the full figure layer. The marker plane
// has no input or accessibility targets: those stay on the real hexes.
const stampSets=new WeakMap()
const svgGroup=()=>document.createElementNS('http://www.w3.org/2000/svg','g')
const stamp=(kind,x,y,w,h,art)=>({kind,x,y,w,h,art})
function health(u,rival){
 const wide=u.health>9,w=wide?34:rival?31:28
 const x=(rival?-1:1)*(u.isGeneral?28:26)
 const shield=group('translate(0 -24)',path('#235675','M-11 -8Q0 -12 11 -8Q11 7 0 12Q-11 7 -11 -8Z','stroke="#cdf1f6" stroke-width="1.4"')+`<text class="ff-number ff-shield" y="5" text-anchor="middle">${u.shield}</text>`)
 const shape=rival?
  `<path d="M-4-14Q0-17 4-14L14-4Q17 0 14 4L4 14Q0 17-4 14L-14 4Q-17 0-14-4Z" transform="scale(${w/31} 1)" fill="#983726" stroke="#ffe1a2" stroke-width="1.1"/>`:
  `<rect x="${-w/2}" y="-14" width="${w}" height="28" rx="14" fill="#133d49" stroke="#ffebba" stroke-width="1.1"/>`
 const ink=shape+`<text class="ff-number${wide?' ff-wide':''}" y="${wide?5.7:6.4}" text-anchor="middle">${u.health}</text>`
 return stamp('hp',x,u.shield?-2:10,w+1,u.shield?52:rival?32:29,u.shield?group('translate(0 12)',ink+shield):ink)
}
function printStamps(g,items){
 const set=stampSets.get(g)||{holder:svgGroup(),ink:svgGroup()}
 const {holder,ink}=set
 if(!holder.firstChild){
  holder.dataset.actor=g.id
  ink.setAttribute('class','ff-stamps ff-token')
  holder.append(ink)
 }
 set.items=items.filter(Boolean)
 ink.innerHTML=set.items.map(i=>`<g class="ff-${i.kind}">${i.art}</g>`).join('')
 set.changed=true
 stampSets.set(g,set)
}
function settleStamps(){
 const board=getBoard(),host=board.querySelector('#tokens')
 let layer=document.getElementById('ff-readings')
 if(!layer){
  layer=svgGroup()
  layer.id='ff-readings'
  layer.setAttribute('pointer-events','none')
  layer.setAttribute('aria-hidden','true')
  host.after(layer)
 }
 const scale=Number(board.style.getPropertyValue('--ff-scale-y'))||unitScale
 const queue=[],active=new Set(),figures=[]
 const hpScale=board.healthScale||1
 let changed=layer.scale!==scale||layer.hpScale!==hpScale
 layer.scale=scale
 layer.hpScale=hpScale
 for(const g of board.querySelectorAll('#tokens>.unit,#building-tokens>.building')){
  const set=stampSets.get(g)
  if(!set)continue
  const {holder,ink,items}=set
  holder.classList.toggle('ff-low',g.classList.contains('low'))
  if(holder.parentElement!==layer)layer.append(holder)
  active.add(holder)
  if(set.changed||holder.style.transform!==g.style.transform){
   holder.style.transform=g.style.transform
   set.position=new DOMMatrixReadOnly(g.style.transform)
   set.changed=false
   changed=true
  }
  const figure={node:g,position:set.position,near:0}
  figures.push(figure)
  items.forEach((item,i)=>queue.push({item,slot:ink.children[i],position:set.position,figure}))
 }
 for(const old of Array.from(layer.children)){
  if(!active.has(old)&&old.id!=='ff-forecast'){old.remove();changed=true}
 }
 if(!changed)return
 // A crowded hex needs a little breathing room around the silhouette. Only
 // the ink changes size. Keep travel, the contact ring and the hit hex intact.
 for(const figure of figures){
  const {node,position:p}=figure
  if(!node.classList.contains('unit'))continue
  for(const {position:q} of figures){
   if(p===q)continue
   const dx=Math.abs(p.e-q.e),dy=Math.abs(p.f-q.f)
   if((dy<1&&Math.abs(dx-stepX)<1)||(Math.abs(dy-stepY)<1&&Math.abs(dx-stepX/2)<1))figure.near++
  }
  const density=Math.min(2,figure.near)
  if(density)node.dataset.neighbours=String(density)
  else delete node.dataset.neighbours
 }
 // Place health first, then conditions, then readiness. Keep each badge at
 // its designed offset unless the edge or a nearer label would obscure it.
 const priority={hp:0,core:1,status:2,pips:3},placed=[]
 queue.sort((a,b)=>priority[a.item.kind]-priority[b.item.kind])
 const left=board.viewBox.baseVal.x,right=left+board.viewBox.baseVal.width
 for(const {item,slot,position,figure} of queue){
  const crowded=figure.near>0
  const {x,w,h}=item,health=item.kind==='hp',size=health?hpScale:crowded&&item.kind==='status' ? .92 : 1
  const below=health&&!crowded&&queue.some(q=>q.item.kind==='hp'&&Math.abs(q.position.f-position.f-stepY)<1&&Math.abs(q.position.e-position.e)<stepX*.55)
  const y=item.y-(below?24:0),rx=w*size/2,ry=h*scale*size/2,sign=Math.sign(x)||1
  let best=null,cost=Infinity
  const construction=item.construction
  // The wide construction ribbon needs a whole row. On a crowded tile,
  // let it sit below the foundation instead of across the roof or HP.
  const candidates=construction?[[0,0],[-10,0],[10,0],[0,-10],[0,25-y],[-14,25-y],[14,25-y],[0,34-y]]:
   health?[[0,0],[-5*sign,0],[-9*sign,0],[-14*sign,0],[-18*sign,0],[0,8],[0,-8],[-x,0],[-x,10],[-x,-12],[0,21],[-2*x,0],[-2*x,21]]:
   [[0,0],[-6*sign,0],[6*sign,0],[0,10],[0,-10],[-12*sign,0],[-20*sign,0],[0,19],[0,-19],[-x,0],[-x,20],[-x,-15],[-2*x,0]]
  if(crowded){
   // Also consider the other shoulder and the space below the coat. A pair
   // of diagonal neighbours can occupy both sides of the usual health mark.
   const rows=health?[item.y,item.y-6,item.y+6]:[-31,-21,-11,2,10]
   for(const lane of rows)for(const side of [22,-22,15,-15,0]){
    candidates.push([side-x,lane-y])
   }
  }
  for(const [dx,dy] of candidates){
   const cx=Math.max(left+rx+1,Math.min(right-rx-1,position.e+x+dx))
   const cy=position.f+(y+dy)*scale
   let penalty=(cx-position.e-x)**2+(dy*scale)**2
   if(crowded){
    const localX=cx-position.e,localY=(cy-position.f)/scale
    // First avoid the other actors' faces, then keep markers visually
    // attached to this body. Retain a fallback for stacked conditions.
    penalty*=.17
    if(health&&h>40)penalty+=Math.max(0,16-Math.abs(localX))*44
    const excessX=Math.max(0,Math.abs(localX)+rx-stepX/2-1)
    const excessY=Math.max(0,localY-13,-38-localY)
    penalty+=12*excessX**2+9*excessY**2
    for(const other of figures){
     const own=other===figure
     const headY=other.position.f-(other.near>=2?30:34)*scale
     const occlusion=Math.max(0,1-Math.hypot(
       (cx-other.position.e)/(rx+(own?11:19)),
       (cy-headY)/(ry+(own?11:22)*scale)))
     penalty+=occlusion*(own?1750:4000)
    }
   }else if(item.kind==='status'&&!construction)for(const other of queue){
    if(other.item.kind!=='hp'||other.position===position)continue
    const across=Math.abs(cx-other.position.e),above=Math.abs(cy-other.position.f+19*scale)
    if(across<24+rx&&above<26*scale+ry)penalty+=3300
   }
   if(construction)for(const other of figures){
    if(other===figure)continue
    const head=other.position.f-32*scale
    if(Math.abs(cx-other.position.e)<rx+15&&Math.abs(cy-head)<ry+14*scale)penalty+=4000
   }
   for(const m of placed){
    const ox=rx+m.rx+1.5-Math.abs(cx-m.cx),oy=ry+m.ry+1.5-Math.abs(cy-m.cy)
    if(ox>0&&oy>0)penalty+=(construction?1e6:1000)+ox*oy*12
   }
   if(penalty<cost){cost=penalty;best={cx,cy,rx,ry}}
   if(cost<.0001)break
  }
  best.id=figure.node.id
  placed.push(best)
  const offset=`translate(${(best.cx-position.e).toFixed(2)} ${((best.cy-position.f)/scale).toFixed(2)}) scale(${size})`
  if(slot.getAttribute('transform')!==offset)slot.setAttribute('transform',offset)
 }
 layer.placed=placed
 layer.figures=figures.map(({node,position:p,near})=>({id:node.id,x:p.e,y:p.f,big:(stampSets.get(node).general?1.15:1)*[1,.89,.81][Math.min(2,near)],building:node.classList.contains('building')}))
 if(reading)paintForecast()
}
function followMotion(g){
 const holder=stampSets.get(g)?.holder
 if(!holder)return
 // The engine starts the root's travel/deploy animation immediately after
 // walk(). Mirror its exact frames on this timeline, with no frame polling.
 queueMicrotask(()=>{
  const move=g.getAnimations().find(a=>a.effect?.getKeyframes().some(f=>f.transform))
  if(!move||!holder.isConnected)return
  const copy=holder.animate(move.effect.getKeyframes(),move.effect.getTiming())
  if(move.startTime!=null)copy.startTime=move.startTime
  const stop=()=>copy.cancel()
  move.finished.then(stop,stop)
 })
}
const snowflake = disc('#155179',0,0,14)+`<circle r="14" stroke="#e6fffb" fill="none"/>`+
 repeat(6,i=>group(`rotate(${i*60})`,'<path d="M0 0V-9M-3 -7L0 -4 3 -7" fill="none" stroke="#e9feff" stroke-width="1.3"/>'))
function unit(g,{u,front,left,right,showDots,mvReady,jbReady,carrier,badgeIcon}){
 if(!enabled())return false
 const rival=g.classList.contains('rival')
 const id=u.characterId
 const mark=JSON.stringify([id,front,rival,u.health,u.shield,left,right,showDots,mvReady,jbReady,carrier])
 if(g.dataset.fieldUnit===mark)return true
 const size=u.isGeneral?1.1:1
 if(!g.querySelector('.ff-token')||g.dataset.teamInk!==String(rival)||g.dataset.portrait!==`${id}-${front}`){
  g.dataset.portrait=`${id}-${front}`
  g.dataset.teamInk=String(rival)
  const skin=figure(id,front,false,rival)
  const animated=(front?frontSlots:backSlots)[id]==null?skin:figure(id,front,true,rival)
  g.innerHTML=`<path class="unit-hit" d="${hex(44)}" fill="transparent"/>
  <rect x="-78" y="-87" width="156" height="154" fill="none" pointer-events="none" aria-hidden="true"/>
  <g transform="scale(1 ${unitScale})" class="ff-token" pointer-events="none" aria-hidden="true">
   <g class="ff-reflection" transform="translate(0 8) scale(1 -.44) skewX(18) translate(0 -8)">${skin}</g>
   <g transform="scale(${size})">
    <ellipse class="ff-contact" cy="6" rx="33" ry="10" fill="url(#ff-ground)"/>
    ${rival?'<path class="ff-side" d="M-31 6L0 16 31 6" fill="none" stroke="#a64130"/>':'<path class="ff-side" d="M-31 6C-28 19 26 19 31 6" fill="none" stroke="#104f60"/>'}
    <path class="ff-rim" d="M-32 8C-27 19 26 19 32 8Q19 23 -13 17Q-28 15 -32 8" fill="#f3f1cfbb"/>
    <ellipse class="ff-swell" cx="0" cy="8" rx="29" ry="9" fill="none" stroke="#fff8c8" stroke-width="1.15"/>
    <ellipse class="ff-ring" cx="0" cy="8" rx="33" ry="10" fill="none" stroke-width="2"/>
   </g>
   <g class="unit-art"><g class="ff-fit"><g class="ff-pose"><g class="ff-idle" ${rhythm(id,u.id)}>${animated}</g></g></g></g>
  </g>`
  g.style.setProperty('--delay',g.querySelector('.ff-idle').style.getPropertyValue('--delay'))
  // The original line-up has no deploy event. Give each starting figure a
  // single settling gesture, never replayed by routine sorting or targeting.
  if(g.isConnected&&(u.isGeneral||u.deployments==null)&&!still()){
   const side=front?-1:1
   g.querySelector('.ff-pose').animate([
    {transform:`translateY(6px) rotate(${side*4}deg) scaleY(.9)`},
    {transform:'none'}
   ],{duration:380,delay:front?35:80,fill:'backwards',easing:'ease-out'})
  }
 }
 const visibleSide=rival?-1:1
 const badges=[...left,...right].map(([name,count],i)=>{
  const x=(i%2===0?1:-1)*visibleSide*26,y=-41+Math.floor(i/2)*22
  return stamp('status',x,y,28,28,name==='frozen'?snowflake:badgeIcon(0,0,name,count))
 })
 const pips=showDots&&(!mvReady||!jbReady)?stamp('pips',-visibleSide*23,10,22,12,
  '<rect x="-11" y="-6" width="22" height="12" rx="6" fill="#143540"/>'+
  [mvReady,jbReady].map((ready,i)=>disc(ready?'#fee289':'#496669',i*10-5,0,3.4)).join('')):''
 const core=carrier?stamp('core',0,-53,22,26,path('#f3b547','M0-12l10 6v12l-10 6-10-6v-12Z','stroke="#102225" stroke-width="2"')+disc('#fff3bb',0,0,4)):''
 printStamps(g,[health(u,rival),pips,...badges,core])
 const set=stampSets.get(g)
 set.general=!!u.isGeneral
 set.holder.classList.toggle('ff-general',set.general)
 g.dataset.fieldUnit=mark
 return true
}

// Reuse the engine's existing motion clock. The root translates between legal
// hexes while the inner pose acts. Status marks and tap targets remain steady.
function pose(g,frames,delay,duration){
 if(!g||still())return
 g.querySelector('.ff-pose')?.animate(frames,{delay:Math.max(0,delay),duration,easing:'ease-in-out'})
}
function walk(g,pts,at,duration,forced){
 followMotion(g)
 if(forced){flinch(g,at);return}
 const steps=pts.length-1
 for(let i=0;i<steps;i++){
  const dir=Math.sign(pts[i+1].x-pts[i].x)||((i%2)*2-1)
  pose(g,[{transform:'none'},{transform:`translateY(-4px) rotate(${dir*8}deg)`},{transform:'translateY(1px) scale(1.02,.97)'},{transform:'none'}],at+duration*i/steps,duration/steps)
 }
}
function perform(g,from,to,delay,ms,gesture){
 const len=Math.hypot(to.x-from.x,to.y-from.y)||1
 const dx=(to.x-from.x)/len,dy=(to.y-from.y)/len
 const point=['block','mend','raise','sun','conduct'].includes(gesture)
 pose(g,[{transform:'none'}, {transform:`translate(${-dx*5}px,${-dy*5}px) rotate(${-dx*6}deg)`,offset:.28},
  {transform:point?'translateY(-8px) scale(1.06)':`translate(${dx*13}px,${dy*12}px) rotate(${dx*10}deg)`,offset:ms/(ms+175)}, {transform:'none'}],delay,ms+175)
}
function attack(g,from,to,delay,contact){
 const wind=Math.min(230,delay)
 perform(g,from,to,delay-wind,contact+wind,'strike')
}
function flinch(g,delay){
 pose(g,[{transform:'none',filter:'none'},{transform:'translate(-4px,-4px) rotate(-6deg)',filter:'brightness(1.65)'},{transform:'translateX(3px) rotate(4deg)',filter:'none'},{transform:'none'}],delay,300)
}
// Profiles share the same folded-cloth silhouettes front and back. The tool,
// colors, headpiece and cut of the cloak follow the original crew identities.
const brass='#dc963c', cream='#e6d2af', moss='#728c58', ocean='#386877',
 frost='#bde1db', wine='#803832', night='#102934', blue='#375375', plum='#614559'
const profiles={}
function guild(type,profilesById){
 for(const [id,spec] of Object.entries(profilesById))profiles[id]=[type,...spec]
}
guild('forge',{
 coil:[mint,cream,'buckler','band'],loom:[ocean,frost,'lens','wings'],
 spark:[rust,cream,'cannon','band'],fuse:[wine,brass,'bomb','ears'],
 glint:[cream,sand,'star','flare'],zip:[mint,brass,'bolt','wings'],
 hook:[mint,cream,'hook','beak'],rook:[ocean,cream,'tower','tower'],
 volt:[ocean,frost,'bolt','ears'],relay:[sand,mint,'signal','spire'],
 bastion:[mint,cream,'aegis','tower'],ram:[wine,brass,'hammer','ram'],
 sentinel:[ink,mint,'sword','plume'],architect:[mint,sand,'wrench','goggles'],
 mechanarch:[mint,cream,'sun','crown']
})
guild('grove',{
 hazel:[moss,sand,'nut','tuft'],bramble:[wine,moss,'tower','hood'],
 flint:[rust,brass,'bow','feather'],tuck:[ocean,sand,'knife','hood'],
 willow:[moss,cream,'sprig','leaf'],scout:[mint,brass,'cannon','goggles'],
 burrow:[wine,sand,'pick','flare'],oak:[sand,moss,'aegis','ram'],
 nib:[rust,cream,'sling','tuft'],maple:[wine,rust,'claw','leaf'],
 kingnut:[brass,rust,'nut','plume'],scrapper:[rust,ocean,'fist','band'],
 dart:[ink,mint,'bow','hood'],waykeeper:[moss,sand,'lamp','feather'],
 kingbriar:[wine,cream,'sword','crown']
})
guild('bloom',{
 mycel:[mint,cream,'sprig','spores'],leech:[wine,rust,'fang','curl'],
 oracle:[plum,sand,'star','eye'],wisp:[ocean,frost,'lens','bud'],
 brood:[rust,cream,'spores','shell'],thorn:[wine,moss,'thorn','briar'],
 maw:[plum,rust,'fang','shell'],prism:[blue,frost,'star','petal'],
 molt:[rust,sand,'hook','briar'],nexus:[mint,cream,'tendril','bud'],
 eclipse:[plum,brass,'orb','eye'],stalker:[ink,rust,'claw','curl'],
 carapace:[ocean,cream,'aegis','shell'],grafter:[moss,rust,'spores','spores'],
 matriarch:[rust,cream,'petal','crown']
})
guild('snow',{
 flurry:[ocean,frost,'knife','tuft'],sleet:[blue,cream,'snow','wing'],
 icicle:[ocean,cream,'fang','tusk'],snowcap:[rust,cream,'sprig','hood'],
 drift:[mint,frost,'spear','beak'],hail:[ink,frost,'bolt','wing'],
 permafrost:[blue,frost,'hammer','ram'],glaze:[mint,cream,'aegis','band'],
 whiteout:[cream,frost,'snow','hood'],hoarfang:[ocean,sand,'claw','fang'],
 meltwick:[wine,cream,'lamp','ears'],wintermere:[blue,frost,'star','crown']
})
// Inherit movement cadence from the original rigs.
for(const [id,m] of Object.entries(newcomers)){
 const [type,a,b]=profiles[m.base]
 profiles[id]=[type,a,b,m.tool,m.hat]
}
const curve=(c,w,d)=>`<path stroke="${c}" fill="none" stroke-width="${w}" stroke-linecap="round" d="${d}"/>`
const wind=art=>joint('cape',50,39,art)
const held=art=>art?joint('gear',76,55,art):''
const helm=art=>joint('head',50,40,art)
const crown=path(brass,'M35 7Q48 23 50 5Q56 23 67 7L62 21Q49 17 39 21Z')+
 disc(sand,35,7,2.8)+disc(brass,50,5,3.6)+disc(sand,67,7,2.8)

function implement(tool,a,b){
 const edge=path(ink,'M72 31Q77 28 77 35L80 86 76 87Z')
 const star=path(paper,'M74 13Q77 29 90 30Q77 35 74 48Q70 33 58 30Q71 27 74 13Z')
 const shield=path(b,'M57 48Q79 32 94 49Q97 76 73 86Q54 77 57 48Z')+path(ink,'M61 50Q78 39 90 50Q92 71 74 80Q59 69 61 50Z')
 const gun=group('rotate(-22 76 58)',path(ink,'M64 45H90V72Q75 84 64 72Z')+
  path(b,'M63 45Q77 37 91 45V51Q75 47 63 53Z')+disc(brass,77,69,14)+disc(wine,77,69,9)+disc(paper,77,69,5))
 const blade=path(paper,'M73 9Q83 29 76 57H69Q72 39 73 9Z')+path(b,'M73 9Q92 31 76 57H73Q79 31 73 9Z')+
 path(brass,'M61 53L87 54 84 59 64 60Z')
 switch(tool){
 case 'tower':return shield+path(b,'M67 53H71V57H74V53H78V57H81V53H85L81 68H68Z')
 case 'aegis':return shield+path(b,'M64 52L75 58 87 52 75 75Z')+disc(paper,75,59,4)
 case 'buckler':return disc(cream,76,63,19)+disc(a,76,63,15)+disc(ink,76,63,10)+disc(brass,76,63,6)
 case 'cannon':return gun
 case 'lens':return disc(ink,74,57,16)+disc(b,74,57,12)+disc(a,74,57,8)+disc(paper,78,54,3)
 case 'star':return edge+disc(a,74,30,14)+disc(brass,74,30,11)+star
 case 'sun':return edge+disc(brass,74,23,12)+disc(sand,74,22,8)+disc('#ffdd82',77,19,4)
 case 'lamp':return edge+path(ink,'M64 25L74 14 85 24 84 29 82 45 68 45 64 29Z')+path(brass,'M66 27L83 26 80 42 69 41Z')+disc('#fff6a3',74,34,5)
 case 'snow':return edge+disc(ocean,74,30,15)+repeat(6,j=>group(`rotate(${j*60} 74 30)`,curve(paper,2,'M74 30V17M69 20L74 24 79 20')))
 case 'signal':return edge+disc(a,74,25,9)+disc(paper,74,25,5)+curve(brass,3,'M62 18Q56 24 62 32M85 18Q91 24 85 32')
 case 'bomb':return curve(ink,3,'M77 55Q69 39 84 39')+disc(brass,85,38,4)+disc(night,77,66,16)+path(rust,'M67 54Q79 47 89 58Q72 53 67 65Z')+disc(sand,77,67,4)
 case 'bolt':return path(b,'M91 25L80 49 93 46 65 85 73 59 62 61Z')+path(paper,'M91 25L70 55H78L65 85 87 50 76 54Z')
 case 'hook':return edge+curve(b,6,'M74 38Q97 29 88 15Q85 10 79 12L77 19')+path(ink,'M71 25L83 19 76 11Z')
 case 'pick':return edge+path(sand,'M50 36Q74 9 98 36Q79 27 50 36Z')
 case 'sling':return edge+curve(sand,5,'M61 24Q68 43 74 42Q80 42 88 25')+curve(wine,2,'M61 24Q74 33 88 25')+disc(rust,74,29,5)
 case 'hammer':return edge+group('rotate(-12 73 31)',path(ink,'M55 21H94V42H55Z')+path(b,'M55 21H94V32Q71 27 55 34Z')+path(sand,'M59 23H65V42H59ZM84 21H90V42H84Z'))
 case 'spear':return edge+path(b,'M73 5L82 28 74 42 65 28Z')+path(paper,'M73 5L74 42 65 28Z')
 case 'sword':return edge+blade
 case 'knife':return group('translate(6 25) rotate(23 73 45) scale(.96 .69)',blade)
 case 'wrench':return edge+path(sand,'M68 48Q48 39 62 16L68 30 79 29 84 15Q96 36 80 48Z')
 case 'bow':return curve(cream,1.5,'M65 18L71 86')+curve(brass,5,'M65 18Q104 52 71 86')+curve(ink,3,'M54 52H92')+path(paper,'M96 52L87 46 88 58Z')
 case 'fist':return path(wine,'M60 66Q51 52 66 46Q86 35 92 54L91 70 74 80Z')+path(brass,'M65 73L88 60 92 68 71 81Z')
 case 'claw':return repeat(3,i=>group(`translate(${i*6} 0) rotate(${i*9} 74 45)`,path(b,'M69 49Q61 75 76 84Q65 68 78 50Z')))
 case 'sprig':return edge+path(moss,'M75 46Q65 29 55 29Q60 44 75 46M74 38Q73 17 93 12Q92 33 74 38')+disc(rust,71,24,6)+disc(paper,78,28,4)
 case 'nut':return path(brass,'M61 59L89 52Q98 70 80 80Q64 79 61 59Z')+path(wine,'M60 64Q54 46 71 46L73 41 76 45Q91 42 92 55Z')+path(sand,'M65 63Q66 75 80 80Q73 71 73 62Z')
 case 'fang':return path(cream,'M64 44Q66 76 89 59Q82 81 64 80Q72 73 64 44Z')
 case 'thorn':return path(b,'M62 74Q89 54 80 27L86 34 91 21Q99 70 62 74Z')
 case 'orb':return disc(brass,77,42,15)+disc(ink,80,40,14)+disc(b,75,45,3)
 case 'spores':return [0,1,2].map(j=>disc(b,73+Math.cos(j*2.1)*9,57+Math.sin(j*2.1)*9,8)+disc(paper,73+Math.cos(j*2.1)*9,54+Math.sin(j*2.1)*9,3)).join('')
 case 'tendril':return curve(b,4,'M65 67Q97 81 91 44Q91 33 83 42')
 default:return ''
 }
}

function headdress(h,a,b){
 switch(h){
 case 'crown':return crown
 case 'beak':return path(cream,'M34 29L65 28 51 46Z')
 case 'ears':return disc(b,34,19,7)+disc(b,66,19,7)
 case 'flare':return path(brass,'M43 20L37 7 47 14 52 2 55 15 66 7 61 21Z')
 case 'spire':return curve(ink,3,'M51 16L58 6')+disc(brass,58,6,4)
 case 'ram':return path(sand,'M40 18Q21 2 16 19Q13 31 26 36Q24 28 30 27Q22 15 40 25ZM60 18Q79 2 84 19Q87 31 74 36Q76 28 70 27Q78 15 60 25Z')
 case 'plume':return wind(path(rust,'M47 19Q42 3 24 13Q12 17 8 8Q21 15 35 5Q55 -2 55 19Z'))
 case 'band':return path(b,'M35 19Q49 12 65 19L68 26Q49 20 33 27Z')
 case 'goggles':return disc(sand,43,22,8)+disc(sand,58,22,8)+disc(ink,43,22,5)+disc(ink,58,22,5)
 case 'leaf':return path(moss,'M49 23Q55 4 68 5Q64 20 49 23M50 21Q39 4 33 11Q40 20 50 21')
 case 'feather':return path(paper,'M52 22Q40 2 23 6L34 13 31 14Z')
 case 'hood':return path(a,'M28 36Q33 8 51 5Q67 9 73 35Q47 12 28 36')+path(b,'M31 32Q44 9 66 23Q49 16 31 32')
 case 'tower':return path(b,'M34 28L31 9H39V16H45V9H54V16H61V9H69L66 26Z')
 default:return ''
 }
}
// Named pieces, so the living board can hinge the same drawing it prints flat.
function robeParts(a,b,front,heavy){
 const stride=path(ink,'M30 48Q50 38 69 50L63 82 56 83Q57 100 47 96L42 78Q29 77 30 48Z')+
 path(a,'M36 55L43 59 41 76Q31 73 36 55M47 67Q62 53 55 87Q50 81 45 88Z')
 const hem=front
  ?path(a,'M24 31Q6 40 11 69Q16 83 40 82Q33 70 45 56L55 52Q59 69 78 69Q93 39 69 30Z')+
   path(b,'M12 72Q27 66 36 44Q32 65 31 71Q25 68 12 72M45 49L60 56Q47 63 43 74Z')
  :path(a,'M30 32Q30 48 10 61Q2 71 20 83Q24 75 41 83Q65 96 82 74Q93 48 69 34Z')+
   path(b,'M17 74Q25 58 44 57Q51 55 58 39Q55 62 29 75Q24 71 17 74M55 83Q69 72 67 42Q74 72 81 72Z')+
   path(ink,'M76 70Q73 65 70 44Q83 67 86 66L81 74Z')
 const sleeves=path(ink,'M30 33Q12 38 14 58Q9 66 19 70Q26 72 27 60L38 49 61 46 69 61Q72 76 82 66L79 53Q85 41 69 31Z')
 const collar=path(b,'M21 38Q32 20 50 25Q72 22 82 40L67 39 50 53 32 39Z')+
  path(ink,'M25 35Q52 22 74 35L51 47Z')
 return {stride,cape:heavy?group('translate(-5 0) scale(1.1 1)',hem):hem,sleeves,collar}
}
function robe(a,b,front,heavy){
 const {stride,cape,sleeves,collar}=robeParts(a,b,front,heavy)
 return joint('leg',50,54,stride)+(front?'':sleeves)+wind(cape)+(front?sleeves:'')+collar
}
const tail=(front,a,b)=>joint('tail',48,52,brush(front,a,b))
function brush(front,a,b){
 return front?
  path(a,'M46 59Q11 43 23 23Q34 6 58 12Q69 10 67 3Q101 15 86 32Q74 42 73 57Z')+
  path(b,'M89 21Q84 39 53 37Q70 33 89 21M30 30Q26 12 54 12Q36 16 30 30'):
  path(a,'M35 53Q73 27 89 54Q103 71 72 86Q62 91 69 98Q27 89 42 69Q51 60 35 53Z')+
  path(b,'M47 50Q77 40 83 62Q86 75 60 86Q91 62 47 50')+
  path(ink,'M35 53Q43 48 58 61Q31 71 48 90Q33 79 39 70Q46 60 35 53Z')
}
// The bowl under the cap, then each trailing filament with its own ink.
const strands={bowl:'M21 43Q27 64 50 66Q66 65 80 43L66 38Z',near:'M46 50Q19 54 26 81Q8 60 27 45Z',mid:'M56 57Q63 82 39 91Q48 80 39 67Q38 59 56 57',far:'M64 51Q61 69 74 82Q78 71 73 63L80 47Z',
 lit:['M33 44Q55 59 39 79Q41 64 29 61Z','M64 42Q51 63 69 74Q59 55 78 50Z']}
function bloomParts(head,front,a,b){
 const cap=path(a,'M5 55Q7 35 23 32Q34 29 39 16Q48 4 64 17Q78 33 85 34Q93 40 94 50Q75 38 53 54Q25 60 22 53Q10 48 5 55Z')+
 path(b,'M6 53Q16 40 38 49Q49 51 70 40Q82 34 94 50Q84 37 62 53Q35 64 22 53Q12 48 6 53Z')
 const crest={
  spores:disc(b,56,24,7)+disc(b,36,36,4)+disc(paper,75,32,3),
  eye:path(ink,'M31 32Q50 5 69 30Q53 48 31 32Z')+disc(b,51,29,8)+disc(ink,51,29,4),
  bud:path(b,'M29 44Q10 13 42 13Q37 29 49 44Q44 12 70 6Q57 31 58 41Q78 19 84 25L69 41Z'),
  shell:path(b,'M17 41L38 21 55 41Q66 13 81 35L75 18 51 10 32 18Z'),
  briar:path(b,'M11 41L3 20 29 33 26 10 48 21 53 3 66 27 86 13 81 44Z'),
  petal:repeat(5,j=>group(`rotate(${(j-2)*36} 51 39)`,path(j%2?a:b,'M51 40Q28 24 51 8Q74 24 51 40Z'))),
  curl:path(b,'M28 38Q33 11 59 15Q75 23 49 32Q58 41 78 32Q64 47 42 38Q34 29 59 22Q41 17 28 38Z')
 }[head]
 return {cap,crest:front?crest:path(b,'M18 39Q51 18 81 37Q53 28 18 39')+group('translate(0 -3)',crest),
  face:front?path(night,'M34 51Q48 54 64 47Q54 64 46 64Z'):path(ink,'M32 51L43 60 66 45Q50 53 32 51')}
}
function bloom(head,front,a,b){
 const {cap,crest,face}=bloomParts(head,front,a,b),{bowl,near,mid,far,lit}=strands
 return joint('ribbon',50,47,path(ink,`${bowl} ${near}${mid}${far}`)+path(a,lit.join('')))+helm(cap+crest+face)
}
function matriarchBack(){
 const {train,skirt,head,collar}=matriarchParts()
 return joint('ribbon',50,46,train)+wind(skirt)+helm(head)+collar
}
function matriarchParts(){
 const scarlet='#cb5031',poppy='#e67646',shade='#602f32'
 const train=(
  path(night,'M37 39Q24 54 23 81Q34 91 42 87L48 98 56 92 58 86Q72 90 80 77L64 38Z')+
  path(wine,'M39 43L64 42Q64 66 72 81Q58 75 52 92Q37 84 30 85Z')+
  path(scarlet,'M52 52Q43 65 43 85L51 91Q58 75 52 52'))
 const skirt=(
  path(shade,'M32 36Q23 50 11 57Q2 62 4 77Q14 71 22 84Q34 87 46 77L55 62Q68 87 85 80L95 71Q84 68 84 57Q84 45 67 34Z')+
  path(rust,'M49 40Q36 52 15 56Q2 63 4 76Q17 63 25 83Q44 79 51 54Q62 83 83 79Q85 73 94 71Q79 68 83 54Q73 39 49 40')+
  path(scarlet,'M41 43Q38 61 13 66Q5 67 4 76Q15 66 25 77Q40 65 45 47M56 43Q66 65 88 71Q74 64 76 49Z')+
  path(cream,'M6 73Q16 60 24 75Q42 65 47 49Q45 67 24 80Q17 65 6 73M59 54Q69 72 87 72Q71 78 59 54')+
  path(wine,'M39 40Q43 67 31 80Q49 75 52 57Q59 74 73 76Q62 60 65 39Z')+
  path(scarlet,'M42 40L60 41Q65 57 51 78Q40 60 42 40')+
  path(poppy,'M51 49Q47 60 51 70Q57 55 51 49'))
 const collar=path(shade,'M12 35Q24 18 45 28L55 27Q77 17 89 35L78 48Q53 56 48 46Q32 52 23 47Z')+
  path(scarlet,'M48 39Q15 40 15 26Q27 14 46 30L56 28Q71 12 87 28Q86 42 53 41Z')+
  path(rust,'M49 37Q20 30 9 47Q29 60 51 44Q68 59 92 45Q78 27 49 37')+
  path(poppy,'M10 46Q21 32 39 37Q18 37 10 46M61 36Q85 30 91 45Q83 36 61 36')+
  path(cream,'M19 45Q35 49 50 36Q69 49 84 44Q64 55 50 41Q36 55 19 45')+
  path(sand,'M50 33L57 42 50 52 43 42Z')+path(wine,'M50 38L53 42 50 47 47 42Z')
 return {train,skirt,collar,
  head:path(night,'M34 22Q38 10 51 11Q71 11 66 29L56 39 43 38Z')+
   path(ink,'M38 19Q49 28 64 18L57 34 49 38 41 34Z')+crown+
   path(sand,'M37 13L50 17 64 13 62 21 50 24 39 21Z')+
   path(paper,'M50 9L54 18 50 22 46 18Z')}
}
const wings=left=>joint('wing',43,42,left)+group('translate(100 0) scale(-1 1)',joint('wing',43,42,left))
const wing=(a,b)=>wings(pinion(a,b))
function pinion(a,b){
 return path(a,'M50 41Q25 37 7 13Q0 45 18 53L8 55Q19 71 50 59Z')+
 path(b,'M35 50Q18 44 7 13Q25 40 35 50')
}
// The three other generals each have their own painted front silhouette. The
// atlas still supplies the Matriarch and the Mechanarch's original rear view.
function mechanarchFront(){
 const {cape,gown,chest,off,collar,gear,head,badge}=mechanarchParts()
 return wind(cape)+gown+chest+'<g data-quay-hand="left">'+off+'</g>'+collar+joint('staff',79,56,gear)+helm(head)+badge
}
function mechanarchParts(){
 const gold='#ce8539',jade='#2f6b63'
 const collar=path(ink,'M13 48Q15 24 37 24L63 26Q80 32 80 59L69 54 62 65 32 67 28 54 14 64Z')+
  path(cream,'M9 49Q18 22 38 24L62 25Q79 28 80 51L68 42Q65 54 48 59Q25 52 24 42Z')+
  path(paper,'M10 47Q17 24 36 26Q23 30 20 41ZM55 25Q72 23 79 44Q66 30 55 25')+
  path(sand,'M21 45Q27 39 28 30Q34 49 48 54Q62 48 66 35L64 47Q59 54 48 57Z')
 const crown=path(ink,'M28 22Q31 8 48 7Q65 9 67 23L62 39 47 48 32 38Z')+
  path(gold,'M24 11L37 17 39 9 44 12 48 2 54 12 58 8 59 17 72 11 65 28Q48 24 31 28Z')+
  path(sand,'M29 18L41 21 48 7 56 21 67 18 63 26 48 30 32 25Z')+
  path(paper,'M27 13L42 20 40 23 32 20ZM51 23L68 15 61 22Z')+
  path(jade,'M48 9L55 21 48 31 41 20Z')+path(frost,'M48 11L49 21 44 20Z')+
  path(night,'M31 29Q48 26 65 29L59 39 48 45 38 39Z')+
  path('#93ded0','M36 31L46 33 44 36Q39 37 36 31M59 31L50 33 52 36Q57 37 59 31')+
  path(brass,'M48 36L51 41 48 44 45 41Z')
 const staff=curve(ink,4,'M83 38L77 89')+curve(sand,1.5,'M82 42L79 62')+
  path(gold,'M78 35L83 42 89 36 86 47 77 47Z')+
  disc(gold,84,29,11)+disc(paper,84,28,9)+disc(jade,84,29,7)+
  path(frost,'M84 22L87 29 83 34 80 29Z')+'<g data-quay-hand="right">'+path(ink,'M66 56Q70 46 79 51L85 57 81 64 72 68 64 62Z')+
  path(cream,'M69 55L78 50 83 53 75 59Z')+'</g>'
 return {collar,gear:staff,head:crown,
  cape:path(ink,'M25 30Q1 43 6 83Q14 77 28 79L35 87 65 84 72 78Q84 75 94 85Q81 47 67 35Z')+
  path(jade,'M20 38Q5 58 8 78Q15 73 27 73L29 48ZM62 37Q88 58 91 80L68 70Z')+
  path(mint,'M11 73Q9 57 23 40L17 69ZM72 46Q87 64 87 72Z'),
  gown:path(night,'M32 53L64 51 63 88 58 91 51 87 53 94 42 97 37 84 32 84Z')+
  path(ocean,'M33 47L64 45 67 72 52 81 47 90 38 86 34 73Z'),
  chest:path(cream,'M28 43L49 55 67 44 62 68 49 79 35 68Z')+
  path(jade,'M37 53L57 54 49 77Z'),
  off:path(ink,'M10 61Q11 49 25 44L34 54 23 69 14 71Z')+
  path(sand,'M11 57L25 46 29 50 17 61Z'),
  badge:disc(gold,48,56,8)+disc(ink,48,56,5)+path(brass,'M48 49L51 56 48 62 45 56Z')}
}
function briar(front){
 const {curl,legs,coat,gear,head,collar,chest,off,badge}=briarParts(front)
 if(!front)return group('translate(100 0) scale(-1 1)',joint('tail',40,63,curl))+joint('leg',46,54,legs)+wind(coat)+
  group('translate(93 0) scale(-1 1)',held(gear))+helm(head)+collar
 return joint('tail',40,63,curl)+legs+wind(coat)+chest+'<g data-quay-hand="left">'+off+'</g>'+held(gear)+collar+helm(head)+badge
}
function briarParts(front){
 const copper='#c45a2e',ginger='#df8845',chestnut='#74362c'
 const curl=path(chestnut,'M47 80Q16 86 9 63Q2 43 18 24Q9 24 6 38Q5 12 23 9Q45 5 46 27Q47 39 32 45Q19 56 40 67Z')+
  path(copper,'M43 78Q12 78 10 57Q8 39 27 30Q37 19 24 17Q10 16 6 34Q7 12 26 9Q43 10 43 28Q42 40 27 48Q17 62 40 68Z')+
  path(ginger,'M10 54Q13 42 19 40L16 46Q34 35 36 21Q39 36 23 49Q15 62 37 69L24 68Q11 66 10 54Z')+
  path(cream,'M6 33Q8 9 25 9Q35 8 41 19L31 17 33 24 25 19Q14 16 6 33Z')
 const sword=path(ink,'M74 49L79 51 86 79 84 86 79 79Z')+
  path(cream,'M73 51L80 50 85 81 80 76Z')+path(paper,'M78 51L80 50 85 81Z')+
  path(brass,'M68 51L75 49 73 38 77 37 79 48 87 44 86 50 70 56Z')+
  path(chestnut,'M68 42Q71 34 78 37L81 43 76 48 70 47Z')
 const face=path(chestnut,'M37 26L34 10Q42 11 46 20L57 19Q61 11 70 9L68 25 74 39 63 48 51 52 38 48 31 40Z')+
  path(ginger,'M39 26L36 13 43 20 52 22 62 19 68 12 65 28 69 39 53 48 35 39Z')+
  path(copper,'M37 27L49 23 66 27 60 41 51 46 43 33Z')+
  path(paper,'M32 37L39 40 37 32 46 39Q52 36 58 39L67 31 66 38 73 37Q71 46 59 48L52 53 44 48Q35 46 32 37Z')+
  path(ink,'M38 29L46 32 45 37Q40 37 38 29M64 29L56 32 57 37Q63 37 64 29M47 39Q52 37 56 39L51 43Z')+
  disc(paper,43,33,1)+disc(paper,59,33,1)+
  path(sand,'M51 43L55 46 51 47 47 46Z')
 const leaves=path(brass,'M38 23Q31 16 31 5L41 14 42 9 47 14 51 2 55 14 62 8 62 14 71 4 64 24Q51 21 38 23Z')+
  path(paper,'M33 9L43 17 42 20ZM51 3L53 14 50 16ZM66 16L57 19 69 9Z')+
  path(moss,'M46 18Q46 14 51 11Q57 14 56 18L51 24Z')+disc(cream,50,16,2)
 if(!front)return {curl,legs:path(ink,'M30 46L63 48 63 88 51 87 46 96 33 93 29 87Z'),
  coat:path(chestnut,'M29 33Q20 48 13 82L38 91 57 86 80 89Q69 55 64 36Z')+
   path(wine,'M28 40Q26 61 12 79L37 88 57 80 79 87Q59 59 64 38Z')+
   path(rust,'M41 43Q38 62 20 81L34 84Q47 64 46 45M52 41Q65 65 53 79L71 82Z')+
   path(sand,'M14 76L36 84 56 76 74 80 76 84 56 79 36 88 12 79Z')+
   path(brass,'M45 70L40 55 48 59 53 49 56 62Z'),
  gear:implement('sword',copper,cream),
  head:path(chestnut,'M31 8L42 19 58 18 69 8 67 34 52 48 32 36Z')+
   path(copper,'M34 13L44 20 57 19 67 12 63 34 48 42 35 33Z')+leaves,
  collar:path(cream,'M19 40Q26 28 38 32L49 37 62 31Q72 31 78 41L66 42 59 50 56 45 47 54 34 45 30 49Z')+
  path(paper,'M23 39Q34 33 47 43L34 40 32 44ZM51 43Q68 31 74 39L64 38 60 43 58 40Z')}
 return {curl,legs:path(ink,'M35 46L61 47 73 83 65 87 64 91 58 89 52 83 48 94 36 95 35 88 23 84Z'),
  coat:path(wine,'M38 41Q21 46 15 77Q33 70 43 86L56 76 68 82 84 75Q72 58 63 42Z')+
  path(rust,'M27 53Q25 70 43 82L46 61ZM57 54Q64 78 81 74L68 55Z')+
  path(sand,'M17 74Q31 70 41 81Q30 69 17 72M63 77Q75 80 82 74L80 78Z'),
  chest:path(cream,'M40 48L63 49 58 72 48 84 42 70Z')+
  path(moss,'M44 54L58 56 47 77Z'),
  off:path(ink,'M28 52L37 53 38 63 31 71 23 67Z')+
  path(copper,'M24 60L34 56 36 62 30 68 25 66Z'),gear:sword,
  collar:path(cream,'M29 42L44 45 57 43 71 41 65 53 58 51 52 57 45 52 39 55Z'),
  head:face+leaves,badge:disc(brass,51,56,5)+disc(moss,51,56,3)}
}
function wintermere(front){
 const {wing,gown,head,collar,badge}=wintermereParts(front)
 return front?wings(wing)+gown+helm(head)+badge:wings(wing)+joint('ribbon',50,45,gown)+helm(head)+collar
}
function wintermereParts(front){
 const ice='#87bcc4',shadow='#23405b'
 const wing=path(ink,'M43 42Q14 27 7 59L3 75 16 69 14 77 28 74 27 80 39 76Z')+
  path(blue,'M46 44Q14 32 5 71L18 62 15 74 29 66 28 77 41 65Z')+
  path(ice,'M44 40Q21 32 10 58L20 53 21 61 33 52 35 59 44 52Z')+
  path(frost,'M38 37Q20 36 14 50L25 46 24 51 38 45Z')+
  path(paper,'M19 47Q27 37 38 40L29 43 25 42Z')
 const face=path(shadow,'M23 11Q36 29 50 17Q67 26 77 10Q75 24 73 29Q81 42 68 52L50 61 31 52Q20 45 24 31Z')+
  path(frost,'M21 9Q37 27 50 22Q67 24 79 8L69 33 74 30Q76 52 50 59Q25 54 25 32L32 34Z')+
  path(paper,'M28 23L44 28 50 35 57 28 72 22 66 37 69 36Q63 48 50 54Q32 49 29 35L36 36Z')+
  path(blue,'M29 29Q41 30 49 39Q36 48 30 36ZM71 29Q58 30 51 39Q64 48 70 36Z')+
  path(ink,'M33 32L46 37Q36 44 33 32M67 32L54 37Q64 44 67 32')+
  path(frost,'M36 33L42 35 40 39 37 38ZM64 33L58 35 60 39 63 38Z')+
  path(brass,'M43 41L50 36 57 41 50 49Z')+path(sand,'M43 41L50 36 50 46Z')
 const coronet=path(blue,'M30 15L40 22 39 8 47 17 50 2 55 17 61 9 61 21 70 12 65 25 50 33 35 25Z')+
  path(ice,'M39 19L44 23 50 6 56 23 62 19 60 25 50 30 40 25Z')+
  path(paper,'M50 4L54 20 50 27 46 20Z')
 if(!front)return {wing,
  gown:path(shadow,'M29 38Q24 66 39 91L46 89 50 98 58 90 64 90Q79 63 69 39Z')+
   path(blue,'M32 41Q28 65 42 88L46 82 50 92 56 82 62 86Q74 65 67 41Z')+
   path(ice,'M36 52L45 64 49 55 56 66 65 52 62 77 56 73 51 87 45 72 39 77Z')+
   path(frost,'M38 54L50 68 63 54 59 67 54 64 50 76 46 65 41 68Z'),
  head:path(shadow,'M21 9Q39 22 50 17Q65 23 79 8L73 35 50 52 26 37Z')+
   path(frost,'M22 10Q42 27 52 20Q70 23 78 9L68 36 49 48 29 33Z')+
   path(ice,'M26 17L45 27 50 37 64 25 74 19 67 36 50 45 31 34Z')+coronet,
  collar:path(blue,'M20 41L37 30 51 39 64 30 80 42 69 56 50 66 28 53Z')+
  path(frost,'M19 40L32 32 51 40 68 31 82 40 70 42 75 48 62 46 50 56 38 46 25 48 29 42Z')+
  path(paper,'M21 39L32 32 50 39 68 31 81 39 68 36 51 46 32 36Z')}
 return {wing,gown:path(shadow,'M31 43L68 44Q70 79 62 88L54 91 50 97 43 91 34 86Z')+
  path(ice,'M31 47L69 47Q65 75 50 88Q35 74 31 47Z')+
  path(frost,'M34 47L66 47 61 65 57 62 50 80 43 64 39 66Z')+
  path(paper,'M27 43L73 43 67 53 74 50 61 63 50 68 37 60 28 52 34 54Z'),
  head:face+coronet,badge:disc(shadow,50,61,10)+disc(ocean,50,61,8)+
  repeat(6,i=>group('rotate('+i*60+' 50 61)',path(frost,'M49 61L49 57 46 55 49 56 50 52 51 56 54 55 51 57 51 61Z')))+
  disc(paper,50,61,2)}
}
function skull(id,front){
 const [type,a,b,,h]=profiles[id],forge=type==='forge',grove=type==='grove'
 return forge?
  path(ink,'M32 28Q33 11 50 11Q68 10 69 28L64 37 51 43 34 36Z')+
  path(cream,front?'M32 21Q49 2 68 23L65 31Q51 27 34 31Z':'M32 30Q34 10 48 11Q68 10 68 30L51 39Z')+
  path(a,'M45 12L55 11 57 29 44 30Z')+(front?path(b,'M42 32L57 32 49 35Z'):'')
  :grove?path(ink,'M29 35Q52 13 69 35Q54 57 45 48Z')+
   path(id==='bramble'?wine:rust,front?'M34 32L31 9 43 20Q50 18 54 20L66 8 64 32 51 44Z':'M33 41L34 22 30 7 44 18 54 18 66 9 66 41Z')+
   (front?path(cream,'M34 28L31 9 41 23 36 20ZM66 8L64 30 60 18 54 25Z'):path(a,'M32 39Q49 29 72 39L66 47 50 42 27 50Z'))
   :path(ink,'M32 27Q36 8 51 11Q66 13 68 27L56 46 43 43Z')+
    path(frost,front?'M31 22Q47 7 65 19L70 34 60 27 50 39 40 28 32 32Z':'M32 33Q33 10 51 10Q68 13 68 34Q54 25 32 33Z')+
    (h==='tusk'?path(cream,'M37 25Q28 40 39 55L44 34ZM62 27L57 34 64 53Q70 32 62 27'):h==='fang'?path(paper,'M34 28L28 6 47 18 70 5 67 34L53 27 48 36Z'):'')
}
function character(id,front){
 if(!Object.hasOwn(profiles,id))return ''
 if(front&&id==='mechanarch')return mechanarchFront()
 if(id==='kingbriar')return briar(front)
 if(id==='wintermere')return wintermere(front)
 if(id==='matriarch')return matriarchBack()
 const [type,a,b,tool,h]=profiles[id]
 const right=held(implement(tool,a,b))
 if(type==='bloom')return bloom(h,front,a,b)+right
 const grove=type==='grove',snow=type==='snow'
 const wide=['ram','tower','aegis','hammer'].includes(tool)
 const base=h==='wing'||h==='wings'?wing(a,b):grove&&front?tail(true,id==='maple'?wine:rust,b):''
 const head=skull(id,front)
 const back=grove&&!front?tail(false,id==='maple'?wine:rust,b):''
 const mantle=id==='mechanarch'?path(cream,'M22 33Q37 19 47 26Q70 16 82 41L66 37 59 42 47 38 34 43 24 39 14 50Z'):''
 const plume=front||!['beak','goggles'].includes(h)?headdress(h,a,b):''
 // From behind, a hand hidden under the cloak also hides its action cue.
 // Let the wrist emerge just beyond the left seam, with the tail behind it.
 const gear=front?right:group('translate(91 -4) scale(-1 1)',
  path(ink,'M62 51Q74 43 82 51L83 58Q80 65 64 64Z')+right)
 const motion=snow&&h==='wing'?'translate(0 -4)':''
 const drawing=base+robe(a,b,front,wide)+back+(!front?gear:'')+mantle+helm(head+plume)+(front?gear:'')
 return motion?group(motion,drawing):drawing
}
// Beacon Sound. All lighting here belongs to the scene. The beam, stars and
// aurora have independent periods and never appear above the interaction layer.
function beacon(){
 const stars=repeat(39,i=>`<circle cx="${(i*29.3)%98}" cy="${i*11.7%13}" r="${(i%4)*.048+.065}" fill="#fff6d7" class="${i%5===0?'ff-firefly':''}" style="--wind:${8+i%7}s;--delay:${-i*.82}s"/>`)
 const waves=repeat(43,i=>group(`translate(${(i*41.91)%99} ${18+i*29.31%105}) scale(${.53+i%5*.18})`,
  path('#cee5cd','M0 0Q4 1 11 .35Q4 1.32 0 0','opacity=".36"')))
 const shore=repeat(2,i=>group(i?'translate(100 0) scale(-1 1)':'',path('#16303e','M0 105Q6 123 25 132L39 141 60 146H0Z')+
  path('#405266','M0 110L14 123 8 125 28 131 19 132 38 139 21 137 0 126Z')+
  path('#132d37','M0 94Q2 106 7 112Q8 104 13 99Q8 112 11 119Q11 115 19 113Q11 122 17 132L0 129Z')+
  repeat(6,j=>group(`translate(${j*2.72} ${102+Math.sin(j*7)*7+j*3}) rotate(${j*8-16})`,path('#b6603b','M0 0Q-1 6 3 8Q5 4 0 0M7 8Q3 7 2 13Q6 12 7 8')+path('#ebc17e','M0 0Q-2 5 3 8Z')))))
 return `<defs>
 <linearGradient id="ff-sky" x2="0" y2="1"><stop stop-color="#173046"/><stop offset=".66" stop-color="#50647a"/><stop offset="1" stop-color="#eab07c"/></linearGradient>
 <linearGradient id="ff-sea" x2=".05" y2="1"><stop stop-color="#7a8b97"/><stop offset=".09" stop-color="#9fb2b3"/><stop offset=".8" stop-color="#739a9d"/><stop offset="1" stop-color="#385361"/></linearGradient>
 <linearGradient id="ff-curtain" x2="0" y2="1"><stop stop-color="#57b7bb" stop-opacity="0"/><stop offset=".66" stop-color="#70c4c1" stop-opacity=".42"/><stop offset="1" stop-color="#96eac3" stop-opacity=".8"/></linearGradient>
 <linearGradient id="ff-shaft"><stop stop-color="#fffad3" stop-opacity=".93"/><stop offset="1" stop-color="#fff9da" stop-opacity="0"/></linearGradient>
 </defs>
 <rect width="100" height="21" fill="url(#ff-sky)"/>
 <g class="ff-aurora"><path d="M-20 -3H130V7Q110 3 79 8T41 7Q68 13 -20 6Z" fill="url(#ff-curtain)"/>
 <path d="M-20 -4H130V2Q108 1 82 5T36 4Q21 11 -20 5Z" fill="url(#ff-curtain)" opacity=".43"/></g>
 ${stars}
 <circle cx="38" cy="11.5" r="5.3" fill="#fff4cf"/>
 <path fill="#6f6c7c" d="M0 11L26 15 33 12 41 14 49 11 54 16 71 12 75 13 81 10 100 12V22H0Z"/>
 <path fill="#415568" d="M0 13L27 18 39 15 50 20H0M67 20L83 15 91 16 100 11V21Z"/>
 <rect width="100" height="133" y="18" fill="url(#ff-sea)"/>
 <image href="ferry/land0.png" width="100" y="18" height="132" preserveAspectRatio="none" opacity=".16" style="mix-blend-mode:luminosity" clip-path="inset(32% 0 0)"/>
 ${waves}
 <path fill="#203442" d="M37 21L43 19 46 16 52 16 55 13 61 16 64 15 70 19 76 21 57 22Z"/>
 <path fill="#644040" d="M48 16L50 13 53 14 53 16Z"/>
 <rect x="49" y="15" width=".8" height="1" fill="#ffe494"/>
 <path fill="#ead9b6" d="M53 10H57L59 18 52 17Z"/>
 <path fill="#b4563b" d="M52.7 12L57.3 11 57.7 13 52.5 14Z"/>
 <path fill="#364354" d="M55 10H57L59 18 56 16Z"/>
 <path fill="#19323e" d="M51.7 10V9.5H52.8V7.4L52 7 54.9 4 58 7 57 7.4V9.5H58V10.4L54 10.7Z"/>
 <rect x="53.5" y="7.5" width="3" height="2" fill="#ffd87e"/>
 <path class="ff-beam" fill="url(#ff-shaft)" d="M55 8L90 4 98 17 55 9Z"/>
 <circle class="ff-light" cx="55" cy="8.5" r="4.8" fill="url(#ff-glow)"/>
 <path d="M25 22Q41 21 45 22L35 22.7M50 24L59 23 56 24 63 25 46 25.4 55 24.8M51 27L60 26.5 57 27.2 61 27.6 48 28Z" fill="#ffebac" opacity=".76"/>
 <path stroke="#21323c" d="M29 9Q31 9 32 10Q33.5 8 35 8M33 11Q34 11 35 12Q36 11 37 11" stroke-width=".4" fill="none"/>
 ${shore}`
}
// Plain silhouettes for the fort structures. They stand in until the painted
// piece has loaded, and need no external media.
const metal='#82c5b1',petal='#ec839c',wood='#db8751',iceBlue='#a2e3f3',lamp='#ffcf69'
const shapes={
 signal_press:path(metal,'M19 73V13H81V73H68V28H32V73Z')+path(sand,'M43 23H57V36H65V48H35V36H43Z')+
  path(paper,'M11 53H74L90 74H27Z')+path(ink,'M31 58H63L67 62H35ZM39 65H70L73 69H42Z'),
 weld_station:path(metal,'M16 73V48L39 30 51 44 63 35 85 47V73Z')+
  path(lamp,'M23 68L50 37Q45 13 69 10L61 24 69 30 84 18Q88 43 61 47L39 73Z')+disc(ink,36,62,4),
 fang_bloom:path(petal,'M46 75Q8 70 9 16L46 42 75 8Q100 65 46 75Z')+
  path(ink,'M19 34L46 50 71 26Q62 81 19 34Z')+path(paper,'M20 33L35 41 27 53ZM57 39L73 24 70 49Z'),
 tendril_pit:path(petal,'M15 65Q46 54 29 35T41 7Q5 9 15 37T15 65M54 66Q78 50 65 39T85 17Q66 26 80 41T71 66Z')+
  path('#85577b','M6 55Q50 75 94 55L77 76H23Z')+disc(lamp,49,50,9),
 shell_nursery:path(petal,'M44 75Q5 75 7 30L23 39Q15 6 48 33Q82 4 78 39L93 29Q95 75 58 75Z')+
  path(paper,'M50 69Q21 50 50 21Q79 50 50 69Z')+disc(lamp,50,48,8),
 brood_lantern:path(petal,'M21 73Q-2 11 47 9Q82 7 82 31L70 36Q67 14 46 21Q16 28 40 73Z')+
  path(lamp,'M71 24Q110 55 71 68Q33 55 71 24Z')+path(paper,'M70 37L77 51 69 58 64 51Z'),
 nut_granary:path(wood,'M21 75L13 32H87L79 75Z')+path(sand,'M7 34L50 9 93 34Z')+
  path(lamp,'M34 49Q32 66 50 71Q68 66 66 49Z')+path('#854930','M31 52Q50 28 69 52Z'),
 quill_ballista:path(wood,'M18 75L45 36 56 39 83 75H65L51 54 36 75Z')+
  path(paper,'M12 45Q43 12 90 38Q46 28 12 45Z')+path(lamp,'M47 61V28L34 30 50 5 67 30 55 28V61Z'),
 briar_fence:path(wood,'M16 78V33L27 15 37 33V78M63 78V33L73 15 84 33V78')+
  path(metal,'M6 52L21 54 39 44 39 22 53 39 75 41 95 27 89 53 63 60 47 74 47 56 18 67Z'),
 field_kitchen:path(paper,'M36 39Q12 33 28 8Q26 23 48 28L54 5Q74 22 58 39Z')+
  path(wood,'M15 39H85Q86 75 50 76Q14 76 15 39Z')+path(sand,'M7 34H93V45H7Z')+
  path(lamp,'M44 46H56V52H63V63H56V70H44V63H37V52H44Z'),
 rime_spire:path(iceBlue,'M27 76L14 34 37 49 50 5 65 50 87 34 74 76Z')+
  path(paper,'M50 5L61 44 50 69 39 44Z'),
 shard_mortar:path(iceBlue,'M23 63L41 20 81 36 65 76H27Z')+path(paper,'M39 12L91 31 85 47 33 28Z')+
  disc('#5187bd',33,61,18)+disc(paper,33,61,8),
 hearth_lodge:path(iceBlue,'M17 75V39L49 15 83 39V75Z')+path(paper,'M6 46L49 7 94 46 78 48 49 24 19 48Z')+
  path(lamp,'M49 74Q26 71 39 46L46 54 53 35Q77 64 49 74Z'),
 snow_bastion:path(iceBlue,'M14 75L20 40 10 36V14H27V24H40V12H60V24H73V14H90V36L80 40 86 75Z')+
  path(paper,'M30 40L50 34 70 40Q70 63 50 73Q30 63 30 40Z')+path('#5187bd','M50 40V65L62 46Z'),
 weather_station:path(iceBlue,'M20 74L39 49H61L80 74ZM44 50V8H54V50Z')+
  path(paper,'M11 12L34 20H66V8L91 25 66 42V30H34L11 39 20 25Z')+disc(lamp,49,25,8),
 ice_cairn:path(iceBlue,'M11 74L16 55 45 47 80 54 89 73Z')+path(paper,'M22 52L28 35 66 29 79 50Z')+
  path(iceBlue,'M34 31L50 6 68 33Z')+path('#5187bd','M26 63L50 57 69 68Z'),
 hail_bell:path(iceBlue,'M46 16V6H55V16Q76 17 78 49L89 61H11L22 49Q24 17 46 16Z')+
  disc(lamp,50,63,10)+path(paper,'M50 21L56 34 68 39 56 44 50 56 44 44 32 39 44 34Z')
}
function plainBuilding(id,team,size,board){
 if(!Object.hasOwn(shapes,id))return ''
 const band=team==='S'?'#176358':'#973c2b'
 return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 100 100" aria-hidden="true" data-structure="${id}"> <g stroke="${ink}" stroke-width="3.5" stroke-linejoin="round">${shapes[id]}${path(band,board?'M3 71H97L92 92H8Z':'M7 71H93L85 92H15Z')}</g></svg>`
}
// Show a builder's separate command alongside the crew's original abilities.
// The collection and the in-battle inspector both use this same rule.
export function builderNote(plan){
 if(!plan?.builderId)return ''
 const text=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 return `<section class="fc-builder-note" aria-label="Construction">
  ${buildingArt(plan.id,'S',56)}<div><strong>Build ${text(plan.name)}</strong>
  <div>${text(plan.energy)} energy · ${text(plan.maxHealth)} HP</div></div>
  <div>Once per deployment, choose a visible free hex within 2. Ready next turn. ${text(plan.text)}</div>
 </section>`
}
// The painted piece where it is at hand. Otherwise its drawn shape, and the
// painting takes its place as soon as it arrives.
function buildingArt(id,team='S',size=64,board=false){
 const still=!board&&buildingStill(id,size)
 if(still)return still
 if(!board)wantStill(id)
 const trim=team==='S'?mint:rust
 const pedestal=path(ink,'M17 75L26 62 71 63 84 75 79 84 29 87 15 81Z')+
  path(trim,'M17 73L43 65 76 68 83 76 31 79Z')
 const roots=path(ink,'M10 84Q40 74 32 53L71 48Q59 76 94 85Q76 85 60 76L67 91Q51 90 49 79L31 91 36 75Q22 86 10 84Z')
 const fire=disc('#fdca62',50,38,13)+disc(paper,53,34,6)
 let mark
 switch(id){
 case 'relay_pylon':mark=pedestal+path(cream,'M40 28L61 26 69 72 30 74Z')+path(trim,'M44 37L56 38 52 73 44 73Z')+
  path(ink,'M24 30Q48 35 76 28L70 40 27 42Z')+disc(brass,50,22,12)+disc(paper,53,18,4)+curve(trim,4,'M24 15Q18 21 22 26M76 15Q82 21 78 26');break
 case 'charge_generator':mark=pedestal+path(cream,'M14 37Q42 24 84 32L86 61 14 69Z')+path(trim,'M19 69L26 21 73 23 81 72Z')+
  path(ink,'M30 16L70 15 73 28 28 28Z')+disc(ink,50,50,19)+path(brass,'M58 32L37 51H48L41 67 64 45 53 46Z');break
 case 'arc_turret':mark=pedestal+path(cream,'M31 40L70 38 77 69 21 72Z')+path(trim,'M15 26L80 18 87 48 20 54Z')+
  path(ink,'M24 31L75 28 80 40 24 45Z')+repeat(3,j=>curve(brass,5,`M${34+j*15} 30l2 13`))+disc(brass,10,22,7)+disc(brass,87,17,7);break
 case 'phase_gate':mark=pedestal+path(trim,'M16 69Q10 9 49 9Q89 9 84 69Z')+path(ink,'M28 68Q22 21 49 21Q79 21 73 69Z')+
  path(cream,'M32 48Q49 13 69 47L49 37ZM39 62L51 45 63 59 50 55Z')+disc(brass,49,15,5);break
 case 'siege_cannon':mark=pedestal+path(trim,'M21 61Q52 18 81 62L75 72 18 76Z')+
  group('translate(-36 -29) scale(1.17)',implement('cannon',trim,cream))+disc(ink,25,72,13)+disc(sand,25,72,6)+disc(ink,76,70,12)+disc(sand,76,70,6);break
 case 'spore_organ':mark=roots+path(plum,'M42 69Q12 45 44 11L55 11Q87 47 57 70Z')+
  path(trim,'M41 61Q9 65 5 27Q36 25 41 61M59 61Q98 47 90 24Q67 30 59 61')+fire+disc(paper,16,38,5)+disc(paper,81,35,5);break
 case 'mycel_root':mark=roots+path(cream,'M36 45L64 38 60 74 41 77Z')+path(trim,'M11 57Q16 17 54 14Q85 15 88 51Q72 34 44 49Q23 42 11 57Z')+
  disc(sand,46,26,7)+disc(cream,69,31,4)+disc(paper,25,36,4);break
 case 'living_husk':mark=roots+path(plum,'M49 70Q7 59 20 20L43 36 51 9 62 34 79 17Q94 47 49 70Z')+path(trim,'M24 30L45 67 26 56ZM74 40L69 59 51 70Z')+path(cream,'M42 43L51 23 60 43 49 61Z');break
 case 'tunnel_entrance':mark=path(sand,'M6 82Q8 33 54 34Q90 39 91 79Z')+path(wine,'M23 79Q24 45 53 45Q82 44 78 79Z')+path(ink,'M34 79Q34 58 51 58Q68 58 68 79Z')+
  curve(ink,4,'M24 22L28 49')+path(trim,'M13 16L53 14 64 20 55 32 13 33Z')+path(paper,'M22 23H43L38 18 50 23 39 29 42 26H22Z');break
 case 'acorn_cache':mark=group('translate(-25 -30)',implement('nut'))+group('translate(-11 -20)',implement('nut'))+group('translate(-43 -18)',implement('nut'))+
  path(wine,'M12 54L86 55 81 82 19 84Z')+path(sand,'M11 51H87V64L15 65Z')+path(trim,'M36 59H56L52 80H40Z')+disc(paper,46,69,4);break
 case 'decoy_drey':mark=path(sand,'M18 82L23 30 49 15 79 33 84 82Z')+path(wine,'M8 42L47 9 91 37 83 48 49 24 14 51Z')+path(ink,'M29 82V58L22 41 46 53 70 43 68 82Z')+
  disc(paper,42,63,3)+disc(paper,59,63,3)+path(trim,'M13 79H86V86H13Z');break
 default:return plainBuilding(id,team,size,board)
 }
 return `<svg width="${Number(size)}" height="${Number(size)}" viewBox="0 0 100 100" aria-hidden="true" data-structure="${id}">${mark}</svg>`
}

function building(g,{b,active,on,rival,badgeIcon}){
 if(!enabled())return false
 const art=boardBuilding(b.characterId,rival?'N':'S',75)
 if(!art)return false
 g.dataset.buildingArt=b.characterId
 const paintKey=JSON.stringify([b.characterId,b.health,active,on,rival])
 if(g.dataset.fieldBuilding===paintKey)return true
 g.dataset.fieldBuilding=paintKey
 g.innerHTML=`<path class="building-hit" d="${hex(44)}" fill="transparent" pointer-events="fill"/>
 <g class="ff-token" pointer-events="none" aria-hidden="true" transform="scale(1 ${unitScale})">
  <ellipse cy="9" rx="34" ry="11" fill="url(#ff-ground)"/>
  <g class="building-art" transform="translate(-37.5 -54)" opacity="${active?1:.67}">${art}</g>
 </g>`
 const progress=active?on&&stamp('status',24,-32,27,27,badgeIcon(0,0,'charge')):
  // Above the roof: its foot is nine below the middle of the hex, with an extra gap for the nine-unit half-height of the tag.
  stamp('status',0,-4-(buildingRise(b.characterId)||45),70,18,'<rect x="-35" y="-9" width="70" height="18" rx="4" fill="#173641"/><text y="4" text-anchor="middle" fill="#ffe39e" font-size="11" font-weight="700">BUILDING<title>CONSTRUCTING</title></text>')
 if(!active)progress.construction=true
 printStamps(g,[health(b,rival),progress])
 return true
}
// ---- What the aimed order would do -----------------------------------------
// One plate for the one unit or building being aimed at. The figures come from
// the same engine call that resolves the tap. Everybody keeps their real marks.
const sizeOf=u=>({hp:u?.health||0,shield:u?.shield||0,chill:u?.chill||0,spores:u?.spores||0,power:u?.power||0})
// Mirrors the choice pickHex makes when several orders share a hex.
export const firstOrder=list=>[...list].sort((a,b)=>(a.path?.length||0)-(b.path?.length||0)||(b.targetIds?.length||0)-(a.targetIds?.length||0))[0]
// An order that still needs a second choice has no single answer, so no plate.
export function outcome({E,state,orders,target,skip}){
 if(!target?.position||!orders?.length||orders.some(o=>o.hexes||o.type==='deploy'||skip?.(o)))return null
 let next
 try{next=E.apply(state,firstOrder(orders),{record:false})}catch{return null}
 const v=E.entity(next,target.id),gone=!v?.position,crew=!target.isBuilding
 const from=sizeOf(target),to=sizeOf(gone?null:v)
 const row={from,to,ko:gone,building:!crew,
  freeze:!gone&&crew&&E.frozen(next,v)&&!E.frozen(state,target),
  thaw:!gone&&crew&&E.frozen(state,target)&&!E.frozen(next,v),
  moved:!gone&&!E.eq(target.position,v.position)}
 return row.ko||row.freeze||row.thaw||row.moved||Object.keys(from).some(k=>from[k]!==to[k])?row:null
}
// Drawn around 0,0. `rise` is how far the small extra marks stand above the plate.
// `words` says what is drawn, in the same order, and nothing that is not.
export function forecastInk(row,rival,badge){
 const {from:a,to:b}=row,hurt=b.hp<a.hp||b.shield<a.shield
 const fill=row.ko?'#7d1f18':hurt?'#a8351f':'#1d6162'
 const say=(x,y,t,size,tone='#fff7e6')=>`<text class="ff-number" x="${x}" y="${y}" text-anchor="middle" style="font-size:${size}px!important;fill:${tone}!important">${t}</text>`
 const arrow='<path d="M-4-5L3.5 0-4 5Z" fill="#ffe6b4"/>'
 const plate=w=>{
  const x=w/2,edge='stroke="#ffcf79" stroke-width="2.2" stroke-linejoin="round"'
  return rival?`<path d="M${7-x}-15H${x-7}L${x} 0L${x-7} 15H${7-x}L${-x} 0Z" fill="${fill}" ${edge}/>`:
   `<rect x="${-x}" y="-15" width="${w}" height="30" rx="15" fill="${fill}" ${edge}/>`
 }
 const crest=(n,x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10-9Q0-13 10-9Q10 6 0 12Q-10 6-10-9Z" fill="#235675" stroke="#cdf1f6" stroke-width="1.6"/>${say(0,5,n,15)}</g>`
 const signed=n=>(n>0?'+':'−')+Math.abs(n)
 if(row.ko){
  const end=row.building?0:'KO'
  return {w:76,rise:0,fill,words:`health ${a.hp} to ${row.building?0:'knocked out'}`,art:plate(76)+say(-21,6.4,a.hp,18,'#f3d9bd')+group('translate(-4 0)',arrow)+say(17,6.4,end,18,'#ffcf79')}
 }
 const extra=[]
 const mark=(words,ink)=>extra.push(Object.assign(ink,{words}))
 if(row.freeze)mark('freezes',(x,y)=>group(`translate(${x} ${y}) scale(.76)`,snowflake))
 else if(b.chill!==a.chill)mark('chill '+signed(b.chill-a.chill),(x,y)=>badge(x,y,'chill',signed(b.chill-a.chill)))
 if(b.spores!==a.spores)mark('spores '+signed(b.spores-a.spores),(x,y)=>badge(x,y,'spore',signed(b.spores-a.spores)))
 if(b.power!==a.power)mark('power '+signed(b.power-a.power),(x,y)=>badge(x,y,'power',signed(b.power-a.power)))
 if(row.thaw)mark('thaws',(x,y)=>badge(x,y,'warm'))
 let w=68,art,words=[]
 if(b.hp!==a.hp){
  const wide=a.hp>9||b.hp>9
  w=wide?78:68
  art=plate(w)+say(wide?-21:-17,6,a.hp,17,'#f3d9bd')+arrow+say(wide?20:17,7.4,b.hp,22)
  words=[`health ${a.hp} to ${b.hp}`]
  if(b.shield!==a.shield)extra.unshift(Object.assign((x,y)=>crest(b.shield,x,y,.92),{words:'shield becomes '+b.shield}))
 }else if(b.shield!==a.shield){art=plate(w)+crest(a.shield,-17,-1,.84)+arrow+crest(b.shield,18,-1,1);words=[`shield ${a.shield} to ${b.shield}`]}
 else if(extra.length){w=46;const first=extra.shift();art=plate(w)+first(0,0);words=[first.words]}
 // It only changes place.
 else{w=50;art=plate(w)+'<path d="M-14 0H8M2-6L10 0 2 6" fill="none" stroke="#ffe6b4" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>';words=['changes position']}
 const marks=extra.slice(0,2)
 return {w,rise:marks.length?18:0,fill,words:[...words,...marks.map(ink=>ink.words)].join(', '),art:art+marks.map((ink,i)=>ink(w/2-12-i*26,-21)).join('')}
}
const covers=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const faceOf=(f,sy)=>f.building?null:[f.x-20*f.big,f.y-60*sy*f.big,f.x+20*f.big,f.y-24*sy*f.big]
const bodyOf=(f,sy)=>f.building?[f.x-34,f.y-52*sy,f.x+34,f.y+18*sy]:[f.x-27*f.big,f.y-60*sy*f.big,f.x+27*f.big,f.y+14*sy]
// Near the target, off every face and off every mark. `faces` reports how much
// of a face is still covered: zero whenever the board leaves any clear spot.
// In a crush a smaller plate close by beats a full-size one far away.
export function placeForecast(scene){
 let best=null
 for(const size of [1,.9,.8].map(n=>n*(scene.size||1))){
  const spot=spotFor({...scene,size})
  if(spot&&!spot.faces&&Math.hypot(spot.dx,spot.dy)<=112)return spot
  if(spot&&(!best||spot.faces<best.faces))best=spot
 }
 return best
}
function spotFor({target,actor,figures,marks=[],w,rise=0,size=1,sy=1,bounds,avoid=[]}){
 let best=null
 const heads=figures.map(f=>[f,faceOf(f,sy)]).filter(([,b])=>b),bodies=figures.map(f=>[f,bodyOf(f,sy)])
 const rx=w*size/2+2,up=(17+rise)*size*sy,down=17*size*sy
 for(const dy of [-84,-96,-70,-46,-20,14,36,50,-104,-118,-132,-146,-160,64,78])for(const dx of [0,-16,16,-30,30,-48,48,-64,64,-80,80,-96,96,-112,112,-130,130,-150,150]){
  const x=target.x+dx,y=target.y+dy*sy,box=[x-rx,y-up,x+rx,y+down]
  if(box[0]<bounds[0]||box[1]<bounds[1]||box[2]>bounds[2]||box[3]>bounds[3])continue
  let faces=0,cost=Math.hypot(dx,dy)*.6+(dy>0?45:dy>-60?25:0)
  for(const [f,b] of heads){const n=covers(box,b);faces+=n;cost+=n*(f===target||f===actor?1000:300)}
  for(const [f,b] of bodies)cost+=covers(box,b)*(f===target?2:f===actor?40:1.2)
  for(const m of marks)cost+=covers(box,[m.cx-m.rx,m.cy-m.ry,m.cx+m.rx,m.cy+m.ry])*(m.id===target.id?60:20)
  for(const a of avoid)cost+=covers(box,a)*400
  if(!best||cost<best.cost)best={x,y,dx,dy,cost,faces,box,size}
 }
 return best
}
let reading=null
// Pass nothing to clear it.
export function forecast(next=null){
 if(!next&&!reading)return
 reading=next;paintForecast()
}
// The plate is a picture. This line says the same thing, and empties with it.
function sayForecast(text){
 const line=document.getElementById('ff-forecast-text')
 if(line&&line.textContent!==text)line.textContent=text
}
function paintForecast(){
 const layer=document.getElementById('ff-readings'),board=getBoard()
 let g=document.getElementById('ff-forecast')
 const all=reading&&layer?.figures||[],target=all.find(f=>f.id===reading?.id)
 if(!target){g?.remove();sayForecast('');return}
 const v=board.viewBox.baseVal,sy=layer.scale,size=layer.hpScale,bounds=[v.x+4,v.y+4,v.x+v.width-4,v.y+v.height-4]
 // Enlarged, only part of the board is on screen. Keep the plate in that part.
 const view=document.body.classList.contains('board-focus')&&board.closest('.board-wrap')?.getBoundingClientRect(),m=board.getScreenCTM()
 if(view&&m?.a&&m.d){
  bounds[0]=Math.max(bounds[0],(view.left-m.e)/m.a+4);bounds[1]=Math.max(bounds[1],(view.top-m.f)/m.d+4)
  bounds[2]=Math.min(bounds[2],(view.right-m.e)/m.a-4);bounds[3]=Math.min(bounds[3],(view.bottom-m.f)/m.d-4)
 }
 // A dragged card floats above the finger, 64 by 94 CSS pixels.
 const px=reading.dragged?frameWidth(board)/(board.getBoundingClientRect().width||width):0
 const avoid=px?[[target.x-50*px,target.y-122*px,target.x+50*px,target.y]]:[]
 // An open guide tip lies over the lower board.
 const tip=document.getElementById('ferry-guide')?.getBoundingClientRect()
 if(tip?.width&&m?.a&&m.d)avoid.push([(tip.left-m.e)/m.a,(tip.top-m.f)/m.d,(tip.right-m.e)/m.a,(tip.bottom-m.f)/m.d])
 const {w,rise,fill,art,words}=forecastInk(reading.row,reading.rival,reading.badge)
 const spot=placeForecast({target,actor:all.find(f=>f.id===reading.actor),figures:all,marks:layer.placed,w,rise,size,sy,bounds,avoid})
 if(!spot){g?.remove();sayForecast('');return}
 // A small notch points back at the one it describes.
 const angle=Math.atan2(target.y-26*sy-spot.y,target.x-spot.x),below=Math.sin(angle)>=0,s=below?1:-1
 const nx=Math.max(12-w/2,Math.min(w/2-(rise&&!below?36:12),Math.cos(angle)*w/2))
 if(!g){g=svgGroup();g.id='ff-forecast';g.setAttribute('aria-hidden','true')}
 g.dataset.target=reading.id
 g.setAttribute('transform',`translate(${spot.x.toFixed(2)} ${spot.y.toFixed(2)}) scale(${spot.size} ${spot.size*sy})`)
 g.innerHTML=`<path d="M${nx-7} ${13*s}L${nx} ${21*s}L${nx+7} ${13*s}Z" fill="${fill}" stroke="#ffcf79" stroke-width="1.6" stroke-linejoin="round"/>${art}`
 if(layer.lastElementChild!==g)layer.append(g)
 sayForecast(`Forecast, ${reading.who}: ${words}.`)
}
// The cut pieces of one drawing, for the jointed crew in crew/cast.js.
export const palette={ink,paper,sand,rust,mint,brass,cream,moss,ocean,frost,wine,night,blue,plum}
export const press={path,disc,group,curve}
export const anatomy={profiles,robeParts,brush,strands,bloomParts,pinion,skull,headdress,implement,matriarchParts,mechanarchParts,briarParts,wintermereParts}
export const measure={width,unitScale,leaders,frontSlots,backSlots}
export {enabled,arrange,draw,building,buildingArt,boardBuilding,highlight,unit,figure,walk,perform,attack,flinch,dragColors,crewPortrait}
