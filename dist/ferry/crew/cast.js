import {familyRig} from './families.js'
import {special} from './mantle/special.js'
import {layers,newcomers} from './mantle/index.js'
// The crew as jointed puppets. Every shape comes from the drawings in
// field.js; only limbs that are printed as one silhouette there (two legs, two
// sleeves) are cut apart here so they can walk, reach and strike.
// Coordinates are the drawing's own 100-unit square until rig() converts them.
import {anatomy,press,palette} from '../field.js'
import {prepare,clamp} from './puppet.js'
const {profiles,robeParts,brush,strands,bloomParts,pinion,skull,headdress,implement,matriarchParts,mechanarchParts,briarParts,wintermereParts}=anatomy
const {path:p,disc,group,curve:line}=press,{ink,cream,paper,wine,rust,brass}=palette
export const UNIT=3.24
const mirror=art=>group('translate(100 0) scale(-1 1)',art)
const shade=(hex,k=.8)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const cloth=(name,pts,o={})=>({name,pts,stiff:60,damp:7,give:1,ripple:0,wind:1,...o})
const leg=(name,hip,knee,foot,zone)=>({name,pts:[hip,knee,foot],ik:1,zone})
const side=(x,dir,soft=7)=>v=>clamp((v-x)*dir/soft/UNIT+.5)

// ---- Limbs -------------------------------------------------------------
const shin=(x,tone,far)=>group(`translate(${x} ${far?-3:0})`,p(far?'#102c35':ink,'M42 60H57Q58 74 55 84Q59 90 57 96Q51 100 45 97Q42 91 44 85Q41 74 42 60Z')+p(far?shade(tone,.76):tone,'M45 68Q53 64 55 71Q55 80 52 86Q48 82 45 86Q43 76 45 68Z'))
const trunk='M30 40Q50 34 70 40Q73 60 65 78Q50 86 36 78Q28 62 30 40Z'
const torso={
 forge:(a,b,front)=>p(ink,trunk)+(front?p(cream,'M40 47L60 47 62 62 50 72 38 62Z')+p(a,'M44 51L56 51 57 60 50 66 43 60Z')+disc(brass,50,57,2.6):'')+p(b,'M36 71Q50 78 65 71L64 76Q50 83 37 76Z'),
 grove:(a,b,front)=>p(ink,trunk)+(front?p(cream,'M44 50L56 50 58 62 50 70 42 62Z')+p(b,'M35 69Q50 77 66 69L65 74Q50 82 36 74Z'):''),
 snow:(a,b,front)=>p(ink,trunk)+(front?p(a,'M39 46L61 46 57 70 50 78 43 70Z')+p(paper,'M47 48H53L52 73 50 76 48 73Z'):'')+p(b,'M34 74L39 70 44 75 50 71 56 75 61 70 66 74 63 80 36 80Z')
}
// The near sleeve ends at the grip (76,56); the far one hangs free.
const sleeve=cuff=>p(ink,'M59 34Q68 30 74 37Q81 45 83 53Q84 62 77 64Q69 64 68 57Q62 52 58 46Z')+p(cuff,'M68 50L80 45 82.5 51 69 56.5Z')
const bowSleeve=cuff=>p(ink,'M59 35Q68 31 74 37Q80 42 86 48Q90 54 85 58Q78 60 74 55Q66 53 60 47Z')+p(cuff,'M72 42L79 46 74 55 68 51Z')
const hand=cuff=>p(ink,'M41 34Q31 32 25 40Q18 49 17 58Q14 66 21 69Q29 69 29 60Q33 51 42 47Z')+p(cuff,'M17 53L29 57 28 62 16 59Z')
const grip=p(ink,'M70 53Q76 49 82 53.5L82.5 59.5Q77 64 71 60.5Z')+p('#2b525c','M72 54.5Q77 52 81 55L80.5 57Q76 55 72 57Z')
const bowArt=line(brass,5,'M66 18Q104 52 72 86')+line(cream,1.6,'M69 21Q100 52 75 83')+line(ink,6,'M83 45Q86 52 84 59')+line(wine,3,'M66 18L64 14M72 86L71 90')
const arrowArt=line(ink,3,'M56 52H92')+p(paper,'M99 52L89 46.4 90.5 52 89 57.6Z')+p(rust,'M54 52L49 47.5H57L61 52 57 56.5H49Z')

