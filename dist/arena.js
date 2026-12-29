// Arena progression is separate from match rules, normal saves and the tutorial.
// One path of rivals runs through every arena in order; each arena is three rivals and a badge.
// ARENA_ID names the saved-progress record and predates the later arenas, so it keeps the first arena's id.
export const ARENA_ID='moonlit-garden';
export const PROGRESS_KEY='relay.arena.progress.v1';
export const MATCH_KEY='relay.arena.match.v1';
export const ARENAS=Object.freeze([
 {id:'moonlit-garden',name:'Moonlit Garden',subtitle:'3 rivals. Claim the garden.',badge:'Garden Champion',opponents:Object.freeze([
  {id:'fence-runners',name:'The Fence Runners',title:'Pip’s patrol',portrait:'pip',faction:'squirrels',difficulty:'very-easy',difficultyName:'Very Easy',deckId:'assault_bramble_pack',mapId:'atrium',
   strategy:'Pip gains a shield after a long move. Hazel heals nearby allies.',lesson:'Split the patrol',tip:'Push wounded crew away from Hazel before their turn starts.',winTip:'Watch where Pip lands after a dash.',
   commonCards:['cmd_dash','cmd_dash','cmd_guard','fac_forage','fac_pincer','fac_picnic']},
  {id:'bloomkeeper',name:'The Bloomkeeper',title:'The colony stirs',portrait:'mycel',faction:'aliens',difficulty:'easy',difficultyName:'Easy',deckId:'assault_bloom_colony',mapId:'atrium',
   strategy:'Vesper leaves Spores on survivors. Mycel heals nearby allies.',lesson:'Break the colony',tip:'Keep wounded crew away from Vesper. Use Cleanse to clear Spores.',winTip:'Keeping Mycel away from injured allies limits healing.'},
  {id:'wintermere',name:'Wintermere',title:'The garden’s last frost',portrait:'wintermere',faction:'frost',difficulty:'standard',difficultyName:'Normal',deckId:'assault_rime_control',mapId:'atrium',
   strategy:'Sleet adds Chill. Flurry can leap into a group and Chill every neighbor.',lesson:'Keep moving',tip:'Leave a gap between crew so Flurry cannot Chill both at once.',winTip:'Spacing keeps one leap from slowing the whole line.'}
 ])},
 {id:'tool-shed',name:'The Tool Shed',subtitle:'3 rivals behind the shed door.',badge:'Shed Champion',opponents:Object.freeze([
  {id:'night-shift',name:'The Night Shift',title:'Architect’s work crew',portrait:'architect',faction:'robots',difficulty:'standard',difficultyName:'Normal',deckId:'assault_circuit_foundry',mapId:'depot',
   strategy:'Volt powers nearby allies. Ram can push a defender out of place.',lesson:'Break the connection',tip:'Separate Volt from the other robots. A connected ally gets more shield from Volt.',winTip:'A gap in the line can break a power link.'},
  {id:'burrow-gang',name:'The Burrow Gang',title:'Waykeeper’s shortcut',portrait:'waykeeper',faction:'squirrels',difficulty:'standard',difficultyName:'Normal',deckId:'assault_bramble_paths',mapId:'crosscut',
   strategy:'Waykeeper opens tunnels. Scrapper hits harder with a flanking ally.',lesson:'Mind the tunnels',tip:'Check both exits before moving. Keep a defender beside your general.',winTip:'A guarded exit leaves less room for an ambush.'},
  {id:'rift-garden',name:'The Rift Garden',title:'Eclipse spreads the bloom',portrait:'eclipse',faction:'aliens',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bloom_rift',mapId:'depot',
   strategy:'Eclipse can make one of your crew strike a neighbor on arrival.',lesson:'Spread out',tip:'Keep wounded crew away from allies near the enemy deployment line.',winTip:'An isolated target has no neighbor to strike.'}
 ])},
 {id:'old-oak',name:'The Old Oak',subtitle:'The toughest crews in the yard.',badge:'Backyard Legend',opponents:Object.freeze([
  {id:'stash-guard',name:'The Stash Guard',title:'Kingnut’s wall',portrait:'kingnut',faction:'squirrels',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bramble_stash',mapId:'crosscut',
   strategy:'Oak stores Acorns. Kingnut spends them to give allies extra attacks.',lesson:'Break the guard',tip:'Keep attackers away from Kingnut. Watch for a second hit when the rival has Acorns.',winTip:'When Oak stays still, check the Acorn supply.'},
  {id:'shatter-hunt',name:'The Shatter Hunt',title:'Hoarfang closes in',portrait:'hoarfang',faction:'frost',difficulty:'hard',difficultyName:'Hard',deckId:'assault_rime_shatter',mapId:'depot',
   strategy:'Hoarfang hits Frozen targets harder. Icicle punishes even one Chill.',lesson:'Stay warm',tip:'Clear Chill before Icicle attacks. Move away from the hex Whiteout marked.',winTip:'A timely Thaw denies Hoarfang extra damage.'},
  {id:'grand-circuit',name:'The Grand Circuit',title:'Mechanarch’s finest',portrait:'bastion',faction:'robots',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_circuit_engine',mapId:'atrium',
   strategy:'Volt powers the line. A powered Bastion gains a shield each turn.',lesson:'Crack the circuit',tip:'Break the connection to Volt or finish Bastion before its next turn.',winTip:'Focused attacks can beat a renewing shield.'}
 ])},
 {id:'beacon-sound',name:'Beacon Sound',subtitle:'Hold the narrow road to the lighthouse.',badge:'Keeper of the Light',opponents:Object.freeze([
  {id:'shore-raiders',name:'The Shore Raiders',title:'Scout’s landing party',portrait:'scout',faction:'squirrels',difficulty:'hard',difficultyName:'Hard',deckId:'assault_bramble_ambush',mapId:'causeway',
   strategy:'Scout gains range after using a tunnel or moving three hexes.',lesson:'Watch the exits',tip:'Check the far end of each tunnel. Scout can fire from a friendly exit.',winTip:'Even an empty tunnel can give Scout a shot.'},
  {id:'signal-watch',name:'The Signal Watch',title:'Glint on the watchtower',portrait:'glint',faction:'robots',difficulty:'hard',difficultyName:'Hard',deckId:'assault_signal_chain',mapId:'causeway',
   strategy:'Spark leaves a copy when defeated. Glint can swap places with a copy.',lesson:'Watch the copies',tip:'Check where Glint could land before you finish Spark.',winTip:'Leave a guard between the copies and your general.'},
  {id:'black-tide',name:'The Black Tide',title:'Maw beneath the jetty',portrait:'maw',faction:'aliens',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_bloom_rupture',mapId:'causeway',
   strategy:'Maw hits crew harder when they have 2 health or less.',lesson:'Deny the finish',tip:'Heal a wounded ally above 2 health or move it out of reach of Maw.',winTip:'A timely heal can deny Maw extra damage.'}
 ])},
 {id:'winter-pass',name:'Winter Pass',subtitle:'Reach the bell beyond the snowbound pass.',badge:'Warden of the Pass',opponents:Object.freeze([
  {id:'breach-line',name:'The Breach Line',title:'Volt at the gate',portrait:'volt',faction:'robots',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_breach_crew',mapId:'narrows',
   strategy:'Hook pulls defenders out of line. Rook can advance after a knockout.',lesson:'Hold the gate',tip:'Keep a second defender behind the first so a pull does not expose your general.',winTip:'A second line keeps the gate covered.'},
  {id:'snow-patrol',name:'The Snow Patrol',title:'Rimeguard’s last patrol',portrait:'rimeguard',faction:'frost',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_frost_easy',mapId:'narrows',
   strategy:'Flurry spreads Chill. Icicle deals extra damage to Chilled crew.',lesson:'Break the setup',tip:'Keep crew apart so Flurry has to pick a target. Clear Chill before Icicle strikes.',winTip:'Keeping your distance limits the reach of a leap.'},
  {id:'bellroot',name:'The Bellroot',title:'Grafter under the snow',portrait:'grafter',faction:'aliens',difficulty:'nightmare',difficultyName:'Nightmare',deckId:'assault_bloom_evolution',mapId:'narrows',
   strategy:'Grafter shelters an ally on arrival. Brood plants pods that spread Spores.',lesson:'Watch the pods',tip:'Avoid visible pods. Watch the free hexes beside Grafter for a returning passenger.',winTip:'The pass is clear. The bell rings again.'}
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
export function opponentDeck(content,id){const o=opponent(id),d=content.assaultPresets.find(d=>d.id===o?.deckId);if(!d)throw Error('Arena opponent deck is unavailable.');const deck={...structuredClone(d),...(o.commonCards?{commonCards:[...o.commonCards]}:{})};
 if(content.familyVersion===1&&id==='fence-runners'&&deck.commonCards.length===6)
  deck.commonCards.push('cmd_guard','cmd_strike','cmd_strike','cmd_shove');
 return deck;}
