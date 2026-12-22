// Relay rarity catalog: presentation metadata only.
// Based on dist/content.json at 2effb2a62c95116be50162f220487411121bdf65.
// Rarity does not affect game rules, costs, deck limits, or availability.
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

export const CARD_RARITY = fromTiers({
  common: [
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
    'cmd_jam', 'fac_grid', 'fac_miasma', 'fac_rime_whiteout', 'sig_architect_siege',
    'sig_hail_storm', 'sig_hazel_feast', 'sig_hoarfang_howl', 'sig_mycel_grow',
    'sig_nexus_awakening', 'sig_oracle_doom', 'sig_relay_gate', 'sig_scatterburst',
    'sig_willow_rally',
  ],
  legendary: [
    'build_phase_gate', 'sig_eclipse_nova', 'sig_kingnut_crown', 'sig_permafrost_avalanche',
  ],
});

export const UNIT_RARITY = fromTiers({
  common: [
    'acorn_cache', 'burrow', 'dart', 'drift', 'flint', 'flurry', 'glaze', 'hazel', 'icicle',
    'meltwick', 'molt', 'mycel', 'nib', 'patch', 'pip', 'ram', 'relay_pylon', 'scout',
    'scrapper', 'sentinel', 'sleet', 'snowcap', 'spark', 'stalker', 'vesper', 'volt', 'willow',
    'wisp', 'zip',
  ],
  uncommon: [
    'bramble', 'brood', 'carapace', 'charge_generator', 'coil', 'fuse', 'grafter', 'hail',
    'hoarfang', 'hook', 'leech', 'living_husk', 'loom', 'maple', 'mycel_root', 'nexus',
    'oracle', 'rook', 'spore_organ', 'thorn', 'tuck', 'waykeeper',
  ],
  rare: [
    'arc_turret', 'architect', 'decoy_drey', 'glint', 'maw', 'oak', 'prism', 'relay',
    'rimeguard', 'tunnel_entrance', 'whiteout',
  ],
  epic: [
    'bastion', 'eclipse', 'kingnut', 'permafrost', 'siege_cannon',
  ],
  legendary: [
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
