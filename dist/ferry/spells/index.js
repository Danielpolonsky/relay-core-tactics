// Which effect plays for which card. An effect reads the outcome, so only this
// table changes when a card is added. Cards that are not listed keep the
// choreography in ferry/combat.js, unchanged.
//   tells   the engine events this effect draws by itself
//   release when the caster's gesture lets go, in the effect's own milliseconds
import {arcNetwork,shieldGrid} from './circuit.js'
import {snowdrift,shatter} from './rime.js'
import {miasma,hostRupture} from './bloom.js'
import {snare,snap,pincer,trapAtRest} from './bramble.js'
import {readOrder} from './brief.js'
import {bodies} from '../crew/rigs.js'
import {Brush,Paths,Ink} from './kit.js'
import * as C from './circuit-set.js'
import * as R from './rime-set.js'
import * as B from './bloom-set.js'
import * as G from './bramble-set.js'
import * as F from './ferry-set.js'
const spell=(make,release,...tells)=>({make,release,tells:new Set(['damage',...tells])})
// The rest of the library draws everything its order changed, so it takes over
// every mark. `ride` effects run beside the caster's own walk, dive or swap;
// `arrive` effects start from where that walk ended.
const ALL=['shield','heal','power','ready','spore','consume','chill','freeze','thaw','shatter','mark','root','cleanse','jam']
const cast=(make,release=120,more={})=>({...spell(make,release,...ALL),wide:true,...more})
const ride=make=>cast(make,0,{ride:true})
export const SPELLS={
 sig_volt_arc:spell(arcNetwork,300),
 fac_grid:spell(shieldGrid,150,'shield'),
 fac_rime_snowdrift:spell(snowdrift,150,'chill','freeze'),
 fac_rime_shatter:spell(shatter,130,'thaw','shatter'),
 fac_miasma:spell(miasma,250,'spore'),
 fac_rupture:spell(hostRupture,90,'consume'),
 sig_burrow_trap:spell(snare,90,'field'),
 fac_pincer:spell(pincer,90),
 // The Circuit
 sig_siphon:cast(C.siphon),sig_patch_up:cast(C.patchUp),sig_brace:cast(C.bulwark,150),sig_intercept:ride(C.intercept),sig_link_line:cast(C.linkLine),sig_reel_in:cast(C.reelIn),
 sig_tag:cast(C.tag),sig_pulse:cast(C.pulseShot),sig_scatterburst:cast(C.scatterburst),sig_primer:cast(C.primer),sig_ricochet:cast(C.ricochet),sig_consume_signal:cast(C.consumeSignal),
 sig_slipstream:ride(C.slipstream),sig_snatch:ride(C.snatch),sig_grapple:cast(C.grapple),sig_repulsor:cast(C.repulsor,150),sig_lunge:cast(C.lunge,130,{arrive:true}),sig_backstep:cast(C.backstep,130),
 sig_volt_capacitor:cast(C.capacitor),sig_relay_orders:cast(C.freshOrders),sig_relay_gate:ride(C.phaseGate),sig_bastion_battery:cast(C.selfRepair),sig_bastion_siege:cast(C.siege),
 fac_overcharge:cast(C.overcharge),fac_discharge:cast(C.discharge),fac_vent:cast(C.vent,200),fac_reboot:cast(C.recalibrate),fac_rail:cast(C.railLance,200),
 sig_tappet_piston:ride(C.pistonRush),sig_gantry_hoist:cast(C.hoist),sig_fresnel_lens:cast(C.burningLens,200),sig_solder_jumper:cast(C.jumperCable),sig_ohm_ground:cast(C.groundOut,150),sig_caisson_plate:cast(C.dropPlate),
 sig_parallax_cross:cast(C.crossAngle,200),sig_gyre_turntable:ride(C.turntable),sig_longcoil_slow:cast(C.slowRound),sig_crossbar_forward:cast(C.callForward),
 // The Bloom
 sig_vesper_seed:cast(B.sporeNeedle),sig_vesper_bloom:cast(B.contagion),sig_mycel_web:cast(B.mycelialWeb),sig_mycel_grow:cast(B.acceleratedGrowth),sig_leech_drain:cast(B.colonyDrain),sig_leech_harvest:cast(B.harvestHost),
 sig_oracle_vision:cast(B.sharedVision),sig_oracle_doom:cast(B.foretold),sig_wisp_rift:ride(B.riftStep),sig_wisp_veil:cast(B.veilEscort),sig_brood_pool:cast(B.broodPool),sig_brood_chorus:cast(B.broodChorus),
 sig_thorn_snare:cast(B.tendrilSnare),sig_thorn_barb:cast(B.barbedSignal),sig_maw_bite:cast(B.devour,180),sig_maw_tug:cast(B.feedingTendril),sig_prism_ray:cast(B.splinterRay),sig_prism_shell:cast(B.crystalSymbiosis),
 sig_molt_shed:cast(B.shedSkin),sig_molt_adapt:cast(B.carapace),sig_nexus_fold:ride(B.colonyFold),sig_nexus_awakening:cast(B.awakening),sig_eclipse_nova:cast(B.sporeNova,200),sig_eclipse_dark:cast(B.darkBloom),
 fac_seed:cast(B.seedHost),fac_bloom:cast(B.bloomAgain),fac_tendrils:cast(B.rootNetwork),fac_exchange:cast(B.communion),
 sig_tick_vein:cast(B.tapVein),sig_puffball_burst:cast(B.earlyBurst),sig_barnacle_cement:cast(B.cement),sig_pitcher_nectar:cast(B.nectarBait),sig_cuckoo_egg:cast(B.falseEgg),
 sig_vector_flyby:ride(B.flyby),sig_lichen_skin:cast(B.sharedSkin),sig_cordyx_walk:cast(B.puppetWalk),sig_gulper_swallow:cast(B.safeInside),sig_nightcap_chain:cast(B.midnightChain),
 // The Bramblefolk
 sig_pip_scamper:ride(G.scamper),sig_pip_pocket:cast(G.pocketSand,80),sig_hazel_harvest:cast(G.autumnHarvest),sig_hazel_feast:cast(G.forestFeast),sig_bramble_wall:cast(G.briarWall),sig_bramble_stampede:cast(G.packStampede),
 sig_flint_slingshot:cast(G.slingshot,170),sig_flint_bomb:cast(G.acornBomb),sig_tuck_rob:cast(G.robbery),sig_tuck_ransom:cast(G.ransom,200),sig_willow_trail:cast(G.safeTrail),sig_willow_rally:cast(G.rallyDrey),
 sig_scout_signal:cast(G.trailSigns),sig_scout_ambush:cast(G.packAmbush),sig_burrow_tunnel:ride(G.tunnelHop),sig_oak_shelter:cast(G.underBoughs),sig_oak_ram:cast(G.oakenRam,200),sig_nib_cache:cast(G.secretCache),
 sig_nib_volley:cast(G.stashVolley,170),sig_maple_trade:ride(G.switcheroo),sig_maple_pantry:cast(G.pantry),sig_kingnut_decree:cast(G.royalDecree),sig_kingnut_crown:cast(G.crownVolley,160),
 fac_forage:cast(G.deepForage),fac_barrage:cast(G.nutBarrage),fac_picnic:cast(G.packPicnic),fac_rally:cast(G.secondWind),fac_cache:cast(G.stashDefense),
 sig_cleaver_yank:cast(G.yankLine),sig_teasel_goad:cast(G.goad),sig_filbert_bait:cast(G.baitAcorn),sig_juniper_drop:cast(G.dropPack),sig_bracken_burst:ride(G.burstFromCover),
 sig_sumac_spoils:cast(G.flingSpoils),sig_hickory_deadfall:cast(G.deadfall),sig_yarrow_wrong:ride(G.wrongSquirrel),sig_tamarack_acorn:cast(G.greatAcorn,190),sig_outrider_ride:ride(G.rideHome),
 // The Rimebound
 sig_flurry_pounce:ride(R.powderPounce),sig_flurry_snowball:cast(R.snowballThrow),sig_sleet_feather:cast(R.rimeFeather),sig_sleet_read:cast(R.coldRead),sig_rimeguard_shell:cast(R.winterShell),sig_rimeguard_shelter:cast(R.snowShelter),
 sig_icicle_pierce:cast(R.shardPierce,200),sig_icicle_cut:cast(R.glassCut),sig_snowcap_cocoa:cast(R.hotCocoa),sig_snowcap_blanket:cast(R.snowBlanket),sig_drift_skate:ride(R.iceSkate),sig_drift_froststep:ride(R.froststep),
 sig_hail_storm:cast(R.hailstorm,150),sig_hail_hailstone:cast(R.hailstone),sig_permafrost_fist:cast(R.glacialFist,250),sig_permafrost_avalanche:cast(R.avalanche,150),sig_glaze_polish:cast(R.icePolish),sig_glaze_compress:cast(R.coldCompress),
 sig_whiteout_deepfreeze:cast(R.deepFreeze),sig_whiteout_veil:ride(R.whiteVeil),sig_hoarfang_fang:cast(R.shatterFang,190),sig_hoarfang_howl:cast(R.winterHowl),sig_meltwick_trail:cast(R.lanternTrail),sig_meltwick_glow:cast(R.guidingGlow),
 fac_rime_frostbite:cast(R.frostbite),fac_rime_flashfreeze:cast(R.flashFreeze),fac_rime_icebolt:cast(R.icebolt,170),fac_rime_shelter:cast(R.hearthShelter),fac_rime_slide:ride(R.snowSlide),fac_rime_whiteout:cast(R.squall),
 sig_tusk_shoulder:cast(R.coldShoulder,190),sig_sprat_windward:ride(R.windwardSide),sig_skiff_towline:cast(R.towLine),sig_auger_borehole:cast(R.borehole),sig_sextant_plotfall:cast(R.plottedFall),
 sig_tallow_borrow:cast(R.borrowedCold),sig_lancet_keelrush:ride(R.keelRush),sig_brume_fogbound:cast(R.fogbound),sig_cairn_waymark:ride(R.waymark),sig_toll_terms:cast(R.stateTerms),
 sig_aurora_waylight:cast(R.waylight),sig_hush_suspend:cast(R.heldMoment),sig_breakwater_breakline:cast(R.breakLine,180),
 // Any crew
 cmd_dash:ride(F.dash),cmd_strike:cast(F.crossfire),cmd_shove:cast(F.shove),cmd_swap:ride(F.swap),cmd_guard:cast(F.formation),cmd_mark:cast(F.scramble),
 cmd_bolt:cast(F.overload,200),cmd_repair:cast(F.fieldRepair),cmd_cleanse:cast(F.purge),cmd_jam:cast(F.empField)
}
// A family signature is an independent order. Reuse the painted gestures that
// match its outcome, including the actual endpoints of newly placed fields.
const copyLine=b=>C.linkLine({...b,units:[...b.units,...b.laid]})
const tunnel=b=>G.tunnelHop({...b,from:b.laid[0]||b.from,end:b.laid.at(-1)||b.to||b.end})
const familyEffects={
 loom:cast(copyLine),glint:ride(C.phaseGate),relay:cast(C.linkLine),parallax:cast(C.crossAngle,200),crossbar:cast(C.capacitor),spark:cast(C.dropPlate),
 patch:cast(C.patchUp),architect:cast(C.dropPlate),volt:cast(C.capacitor),coil:cast(C.bulwark,150),bastion:cast(F.fieldRepair),solder:cast(C.jumperCable),
 hook:cast(C.grapple),gantry:cast(C.hoist),ram:cast(C.lunge,130,{arrive:true}),rook:cast(C.lunge,130,{arrive:true}),gyre:cast(C.turntable),ohm:cast(C.groundOut,150),
 brood:cast(B.broodPool),oracle:cast(B.sharedVision),vesper:cast(B.sporeNeedle),puffball:cast(B.earlyBurst),prism:cast(B.splinterRay),tick:cast(B.tapVein),
 cordyx:cast(B.puppetWalk),cuckoo:cast(B.falseEgg),eclipse:cast(B.feedingTendril),nightcap:cast(B.midnightChain),nexus:cast(B.puppetWalk),molt:cast(B.shedSkin),
 gulper:cast(B.safeInside),grafter:cast(B.feedingTendril),mycel:cast(B.acceleratedGrowth),barnacle:cast(B.crystalSymbiosis),leech:cast(B.colonyDrain),lichen:cast(B.sharedSkin),
 teasel:cast(G.deadfall),filbert:cast(G.baitAcorn),hickory:cast(F.shove),bramble:cast(G.briarWall),cleaver:cast(G.yankLine),bracken:cast(G.acornBomb),
 burrow:cast(tunnel),waykeeper:cast(tunnel),pip:ride(G.scamper),maple:ride(G.switcheroo),scout:cast(G.slingshot,170),tuck:ride(G.tunnelHop),
 hazel:cast(G.autumnHarvest),kingnut:cast(G.royalDecree),juniper:cast(G.dropPack),sumac:cast(G.flingSpoils),oak:cast(G.underBoughs),nib:cast(G.trailSigns),
 flurry:ride(R.powderPounce),icicle:cast(R.shardPierce,200),sleet:cast(R.rimeFeather),hail:cast(R.hailstorm,150),hoarfang:cast(R.shatterFang,190),glaze:cast(R.icePolish),
 cairn:cast(R.snowShelter),breakwater:cast(R.breakLine,180),rimeguard:cast(R.winterShell),permafrost:cast(R.glacialFist,250),auger:cast(R.borehole),tallow:cast(R.borrowedCold),
 sextant:cast(R.plottedFall),aurora:cast(R.waylight),whiteout:cast(R.plottedFall),toll:cast(R.stateTerms),hush:cast(R.heldMoment),brume:cast(R.fogbound),
 fresnel:cast(C.burningLens,200),flint:cast(G.slingshot,170),scrapper:cast(F.crossfire),maw:cast(B.devour,180),lancet:ride(R.keelRush),longcoil:cast(C.slowRound),
 willow:cast(F.fieldRepair),tusk:cast(B.communion),carapace:cast(B.carapace),snowcap:cast(R.hotCocoa),thorn:cast(B.crystalSymbiosis),sentinel:ride(F.swap),
 zip:ride(C.slipstream),dart:cast(C.freshOrders),wisp:ride(B.riftStep),drift:ride(R.iceSkate),outrider:ride(G.rideHome),skiff:cast(R.towLine)
}
for(const [actor,effect] of Object.entries(familyEffects))SPELLS['family_'+actor]=effect
// Evolved orders carry extra choices. They do other things, so they keep today's look.
// The newer crew's orders are the exception: every one of them settles its choices
// in one numbered list, evolved or not, and its effect reads only what came of it.
const PLAIN=new Set(['type','mode','cardId','actorId','targetId','hex','team','path','targetIds','recipientId','mantle'])
let on=true
export const use=v=>{on=!!v}
export const enabled=()=>on
const same=(a,b)=>a.q===b.q&&a.r===b.r
const wide=ops=>Math.max(0,...ops.map(o=>o.radius||(/^adjacent/.test(o.type)?1:0)))
// An effect is decoration. If one cannot be read, the order plays as it always did.
export function forOrder(order){
 if(!on)return null
 try{return read(order)}catch(err){console.warn(err);return null}
}
function read({command,prev,next,E,xy}){
 let main=null;const traps=[]
 if(command.type==='play'&&Object.keys(command).every(k=>PLAIN.has(k))){
  const def=E.matchCardDefinition(prev,command.cardId),s=def?.id==='family_flint'&&bodies.flint?null:SPELLS[def?.id] // the rig draws its own bow
  if(s&&E.entity(prev,command.actorId)?.position){
   const effect=def.effect,ops=effect.ops||[],own=effect.target==='self',reach=own||s.wide&&(effect.target==='hex'||effect.target==='path')
   // Those orders name a hex, never a unit: whoever stands there is the one meant.
   const quiet=effect.handler==='mantle',meant=quiet&&command.hex&&E.combatants(prev).find(u=>u.position&&u.id!==command.actorId&&same(u.position,command.hex))
   const brief=readOrder({command:meant?{...command,targetId:meant.id}:command,quiet,prev,next,E,xy,tells:s.tells,wide:s.wide,arrive:s.arrive,radius:reach?wide(ops):0,strike:reach?wide(ops.filter(o=>!/^team/.test(o.type))):0,sight:reach&&!!effect.requiresLOS})
   const plan={release:s.release,tells:s.tells,goal:brief.to,wide:s.wide}
   main={...s.make(brief),...plan};if(s.ride)main.ride=(ms,marks)=>({...s.make(brief,ms,marks),...plan})
  }
 }
 // A set trap answers on whatever move brings an enemy onto it.
 const gone=(prev.zones||[]).filter(z=>z.kind==='mine'&&!(next.zones||[]).some(v=>same(v.position,z.position)&&v.team===z.team))
 next.events.forEach((e,i)=>{
  if(e.type!=='fieldTriggered'||e.kind!=='mine')return
  const near=next.events.slice(0,i).findLast(d=>d.unitId===e.unitId&&['damage','fieldTriggered'].includes(d.type)),hit=near?.type==='damage'?near:null
  const spot=hit?.position||E.entity(next,e.unitId)?.position,at=gone.findIndex(z=>spot&&same(z.position,spot)),zone=at<0?gone.shift():gone.splice(at,1)[0]
  if(!zone)return
  const p=xy(zone.position),u={id:e.unitId,...p,hex:E.key(zone.position),damage:hit?.amount||0}
  traps.push({...snap({units:[u],seed:u.hex}),unitId:e.unitId,at:p,hit})
 })
 return main||traps.length?{main,traps,pens:{Brush,Paths}}:null
}
// The set trap, for as long as the engine keeps the field on the board.
const drawn=new Map()
export function field(zone,key){
 if(!on||zone.kind!=='mine')return ''
 if(!drawn.has(key)){const ink=new Ink();trapAtRest({x:0,y:0},key).paint(0,ink);drawn.set(key,ink.html)}
 return `<g data-trap="${key}">${drawn.get(key)}</g>`
}
