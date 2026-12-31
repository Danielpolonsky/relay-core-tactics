// R01 Crested Silk. The host button owns focus, gestures, state and frame size.
import { RARITY_META, getRarityMeta } from '../rarity.js'
import { crewPortrait } from './field.js'
import { crewPlace, orderPlate } from './orders.js'

// The four landscapes sit behind the same E01 portraits as Fleet Orders.
const scenes={
 patch:`<circle cx="40" cy="39" r="32" fill="#ffebb6"/><path d="M0 25L15 19 33 22 9 24M46 15L62 12 84 16" fill="#fcf2cc"/>
 <path d="M0 63V31L4 29V13H7L8 29 13 30 14 47 20 46V35L33 42V59L74 52 75 33H78V20H81L82 32 86 31V14L89 13 90 30 96 30V76Z" fill="#559a91"/>
 <path fill="#326e6e" d="M0 42L12 38 18 49 23 47 26 69 72 60 73 45 85 39V35L98 43V96H0Z"/>
 <path d="M8 48V55M15 54V58M79 51V57M84 49V55M89 47V53" stroke="#ffd68e" stroke-width="2"/>
 <path d="M0 72Q27 65 52 71T100 65V95H0ZM0 68L13 67 25 68" fill="#21474c"/>`,
 pip:`<circle cx="66" cy="28" r="26" fill="#ffdc85"/><path fill="#d47437" d="M0 24Q6 19 14 24T27 35Q39 32 39 46L75 48Q75 34 84 39Q85 19 100 24V94H0Z"/>
 <path d="M0 84Q15 46 4 13Q14 21 14 32L27 13 16 36 15 60Q24 51 27 38L25 51 22 56 16 70 41 91H0M98 9Q77 37 87 60L68 49 86 65 85 89 100 91Z" fill="#833e2c"/>
 <path d="M0 15Q9 1 35 5Q27 18 11 13Q17 18 15 23Q3 23 0 15M6 42Q14 29 26 30Q25 40 6 42M97 30Q75 30 70 10Q91 16 97 30M86 42Q74 41 70 34Q77 31 86 42" fill="#ac492b"/>
 <path fill="#592f27" d="M0 60Q24 70 30 86Q83 77 100 52V98H0"/><path fill="#ffdc84" d="M24 23Q26 13 33 15Q33 21 24 23M68 65Q67 59 76 58Q75 64 68 65M3 55Q0 51 7 47Q9 52 3 55"/>`,
 rimeguard:`<path fill="#e8faff" d="M0 12L72 5 38 11M0 57L20 15 38 40 56 46 77 13 84 28 93 21 100 47V94H0"/>
 <path fill="#79a7ba" d="M0 61L20 16 15 42 21 37 30 63 67 59 77 13 79 39 89 34 98 53V98H0"/>
 <path fill="#427495" d="M0 37L18 57 26 56 38 79 67 73 92 37 100 32V92H0"/><path fill="#224569" d="M0 95L6 46 9 65 12 61 16 83 74 76 80 56 84 75 90 44 96 71V95Z"/>
 <g fill="#fff"><circle cx="35" cy="10" r="2"/><circle cx="13" cy="35" r="1.7"/><circle cx="84" cy="42" r="2"/><circle cx="76" cy="6" r="1.4"/><path d="M17 5L19 10 23 11 19 12 17 17 16 12 11 11 16 10Z"/></g>`,
 vesper:`<circle cx="57" cy="42" r="25" fill="#ffb38b"/><path fill="#866794" d="M0 16Q20 15 27 47L74 41Q81 15 100 10V94H0Z"/>
 <path fill="#4d4567" d="M0 30Q24 44 32 70L62 69Q78 37 100 34V96H0Z"/><path fill="#292f4a" d="M0 85V56Q10 54 12 76L30 81 69 73Q88 69 88 44Q93 48 91 66L100 59V95Z"/>
 <path d="M7 75Q3 43 18 43M87 77Q94 59 81 56M22 78Q20 62 9 61" fill="none" stroke="#eda482" stroke-width="1.5"/>
 <g fill="#ffda91"><circle cx="19" cy="43" r="3"/><circle cx="81" cy="56" r="3"/><circle cx="9" cy="61" r="2"/><circle cx="60" cy="11" r="1.6"/><circle cx="42" cy="16" r="1.3"/><circle cx="11" cy="28" r="1.8"/><circle cx="86" cy="23" r="2.2"/><circle cx="76" cy="68" r="1.7"/></g>`
}

