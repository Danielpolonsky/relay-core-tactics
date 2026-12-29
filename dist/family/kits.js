// Family starter grants and Assault preset data. Pure data plus pure helpers:
// no engine import, no storage, no clock. Heist presets and saved decks are never touched.

// Six crew per faction unlock. Crew signatures follow the crew through the collection.
export const FAMILY_KITS=Object.freeze({
 robots:{'deckId':'assault_robots_easy','crew':['patch','zip','ram','sentinel','coil','spark'],'orders':['fac_overcharge','fac_vent']},
 aliens:{'deckId':'assault_bloom_signal','crew':['vesper','leech','carapace','brood','mycel','oracle'],'orders':['fac_seed','fac_rupture']},
 squirrels:{'deckId':'assault_squirrels_easy','crew':['pip','hazel','oak','dart','flint','scout'],'orders':['fac_forage','fac_pincer']},
 frost:{'deckId':'assault_frost_hail','crew':['flurry','rimeguard','hail','icicle','drift','glaze'],'orders':['fac_rime_frostbite','fac_rime_slide']},
});

// The four-person lineup and ten shared orders of each authored Assault preset.
export const FAMILY_PRESETS=Object.freeze({
 assault_first_crew:{'characters':['patch','coil','zip','rook'],'commonCards':['cmd_dash','cmd_dash','cmd_strike','cmd_swap','cmd_guard','cmd_shove','cmd_guard','cmd_strike','cmd_shove','cmd_swap']},
 assault_signal_chain:{'characters':['spark','glint','zip','volt'],'commonCards':['cmd_dash','cmd_dash','cmd_strike','cmd_mark','cmd_guard','cmd_cleanse','cmd_guard','cmd_strike','cmd_shove','cmd_shove']},
 assault_recovery_team:{'characters':['patch','loom','hook','coil'],'commonCards':['cmd_dash','cmd_dash','cmd_strike','cmd_shove','cmd_swap','cmd_bolt','cmd_guard','cmd_guard','cmd_strike','cmd_shove']},
 assault_breach_crew:{'characters':['volt','hook','rook','zip'],'commonCards':['cmd_dash','cmd_dash','cmd_strike','cmd_strike','cmd_mark','cmd_cleanse','cmd_guard','cmd_guard','cmd_shove','cmd_shove']},
 assault_circuit_engine:{'characters':['volt','relay','bastion','zip'],'commonCards':['cmd_dash','build_charge_generator','build_arc_turret','fac_discharge','fac_grid','fac_reboot','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_bloom_colony:{'characters':['vesper','mycel','leech','wisp'],'commonCards':['cmd_dash','fac_seed','fac_seed','fac_rupture','fac_exchange','build_spore_organ','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_bloom_rupture:{'characters':['oracle','thorn','maw','vesper'],'commonCards':['cmd_dash','cmd_guard','fac_seed','fac_seed','fac_rupture','fac_miasma','cmd_dash','cmd_guard','cmd_strike','cmd_strike']},
 assault_bloom_rift:{'characters':['wisp','brood','eclipse','thorn'],'commonCards':['cmd_dash','cmd_swap','fac_seed','fac_bloom','fac_tendrils','fac_exchange','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_bramble_pack:{'characters':['pip','hazel','bramble','scout'],'commonCards':['build_tunnel_entrance','build_tunnel_entrance','build_acorn_cache','fac_barrage','fac_picnic','fac_pincer','cmd_dash','cmd_dash','cmd_guard','cmd_guard']},
 assault_bramble_stash:{'characters':['nib','willow','kingnut','oak'],'commonCards':['cmd_dash','cmd_dash','fac_forage','fac_barrage','fac_rally','fac_cache','cmd_guard','cmd_guard','cmd_strike','cmd_strike']},
 assault_bramble_ambush:{'characters':['burrow','scout','tuck','bramble'],'commonCards':['cmd_dash','cmd_bolt','fac_forage','fac_pincer','fac_rally','fac_picnic','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_circuit_foundry:{'characters':['architect','volt','ram','sentinel'],'commonCards':['build_charge_generator','build_arc_turret','build_relay_pylon','cmd_strike','cmd_guard','cmd_dash','cmd_repair','fac_overcharge','fac_reboot','fac_rail']},
 assault_bloom_evolution:{'characters':['grafter','brood','carapace','oracle'],'commonCards':['build_spore_organ','build_mycel_root','fac_seed','fac_seed','fac_rupture','fac_rupture','cmd_dash','cmd_cleanse','fac_exchange','cmd_guard']},
 assault_bramble_paths:{'characters':['waykeeper','scrapper','dart','burrow'],'commonCards':['build_tunnel_entrance','build_tunnel_entrance','build_acorn_cache','cmd_dash','fac_pincer','fac_forage','cmd_swap','cmd_cleanse','fac_barrage','cmd_guard']},
 assault_rime_control:{'characters':['flurry','sleet','rimeguard','snowcap'],'commonCards':['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_whiteout','fac_rime_shelter','cmd_dash','cmd_cleanse','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_rime_shatter:{'characters':['icicle','hoarfang','whiteout','aurora'],'commonCards':['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_shatter','fac_rime_icebolt','cmd_dash','fac_rime_shelter','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 assault_robots_easy:{'characters':['patch','zip','ram','sentinel'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_repair','cmd_swap','cmd_swap']},
 assault_frost_easy:{'characters':['flurry','rimeguard','snowcap','icicle'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_shove','cmd_repair','cmd_repair']},
 assault_squirrels_easy:{'characters':['pip','hazel','oak','dart'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_shove','cmd_repair','cmd_swap']},
 assault_aliens_easy:{'characters':['vesper','leech','carapace','mycel'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_repair','cmd_swap','cmd_swap']},
 assault_frost_hail:{'characters':['flurry','rimeguard','hail','icicle'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_shove','cmd_repair','cmd_repair']},
 assault_bloom_signal:{'characters':['vesper','leech','carapace','brood'],'commonCards':['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_repair','cmd_swap','fac_rupture']},
});

const DESCRIPTIONS={assault_bloom_signal:'Infect a rival with Vesper or Brood. Consume the Spores with Host Rupture for extra damage.'};

// Rosters exactly as release 80182a0 completed them. Older profiles are recognized
// against these, never against the new presets.
export const LEGACY_ROSTERS=Object.freeze({
 robots:[['patch','zip','ram','sentinel','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair','cmd_swap']],
 aliens:[['vesper','leech','carapace','stalker','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair','cmd_swap','fac_rupture'],['vesper','leech','carapace','stalker','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair','cmd_swap']],
 squirrels:[['pip','hazel','oak','dart','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair','cmd_swap']],
 frost:[['flurry','rimeguard','hail','icicle','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair'],['flurry','rimeguard','snowcap','icicle','cmd_dash','cmd_guard','cmd_strike','cmd_shove','cmd_repair']],
});

// Release signatures of the kit crew. Three-crew Heist and old saves stay on the
// old rules, so a new starter owns these too. Ram, Sentinel, Carapace and Dart have none.
export const LEGACY_SIGNATURES=Object.freeze({
 patch:['sig_patch_up'],
 zip:['sig_slipstream'],
 coil:['sig_brace'],
 spark:['sig_tag'],
 vesper:['sig_vesper_seed'],
 leech:['sig_leech_drain'],
 brood:['sig_brood_pool'],
 mycel:['sig_mycel_web'],
 oracle:['sig_oracle_vision'],
 pip:['sig_pip_scamper'],
 hazel:['sig_hazel_harvest'],
 oak:['sig_oak_shelter'],
 flint:['sig_flint_slingshot'],
 scout:['sig_scout_signal'],
 flurry:['sig_flurry_pounce'],
 rimeguard:['sig_rimeguard_shell'],
 hail:['sig_hail_storm'],
 icicle:['sig_icicle_pierce'],
 drift:['sig_drift_skate'],
 glaze:['sig_glaze_polish'],
});

// Reserve crew in authored AI lineups, replaced for new family battles only.
export const BOT_SWAPS=Object.freeze({
 'mirror-coil':{fuse:'volt'},'spark-line':{fuse:'relay'},
 'spore-scout':{stalker:'mycel'},'snow-keep':{meltwick:'aurora'},
});

export const NEUTRAL_CREW=Object.freeze(['fresnel','flint','scrapper','maw','lancet','longcoil','willow','tusk','carapace','snowcap','thorn','sentinel','zip','dart','wisp','drift','outrider','skiff']);
export const isFamilyContent=content=>content?.familyVersion===1;

// Apply after the catalog overlay. Replaces only the lineup, orders and one stale
// description of the existing Assault presets. Returns a new object; safe to repeat.
export function applyFamilyPresets(content){
 if(!isFamilyContent(content))throw Error('Apply the family catalog before family presets');
 const crew=new Map(content.characters.map(c=>[c.id,c]));
 const seen=new Set();
 const assaultPresets=content.assaultPresets.map(src=>{
  const next=FAMILY_PRESETS[src.id];
  if(!next)throw Error('No family preset for '+src.id);
  seen.add(src.id);
  for(const id of next.characters)if(!crew.get(id)||crew.get(id).legacy)throw Error('Reserve or unknown crew in '+src.id+': '+id);
  return {...src,characters:[...next.characters],commonCards:[...next.commonCards],
   ...(DESCRIPTIONS[src.id]?{description:DESCRIPTIONS[src.id]}:{})};
 });
 if(seen.size!==Object.keys(FAMILY_PRESETS).length)throw Error('Assault preset list changed; review family presets');
 return {...content,assaultPresets};
}
