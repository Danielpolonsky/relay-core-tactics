// Collection rarity selects the discovery threshold and copy curve.
// It does not change printed energy costs or deck limits.
// Common/uncommon represent fundamentals; rare/epic mark specialized and swing
// plays; legendary marks signature faction moments and the four generals.
function fromTiers(tiers) {
  const map = Object.create(null);
  for (const [tier, ids] of Object.entries(tiers)) {
    for (const id of ids) {
      if (Object.prototype.hasOwnProperty.call(map, id)) {
        throw new Error(`Duplicate rarity assignment for ${id}`);
      }
      map[id] = tier;
    }
  }
  return Object.freeze(map);
}

export const RARITY_TIERS = Object.freeze(['common', 'uncommon', 'rare', 'epic', 'legendary']);

export const RARITY_META = Object.freeze({
  common: Object.freeze({ id: 'common', label: 'Common', shape: 'circle', color: '#676461', ink: '#fffaf2', light: '#d8d0c4' }),
  uncommon: Object.freeze({ id: 'uncommon', label: 'Uncommon', shape: 'shield', color: '#316d3b', ink: '#f8fff1', light: '#acd08d' }),
  rare: Object.freeze({ id: 'rare', label: 'Rare', shape: 'diamond', color: '#245ca5', ink: '#f4fbff', light: '#9ccbff' }),
  epic: Object.freeze({ id: 'epic', label: 'Epic', shape: 'hex', color: '#74508d', ink: '#fff6ff', light: '#d9acec' }),
  legendary: Object.freeze({ id: 'legendary', label: 'Legendary', shape: 'crown', color: '#e9a53a', ink: '#362108', light: '#ffe3a2' }),
});

// New standalone constructions share one rarity with their printed order.
// Only the order can drop or spend copies. Builder-only structures are units below.
const forts = {
  common: ['shell_nursery', 'briar_fence', 'rime_spire'],
  uncommon: ['nut_granary', 'hearth_lodge', 'snow_bastion'],
  rare: ['tendril_pit', 'quill_ballista', 'shard_mortar'],
  epic: ['signal_press', 'fang_bloom', 'weather_station'],
};
const constructionCards = tier => forts[tier].map(id => 'build_' + id);