// Held by the shaft, or worn. The tip is what strikes, glows or fires.
const shafts=new Set(['star','sun','lamp','snow','signal','hook','pick','sling','hammer','spear','sword','wrench','sprig'])
export const tips={tower:[90,60],aegis:[92,60],buckler:[94,62],cannon:[76,44],lens:[74,57],star:[74,30],sun:[74,23],lamp:[74,34],snow:[74,30],signal:[74,25],bomb:[77,66],bolt:[91,25],hook:[86,14],pick:[96,34],sling:[74,30],hammer:[88,30],spear:[73,5],sword:[74,10],knife:[86,38],wrench:[74,18],fist:[92,54],claw:[86,80],sprig:[76,20],nut:[76,60],fang:[86,62],thorn:[90,24],orb:[77,42],spores:[74,54],tendril:[84,40]}
// Hats that whip about when a head turns.
const springs={feather:[[52,21],[40,11],[23,6]],plume:[[50,18],[38,9],[12,11]],leaf:[[50,24],[50,15],[50,4]],ears:[[50,26],[50,18],[50,8]],flare:[[52,21],[52,13],[53,2]],spire:[[51,16],[58,6]]}

function robed(id,front){
 const [guild,a,b,tool,hat]=profiles[id],forge=guild==='forge',grove=guild==='grove',bow=tool==='bow',winged=hat==='wing'||hat==='wings'
 const heavy=['ram','tower','aegis','hammer'].includes(tool),tone=grove?rust:a,cuff=b,parts=robeParts(a,b,front,heavy),fur=id==='maple'?wine:rust
 const wings=winged?[
  {name:'wingL',bone:'wingL',art:pinion(a,b),chains:[cloth('wingL',[[44,46],[28,44],[11,28]],{stiff:120,damp:9,give:.8,ripple:1})]},
  {name:'wingR',bone:'wingR',art:mirror(pinion(a,b)),chains:[cloth('wingR',[[56,46],[72,44],[89,28]],{stiff:120,damp:9,give:.8,ripple:1})]}]:[]
 // From the front the tail rises behind the head, so it swings as one curl: let it unroll and
 // every stop or landing stands it straight up like a hat.
 const brushTail=grove?[{name:'tail',bone:'tail',art:brush(front,shade(fur,.88),b),chains:[cloth('tail',front?[[48,57],[28,44],[26,26],[46,18],[70,20],[84,16]]:[[42,60],[64,48],[80,58],[76,74],[62,84],[66,96]],id==='flint'?{stiff:66,damp:5.5,give:.95,ripple:3}:front?{stiff:70,damp:12,give:.4,ripple:3,bend:.22}:{stiff:70,damp:9.5,give:.72,ripple:3,floor:95})]}]:[]
 const legs=[{name:'legF',bone:'root',art:shin(7,tone,1),chains:[leg('legF',[57,66],[58,80],[57,93])]},{name:'legN',bone:'root',art:shin(-5,tone),chains:[leg('legN',[45,66],[44,82],[45,97])]}]
 const body={name:'body',bone:'torso',art:torso[guild](a,b,front)}
 const cape={name:'cape',bone:'torso',art:parts.cape,chains:[cloth('cape',[[50,40],[50,60],[50,86]],{stiff:58,damp:7,give:.85,ripple:3})]}
 const collar={name:'collar',bone:'torso',art:parts.collar}
 const head={name:'head',bone:'head',art:skull(id,front),bulge:[51,29,20,19]}
 const hatArt=front||!['beak','goggles'].includes(hat)?headdress(hat,a,b):''
 const top=hatArt?[{name:'hat',bone:'head',art:hatArt,chains:springs[hat]?[cloth('hat',springs[hat],{stiff:hat==='spire'?210:130,damp:5,give:.8,ripple:1,wind:.4})]:[]}]:[]
 const arm={name:'arm',bone:'arm',art:bow?bowSleeve(cuff):sleeve(cuff)},off={name:'off',bone:'off',art:hand(cuff)}
 const gear=bow?[{name:'bow',bone:'bow',slot:'bow',art:bowArt},{name:'arrow',bone:'arrow',slot:'arrow',art:arrowArt}]:[{name:'gear',bone:'gear',art:implement(tool,a,b)},...shafts.has(tool)?[{name:'grip',bone:'grip',art:grip}]:[]]
 const layers=bow?(front?[...brushTail,...legs,body,cape,arm,collar,head,...top,...gear,off]:[...gear,off,arm,...legs,body,...top,head,cape,collar,...brushTail]):
  front?[...wings,...brushTail,...legs,body,cape,off,arm,collar,head,...top,...gear]:
  [...wings,off,...legs,body,...top.filter(()=>hat==='hood'),cape,arm,collar,...brushTail,...gear,head,...top.filter(()=>hat!=='hood')]
 const bones={torso:{at:[50,72]},head:{at:[50,38],up:'torso'},arm:bow?{at:[64,41],up:'torso',tip:[81,52]}:{at:[65,40],up:'torso',tip:[76,56]},off:{at:[36,41],up:'torso',tip:[23,62]}}
 if(bow)Object.assign(bones,{bow:{at:[81,52],up:'arm'},arrow:{at:[81,52],up:'arm'}});else Object.assign(bones,{gear:{at:[76,56],up:'arm'},grip:{at:[76,56],up:'arm'}})
 if(grove)bones.tail={at:[48,57],up:'torso'}
 if(winged)Object.assign(bones,{wingL:{at:[44,43],up:'torso'},wingR:{at:[56,43],up:'torso'}})
 return {origin:[50,97],drawn:!bow,bones,layers,marks:bow?{bowTop:[66,18],bowEnd:[72,86],nock:[54,52]}:{tip:tips[tool]||[76,30]}}
}
function blossom(id,front){
 const [,a,b,tool,crown]=profiles[id],{cap,crest,face}=bloomParts(crown,front,a,b),gear=implement(tool,a,b)
 const lively={briar:1,bud:1,petal:1,spores:1}[crown]
 const layers=[
  {name:'near',bone:'torso',art:p(ink,strands.near)+p(a,strands.lit[0]),chains:[cloth('finL',[[42,46],[28,54],[22,68],[25,82]],{stiff:30,damp:4.4,give:1.2,ripple:6})]},
  {name:'far',bone:'torso',art:p(ink,strands.far)+p(a,strands.lit[1]),chains:[cloth('finR',[[66,46],[67,58],[70,70],[75,82]],{stiff:32,damp:4.4,give:1.2,ripple:6})]},
  {name:'mid',bone:'torso',art:p(ink,strands.mid),chains:[cloth('tendrils',[[50,55],[52,68],[50,80],[40,92]],{stiff:26,damp:4.2,give:1.25,ripple:7})]},
  {name:'bowl',bone:'torso',art:p(ink,strands.bowl)},
  {name:'cap',bone:'cap',art:cap+(front?'':face),bulge:[50,36,46,26]},
  {name:'crest',bone:'crest',art:crest,chains:lively?[cloth('crest',[[51,42],[51,26],[51,8]],{stiff:150,damp:6,give:.7,ripple:1,wind:.4})]:[]},
  ...front?[{name:'face',bone:'cap',art:face}]:[],
  {name:'gear',bone:'gear',art:gear}]
 return {origin:[50,98],drawn:true,bones:{torso:{at:[50,50]},cap:{at:[50,46],up:'torso'},crest:{at:[51,42],up:'cap'},head:{at:[50,36],up:'torso'},gear:{at:[74,57],up:'torso'}},layers,marks:{gill:[50,56],tip:tips[tool]||[76,50]}}
}
const skirt=(name,pts,o)=>cloth(name,pts,{stiff:56,damp:7,give:.9,ripple:2.5,...o})
const crowned={
 mechanarch(front){if(!front)return null
  const m=mechanarchParts();return {origin:[48,97],drawn:true,marks:{tip:[84,29]},bones:{torso:{at:[48,74]},head:{at:[48,40],up:'torso'},arm:{at:[64,42],up:'torso',tip:[75,56]},off:{at:[30,46],up:'torso',tip:[16,62]},gear:{at:[75,56],up:'arm'}},layers:[
   {name:'cape',bone:'torso',art:m.cape,chains:[skirt('cape',[[48,34],[48,58],[48,86]])]},{name:'gown',bone:'torso',art:m.gown,chains:[skirt('hem',[[48,50],[48,70],[48,96]],{stiff:90,damp:9,give:.5})]},
   {name:'chest',bone:'torso',art:m.chest},{name:'off',bone:'off',art:m.off},{name:'collar',bone:'torso',art:m.collar},{name:'gear',bone:'gear',art:m.gear},{name:'head',bone:'head',art:m.head,bulge:[48,26,24,22]},{name:'badge',bone:'torso',art:m.badge}]}},
 matriarch(front){if(front)return null
  const m=matriarchParts();return {origin:[51,98],drawn:true,marks:{gill:[50,45]},bones:{torso:{at:[50,74]},head:{at:[50,34],up:'torso'}},layers:[
   {name:'train',bone:'torso',art:m.train,chains:[skirt('hem',[[51,44],[51,68],[51,97]],{stiff:70,damp:8,give:.7})]},
   {name:'skirt',bone:'torso',art:m.skirt,chains:[skirt('finL',[[46,42],[30,56],[8,68]],{zone:x=>side(44*UNIT,-1,16)(x)}),skirt('finR',[[56,42],[72,58],[92,72]],{zone:x=>side(58*UNIT,1,16)(x)})]},
   {name:'head',bone:'head',art:m.head,bulge:[50,22,20,20]},{name:'collar',bone:'torso',art:m.collar}]}},
 kingbriar(front){
  const m=briarParts(front),flip=v=>front?v:v.map(([x,y])=>[100-x,y]),feet=front?[[44,50],[43,74],[41,94],[56,50],[60,72],[61,90]]:[[41,50],[41,74],[40,94],[55,50],[56,72],[57,86]],mid=(front?52:49)*UNIT
  const tail={name:'tail',bone:'tail',art:front?m.curl:mirror(m.curl),chains:[cloth('tail',flip([[42,73],[16,66],[14,46],[38,35],[36,16],[12,15]]),{stiff:80,damp:6,give:.8,ripple:2.5})]}
  const legs={name:'legs',bone:'torso',art:m.legs,chains:[leg('legN',...feet.slice(0,3),x=>side(mid,-1)(x)),leg('legF',...feet.slice(3),x=>side(mid,1)(x))]}
  const coat={name:'coat',bone:'torso',art:m.coat,chains:[skirt('cape',[[49,42],[49,62],[49,88]])]},gear={name:'gear',bone:'gear',art:m.gear},head={name:'head',bone:'head',art:m.head,bulge:[52,32,20,18]},collar={name:'collar',bone:'torso',art:m.collar}
  return {origin:[50,95],drawn:true,marks:front?{tip:[84,80],down:1}:{tip:[74,10]},
   bones:{torso:{at:[50,72]},head:{at:[51,46],up:'torso'},arm:{at:[62,48],up:'torso',tip:front?[75,46]:[76,56]},off:{at:[37,52],up:'torso',tip:[28,66]},gear:{at:front?[75,46]:[76,56],up:'arm'},grip:{at:[76,56],up:'arm'},tail:{at:flip([[42,68]])[0],up:'torso'}},
   layers:front?[tail,legs,coat,{name:'chest',bone:'torso',art:m.chest},{name:'off',bone:'off',art:m.off},gear,collar,head,{name:'badge',bone:'torso',art:m.badge}]:[legs,coat,{name:'arm',bone:'arm',art:sleeve(brass)},gear,{name:'grip',bone:'grip',art:grip},head,collar,tail]}},
 wintermere(front){
  const m=wintermereParts(front),gown={name:'gown',bone:'torso',art:m.gown,chains:[skirt('hem',[[50,44],[50,68],[50,97]],{stiff:70,damp:8,give:.8})]}
  return {origin:[50,97],drawn:true,marks:{gill:[50,61]},bones:{torso:{at:[50,72]},head:{at:[50,44],up:'torso'},wingL:{at:[43,43],up:'torso'},wingR:{at:[57,43],up:'torso'}},layers:[
   {name:'wingL',bone:'wingL',art:m.wing,chains:[cloth('wingL',[[42,44],[26,46],[8,66]],{stiff:100,damp:8.5,give:.8,ripple:1.5})]},{name:'wingR',bone:'wingR',art:mirror(m.wing),chains:[cloth('wingR',[[58,44],[74,46],[92,66]],{stiff:100,damp:8.5,give:.8,ripple:1.5})]},
   gown,...front?[{name:'badge',bone:'torso',art:m.badge}]:[],{name:'head',bone:'head',art:m.head,bulge:[50,34,28,24]},...front?[]:[{name:'collar',bone:'torso',art:m.collar}]]}}
}
export function plan(id,front){
 if(id==="vector"){
  const rig=plan(newcomers[id].base,front)
  rig.bones.wingL={at:[46,36],up:"cap"};rig.bones.wingR={at:[57,36],up:"cap"}
  rig.layers.unshift({name:"wingL",bone:"wingL"},{name:"wingR",bone:"wingR"})
  return rig
 }
 if(Object.hasOwn(newcomers,id))id=newcomers[id].base
 if(!Object.hasOwn(profiles,id))return null
 if(crowned[id])return crowned[id](front)
 return profiles[id][0]==='bloom'?blossom(id,front):robed(id,front)
}