// Hand-painted orders from the R01 approval. Keep both arrow tips below the silk.
const paper='#fff1c9',gold='#f8c374',ink='#2b2732'
const path=(color,d)=>'<path fill="'+color+'" d="'+d+'"/>'
const disc=(x,y,r,color)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'
const group=(pose,content)=>'<g transform="'+pose+'">'+content+'</g>'

const scamper =
 path('#973724','M27 62C5 58 0 26 21 24C35 22 40 41 29 44Q33 37 24 36C15 38 18 52 29 53Z')+
 path('#dc562a','M8 40Q11 17 29 28Q36 32 29 42Q29 35 23 36C14 38 16 50 27 55Q11 52 14 35Q10 36 8 40')+
 path('#ffe5b2','M12 33Q17 21 29 29Q18 27 12 33M10 45Q15 52 18 52Q14 47 14 42Z')+
 path('#61382b','M31 62L18 73 10 72 13 69 22 66 24 59M42 56L61 59 63 62 50 64 37 60')+
 path('#be4124','M21 64Q22 52 34 51L44 49 44 36 50 41 53 34 55 42 65 49 61 54 49 56Q44 59 39 62L42 67 33 74 28 74 35 67 29 61Z')+
 path(paper,'M42 52Q48 53 49 49Q55 52 63 51Q57 57 47 56L39 61 34 61Z')+
 disc(55,47,1.5,ink)+path('#1c4c43','M45 45L50 55 45 57 40 50 28 48Q37 48 34 42L24 40Q37 37 45 45')+
 path('#88b68c','M41 45L25 42 17 38Q34 39 41 45M11 65L21 61 19 65Z')

const dash =
 path('#453637','M33 20L42 21 39 91 31 93Z')+
 path('#aa633d','M34 21L38 22 35 90 32 91Z')+
 path('#542f28','M10 35L52 32 68 51 52 70 8 73Z')+
 path('#ac4629','M9 34L51 31 65 50 50 66 9 69Z')+
 path('#de7540','M10 34L50 32 65 50 13 52Z')+
 path(paper,'M16 39L26 39 37 50 23 63 14 64 26 51ZM35 38L45 38 56 48 42 62 33 63 45 50Z')+
 path('#5b3632','M10 45L21 44 12 47M42 66L52 60 49 65Z')+
 path('#ffdf9e','M5 78Q22 75 32 76ZM27 82L60 79 47 82Z')

const arrow=path(ink,'M-1 1L-1 -39 1 -46 1 1Z')+
 path(gold,'M-1 -33L-6 -40 -6 -49 -1 -44ZM1 -33L6 -39 6 -50 1 -44Z')+
 path(paper,'M1 -43L6 -50 6 -46 1 -41M-1 -43L-6 -49 -6 -45 -1 -40')
const crossfire =
 path('#4d2c2d','M27 70L33 72 30 93 22 92ZM40 70L45 71 51 92 44 91Z')+
 disc(36,59,24,'#672d2a')+disc(36,57,22,paper)+disc(36,57,18,'#be4728')+
 disc(36,57,12,paper)+disc(36,57,7,'#be4728')+
 group('translate(35 57) rotate(-32) scale(.82)',arrow)+group('translate(37 57) rotate(32) scale(.82)',arrow)+
 path(gold,'M36 46L38 54 46 55 39 59 36 66 33 59 26 56 34 54Z')