export const CARD_RARITY = fromTiers({
  common: [
    ...constructionCards('common'),
    // Family orders keep the rarity of the order they replace.
    'family_spark', 'family_patch', 'family_volt', 'family_bastion', 'family_gantry',
    'family_ram', 'family_vesper', 'family_puffball', 'family_tick', 'family_barnacle',
    'family_bramble', 'family_pip', 'family_hazel', 'family_nib', 'family_glaze',
    'family_fresnel', 'family_flint', 'family_scrapper', 'family_tusk', 'family_sentinel',
    'family_dart',
    'sig_sprat_windward',
    'sig_tusk_shoulder',
    'sig_pitcher_nectar',
    'sig_barnacle_cement',
    'sig_puffball_burst',
    'sig_tick_vein',
    'sig_fresnel_lens',
    'sig_gantry_hoist',
    'sig_tappet_piston',
    'build_acorn_cache', 'build_relay_pylon', 'cmd_dash', 'cmd_guard', 'cmd_repair',
    'cmd_shove', 'cmd_swap', 'fac_forage', 'fac_overcharge', 'fac_pincer', 'fac_rail',
    'fac_rime_frostbite', 'fac_rime_shelter', 'fac_rime_slide', 'fac_seed', 'fac_vent',
    'sig_bastion_battery', 'sig_bramble_wall', 'sig_brood_chorus', 'sig_flint_slingshot',
    'sig_flurry_snowball', 'sig_glaze_compress', 'sig_glaze_polish', 'sig_hail_hailstone',
    'sig_hazel_harvest', 'sig_molt_adapt', 'sig_nib_cache', 'sig_patch_up', 'sig_pip_scamper',
    'sig_primer', 'sig_prism_shell', 'sig_repulsor', 'sig_rimeguard_shelter',
    'sig_scout_ambush', 'sig_sleet_read', 'sig_tag', 'sig_vesper_seed', 'sig_volt_capacitor',
  ],
  uncommon: [
    ...constructionCards('uncommon'),
    // Family orders keep the rarity of the order they replace.
    'family_relay', 'family_coil', 'family_solder', 'family_hook', 'family_rook', 'family_ohm',
    'family_brood', 'family_oracle', 'family_cuckoo', 'family_nexus', 'family_grafter',
    'family_teasel', 'family_filbert', 'family_cleaver', 'family_burrow', 'family_maple',
    'family_scout', 'family_tuck', 'family_juniper', 'family_flurry', 'family_sleet',
    'family_auger', 'family_tallow', 'family_sextant', 'family_brume', 'family_lancet',
    'family_willow', 'family_carapace', 'family_snowcap', 'family_thorn', 'family_drift',
    'family_skiff',
    'sig_brume_fogbound',
    'sig_lancet_keelrush',
    'sig_tallow_borrow',
    'sig_sextant_plotfall',
    'sig_auger_borehole',
    'sig_skiff_towline',
    'sig_juniper_drop',
    'sig_filbert_bait',
    'sig_teasel_goad',
    'sig_cleaver_yank',
    'sig_cuckoo_egg',
    'sig_caisson_plate',
    'sig_ohm_ground',
    'sig_solder_jumper',
    'build_charge_generator', 'build_mycel_root', 'build_spore_organ', 'cmd_bolt',
    'cmd_cleanse', 'cmd_mark', 'cmd_strike', 'fac_barrage', 'fac_bloom', 'fac_picnic',
    'fac_reboot', 'fac_rime_flashfreeze', 'fac_rime_icebolt', 'fac_rime_snowdrift',
    'fac_tendrils', 'sig_backstep', 'sig_bastion_siege', 'sig_brace', 'sig_bramble_stampede',
    'sig_brood_pool', 'sig_burrow_trap', 'sig_burrow_tunnel', 'sig_consume_signal',
    'sig_drift_froststep', 'sig_drift_skate', 'sig_flint_bomb', 'sig_flurry_pounce',
    'sig_grafter_husk', 'sig_grapple', 'sig_icicle_cut', 'sig_intercept', 'sig_lunge',
    'sig_maple_pantry', 'sig_maple_trade', 'sig_maw_tug', 'sig_meltwick_trail',
    'sig_nexus_fold', 'sig_nib_volley', 'sig_oracle_vision', 'sig_pip_pocket', 'sig_pulse',
    'sig_relay_orders', 'sig_scout_signal', 'sig_siphon', 'sig_sleet_feather',
    'sig_snowcap_cocoa', 'sig_thorn_barb', 'sig_thorn_snare', 'sig_tuck_rob',
    'sig_willow_trail', 'sig_wisp_veil',
  ],
  rare: [
    ...constructionCards('rare'),
    // Family orders keep the rarity of the order they replace.
    'family_loom', 'family_glint', 'family_parallax', 'family_prism', 'family_molt',
    'family_mycel', 'family_leech', 'family_lichen', 'family_hickory', 'family_bracken',
    'family_waykeeper', 'family_kingnut', 'family_sumac', 'family_oak', 'family_icicle',
    'family_hoarfang', 'family_cairn', 'family_rimeguard', 'family_permafrost',
    'family_whiteout', 'family_toll', 'family_maw', 'family_zip', 'family_wisp',
    'sig_toll_terms',
    'sig_cairn_waymark',
    'sig_hickory_deadfall',
    'sig_sumac_spoils',
    'sig_bracken_burst',
    'sig_lichen_skin',
    'sig_vector_flyby',
    'sig_parallax_cross',
    'build_arc_turret', 'build_tunnel_entrance', 'fac_cache', 'fac_discharge', 'fac_exchange',
    'fac_rally', 'fac_rime_shatter', 'fac_rupture', 'sig_eclipse_dark', 'sig_hoarfang_fang',
    'sig_icicle_pierce', 'sig_kingnut_decree', 'sig_leech_drain', 'sig_leech_harvest',
    'sig_link_line', 'sig_maw_bite', 'sig_meltwick_glow', 'sig_molt_shed', 'sig_mycel_web',
    'sig_oak_ram', 'sig_oak_shelter', 'sig_permafrost_fist', 'sig_prism_ray', 'sig_reel_in',
    'sig_ricochet', 'sig_rimeguard_shell', 'sig_slipstream', 'sig_snatch',
    'sig_snowcap_blanket', 'sig_tuck_ransom', 'sig_vesper_bloom', 'sig_volt_arc',
    'sig_waykeeper_decoy', 'sig_whiteout_deepfreeze', 'sig_whiteout_veil', 'sig_wisp_rift',
  ],
  epic: [
    ...constructionCards('epic'),
    // Family orders keep the rarity of the order they replace.
    'family_architect', 'family_gyre', 'family_cordyx', 'family_gulper', 'family_hail',
    'family_aurora', 'family_hush', 'family_longcoil',
    'sig_hush_suspend',
    'sig_aurora_waylight',
    'sig_tamarack_acorn',
    'sig_yarrow_wrong',
    'sig_gulper_swallow',
    'sig_cordyx_walk',
    'sig_longcoil_slow',
    'sig_gyre_turntable',
    'cmd_jam', 'fac_grid', 'fac_miasma', 'fac_rime_whiteout', 'sig_architect_siege',
    'sig_hail_storm', 'sig_hazel_feast', 'sig_hoarfang_howl', 'sig_mycel_grow',
    'sig_nexus_awakening', 'sig_oracle_doom', 'sig_relay_gate', 'sig_scatterburst',
    'sig_willow_rally',
  ],
  legendary: [
    // Family orders keep the rarity of the order they replace.
    'family_crossbar', 'family_eclipse', 'family_nightcap', 'family_breakwater',
    'family_outrider',
    'sig_breakwater_breakline',
    'sig_outrider_ride',
    'sig_nightcap_chain',
    'sig_crossbar_forward',
    'build_phase_gate', 'sig_eclipse_nova', 'sig_kingnut_crown', 'sig_permafrost_avalanche',
  ],
});