// ---- From drawing to texture ----------------------------------------------
let ruler
function bounds(arts){
 const NS='http://www.w3.org/2000/svg'
 if(!ruler){ruler=document.createElementNS(NS,'svg');ruler.setAttribute('viewBox','0 0 100 100');ruler.setAttribute('aria-hidden','true');ruler.style.cssText='position:absolute;width:100px;height:100px;left:-9999px;top:0;visibility:hidden;pointer-events:none'}
 if(!ruler.isConnected)document.body.append(ruler)
 ruler.innerHTML=arts.map(a=>'<g>'+a+'</g>').join('')
 const out=[...ruler.children].map(g=>{const b=g.getBBox(),pad=3.4;return [b.x-pad,b.y-pad,b.width+pad*2,b.height+pad*2]})
 ruler.replaceChildren();return out
}
function grid([x,y,w,h],step){
 const nx=Math.max(1,Math.round(w/step)),ny=Math.max(1,Math.round(h/step)),V=new Float32Array((nx+1)*(ny+1)*2),T=[];let n=0
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){V[n++]=(x+w*i/nx)*UNIT;V[n++]=(y+h*j/ny)*UNIT}
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;T.push(...(i+j)%2?[a,b,c,b,d,c]:[a,b,d,a,d,c])}
 return [V,T]
}
// Both views of one character, packed on a sheet of their own.
export function dressed(id,front,red=false){
 const family=familyRig(id,front,red,{cloth,leg,side,unit:UNIT})
 if(family)return family
 const rig=plan(id,front)||special(id,front)
 const parts=layers(id,front,red)
 const tip={tick:[96,56],puffball:[81,74],barnacle:[77,39],pitcher:[77,70],cuckoo:[80,65],vector:[98,92],lichen:[80,33],cordyx:[88,46],gulper:[81,46],nightcap:[90,30],cleaver:[96,17],teasel:[89,-6],filbert:[80,28],juniper:[83,20],bracken:[104,36],sumac:[105,57],hickory:[106,3],yarrow:[84,16],tamarack:[104,11],outrider:[86,-12],tappet:[99,59],gantry:[76,8],fresnel:[76,30],solder:[75,4],ohm:[76,5],parallax:[76,30],longcoil:[77,-11],crossbar:[76,18],sleet:[78,21],whiteout:[81,18],permafrost:[82,21]}[id]
 if(tip&&rig)rig.marks.tip=tip
 if(!rig||!parts)throw Error('Missing Mantle rig for '+id)
 // Preserve all animation bindings but put the sword hand in front of the tail.
 // The bedroll and acorn fill the rear head slot, but travel with the pack.
 if(!front && (id==='juniper'||id==='tamarack')){
  const load=rig.layers.find(l=>l.name==='head')
  load.bone='torso';delete load.bulge
 }
 if(!front && ['kingbriar','juniper','tamarack'].includes(id))rig.layers.sort((a,b)=>parts.names.indexOf(a.name)-parts.names.indexOf(b.name))
 for(const L of rig.layers)L.art=parts.art[L.name]
 return rig
}
export function sheet(id,quality=1,red=false){
 const views={},all=[],k=UNIT*quality
 for(const view of ['front','back']){const rig=dressed(id,view==='front',red);if(rig){views[view]=rig;all.push(...rig.layers)}}
 const boxes=bounds(all.map(L=>L.art)),W=1024;let x=0,y=0,row=0;const drawn=[]
 all.forEach((L,i)=>{L.box=boxes[i]})
 for(const L of [...all].sort((a,b)=>b.box[3]-a.box[3])){
  const w=Math.ceil(L.box[2]*k)+4,h=Math.ceil(L.box[3]*k)+4
  if(x+w>W){x=0;y+=row;row=0}
  drawn.push(`<svg x="${x+2}" y="${y+2}" width="${w-4}" height="${h-4}" viewBox="${L.box[0]} ${L.box[1]} ${(w-4)/k} ${(h-4)/k}" overflow="hidden">${L.art}</svg>`)
  L.uv=[x+2-L.box[0]*k,y+2-L.box[1]*k];L.zoom=quality;x+=w;row=Math.max(row,h)
 }
 const H=Math.ceil((y+row+8)/64)*64
 for(const rig of Object.values(views)){
  const far=q=>q&&q.map(v=>v*UNIT)
  rig.origin=far(rig.origin);for(const b of Object.values(rig.bones)){b.at=far(b.at);b.tip=far(b.tip)}
  for(const m in rig.marks)if(Array.isArray(rig.marks[m]))rig.marks[m]=far(rig.marks[m])
  for(const L of rig.layers){
   const moving=(L.chains||[]).length;[L.verts,L.tris]=grid(L.box,moving?5.6:L.bulge?7:12)
   if(L.bulge)L.bulge=far(L.bulge);for(const c of L.chains||[]){c.pts=c.pts.map(far);if(c.floor)c.floor*=UNIT}delete L.art
  }
  rig.cream=[W-4,H-4];prepare(rig,W,H)
 }
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${drawn.join('')}<path fill="#e6d2af" d="M${W-8} ${H-8}h8v8h-8Z"/></svg>`
 return {views,svg,width:W,height:H}
}
