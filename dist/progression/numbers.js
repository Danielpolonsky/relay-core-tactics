// These printed magnitudes were implicit literals in the legacy engine; listed values are level ONE.
// Every entry has an actual matching read site, not just a number for the collection card.
export const PASSIVE_BASE={
 mender:{heal:1},frostMender:{heal:1},shieldShare:{sharedShield:1},runnerShield:{shield:1},shieldStart:{shield:1},poweredArmor:{shield:1},colonyArmor:{shield:1},thawShield:{shield:1},safePassage:{shield:1},
 armor:{reduction:1},counterfire:{counterDamage:1},infectious:{spores:1},contagion:{spores:1},flankStrike:{bonusDamage:1},icebreaker:{bonusDamage:1},demolition:{bonusDamage:1},runningShot:{pierce:1},frostTouch:{chill:1}};
export const STRUCTURE_BASE={pylon:{shield:1},cache:{heal:1},root:{heal:2},organ:{spores:1},turret:{damage:2},cannon:{damage:3},decoy:{damage:2},gate:{shield:1}};
export function implicitBaseline(def,path,source){
 const [block,field]=path.split('.');if(supportedGate(def.id,path))return 0;return block==='passive'?PASSIVE_BASE[def.passive?.type]?.[field]:block==='building'?STRUCTURE_BASE[source.get(def.effect?.buildingId)?.d.kind]?.[field]:undefined;
}

// Revised tactical progression trades added reach, extra marked targets and zero-to-freeze casts
// for small context-specific rewards. These key pairs must match the actual card, never inferred by title.
export const CONDITIONAL_TAGS={
 guardOnIsolatedMark:['sig_tag'],guardOnAllyCross:['sig_slipstream','fac_rime_slide'],guardOnShortMove:['cmd_dash','sig_pip_scamper'],
 guardOnSuccessfulPush:['cmd_shove'],shieldOnAllySwap:['cmd_swap'],guardOnCompletedSwap:['sig_nexus_fold','sig_maple_trade'],
 stripOnMarkedTarget:['sig_scout_signal'],guardOnVent:['fac_vent'],shieldOnCleanse:['fac_reboot'],stripOnRoot:['fac_tendrils'],
 guardOnDoubleRefresh:['fac_rally'],stripShieldOnCold:['sig_flurry_pounce','sig_sleet_feather','sig_whiteout_deepfreeze','sig_whiteout_veil','sig_hoarfang_howl','fac_rime_flashfreeze','fac_rime_snowdrift','fac_rime_whiteout'],
 guardOnActualThaw:['sig_drift_froststep','sig_meltwick_trail'],stripOnSaturatedSpore:['matriarch']};
import {roster} from '../family/catalog.js';
export const supportedGate=(id,path)=>path==='progression.guardOnMarkedCast'
 ?id.startsWith('family_')&&roster(id.slice(7))?.signature.id===id
 :path.startsWith('progression.')&&CONDITIONAL_TAGS[path.slice(12)]?.includes(id);
