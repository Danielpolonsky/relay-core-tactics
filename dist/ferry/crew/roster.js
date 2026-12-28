import {newcomers} from './mantle/index.js'
// Casting: who walks how, strikes with what, and falls in which way.
// crew walk stance near far fall arrive pastime tempo heft pace
// Tempo is how quickly they breathe, heft stretches or tightens every
// performance, and pace is how fast they cross the board, in board units a second.
import {gaits,idles,strikes,vary,facing,beatOf} from './moves.js'
import {approved,cards,hits,deaths,spawns,fidgets,readies,plunge,emerge} from './acts.js'
import {patch,vesper,pip,rimeguard,flint} from './clips.js'
import {anatomy} from '../field.js'
const table=`
coil stomp stand bash hurl topple slam rap .84 1.08 150
loom fly hover punch cast short swoop flutter .95 1.02 185
spark brisk stand bash shoot short surface peer 1.14 .94 215
fuse waddle stand punch hurl short somersault toss 1.08 1 165
glint stride stand swing cast topple surface twirl 1 .97 195
zip fly hover thrust hurl short swoop flutter 1.25 .88 265
hook stride stand upper cast topple surface twirl .95 1.02 175
rook stomp stand pound hurl topple slam rap .78 1.12 140
volt stride stand thrust hurl short surface twirl 1.12 .96 180
relay brisk stand swing cast short surface twirl 1.12 .92 245
bastion stomp stand pound hurl topple slam rap .72 1.16 132
ram stomp stand swing cast topple slam stretch .8 1.14 145
sentinel stomp stand slash cast topple slam survey .84 1.08 150
architect stride stand swing hurl short surface stretch .98 1.02 170
hazel waddle stand punch hurl tumble somersault toss 1.05 1 170
bramble stomp stand bash hurl topple slam rap .84 1.1 145
tuck prowl stand slash hurl tumble somersault twirl 1.15 .9 230
willow lope stand swing cast spinout drop twirl .95 .98 210
scout bound stand bash shoot spinout somersault peer 1.2 .9 260
burrow lope stand upper hurl tumble surface stretch 1.02 1 205
oak stomp stand pound hurl topple slam rap .76 1.14 138
nib bound stand upper whip tumble drop peer 1.25 .92 235
maple lope stand rake cast spinout drop stretch 1.06 .94 220
kingnut waddle stand punch hurl topple drop toss .82 1.1 150
scrapper prowl stand punch cast tumble somersault stretch 1.18 .9 225
dart prowl stand draw draw spinout drop peer 1.2 .88 260
waykeeper stride stand swing cast spinout drop survey .92 1.02 200
mycel pulse drift lash gleam wilt bud throb .9 1.04 150
leech swim drift bite spit wilt seed twist 1.08 .96 195
oracle pulse drift lash gleam wilt seed throb .84 1.06 148
wisp swim drift lash gleam burst seed twist 1.25 .9 240
brood pulse drift bite spit burst bud throb .84 1.08 145
thorn swim drift lash spit wilt bud twist 1 1 165
maw pulse drift bite spit burst bud throb .88 1.06 150
prism swim drift lash gleam wilt seed twist 1.05 .98 195
molt pulse drift lash spit wilt seed twist .9 1.06 150
nexus swim drift lash gleam burst bud throb .98 1 190
eclipse pulse drift lash gleam burst seed throb .82 1.08 145
stalker swim drift lash spit wilt bud twist 1.18 .9 215
carapace pulse drift bite spit wilt bud throb .76 1.14 138
grafter swim drift lash spit burst seed throb .98 1 185
flurry skate stand slash hurl shatter skate twirl 1.2 .9 270
sleet fly hover swing cast shatter swoop flutter 1.05 .96 210
icicle prowl stand rake cast shatter skate stretch 1.08 .95 205
snowcap waddle stand swing hurl shatter surface stretch .92 1.05 155
drift skate stand thrust hurl shatter skate twirl 1.12 .92 275
hail fly hover thrust hurl shatter swoop flutter .95 1.02 175
permafrost stomp stand swing cast shatter slam stretch .74 1.16 132
glaze skate stand bash hurl shatter skate rap .92 1.04 185
whiteout tread stand swing cast shatter skate survey .9 1.02 200
hoarfang prowl stand rake cast shatter skate stretch 1.12 .92 215
meltwick brisk stand swing cast sink surface twirl 1.08 .96 205
mechanarch tread reign swing decree abdicate throne survey .8 1.1 140
matriarch glide reign envelop exhale abdicate throne throb .78 1.08 140
kingbriar strut reign rout decree abdicate throne survey .84 1.08 150
wintermere glide reign gust squall shatter throne survey .78 1.06 145`
export const roster=new Map(table.trim().split('\n').map(line=>{const [id,walk,stance,near,far,fall,arrive,pastime,tempo,heft,pace]=line.split(' ');return [id,{walk,stance,near,far,fall,arrive,pastime,tempo:+tempo,heft:+heft,pace:+pace}]}))
for(const [id,profile] of Object.entries(newcomers))roster.set(id,profile)
// The five from the test battle keep the performances they were approved with.
const originals={patch:{lib:patch,pace:180,near:'attack',far:'card'},vesper:{lib:vesper,pace:198,near:'attack',far:'attack'},pip:{lib:pip,pace:270,near:'attack',far:'card'},rimeguard:{lib:rimeguard,pace:132,near:'attack',far:'attack'},flint:{lib:flint,pace:228,near:'attack',far:'attack'}}

