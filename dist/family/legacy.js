// Release 80182a0 signature IDs, keyed by crew. Legacy records remain valid
// for replay, Heist and earned progression. null means no prior signature.
import {migrateTraining} from '../progression/family-save.js';
export const FAMILY_VERSION=1;
export const familyId=crew=>'family_'+crew;
export const ACTIVE=Object.freeze({
 loom:"sig_link_line",glint:"sig_ricochet",relay:"sig_relay_orders",parallax:"sig_parallax_cross",
 crossbar:"sig_crossbar_forward",spark:"sig_tag",patch:"sig_patch_up",architect:"sig_architect_siege",
 volt:"sig_volt_capacitor",coil:"sig_brace",bastion:"sig_bastion_battery",solder:"sig_solder_jumper",
 hook:"sig_grapple",gantry:"sig_gantry_hoist",ram:null,rook:"sig_lunge",gyre:"sig_gyre_turntable",
 ohm:"sig_ohm_ground",brood:"sig_brood_pool",oracle:"sig_oracle_vision",vesper:"sig_vesper_seed",
 puffball:"sig_puffball_burst",prism:"sig_prism_ray",tick:"sig_tick_vein",cordyx:"sig_cordyx_walk",
 cuckoo:"sig_cuckoo_egg",eclipse:"sig_eclipse_nova",nightcap:"sig_nightcap_chain",nexus:"sig_nexus_fold",
 molt:"sig_molt_shed",gulper:"sig_gulper_swallow",grafter:"sig_grafter_husk",mycel:"sig_mycel_web",
 barnacle:"sig_barnacle_cement",leech:"sig_leech_drain",lichen:"sig_lichen_skin",teasel:"sig_teasel_goad",
 filbert:"sig_filbert_bait",hickory:"sig_hickory_deadfall",bramble:"sig_bramble_wall",
 cleaver:"sig_cleaver_yank",bracken:"sig_bracken_burst",burrow:"sig_burrow_tunnel",
 waykeeper:"sig_waykeeper_decoy",pip:"sig_pip_scamper",maple:"sig_maple_trade",scout:"sig_scout_signal",
 tuck:"sig_tuck_rob",hazel:"sig_hazel_harvest",kingnut:"sig_kingnut_decree",juniper:"sig_juniper_drop",
 sumac:"sig_sumac_spoils",oak:"sig_oak_shelter",nib:"sig_nib_cache",flurry:"sig_flurry_pounce",
 icicle:"sig_icicle_pierce",sleet:"sig_sleet_feather",hail:"sig_hail_storm",hoarfang:"sig_hoarfang_fang",
 glaze:"sig_glaze_polish",cairn:"sig_cairn_waymark",breakwater:"sig_breakwater_breakline",
 rimeguard:"sig_rimeguard_shell",permafrost:"sig_permafrost_fist",auger:"sig_auger_borehole",
 tallow:"sig_tallow_borrow",sextant:"sig_sextant_plotfall",aurora:"sig_aurora_waylight",
 whiteout:"sig_whiteout_deepfreeze",toll:"sig_toll_terms",hush:"sig_hush_suspend",brume:"sig_brume_fogbound",
 fresnel:"sig_fresnel_lens",flint:"sig_flint_slingshot",scrapper:null,maw:"sig_maw_bite",
 lancet:"sig_lancet_keelrush",longcoil:"sig_longcoil_slow",willow:"sig_willow_trail",tusk:"sig_tusk_shoulder",
 carapace:null,snowcap:"sig_snowcap_cocoa",thorn:"sig_thorn_snare",sentinel:null,zip:"sig_slipstream",
 dart:null,wisp:"sig_wisp_rift",drift:"sig_drift_skate",outrider:"sig_outrider_ride",skiff:"sig_skiff_towline"
});
// The ten legacy crew keep their original IDs, signatures and progress.
export const RESERVE=Object.freeze({
 caisson:"sig_caisson_plate",fuse:"sig_scatterburst",meltwick:"sig_meltwick_trail",
 pitcher:"sig_pitcher_nectar",sprat:"sig_sprat_windward",stalker:null,tamarack:"sig_tamarack_acorn",
 tappet:"sig_tappet_piston",vector:"sig_vector_flyby",yarrow:"sig_yarrow_wrong"
});
export const isReserve=id=>Object.hasOwn(RESERVE,id);