const shove =
 path('#ffc779','M45 34L51 18 52 39 66 29 58 45 69 43 59 53 69 66 56 62 60 80 47 68 43 86 37 63Z')+
 path('#5d3831','M4 49L32 42 35 36 53 38 59 45 57 63 43 70 5 73Z')+
 path('#e2c299','M32 44L37 37 51 39 57 45 55 61 44 67 34 66Z')+
 path(paper,'M36 39L51 39 56 44 39 46ZM43 48L56 46 55 52 43 53ZM42 55L55 54 53 60 41 61Z')+
 path('#af482c','M5 49L30 43 35 67 5 71Z')+
 path('#eb9960','M5 50L30 45 31 51 6 55Z')+
 path('#343038','M22 43L32 40 38 69 27 71Z')+
 disc(28,48,2,gold)+disc(31,56,2,gold)+disc(32,64,2,gold)+
 path(paper,'M2 41L25 39 10 42ZM4 78L28 75 13 79Z')

const shield=
 path('#202d3a','M-23 -18Q-10 -18 0 -27Q9 -19 23 -18Q24 15 0 29Q-24 17 -23 -18Z')+
 path('#ffcf80','M-21 -16Q-9 -16 0 -24Q11 -16 21 -16Q21 13 0 26Q-21 13 -21 -16Z')+
 path('#25565c','M-17 -13Q-8 -13 0 -19Q8 -13 17 -13Q17 11 0 21Q-17 12 -17 -13Z')+
 path('#417e7e','M0 -19Q-10 -12 -17 -13Q-17 12 0 21Z')+
 path(paper,'M0 -15L4 -3 12 -2 3 2 0 14 -3 2 -12 -2 -4 -3Z')
const formation=group('translate(20 45) scale(.68) rotate(-11)',shield)+
 group('translate(52 45) scale(.68) rotate(11)',shield)+group('translate(36 58)',shield)


const realm = {
  robots:    ['patch',     '#91c7b9', '#123e40', '#477c73'],
  squirrels: ['pip',       '#f0ac57', '#632d21', '#a85133'],
  frost:     ['rimeguard', '#699cb9', '#19344f', '#447690'],
  aliens:    ['vesper',    '#544566', '#3b253f', '#786378'],
  neutral:   ['patch',     '#cfac83', '#493534', '#85614d'],
}

const stroke = (color, width, d) => `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`
const painted = {
  locked: [
    stroke(ink,7,'M21 47V36Q21 21 36 21T51 36V47') +
    stroke(gold,4,'M21 47V36Q21 21 36 21T51 36V47') +
    path(ink,'M12 39H59L58 66 36 78 13 66Z') +
    path('#1e6064','M15 42H56L55 64 36 74 16 64Z') +
    disc(36,53,6,paper)+path(paper,'M34 55H38L40 65H32Z'),
    '#7d9d96', '#365760', '#24333e'
  ],
  sig_pip_scamper: [scamper,   '#e9ab6d', '#a85133', '#542c2b'],
  cmd_dash:        [dash,      '#97c6bc', '#477c73', '#143d44'],
  cmd_strike:      [crossfire, '#d88b68', '#a04135', '#4d2128'],
  cmd_shove:       [shove,     '#bcb3b1', '#786378', '#33283c'],
  cmd_guard:       [formation, '#91b8ca', '#447690', '#183547'],
}

const silk = {
  circle:  ['#574635','#f1dcb1','M0 -6A6 6 0 1 1-.01 -6Z'],
  shield:  ['#24543e','#a5dba9','M-6-5Q0-4 0-7Q2-5 6-5Q7 3 0 7Q-7 4-6-5Z'],
  diamond: ['#163c62','#8ae1ff','M0-8L7 0 0 8 -7 0Z'],
  hex:     ['#543870','#e6baff','M0-7L6-4 6 4 0 7 -6 4 -6-4Z'],
  crown:   ['#843e1e','#ffcb58','M-9-5L-4-1 0-8 4-1 9-5 6 5H-6ZM-6 6H6V8H-6Z'],
}