// What a card's own gesture asks of a body.
const gestures={}
for(const [kind,words] of Object.entries({lob:'lob toss pour',raise:'raise signal conduct sing gaze mend wrench',sweep:'sweep breathe',slam:'slam bash dig',guard:'block',whirl:'spin',strike:'stab lash bite',shot:'aim fire draw recoil',pull:'reel snatch',dash:'sprint spring dive skate'}))for(const w of words.split(' '))gestures[w]=kind
export const kindOf=gesture=>gestures[gesture]||'raise'

const own=(c,{heft})=>vary(c,{time:heft,amp:Math.sqrt(heft)})
const swap=(c,events,add)=>({...vary(c,{add}),events})
const special={
 exhale:vary(strikes.spit,{time:1.2}),
 squall:swap(strikes.gust,[[.05,'gather'],[.49,'cast']],{along:[0,0,.36,-.1,.5,.06,1.3,0],y:[0,0,.36,44,.5,30,.8,8,1.3,0]}),
 draw:flint.clips.attack
}
// Seen from the front, whatever is held passes over the face. Shields and round things
// go up beside the head; King Briar's sword, drawn point down, turns up past the crown.
const bulky=new Set(['tower','aegis','buckler','lens','cannon','bomb','nut','claw','fist','fang'])
const aside={
 raise:{'arm.r':[0,0,.2,30,.42,-86,.66,-90,.88,-32,1.12,-6,1.4,0],'arm.s':[0,1,.42,1.56,.66,1.56,.9,1.08,1.4,1],'gear.r':[0,0,.2,-22,.42,84,.66,94,.9,36,1.12,6,1.4,0]},
 slam:{'arm.r':[0,0,.2,30,.42,-88,.54,-92,.665,14,.9,8,1.1,0,1.36,0],'arm.s':[0,1,.44,1.56,.55,1.56,.66,1.44,.9,1.3,1.1,1,1.36,1],'gear.r':[0,0,.2,-20,.42,72,.54,80,.665,84,.9,84,1.12,10,1.36,0]}
}
const blade={
 raise:{'arm.r':[0,0,.2,30,.42,-42,.66,-45,.88,-24,1.12,-6,1.4,0],'gear.r':[0,0,.2,-22,.42,96,.66,98,.9,46,1.12,8,1.4,0]},
 slam:{'arm.r':[0,0,.2,30,.42,-46,.54,-50,.665,14,.9,8,1.1,0,1.36,0],'gear.r':[0,0,.2,-20,.42,92,.54,92,.665,84,.9,84,1.12,10,1.36,0]}
}
// From behind, a landing would throw his long brush out flat: there he holds it in.
const tucked=(c,front)=>facing(vary(c,{add:{'tail.curl':[0,0,.32*c.length,-20,.55*c.length,16,c.length,0],'tail.hold':[0,0,.2*c.length,1,.8*c.length,1,c.length,0]}}),{...front,'tail.hold':()=>0,'tail.curl':c.tracks.find(([k])=>k==='tail.curl')[1]})
const briar={raise:tucked(cards.edict,blade.raise),slam:tucked(cards.toll,blade.slam)}
const crouch={ // a coil before a run, and the skid at the far end of it
 bloom:[{length:.36,idle:.3,events:[[.04,'gather'],[.3,'leap']]},vary(readies.drift,{time:.9})]
}
import {clip} from './puppet.js'
const curl=clip(.36,{bell:[0,0,.2,1.2,.36,-.5],y:[0,0,.2,-12,.36,12],'torso.sy':[0,1,.2,.84,.36,1.1],'torso.r':[0,0,.2,-14,.36,14],'tendrils.curl':[0,0,.2,54,.36,-30]},crouch.bloom[0])
const made=new Map()
// Everything one crew member can do, built the first time they are needed.
export function cast(id){
 if(made.has(id))return made.get(id)
 const o=originals[id],r=roster.get(id);let lib
 if(o){
  const c=o.lib.clips
  lib={idle:o.lib.idle,gait:o.lib.gait,pace:o.pace,signature:true,clips:{...c,near:c[o.near],far:c[o.far],dash:id==='pip'?c.card:cards.dash,finish:pip.clips.finish,plunge,emerge}}
  if(id==='vesper')Object.assign(lib.clips,{dash:curl,finish:c.ready,raise:cards.bloom,sweep:cards.bloom,slam:cards.bloom,guard:cards.bud,whirl:approved.swirl,lob:strikes.spit,shot:c.attack,strike:approved.lash,pull:cards.reel,near:approved.lash})
  else if(id==='flint')Object.assign(lib.clips,{shot:c.card,lob:c.card,strike:c.attack,pull:c.card,raise:c.ready,sweep:c.fidget,slam:c.card,guard:c.ready,whirl:c.fidget})
  else if(id==='rimeguard')Object.assign(lib.clips,{shot:c.attack,lob:c.attack,strike:c.attack,pull:c.attack,raise:c.card,sweep:c.card,slam:c.card,guard:c.card,whirl:c.card,dash:c.ready,finish:c.ready})
  else Object.assign(lib.clips,{far:id==='pip'?approved.hurl:c.card,shot:id==='patch'?c.card:approved.hurl,lob:id==='patch'?c.card:approved.hurl,strike:c.attack,pull:approved.pull,raise:id==='patch'?c.card:cards.lift,sweep:approved.whirl,slam:cards.slam,guard:cards.guard,whirl:approved.whirl})
 }else if(r){
  const guild=anatomy.profiles[id][0],bloom=guild==='bloom'&&id!=='matriarch',royal=r.stance==='reign',b=c=>own(c,r),at=k=>b(special[k]||strikes[k])
  // Small stable differences, so two of one kind never move in step.
  const seed=[...id].reduce((s,c)=>(s*31+c.charCodeAt(0))%997,7)/997,s=anatomy.profiles[id][3]
  const heavy=r.heft>1.07,winged=r.stance==='hover'
  const o={tempo:r.tempo,life:heavy?1.1:1,lean:(seed-.5)*3,arm:(seed*7%1-.5)*8,height:winged?22:bloom?9:royal&&r.walk==='glide'?7:0,float:s==='star'&&!royal}
  const far=at(r.far),near=at(r.near),bow=r.near==='draw'
  const card=bloom?{raise:cards.bloom,sweep:cards.swirl,slam:strikes.bite,guard:cards.bud,whirl:cards.swirl,lob:strikes.spit,pull:cards.reel,dash:curl,finish:readies.drift}:
   royal?{raise:cards.edict,lob:special[r.far]||strikes[r.far],...id==='matriarch'?{sweep:cards.gown,slam:cards.bloom,guard:cards.mantle,whirl:cards.gown,pull:cards.reel}:id==='wintermere'?{sweep:special.squall,slam:cards.toll,guard:cards.ward,whirl:cards.pirouette,pull:cards.edict}:{sweep:cards.pirouette,slam:cards.toll,guard:cards.ward,whirl:cards.pirouette,pull:cards.haul},dash:cards.dash,finish:readies.reign}:
   {raise:cards.lift,sweep:cards.whirl,slam:cards.slam,guard:cards.guard,whirl:cards.whirl,lob:r.far==='hurl'||r.far==='shoot'||r.far==='whip'?strikes[r.far]:strikes.cast,pull:cards.pull,dash:cards.dash,finish:pip.clips.finish}
  if(bow)Object.assign(card,{raise:vary(cards.lift,{amp:.82}),sweep:cards.whirl,slam:flint.clips.card,guard:cards.guard,lob:flint.clips.card,pull:flint.clips.card,finish:flint.clips.ready})
  if(id==='kingbriar')Object.assign(card,briar)
  else if(!bloom&&!royal&&bulky.has(s))for(const k in aside)card[k]=facing(card[k],aside[k])
  const clips={near,far,strike:near,shot:s==='cannon'?b(cards.volley):far,
   hit:b(bow?flint.clips.hit:bloom?hits.recoil:royal?hits.regal:heavy?hits.absorb:hits.stagger),
   die:b(bow?flint.clips.die:deaths[r.fall]),spawn:b(bow?flint.clips.spawn:spawns[r.arrive]),fidget:b(bow?flint.clips.fidget:fidgets[r.pastime]),
   ready:b(bow?flint.clips.ready:bloom?readies.drift:royal?readies.reign:readies.stand),plunge,emerge}
  for(const k in card)clips[k]=b(card[k])
  if(royal)clips.royal=b(card.raise)
  lib={idle:bow?flint.idle:idles[r.stance](o),gait:bow?gaits.archer:gaits[r.walk],pace:r.pace*1.05,clips}
 }else return null
 // The stand-in for a missing cue is a third of the way in: never nothing.
 for(const c of Object.values(lib.clips))c.beat??=beatOf(c)
 made.set(id,lib);return lib
}
// What leaves the hand.
const shots={cannon:'shell',bomb:'bomb',bow:'arrow',nut:'nut',sling:'nut',bolt:'bolt',knife:'blade',spear:'spear',wrench:'blade',pick:'blade',tower:'disc',aegis:'disc',buckler:'disc',sprig:'leaf',claw:'leaf',snow:'shard',fang:'shard'}
export function missile(id){
 if(id==='patch')return 'kit'
 if(id==='pip')return 'nut'
 if(id==='rimeguard'||id==='wintermere')return 'shard'
 const [guild,,,tool]=anatomy.profiles[id]||[]
 if(id==='scout')return 'nut'
 if(id==='snowcap'||id==='skiff')return 'snowball'
 if(['lancet','brume','hush','breakwater'].includes(id))return 'shard'
 if(!guild||guild==='bloom')return ['oracle','prism','wisp','eclipse','nexus','lichen','cordyx','nightcap'].includes(id)?'spark':'pod'
 if(guild==='snow'&&tool==='claw')return 'shard'
 return shots[tool]||'spark'
}