// The collection schema and match version are independent. Only inspect the
// top-level inventory. A battle, receipt or sealed reward is historical data.
function supported(version){
 if(version!==undefined&&version!==0&&version!==FAMILY_VERSION)
  throw Error('Unsupported family version. Saved data was not changed.');
}
const activeIds=Object.keys(ACTIVE);
export function migrateCollection(c,s){
 if(c.familyVersion!==FAMILY_VERSION)return s;
 supported(s.familyVersion);
 if(s.version!==1||!s.items||typeof s.items!=='object'||Array.isArray(s.items))
  throw Error('Unsupported collection. Saved data was not changed.');
 // Scan even a stamped save. A partial import or an older writer may have
 // supplied a crew member without its family order. No grant for discovery.
 let items=s.items;
 for(const id of activeIds){
  if(!Object.hasOwn(items,id))continue;
  const key=familyId(id),row=c.byId[key],old=ACTIVE[id];
  if(!row?.collectible||row.ownerId!==id||c.byId[id]?.signatureIds?.[0]!==key)
   throw Error('Missing family order for '+id);
  const prior=old&&items[old],current=items[key],level=prior?.level??1;
  // Old evolution IDs and copies remain on the original collectible. They
  // stay separate from the new effects. Training debits the shared budget once.
  if(current&&current.level>=level)continue;
  if(items===s.items)items={...items};
  items[key]=current?{...current,level}:{level,copies:0,unlockedEvolutions:[]};
 }
 const linked=items===s.items?s:{...s,items};
 const next=migrateTraining(c,linked);
 if(next===s&&s.familyVersion===FAMILY_VERSION)return s;
 if(!Number.isSafeInteger(s.revision)||s.revision<0||s.revision===Number.MAX_SAFE_INTEGER)
  throw Error('Invalid collection revision');
 return {...next,familyVersion:FAMILY_VERSION,revision:s.revision+1};
}

// Only complete, validated release recipes can be projected into family play.
// Never pass the result to a collection grant or use it to reconstruct a match.
// Null means that the recipe needs attention. Keep the stored original.
export function migrateDeck(E,d,{owns=()=>true}={}){
 if(E.C.familyVersion!==FAMILY_VERSION)return d;
 if(!Array.isArray(d?.characters)||!Array.isArray(d.commonCards))return null;
 supported(d.familyVersion);
 const ids=d.characters;
 if(ids.length===3)return E.withLegacy(()=>valid(E,d,3)?d:null);
 if(ids.length!==4)return null;
 if(valid(E,d,4))return d.familyVersion===FAMILY_VERSION?d:{...d,familyVersion:FAMILY_VERSION};
 let faction=E.withLegacy(()=>valid(E,d,4)&&E.factionOf(d));
 // Interrupted conversion may already have trimmed common slots. Require
 // four distinct release crew from one faction. Validate all ten orders
 // against the resulting family recipe below, without filling anything.
 if(!faction&&d.commonCards.length===10&&new Set(ids).size===4){
  const original=ids.map(id=>E.C.legacy?.characters.find(u=>u.id===id)?.faction);
  if(original.every(f=>f===original[0]))faction=original[0];
 }
 if(!faction||d.faction&&d.faction!==faction)return null;
 const characters=[...ids],commonCards=d.commonCards.slice(0,10);
 const units=E.C.characters.filter(u=>u.active&&u.faction===faction);
 // Keep the first two neutrals and every active faction member in place.
 // Prefer the corresponding authored replacement when the lineup matches.
 // Two old Bloom presets had identical crew. Their orders distinguish them.
 const matches=E.C.legacy?.assaultPresets?.filter(p=>p.characters.every((id,i)=>id===ids[i]))??[];
 const before=matches.find(p=>p.id===d.id)??matches.find(p=>p.commonCards.length===d.commonCards.length&&
  p.commonCards.every((id,i)=>id===d.commonCards[i]))??matches.at(-1);
 const after=before&&E.C.assaultPresets.find(p=>p.id===before.id);
 let neutrals=0;
 for(const [i,id] of ids.entries()){
  if(!isReserve(id)&&(E.CH[id].faction!=='neutral'||++neutrals<=2))continue;
  const choices=[after?.characters[i],...units.map(u=>u.id)];
  const replacement=choices.find(k=>E.CH[k]?.active&&E.CH[k].faction===faction&&!characters.includes(k)&&owns(k));
  if(!replacement)return null;
  characters[i]=replacement;
 }
 const next={...d,familyVersion:FAMILY_VERSION,characters,commonCards,
  legacyRecipe:d.legacyRecipe??{characters:[...ids],commonCards:[...d.commonCards]}};
 return valid(E,next,4)?next:null;
}
function valid(E,d,size){
 try{
  E.validateDeck(d,{size});
  const faction=E.factionOf(d);
  return (!d.faction||d.faction===faction)&&(!d.generalId||E.C.generals.some(g=>g.faction===faction&&g.id===d.generalId));
 }catch{return false;}
}