const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const svg = (box, cls, contents) => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="none" focusable="false" aria-hidden="true">${contents}</svg>`

function pennant(tier, isOrder) {
  const [cloth, thread, shape] = silk[tier.shape]
  const mark = path('#211c25',shape) + group('scale(.81)',path(thread,shape)) +
    group('scale(.45)',path(cloth,shape)) + path('#fff5cc','M-2-3L1-4 -1-1Z')
  const transform = isOrder ? 'translate(62 11) scale(.69)' : 'translate(78 10) scale(.78)'
  return `<g class="ferry-card-pennant" transform="${transform}">` +
    path(cloth,'M-10-16H10L9 16L0 11 -9 16Z') +
    stroke(thread,1,'M-8-14L-7 13 0 9 7 13 8-14') + mark +
    stroke('#ffdf93',2,'M-11-11L11-12') + '</g>'
}

// The gold leaf is applied inside the existing rarity thread. Leave both
// upper corners, the caption band and the central cost seal untouched.
function engraving(order) {
  const w=order?72:90, bottom=order?136:129
  const edge=path('#78421f','M1 32Q6 38 4 52L8 56 4 61Q6 69 1 81Z')+
    path('#f5b856','M1 33Q4 40 3 48Q4 52 7 56L3 61Q5 70 1 79ZM3 50Q3 42 8 40Q8 46 3 50M3 63Q9 67 8 74Q4 70 3 63')+
    path('#fff1ad','M2 34L3 49 6 56 2 53ZM3 66L2 75 2 60 6 56ZM4 48Q4 44 8 40Z')+
    path('#773324','M3 53L5.5 56 3 59 1 56Z')+
    group('translate(0 '+bottom+')',
      path('#8a4929','M1 0V-11Q4-5 9-4L18 0Z')+
      path('#efae49','M1-11Q4-4 11-2L18 0H4Q1 0 1-3ZM5-9Q11-10 14-4Q9-4 5-9')+
      path('#fff1ae','M1-10L4-4 11-1H6L2-3ZM6-9Q11-9 14-4Z'))
  const cap=group('translate('+(w/2)+' '+(order?3:1)+')',
    path('#874a24','M-11 0H11L4 3 0 7 -4 3Z')+
    path('#ffc464','M-12 0H12L3 2 0 6 -3 2Z')+
    path('#fff4c1','M-10 0H4L0 4 -2 1Z'))
  const fleck=path('#fffde5','M2 38Q4 51 4 56L1 69V40ZM4 50Q4 45 8 40Z')
  const both=art=>art+group('translate('+w+' 0) scale(-1 1)',art)
  return '<g class="ferry-card-gold">'+cap+both(edge)+
    '<g class="ferry-card-burnish" opacity="0">'+both(fleck)+'</g></g>'
}

function frame(kind, definition, cost, rarity, lives, color, art, level) {
  const {id, name, faction} = definition
  const key = String(rarity).toLowerCase()
  const tier = Object.hasOwn(RARITY_META,key) ? RARITY_META[key] :
    getRarityMeta(kind === 'order' ? 'card' : 'unit',id) || RARITY_META.common
  const thread = silk[tier.shape][1]
  const isOrder = kind === 'order'
  const pips = lives == null ? null : Math.max(0,Math.min(2,Math.trunc(lives) || 0))
  const goldFrame = Number.isInteger(level) && level >= 2 && id !== 'locked'
  const label = [name, tier.label, cost != null && cost+' energy', pips != null && pips+(pips === 1 ? ' life' : ' lives'),goldFrame&&'Gold frame'].filter(Boolean).join(', ')
  const border = isOrder ?
    stroke(thread,tier.id === 'common' ? 1 : 1.8,'M5 2.5H67Q71.5 2.5 71.5 7V133Q71.5 137.5 67 137.5H5Q.5 137.5 .5 133V7Q.5 2.5 5 2.5Z') :
    stroke(thread,1.35,'M5 1H85Q89 1 89 5V127Q89 131 85 131H5Q1 131 1 127V5Q1 1 5 1Z')
  const fillets = isOrder ?
    stroke(thread,1,'M6 122H21M51 122H66') + path(thread,'M4 122L8 120 9 122 8 124ZM68 122L64 120 63 122 64 124Z') :
    stroke(thread,1,'M8 114H29M61 114H82') + path(thread,'M4 114L9 112 10 114 9 116ZM86 114L81 112 80 114 81 116Z')
  const lifeDots = pips == null ? '' : '<g class="ferry-card-lives">' + [0,1].map(i =>
    disc(7.5+7*i,7.5,3.55,ink)+disc(7.5+7*i,7.5,2.5,i<pips ? '#fff0bc' : '#60535b')).join('') + '</g>'
  const trim = svg(isOrder ? '0 2 72 136' : '0 0 90 132', 'ferry-card-trim',
    border + fillets + (goldFrame?engraving(isOrder):'') + pennant(tier,isOrder) + lifeDots)
  const longName = isOrder && name.length > 9 && name.includes(' ')
  const longest = longName ? Math.max(...name.split(' ').map(s=>s.length)) : name.length
  const size = isOrder ? Math.min(17, 150/longest) : Math.min(15.24, 139/longest)
  const price = cost == null ? '' : `<div class="ferry-card-cost" aria-hidden="true">${escape(cost)}</div>`
  return `<div class="ferry-card ${kind}" role="img" aria-label="${escape(label)}" data-id="${escape(id)}" data-rarity="${tier.id}" data-faction="${escape(faction || 'neutral')}" data-cost="${escape(cost ?? '')}"${pips == null ? '' : ' data-lives="'+pips+'"'}${goldFrame?' data-finish="gold"':''} style="--fc-base:${color};--fc-ink:${thread};--fc-name-size:${size.toFixed(2)}cqw">
    ${art}${trim}<div class="ferry-card-name${longName?' double':''}" aria-hidden="true" data-user-text data-letters="${longest}">${escape(name)}</div>${price}
  </div>`
}

// Six by seven, row major, 4px extended edge padding per tile.
const paintings = new Map((
  "icicle flurry sig_flurry_pounce sleet sig_sleet_feather rimeguard " +
  "sig_rimeguard_shell sig_icicle_pierce snowcap sig_snowcap_cocoa drift sig_drift_skate " +
  "hail sig_hail_storm permafrost sig_permafrost_fist glaze sig_glaze_polish " +
  "whiteout sig_whiteout_deepfreeze hoarfang sig_hoarfang_fang meltwick sig_meltwick_trail " +
  "tusk sig_tusk_shoulder sprat sig_sprat_windward skiff sig_skiff_towline " +
  "auger sig_auger_borehole sextant sig_sextant_plotfall tallow sig_tallow_borrow " +
  "lancet sig_lancet_keelrush brume sig_brume_fogbound cairn sig_cairn_waymark " +
  "toll sig_toll_terms aurora sig_aurora_waylight hush sig_hush_suspend " +
  "breakwater sig_breakwater_breakline patch sig_patch_up coil sig_brace " +
  "loom sig_link_line spark sig_tag fuse sig_scatterburst " +
  "glint sig_ricochet zip sig_slipstream hook sig_grapple " +
  "rook sig_lunge volt sig_volt_capacitor relay sig_relay_orders " +
  "bastion sig_bastion_battery ram sentinel architect sig_architect_siege " +
  "tappet sig_tappet_piston gantry sig_gantry_hoist fresnel sig_fresnel_lens " +
  "solder sig_solder_jumper ohm sig_ohm_ground caisson sig_caisson_plate " +
  "parallax sig_parallax_cross gyre sig_gyre_turntable longcoil sig_longcoil_slow " +
  "crossbar sig_crossbar_forward vesper sig_vesper_seed mycel sig_mycel_web " +
  "leech sig_leech_drain oracle sig_oracle_vision wisp sig_wisp_rift " +
  "brood sig_brood_pool thorn sig_thorn_snare maw sig_maw_bite " +
  "prism sig_prism_ray molt sig_molt_shed nexus sig_nexus_fold " +
  "eclipse sig_eclipse_nova stalker carapace grafter sig_grafter_husk " +
  "tick sig_tick_vein puffball sig_puffball_burst barnacle sig_barnacle_cement " +
  "pitcher sig_pitcher_nectar cuckoo sig_cuckoo_egg vector sig_vector_flyby " +
  "lichen sig_lichen_skin cordyx sig_cordyx_walk gulper sig_gulper_swallow " +
  "nightcap sig_nightcap_chain pip sig_pip_scamper hazel sig_hazel_harvest " +
  "bramble sig_bramble_wall flint sig_flint_slingshot tuck sig_tuck_rob " +
  "willow sig_willow_trail scout sig_scout_signal burrow sig_burrow_tunnel " +
  "oak sig_oak_shelter nib sig_nib_cache maple sig_maple_trade " +
  "kingnut sig_kingnut_decree scrapper dart waykeeper sig_waykeeper_decoy " +
  "cleaver sig_cleaver_yank teasel sig_teasel_goad filbert sig_filbert_bait " +
  "juniper sig_juniper_drop bracken sig_bracken_burst sumac sig_sumac_spoils " +
  "hickory sig_hickory_deadfall yarrow sig_yarrow_wrong tamarack sig_tamarack_acorn " +
  "outrider sig_outrider_ride sig_siphon sig_intercept sig_reel_in sig_pulse " +
  "sig_primer sig_consume_signal sig_snatch sig_repulsor sig_backstep cmd_dash " +
  "cmd_strike cmd_shove cmd_swap cmd_guard cmd_mark cmd_bolt " +
  "cmd_repair cmd_cleanse cmd_jam sig_volt_arc sig_relay_gate sig_bastion_siege " +
  "sig_vesper_bloom sig_mycel_grow sig_leech_harvest sig_oracle_doom sig_wisp_veil sig_brood_chorus " +
  "sig_thorn_barb sig_maw_tug sig_prism_shell sig_molt_adapt sig_nexus_awakening sig_eclipse_dark " +
  "sig_pip_pocket sig_hazel_feast sig_bramble_stampede sig_flint_bomb sig_tuck_ransom sig_willow_rally " +
  "sig_scout_ambush sig_burrow_trap sig_oak_ram sig_nib_volley sig_maple_pantry sig_kingnut_crown " +
  "fac_overcharge fac_discharge fac_grid fac_vent fac_reboot fac_rail " +
  "fac_seed fac_bloom fac_rupture fac_tendrils fac_exchange fac_miasma " +
  "fac_forage fac_barrage fac_picnic fac_pincer fac_rally fac_cache " +
  "build_relay_pylon build_charge_generator build_arc_turret build_phase_gate build_spore_organ build_mycel_root " +
  "build_tunnel_entrance build_acorn_cache sig_flurry_snowball sig_sleet_read sig_rimeguard_shelter sig_icicle_cut " +
  "sig_snowcap_blanket sig_drift_froststep sig_hail_hailstone sig_permafrost_avalanche sig_glaze_compress sig_whiteout_veil " +
  "sig_hoarfang_howl sig_meltwick_glow fac_rime_frostbite fac_rime_flashfreeze fac_rime_icebolt fac_rime_shatter " +
  "fac_rime_snowdrift fac_rime_shelter fac_rime_slide fac_rime_whiteout mechanarch matriarch " +
  "kingbriar wintermere"
).split(' ').map((id,index)=>[id,index]))
// Keep the original 290 slots stable for saved battles. The family catalog
// uses the same painting for retained orders and a new sheet for new moves.
const additionalOrders = [
  'family_ram', 'family_sentinel', 'family_architect', 'family_loom', 'family_glint', 'family_relay',
  'family_spark', 'family_crossbar', 'family_zip', 'family_scrapper', 'family_dart', 'family_teasel',
  'family_waykeeper', 'family_scout', 'family_tuck', 'family_bracken', 'family_hickory', 'family_nib',
  'family_carapace', 'family_thorn', 'family_prism', 'family_cuckoo', 'family_eclipse', 'family_nexus',
  'family_molt', 'family_grafter', 'family_mycel', 'family_tusk', 'family_tallow', 'family_brume',
  'family_whiteout', 'family_willow', 'family_burrow', 'family_kingnut', 'family_sumac'
]
additionalOrders.forEach((id,i)=>paintings.set(id,7*42+i))
for(const [id,source] of Object.entries({
  family_parallax: 'sig_parallax_cross',
  family_patch: 'sig_patch_up',
  family_volt: 'sig_volt_capacitor',
  family_coil: 'sig_brace',
  family_bastion: 'sig_bastion_battery',
  family_solder: 'sig_solder_jumper',
  family_hook: 'sig_grapple',
  family_gantry: 'sig_gantry_hoist',
  family_rook: 'sig_lunge',
  family_gyre: 'sig_gyre_turntable',
  family_ohm: 'sig_ohm_ground',
  family_brood: 'sig_brood_pool',
  family_oracle: 'sig_oracle_vision',
  family_vesper: 'sig_vesper_seed',
  family_puffball: 'sig_puffball_burst',
  family_tick: 'sig_tick_vein',
  family_cordyx: 'sig_cordyx_walk',
  family_nightcap: 'sig_nightcap_chain',
  family_gulper: 'sig_gulper_swallow',
  family_barnacle: 'sig_barnacle_cement',
  family_leech: 'sig_leech_drain',
  family_lichen: 'sig_lichen_skin',
  family_filbert: 'sig_filbert_bait',
  family_bramble: 'sig_bramble_wall',
  family_cleaver: 'sig_cleaver_yank',
  family_pip: 'sig_pip_scamper',
  family_maple: 'sig_maple_trade',
  family_hazel: 'sig_hazel_harvest',
  family_juniper: 'sig_juniper_drop',
  family_oak: 'sig_oak_shelter',
  family_flurry: 'sig_flurry_pounce',
  family_icicle: 'sig_icicle_pierce',
  family_sleet: 'sig_sleet_feather',
  family_hail: 'sig_hail_storm',
  family_hoarfang: 'sig_hoarfang_fang',
  family_glaze: 'sig_glaze_polish',
  family_cairn: 'sig_cairn_waymark',
  family_breakwater: 'sig_breakwater_breakline',
  family_rimeguard: 'sig_rimeguard_shell',
  family_permafrost: 'sig_permafrost_fist',
  family_auger: 'sig_auger_borehole',
  family_sextant: 'sig_sextant_plotfall',
  family_aurora: 'sig_aurora_waylight',
  family_toll: 'sig_toll_terms',
  family_hush: 'sig_hush_suspend',
  family_fresnel: 'sig_fresnel_lens',
  family_flint: 'sig_flint_slingshot',
  family_maw: 'sig_maw_bite',
  family_lancet: 'sig_lancet_keelrush',
  family_longcoil: 'sig_longcoil_slow',
  family_snowcap: 'sig_snowcap_cocoa',
  family_wisp: 'sig_wisp_rift',
  family_drift: 'sig_drift_skate',
  family_outrider: 'sig_outrider_ride',
  family_skiff: 'sig_skiff_towline'
}).map(([id],i)=>[id,i]))paintings.set(id,7*42+additionalOrders.length+source)
// Each of these family orders now has its own Style A painting after the 35 above (sheets 8 and 9).
// Crew circles in the battle row: Style A faces, 10 across in crew-faces.webp.
const faces=new Map((
  "patch coil loom spark glint zip hook rook volt relay " +
  "bastion vesper mycel leech oracle wisp brood thorn maw prism " +
  "molt nexus eclipse pip hazel bramble flint tuck willow scout " +
  "burrow oak nib maple kingnut ram sentinel architect carapace grafter " +
  "scrapper dart waykeeper flurry sleet rimeguard icicle snowcap drift hail " +
  "permafrost glaze whiteout hoarfang gantry fresnel solder ohm parallax gyre " +
  "longcoil crossbar tick puffball barnacle cuckoo lichen cordyx gulper nightcap " +
  "cleaver teasel filbert juniper bracken sumac hickory outrider tusk skiff " +
  "auger sextant tallow lancet brume cairn toll aurora hush breakwater"
).split(' ').map((id,index)=>[id,index]))
export function crewFace(id) {
  const index=faces.get(id)
  if(index==null)return null
  const xy=(index%10*100/9).toFixed(4)+'% '+(Math.floor(index/10)*100/(9-1)).toFixed(4)+'%'
  return `<span class="crew-portrait" aria-hidden="true" style="background-position:${xy}"></span>`
}
export function painting(id) {
  const index=paintings.get(id)
  if(index==null)return null
  const page=Math.floor(index/42)
  const pos=(n,span)=>((n*296+4)*100/span).toFixed(5)+'%'
  const xy=pos(index%6,1488)+' '+pos(Math.floor(index/6)%7,1784)
  return `<div class="fc-oil fc-sheet-${page}" aria-hidden="true"><div class="ferry-card-subject" style="background-position:${xy}"></div></div>`
}

const e01 = new Set(['patch','pip','rimeguard','vesper'])
function landscape(faction) {
  return Object.hasOwn(realm,faction) ? realm[faction] : realm.neutral
}

export function crewCard(character, cost, rarity, lives = null, level = 0) {
  const [scene, sky, base] = landscape(character.faction)
  const face=painting(character.id)
  if(face)return frame('crew',character,cost,rarity,lives,base,face,level)
  const portrait = e01.has(character.id) ?
    '<div class="ferry-card-subject ferry-card-atlas"></div>' :
    `<div class="ferry-card-subject ferry-card-portrait">${crewPortrait(character.id)}</div>`
  const setting=crewPlace(character.id)
  const stage=setting ? svg('0 0 72 90','ferry-card-scene',setting.art) : svg('0 0 96 90','ferry-card-scene',scenes[scene])
  const art = `<div class="ferry-card-art" style="background:${setting?.sky||sky}">${stage}${portrait}</div>`
  return frame('crew',character,cost,rarity,lives,base,art,level)
}

// Older signatures without a printed faction use the owner's colors.
const inheritedFaction={"sig_brace": "robots", "sig_link_line": "robots", "sig_tag": "robots", "sig_scatterburst": "robots", "sig_ricochet": "robots", "sig_slipstream": "robots", "sig_grapple": "robots", "sig_lunge": "robots"}
export function orderCard(card,cost,rarity,level = 0) {
  if(!card.faction && Object.hasOwn(inheritedFaction,card.id))card={...card,faction:inheritedFaction[card.id]}
  const [,sky,base,hill] = landscape(card.faction)
  const face=painting(card.id)
  if(face)return frame('order',card,cost,rarity,null,base,face,level)
  return illustratedOrder(card,cost,rarity,level,sky,base,hill)
}

// The Practice ticket consumes the vector target, independently of card art.
export function practiceTarget(card) {
  const [,sky,base,hill]=landscape(card.faction)
  return illustratedOrder(card,1,undefined,0,sky,base,hill)
}

function illustratedOrder(card,cost,rarity,level,sky,base,hill) {
  const design = Object.hasOwn(painted,card.id) ? painted[card.id] : null
  const [place,subject]=design ? [] : orderPlate(card)||[]
  const symbol = design ? group('translate(1 15) scale(.90 .84)',design[0]) :
    subject || group('translate(34 54)',shield)
  const foot = design?.[3] || place?.ground || base
  const setting = place ? place.art :
    disc(32,42,26,'#ffe7af') + path('#ffedc8','M2 22L20 18 42 20ZM41 27L69 24 58 27Z') +
    path(design?.[2] || hill,'M0 55Q16 60 30 74Q44 60 72 58V94H0Z')
  const art = svg('0 2 72 136','ferry-card-scene',
    path(design?.[1] || place?.sky || sky,'M0 7Q0 2 5 2H67Q72 2 72 7V94H0Z') + setting +
    '<g class="ferry-card-subject">' + symbol + '</g>' +
    path(foot,'M0 79Q23 90 44 86Q56 84 72 77V97H0Z') +
    path(gold,'M5 89L25 91 9 91ZM49 90L68 86 63 89Z'))
  return frame('order',card,cost,rarity,null,foot,art,level)
}