export const UNIT_RARITY = fromTiers({
  common: [
    ...forts.common, 'field_kitchen',
    'sprat',
    'tusk',
    'pitcher',
    'barnacle',
    'puffball',
    'tick',
    'fresnel',
    'gantry',
    'tappet',
    'acorn_cache', 'burrow', 'dart', 'drift', 'flint', 'flurry', 'glaze', 'hazel', 'icicle',
    'meltwick', 'molt', 'mycel', 'nib', 'patch', 'pip', 'ram', 'relay_pylon', 'scout',
    'scrapper', 'sentinel', 'sleet', 'snowcap', 'spark', 'stalker', 'vesper', 'volt', 'willow',
    'wisp', 'zip',
  ],
  uncommon: [
    ...forts.uncommon, 'weld_station', 'brood_lantern',
    'brume',
    'lancet',
    'tallow',
    'sextant',
    'auger',
    'skiff',
    'juniper',
    'filbert',
    'teasel',
    'cleaver',
    'cuckoo',
    'caisson',
    'ohm',
    'solder',
    'bramble', 'brood', 'carapace', 'charge_generator', 'coil', 'fuse', 'grafter', 'hail',
    'hoarfang', 'hook', 'leech', 'living_husk', 'loom', 'maple', 'mycel_root', 'nexus',
    'oracle', 'rook', 'spore_organ', 'thorn', 'tuck', 'waykeeper',
  ],
  rare: [
    ...forts.rare, 'ice_cairn', 'hail_bell',
    'toll',
    'cairn',
    'hickory',
    'sumac',
    'bracken',
    'lichen',
    'vector',
    'parallax',
    'arc_turret', 'architect', 'decoy_drey', 'glint', 'maw', 'oak', 'prism', 'relay',
    'rimeguard', 'tunnel_entrance', 'whiteout',
  ],
  epic: [
    ...forts.epic,
    'hush',
    'aurora',
    'tamarack',
    'yarrow',
    'gulper',
    'cordyx',
    'longcoil',
    'gyre',
    'bastion', 'eclipse', 'kingnut', 'permafrost', 'siege_cannon',
  ],
  legendary: [
    'breakwater',
    'outrider',
    'nightcap',
    'crossbar',
    'kingbriar', 'matriarch', 'mechanarch', 'phase_gate', 'wintermere',
  ],
});

// Basic and general actions are not deck cards. basic_thaw is a UI-only alias.
export const ORDER_RARITY = fromTiers({
  common: [
    'basic_handoff', 'basic_jab', 'basic_step', 'basic_thaw',
  ],
  uncommon: [],
  rare: [],
  epic: [],
  legendary: [
    'general_kingbriar', 'general_matriarch', 'general_mechanarch', 'general_wintermere',
  ],
});

const byKind = Object.freeze(Object.assign(Object.create(null), {
  card: CARD_RARITY, cards: CARD_RARITY,
  unit: UNIT_RARITY, units: UNIT_RARITY,
  character: UNIT_RARITY, creature: UNIT_RARITY, crew: UNIT_RARITY,
  general: UNIT_RARITY, building: UNIT_RARITY,
  order: ORDER_RARITY,
}));

// Pass a printed card definition ID, a character/structure definition ID,
// or an engine order ID. In-match instance IDs are not definition IDs.
export function getRarity(kind, id) {
  if (typeof kind !== 'string' || typeof id !== 'string') return null;
  return byKind[kind]?.[id] ?? null;
}

export function getRarityMeta(kind, id) {
  const tier = getRarity(kind, id);
  return tier === null ? null : RARITY_META[tier];
}
