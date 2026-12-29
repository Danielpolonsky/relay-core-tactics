// Authored AI practice rivals, not human accounts. No network identity, rank,
// premium boosts or simulated player histories. These decks are normal legal
// 14-card decks, and the style biases affect search, not the rules engine.
import {BOT_SWAPS} from './family/kits.js';
import * as Engine from './engine.js';
import {C,CH,CA,alive,structures,other,dist,general,isAssault,jabRange,jabPower,speed,frozen,rooted,buildingActive,powered,completeDeck,validateDeck,personalCards,carries,side} from './engine.js';
const weights=['advance','offense','guard','support','control','build','mobility','flank','formation','resource','focus','objective'];
const profile=(id,username,faction,style,difficulty,crew,preferred,priorities,bio,counter)=>Object.freeze({
 id,username,faction,style,difficulty,portrait:crew.split(' ')[0],crew:Object.freeze(crew.split(' ')),
 preferred:Object.freeze(preferred.split(' ')),weights:Object.freeze(Object.fromEntries(weights.map(k=>[k,priorities[k]||0]))),
 bio,counter,
});
export const BOT_PROFILES=Object.freeze([
 profile('copper-rush','CopperRush','robots','Opening rush','easy','zip spark rook relay','cmd_dash cmd_dash cmd_strike fac_overcharge fac_rail cmd_bolt cmd_shove cmd_guard sig_backstep sig_relay_gate cmd_swap cmd_mark',{advance:3,offense:2,mobility:3,objective:1},'A quick-start challenger that sends agile crew ahead of its heavy hitters. It favors early movement and direct pressure over protecting every unit.','Contest the approach early and punish unsupported scouts.'),
 profile('patch-pilot','PatchPilot','robots','Field medic','very-easy','patch loom volt coil','cmd_repair cmd_repair cmd_guard cmd_guard fac_grid fac_reboot sig_intercept sig_reel_in cmd_cleanse cmd_dash cmd_strike cmd_swap',{guard:1,support:3,formation:2,objective:1},'A patient beginner opponent that keeps damaged allies together and searches for useful repairs and shields. It uses the forgiving Very Easy search.','Separate its allies and force the medic to choose which crew to protect.'),
 profile('relay-smith','RelaySmith','robots','Fortification','hard','architect sentinel ram bastion','build_relay_pylon build_charge_generator build_arc_turret build_phase_gate fac_grid fac_reboot cmd_guard cmd_repair cmd_strike cmd_dash build_relay_pylon build_arc_turret',{build:3,guard:2,resource:2,formation:1},'Builds a powered foothold using generators, pylons and gun structures, then advances when its network is ready.','Threaten the power supply before the guns become active.'),
 profile('mirror-coil','MirrorCoil','robots','Counterpunch','standard','coil fuse hook glint','sig_intercept sig_reel_in sig_backstep cmd_guard cmd_guard fac_grid cmd_shove cmd_swap cmd_jam cmd_strike fac_rail cmd_repair',{guard:3,focus:2,support:1,control:1},'A reactive defender that prizes safe shields, screening its leader and removing threatening enemy crew.','Offer a tempting target on one side while building pressure elsewhere.'),
 profile('spark-line','Sparkline','robots','Marked strikes','standard','spark fuse volt hook','sig_primer sig_consume_signal sig_pulse sig_volt_arc fac_discharge fac_rail cmd_mark cmd_mark fac_overcharge cmd_dash cmd_bolt cmd_strike',{focus:3,control:2,offense:2,formation:1},'Links ranged attacks and Marks to concentrate damage onto vulnerable targets. It prefers a committed strike over spreading damage everywhere.','Cleanse Marks and avoid leaving an isolated wounded unit within reach.'),

 profile('spore-scout','SporeScout','aliens','Infection spread','standard','vesper oracle brood stalker','fac_seed fac_seed fac_bloom fac_tendrils fac_miasma sig_brood_chorus sig_vesper_bloom sig_oracle_doom fac_rupture cmd_dash cmd_guard cmd_mark',{control:3,advance:2,formation:1},'Seeds multiple enemies with Spores and maintains infection pressure so its later abilities have targets.','Cleanse infected units and keep them away from healthy allies.'),
 profile('maw-mender','MawMender','aliens','Drain and recover','easy','leech maw mycel molt','sig_leech_harvest sig_mycel_grow fac_seed fac_bloom fac_exchange fac_exchange cmd_repair cmd_guard cmd_dash fac_rupture sig_molt_adapt cmd_strike',{support:3,guard:2,control:1,offense:1},'Uses infected enemies as opportunities to heal and shield its wounded crew, keeping the frontline in play.','Land decisive attacks before the drain and recovery pieces can react.'),
 profile('eclipse-hex','EclipseHex','aliens','Trap control','hard','eclipse thorn grafter wisp','sig_eclipse_dark fac_tendrils fac_tendrils build_spore_organ build_mycel_root fac_seed sig_thorn_barb cmd_shove cmd_jam cmd_mark cmd_guard cmd_dash',{control:3,build:2,guard:1,focus:1},'Deploys fields, traps and roots to restrict movement. It favors holding contested paths instead of charging blindly.','Use alternate lanes and time Cleanse to escape rooted positions.'),
 profile('glass-prism','GlassPrism','aliens','Shield formation','standard','prism mycel carapace grafter','sig_prism_shell sig_mycel_grow fac_exchange fac_exchange build_mycel_root cmd_guard cmd_guard cmd_repair cmd_cleanse fac_seed cmd_dash cmd_swap',{formation:3,support:2,guard:2,build:1},'Keeps crew within supporting range, giving shields and maintaining a protected central formation.','Separate the formation and attack from outside its mutual support range.'),
 profile('nexus-burst','NexusBurst','aliens','Spore finisher','hard','nexus oracle leech brood','sig_nexus_awakening sig_oracle_doom fac_rupture fac_rupture fac_seed fac_miasma cmd_mark fac_bloom cmd_dash cmd_strike sig_brood_chorus cmd_guard',{offense:3,focus:2,control:1,formation:2},'Sets up infected targets and then looks for concentrated damage and consume effects. Its style favors finishing windows.','Watch for clustered attackers and remove Spores before a burst turn.'),

 profile('pip-pace','PipPace','squirrels','Fast flank','easy','pip scout dart scrapper','cmd_dash cmd_dash cmd_swap fac_pincer fac_pincer fac_rally sig_pip_pocket sig_scout_ambush cmd_shove cmd_mark cmd_strike cmd_guard',{mobility:3,advance:2,flank:3,objective:2},'A nimble challenger that favors mobile crew, fast deployments and spreading toward open lanes.','Cover the board edges and make it fight on a narrow front.'),
 profile('hazel-hearth','HazelHearth','squirrels','Pack healer','easy','hazel willow maple bramble','sig_hazel_feast sig_willow_rally sig_maple_pantry fac_picnic fac_picnic fac_cache cmd_guard cmd_repair cmd_repair cmd_cleanse cmd_strike cmd_dash',{support:3,formation:3,guard:1},'Travels as a close-knit pack and uses area healing, shields and rally effects to extend its crew’s lives.','Force the pack to split and focus on one unit at a time.'),
 profile('tunnel-tuck','TunnelTuck','squirrels','Ambush routes','standard','burrow tuck waykeeper scout','build_tunnel_entrance build_tunnel_entrance sig_burrow_trap fac_pincer sig_tuck_ransom cmd_swap cmd_shove cmd_dash cmd_dash cmd_mark fac_rally cmd_strike',{build:2,mobility:2,flank:3,control:2,focus:1},'Uses tunnels and quick repositioning to threaten unexpected lanes, then exploits openings with focused damage.','Watch both tunnel exits and avoid leaving isolated targets.'),
 profile('crown-volley','CrownVolley','squirrels','Heavy barrage','hard','kingnut nib flint oak','sig_kingnut_crown sig_nib_volley sig_flint_bomb fac_barrage fac_barrage fac_pincer fac_rally cmd_bolt cmd_mark cmd_guard cmd_strike cmd_dash',{offense:3,focus:3,formation:1,advance:1},'Deploys heavy hitters and prefers powerful volleys against grouped or wounded enemy crew.','Spread your units so a single barrage cannot threaten several targets.'),
 profile('acorn-vault','AcornVault','squirrels','Resource keeper','standard','maple nib hazel oak','build_acorn_cache fac_forage fac_forage fac_cache fac_rally fac_barrage sig_maple_pantry cmd_guard cmd_repair cmd_dash cmd_strike cmd_swap',{resource:3,build:2,guard:2,support:1},'Values a steady stock of Acorns, caches and resilient crew; it tries to preserve a foothold for later attacks.','Force early spending and challenge its caches before it builds momentum.'),

 profile('drift-dash','DriftDash','frost','Ice runner','easy','drift flurry sleet whiteout','fac_rime_slide fac_rime_slide fac_rime_icebolt sig_drift_froststep sig_whiteout_veil cmd_dash cmd_dash cmd_swap cmd_guard fac_rime_frostbite cmd_shove cmd_strike',{mobility:3,advance:2,objective:3,control:1},'Prefers quick movement and pressure on the match objective, using icy effects to slow nearby threats.','Protect narrow routes to the objective and keep a defender in reserve.'),
 profile('frost-latch','FrostLatch','frost','Freeze control','standard','sleet flurry hail snowcap','fac_rime_flashfreeze fac_rime_flashfreeze fac_rime_frostbite fac_rime_snowdrift fac_rime_whiteout sig_sleet_read sig_flurry_snowball fac_rime_shelter cmd_guard cmd_dash cmd_strike cmd_mark',{control:3,guard:1,focus:1,formation:2},'Stacks Chill into Freeze and favors restricting dangerous crew over trading unsupported hits.','Keep Warm and Thaw effects available; don’t let several units become Frozen together.'),
 profile('icicle-edge','IcicleEdge','frost','Shatter hunter','hard','icicle hoarfang whiteout hail','fac_rime_shatter fac_rime_shatter fac_rime_icebolt fac_rime_flashfreeze fac_rime_frostbite sig_icicle_cut sig_hoarfang_howl cmd_mark cmd_dash cmd_strike cmd_bolt cmd_guard',{focus:3,offense:3,control:1,advance:1},'Hunts Chilled or Frozen targets and prefers cashing in a cold setup for strong finishing damage.','Thaw marked targets early and avoid feeding it vulnerable frozen crew.'),
 profile('snow-keep','Snowkeep','frost','Glacier guard','standard','rimeguard snowcap permafrost meltwick','fac_rime_shelter fac_rime_shelter sig_glaze_compress sig_rimeguard_shelter sig_snowcap_blanket sig_meltwick_glow cmd_guard cmd_guard cmd_repair cmd_cleanse cmd_strike cmd_dash',{guard:3,support:2,formation:2,control:1},'Anchors its position with tough crew and protective spells. It prizes guarding its general and preserving key units.','Use multiple fronts; don’t waste a whole turn chipping a shielded defender.'),
 profile('white-howl','WhiteHowl','frost','Calculated blizzard','nightmare','hoarfang glaze permafrost whiteout','sig_hoarfang_howl sig_permafrost_avalanche fac_rime_icebolt fac_rime_shatter fac_rime_flashfreeze fac_rime_snowdrift fac_rime_whiteout cmd_dash cmd_guard cmd_cleanse cmd_strike cmd_mark',{offense:2,control:2,focus:2,formation:1,guard:1,objective:1},'Uses the deepest existing search to balance damage, cold effects and counterplay. It can take longer to think on mobile.','Keep flexible plans and avoid giving away a decisive counterattack.'),
]);
export const botProfile=id=>BOT_PROFILES.find(p=>p.id===id)||null;
export const practiceBot=state=>state?.mode==='solo'&&!state.arenaRun&&!state.boardTest&&!state.canonicalRankedAI&&!state.collectionRules&&!state.localCollectionRun&&!state.cabinetRun?botProfile(state.botOpponentId):null;
export const botAlias=state=>{const p=practiceBot(state);return p?p.username+' · AI':'';};
export function opponentDeck(p,objective='assault',{family=C?.familyVersion===1}={}){
 // A battle saved before families builds and checks its lineup under its own rules.
 if((!family||objective==='heist')&&C?.familyVersion===1)return Engine.withLegacy(()=>opponentDeck(p,objective,{family}));
 if(typeof p==='string')p=botProfile(p);if(!p)throw Error('Unknown AI opponent');
 // Heist and pre-family battles keep the original lineup.
 const size=objective==='assault'?4:3,swaps=family&&objective==='assault'&&BOT_SWAPS[p.id]||{},characters=p.crew.slice(0,size).map(id=>swaps[id]||id),slots=14-personalCards({characters}).length;
 const picks=[];for(const id of p.preferred){const c=CA[id];if(c?.kind==='common'&&(!c.faction||c.faction===p.faction)&&picks.filter(x=>x===id).length<2&&picks.length<slots)picks.push(id);}
 const deck=completeDeck({id:'practice-bot-'+p.id+'-'+objective,name:p.username+' (AI)',faction:p.faction,characters,commonCards:picks});
 validateDeck(deck,{size});return deck;
}
export function attachPracticeBot(state,id){
 const p=botProfile(id);if(!p||state?.mode!=='solo'||state.arenaRun||state.collectionRules||state.localCollectionRun||state.cabinetRun)return state;
 // Match metadata is public and optional. Never modify cards, units, RNG or history.
 if(state.familyVersion!==1&&C?.familyVersion===1)return Engine.withLegacy(()=>attachPracticeBot(state,id));
 const deck=opponentDeck(p,state.objective),expected=[...personalCards(deck),...deck.commonCards].sort(),actual=Object.values(state.cardInstances).filter(c=>c.owner==='N').map(c=>c.definitionId).sort();
 if(state.players.N.faction===p.faction&&JSON.stringify(state.players.N.characterIds)===JSON.stringify(deck.characters)&&JSON.stringify(actual)===JSON.stringify(expected))state.botOpponentId=p.id;
 return state;
}
const crewList=(s,t)=>alive(s,t).filter(u=>!u.isGeneral);
const lane=p=>p.q+p.r*.5;
// Adds a measured preference to the original, proven generic positional
// evaluation, leaving legality and terminal wins untouched. No access to hands,
// unrevealed cards, real draw order, RNG or hidden future decisions.
export function opponentStyleValue(s,t,p){
 if(!p||s.phase==='ended')return 0;
 const w=p.weights,foe=other(t),ours=crewList(s,t),theirs=crewList(s,foe),ourGen=isAssault(s)?general(s,t):null,theirGen=isAssault(s)?general(s,foe):null;
 let v=0,focus=0,formation=0,guard=0,threats=0,flank=0;
 const objective=theirGen?.position||(s.core?.mode==='carried'?s.units[s.core.carrierId]?.position:s.core?.position)||{q:0,r:0};
 for(const u of ours){
  const d=dist(u.position,objective),friends=ours.filter(x=>x!==u&&dist(x.position,u.position)<=2).length;
  v+=w.advance*(10-Math.min(10,d))*2.6+w.mobility*(speed(u)*2+Math.min(3,Math.abs(lane(u.position)))*1.3+Math.min(3,u.shield)*.6);
  v+=w.support*(u.health*1.2+u.shield*3.5);
  formation+=Math.min(2,friends);
  if(w.flank)flank+=Math.min(3,Math.abs(lane(u.position)-lane(objective)))*Math.max(.3,1-d*.1);
  for(const enemy of theirs)if(dist(enemy.position,u.position)<=jabRange(u)+1){
   focus+=Math.max(0,CH[enemy.characterId].maxHealth-enemy.health)*.65;threats+=jabPower(u);
  }
  if(ourGen?.position&&dist(ourGen.position,u.position)<=3&&theirs.some(x=>dist(x.position,ourGen.position)<=4))guard+=1.8;
  if(!ourGen&&s.core?.mode==='carried'&&carries(s,u))v+=w.objective*(12-Math.min(...side(t,s).extraction.map(hex=>dist(u.position,hex))))*3;
 }
 for(const enemy of theirs){
  v+=w.control*((enemy.spores||0)*3.2+(enemy.chill||0)*3.8+(frozen(s,enemy)?10:0)+(rooted(s,enemy)?5:0)+(enemy.mark?3.4:0));

 }
 if(w.flank)for(const enemy of theirs){const close=ours.filter(u=>dist(u.position,enemy.position)<=2);if(close.some(u=>lane(u.position)<lane(enemy.position))&&close.some(u=>lane(u.position)>lane(enemy.position)))flank+=3;}
 if(w.offense)for(const enemy of Object.values(s.units).filter(u=>u.team===foe&&!u.isGeneral&&(u.position||s.deploymentMode!=='paid'||u.deployments>0)))v+=w.offense*(CH[enemy.characterId].maxHealth-enemy.health)*1.4;
 if(ourGen&&theirGen){v+=w.offense*(CH[theirGen.characterId].maxHealth-theirGen.health)*3;v+=w.guard*(ourGen.health*5.5+ourGen.shield*5);v+=w.objective*(CH[theirGen.characterId].maxHealth-theirGen.health)*1.5;}
 else if(s.core?.mode==='carried'){const c=s.units[s.core.carrierId];if(c?.team===t)v+=w.objective*24;}else v+=w.objective*ours.reduce((n,u)=>n+Math.max(0,7-dist(u.position,objective))*1.4,0);
 v+=w.formation*formation*1.7+w.guard*guard+w.focus*(focus+threats*.8)+w.flank*flank*2.8;
 if(w.build)for(const b of structures(s,t))v+=w.build*(5+b.health*.4+(buildingActive(s,b)?2:0)+(powered(s,b)?2:0));
 if(w.resource)v+=w.resource*(s.players[t].resource||0)*3.5;
 return v;
}
// Small tie-break bonuses reward useful action outcomes, not a card's name.
// Sum them along a candidate sequence; a no-op gains nothing.
export function opponentActionBonus(before,after,action,t,p){
 if(!p)return 0;const w=p.weights,foe=other(t),who=id=>after.units[id]||before.units[id]||after.buildings?.[id]||before.buildings?.[id],e=after.events||[];
 let n=0;
 for(const k of e){
  const u=who(k.unitId),ours=u?.team===t,theirs=u?.team===foe,amount=Math.min(4,k.amount||1);
  if(k.type==='damage'&&theirs)n+=w.offense*amount*.85+w.focus*(u.health<=2?1.3:.25);
  if(k.type==='ko'&&theirs)n+=w.focus*3;
  if((k.type==='heal'||k.type==='shield')&&ours)n+=w.support*amount*.85+w.guard*amount*.30;
  if(['spore','root','mark','chill','frozen','freeze'].includes(k.type)&&theirs)n+=w.control*amount*.75;
  if(['consume','shatter'].includes(k.type)&&theirs)n+=w.offense*1.3+w.focus*.8;
  if(k.type==='build'||k.type==='buildingBuilt')n+=w.build*2;
  if(k.type==='move'&&ours){const old=before.units[u.id],now=after.units[u.id];if(old?.position&&now?.position)n+=w.mobility*Math.min(3,dist(old.position,now.position))*.65;}
  if(k.type==='pickup'&&ours)n+=w.objective*2;
 }
 if(action.type==='deploy'){const u=after.units[action.unitId];if(u)n+=w.mobility*speed(u)*.7+w.guard*(CH[u.characterId].maxHealth>=6?1.6:0)+w.advance*.7;}
 if(action.type==='structure')n+=w.build*.9;
 return Math.min(18,n);
}
export function botMatchOptions(p,{south,objective='assault',mapId='atrium',firstTeam='S'}={}){
 if(typeof p==='string')p=botProfile(p);if(!p)throw Error('Unknown AI opponent');
 return {practiceOnly:true,botOpponentId:p.id,south,north:opponentDeck(p,objective),objective,mapId,firstTeam,mode:'solo',difficulty:p.difficulty};
}
