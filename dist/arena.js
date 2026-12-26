// Arena progression is separate from match rules, normal saves and the tutorial.
// One path of rivals runs through every arena in order; each arena is three rivals and a badge.
// ARENA_ID names the saved-progress record and predates the later arenas, so it keeps the first arena's id.
export const ARENA_ID='moonlit-garden';
export const PROGRESS_KEY='relay.arena.progress.v1';
export const MATCH_KEY='relay.arena.match.v1';
export const ARENAS=Object.freeze([
 {id:'moonlit-garden',name:'Moonlit Garden',subtitle:'3 rivals. Claim the garden.',badge:'Garden Champion',opponents:Object.freeze([
  {id:'fence-runners',name:'The Fence Runners',title:'Pip’s patrol',portrait:'pip',faction:'squirrels',difficulty:'very-easy',difficultyName:'Very Easy',deckId:'assault_bramble_pack',mapId:'atrium',
   strategy:'Squirrels use movement and coordinated attacks.',lesson:'Watch your flanks',tip:'Keep allies close. Watch for allies supporting an attack.',winTip:'Separate their attackers to limit support.',
   commonCards:['cmd_dash','cmd_dash','cmd_guard','fac_forage','fac_pincer','fac_picnic']},
  {id:'bloomkeeper',name:'The Bloomkeeper',title:'The colony stirs',portrait:'mycel',faction:'aliens',difficulty:'easy',difficultyName:'Easy',deckId:'assault_bloom_colony',mapId:'atrium',
   strategy:'The Bloom spreads Spores, then consumes them.',lesson:'Break the colony',tip:'Focus attacks to knock out threats. Cleanse Spores before rival consumes them.',winTip:'Remove infected threats to starve the colony.'},
  {id:'wintermere',name:'Wintermere',title:'The garden’s last frost',portrait:'wintermere',faction:'frost',difficulty:'standard',difficultyName:'Normal',deckId:'assault_rime_control',mapId:'atrium',
   strategy:'The Rimebound stack Chill; Frozen crew cannot act.',lesson:'Keep your crew moving',tip:'3 Chill: Freeze. Thaw: 1 energy. Health damage/Cleanse also free crew.',winTip:'Timely Thaw keeps attacks moving.'}
 ])},
 {id:'tool-shed',name:'The Tool Shed',subtitle:'3 rivals behind the shed door.',badge:'Shed Champion',opponents:Object.freeze([
  {id:'night-shift',name:'The Night Shift',title:'Architect’s work crew',portrait:'architect',faction:'robots',difficulty:'standard',difficultyName:'Normal',deckId:'assault_circuit_foundry',mapId:'depot',
   strategy:'Robots raise generators and turrets, then fight beside them.',lesson:'Tear down the works',tip:'Buildings have health. A turret only fires while its Circuit is powered.',winTip:'Knocking out the generator silences its turrets.'},
  {id:'burrow-gang',name:'The Burrow Gang',title:'Waykeeper’s shortcut',portrait:'waykeeper',faction:'squirrels',difficulty:'standard',difficultyName:'Normal',deckId:'assault_bramble_paths',mapId:'crosscut',
   strategy:'Squirrels pop out of paired tunnels beside your crew.',lesson:'Mind the tunnels',tip:'A tunnel needs both entrances. Destroy one, or keep crew beside your general.',winTip:'Guarding your general blunts a tunnel ambush.'},
  {id:'rift-garden',name:'The Rift Garden',title:'Eclipse spreads the bloom',portrait:'eclipse',faction:'aliens',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bloom_rift',mapId:'depot',
   strategy:'One infected crew member spreads Spores to its neighbours.',lesson:'Spread out',tip:'Contagion jumps between adjacent crew. Leave gaps and Cleanse early.',winTip:'Spacing your crew starves Contagion.'}
 ])},
 {id:'old-oak',name:'The Old Oak',subtitle:'The toughest crews in the yard.',badge:'Backyard Legend',opponents:Object.freeze([
  {id:'stash-guard',name:'The Stash Guard',title:'Kingnut’s wall',portrait:'kingnut',faction:'squirrels',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bramble_stash',mapId:'crosscut',
   strategy:'Oak soaks hits while the pack strikes together.',lesson:'Pick them apart',tip:'Team strike needs an ally beside the target. Fight their crew one at a time.',winTip:'Isolated squirrels lose their extra damage.'},
  {id:'shatter-hunt',name:'The Shatter Hunt',title:'Hoarfang closes in',portrait:'hoarfang',faction:'frost',difficulty:'hard',difficultyName:'Hard',deckId:'assault_rime_shatter',mapId:'depot',
   strategy:'They Chill your crew, then hit Chilled crew harder.',lesson:'Stay warm',tip:'Thaw costs 1 energy and makes crew Warm, which blocks new Chill for a turn.',winTip:'Warm crew cannot be Chilled again right away.'},
  {id:'grand-circuit',name:'The Grand Circuit',title:'Mechanarch’s finest',portrait:'bastion',faction:'robots',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_circuit_engine',mapId:'atrium',
   strategy:'Shields, armor and a powered network protect the general.',lesson:'Crack the circuit',tip:'Shields soak damage first. Hit the same target until it drops.',winTip:'Focused attacks beat shared shields.'}
 ])},
 {id:'beacon-sound',name:'Beacon Sound',subtitle:'Hold the narrow road to the lighthouse.',badge:'Keeper of the Light',opponents:Object.freeze([
  {id:'shore-raiders',name:'The Shore Raiders',title:'Scout’s landing party',portrait:'scout',faction:'squirrels',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bramble_ambush',mapId:'causeway',
   strategy:'Scout strikes harder when a second attacker reaches the same target.',lesson:'Anchor a flank',tip:'Keep a rock beside your forward unit. Every occupied lane leaves less room to surround you.',winTip:'Use the rocks to turn an open fight into a duel.'},
  {id:'signal-watch',name:'The Signal Watch',title:'Glint on the watchtower',portrait:'glint',faction:'robots',difficulty:'hard',difficultyName:'Hard',deckId:'assault_signal_chain',mapId:'causeway',
   strategy:'Glint and Spark return fire when they survive a hit at close range.',lesson:'Avoid a return volley',tip:'Counterfire reaches two hexes. Attack from farther away or save a finishing blow for the last hit.',winTip:'A decisive hit leaves no chance to fire back.'},
  {id:'black-tide',name:'The Black Tide',title:'Maw beneath the jetty',portrait:'maw',faction:'aliens',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_bloom_rupture',mapId:'causeway',
   strategy:'Maw heals from basic attacks while Host Rupture consumes Spores for damage.',lesson:'Deny the feast',tip:'Shield the target nearest Maw. Damage that stops at a shield cannot heal the attacker.',winTip:'Denying a heal can matter as much as landing a hit.'}
 ])},
 {id:'winter-pass',name:'Winter Pass',subtitle:'Reach the bell beyond the snowbound pass.',badge:'Warden of the Pass',opponents:Object.freeze([
  {id:'breach-line',name:'The Breach Line',title:'Fuse at the gate',portrait:'fuse',faction:'robots',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_breach_crew',mapId:'narrows',
   strategy:'Shove can open a path between your crew and the general.',lesson:'Close the gap',tip:'Shove needs a free landing hex. Stand in front of a rock or a second defender to hold your ground.',winTip:'A second line makes the front harder to dislodge.'},
  {id:'snow-patrol',name:'The Snow Patrol',title:'Rimeguard’s last patrol',portrait:'rimeguard',faction:'frost',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_frost_easy',mapId:'narrows',
   strategy:'A shielded patrol closes ranks to line up a stronger Crossfire.',lesson:'Read the formation',tip:'Formation grants an extra shield beside an ally. Separate the pair with Shove or strike before they gather.',winTip:'Breaking the formation limits their protection.'},
  {id:'bellroot',name:'The Bellroot',title:'Grafter under the snow',portrait:'grafter',faction:'aliens',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_bloom_evolution',mapId:'narrows',
   strategy:'Living buildings shelter Grafter. Stalker plants Spores for Host Rupture.',lesson:'Uproot the colony',tip:'Grafter gains a shield each turn beside an active living building. Destroy the shelter or force Grafter away.',winTip:'The pass is clear. The bell rings again.'}
 ])}
]);
export const ARENA=ARENAS[0];
// The first arena's rivals; kept for callers that predate the later arenas.
export const OPPONENTS=ARENAS[0].opponents;
export const ALL_OPPONENTS=Object.freeze(ARENAS.flatMap(a=>a.opponents));
export const opponent=id=>ALL_OPPONENTS.find(o=>o.id===id)||null;
export const arenaOf=id=>ARENAS.find(a=>a.opponents.some(o=>o.id===id))||null;
export function emptyProgress(){return {version:1,arenaId:ARENA_ID,completed:[],records:{},settledRuns:[],selectedDeckId:'assault_robots_easy'};}
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function normalizeProgress(value){
 const p=emptyProgress();if(value?.version!==1||value.arenaId!==ARENA_ID)return p;
 // Only a contiguous path can unlock the next opponent.
 const completed=Array.isArray(value.completed)?value.completed:[];
 for(const o of ALL_OPPONENTS){if(!completed.includes(o.id))break;p.completed.push(o.id);}
 for(const o of ALL_OPPONENTS){const r=value.records?.[o.id];if(r&&typeof r==='object')p.records[o.id]={wins:count(r.wins),losses:count(r.losses),draws:count(r.draws),bestRounds:Number.isSafeInteger(r.bestRounds)&&r.bestRounds>0?r.bestRounds:null,lastOutcome:['win','loss','draw'].includes(r.lastOutcome)?r.lastOutcome:null};}
 p.settledRuns=Array.isArray(value.settledRuns)?[...new Set(value.settledRuns.filter(id=>typeof id==='string'&&id.length<100))]:[];
 if(typeof value.selectedDeckId==='string'&&value.selectedDeckId.length<160)p.selectedDeckId=value.selectedDeckId;
 return p;
}
export function stageStatus(progress,id){const p=normalizeProgress(progress),i=ALL_OPPONENTS.findIndex(o=>o.id===id);if(i<0)return 'locked';return p.completed.includes(id)?'cleared':i<=p.completed.length?'ready':'locked';}
export function validRun(run){return run?.arenaId===ARENA_ID&&!!opponent(run.stageId)&&typeof run.runId==='string'&&run.runId.length>0&&run.runId.length<100;}
export function settle(progress,run,{winner,rounds}){
 const p=normalizeProgress(progress);if(!validRun(run)||stageStatus(p,run.stageId)==='locked'||p.settledRuns.includes(run.runId))return {progress:p,changed:false,firstClear:false};
 if(!['S','N',null].includes(winner))return {progress:p,changed:false,firstClear:false};
 const outcome=winner==='S'?'win':winner==='N'?'loss':'draw',firstClear=outcome==='win'&&!p.completed.includes(run.stageId),r=p.records[run.stageId]||{wins:0,losses:0,draws:0,bestRounds:null,lastOutcome:null};
 r[outcome==='win'?'wins':outcome==='loss'?'losses':'draws']++;r.lastOutcome=outcome;
 if(outcome==='win'&&Number.isSafeInteger(rounds)&&rounds>0)r.bestRounds=r.bestRounds===null?rounds:Math.min(r.bestRounds,rounds);
 p.records[run.stageId]=r;p.settledRuns.push(run.runId);if(firstClear)p.completed.push(run.stageId);
 return {progress:p,changed:true,firstClear,outcome};
}
// Clears inside one arena, and whether that arena is open yet (the previous arena is finished).
export function arenaStatus(progress,arenaId){const p=normalizeProgress(progress),i=ARENAS.findIndex(a=>a.id===arenaId);if(i<0)return null;const a=ARENAS[i],cleared=a.opponents.filter(o=>p.completed.includes(o.id)).length;return {index:i,cleared,total:a.opponents.length,complete:cleared===a.opponents.length,open:i===0||ARENAS[i-1].opponents.every(o=>p.completed.includes(o.id))};}
// The home screen shows the arena the player is working on: the first unfinished one, or the last once everything is cleared.
export function summary(progress){
 const p=normalizeProgress(progress),index=Math.max(0,ARENAS.findIndex(a=>a.opponents.some(o=>!p.completed.includes(o.id)))),done=p.completed.length===ALL_OPPONENTS.length,arena=done?ARENAS[ARENAS.length-1]:ARENAS[index],cleared=arena.opponents.filter(o=>p.completed.includes(o.id)).length;
 return {arenaId:ARENA_ID,name:arena.name,cleared,total:arena.opponents.length,complete:done,nextOpponent:ALL_OPPONENTS[p.completed.length]?.id||null,arenaIndex:ARENAS.indexOf(arena),arenaCount:ARENAS.length,totalCleared:p.completed.length,totalRivals:ALL_OPPONENTS.length,badges:ARENAS.filter(a=>a.opponents.every(o=>p.completed.includes(o.id))).map(a=>a.badge)};
}
export function opponentDeck(content,id){const o=opponent(id),d=content.assaultPresets.find(d=>d.id===o?.deckId);if(!d)throw Error('Arena opponent deck is unavailable.');return {...structuredClone(d),...(o.commonCards?{commonCards:[...o.commonCards]}:{})};}
