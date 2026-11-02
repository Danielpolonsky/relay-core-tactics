// Arena progression is separate from match rules, normal saves and the tutorial.
export const ARENA_ID='moonlit-garden';
export const PROGRESS_KEY='relay.arena.progress.v1';
export const MATCH_KEY='relay.arena.match.v1';
export const ARENA={id:ARENA_ID,name:'Moonlit Garden',subtitle:'Three rivals. One garden to claim.',badge:'Garden Champion'};
export const OPPONENTS=Object.freeze([
 {id:'fence-runners',name:'The Fence Runners',title:'Pip’s patrol',portrait:'pip',faction:'squirrels',difficulty:'very-easy',difficultyName:'Very Easy',deckId:'assault_bramble_pack',mapId:'atrium',
  strategy:'Quick squirrels gather Acorns and attack from opposite sides.',lesson:'Watch your flanks',tip:'Keep allies close. Avoid letting two squirrels stand on opposite sides of one of your units.',winTip:'Good positioning keeps the squirrels from surrounding you.',
  commonCards:['cmd_dash','cmd_dash','cmd_guard','fac_forage','fac_pincer','fac_picnic']},
 {id:'bloomkeeper',name:'The Bloomkeeper',title:'The colony stirs',portrait:'mycel',faction:'aliens',difficulty:'easy',difficultyName:'Easy',deckId:'assault_bloom_colony',mapId:'atrium',
  strategy:'The Bloom spreads Spores, then consumes them to fuel its colony.',lesson:'Break the colony',tip:'Focus your attacks to knock out a threat. Cleanse can remove Spores before the rival consumes them.',winTip:'Clearing infected threats limits the colony’s fuel.'},
 {id:'wintermere',name:'Wintermere',title:'The garden’s last frost',portrait:'wintermere',faction:'frost',difficulty:'standard',difficultyName:'Normal',deckId:'assault_rime_control',mapId:'atrium',
  strategy:'The Rimebound stack Chill until your crew Freeze and lose their actions.',lesson:'Keep your crew moving',tip:'Three Chill causes Freeze. Spend 1 energy to Thaw a teammate; health damage and Cleanse also free them.',winTip:'Thawing at the right time keeps your attack moving.'}
]);
export const opponent=id=>OPPONENTS.find(o=>o.id===id)||null;
export function emptyProgress(){return {version:1,arenaId:ARENA_ID,completed:[],records:{},settledRuns:[],selectedDeckId:'assault_first_crew'};}
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function normalizeProgress(value){
 const p=emptyProgress();if(value?.version!==1||value.arenaId!==ARENA_ID)return p;
 // Only a contiguous path can unlock the next opponent.
 const completed=Array.isArray(value.completed)?value.completed:[];
 for(const o of OPPONENTS){if(!completed.includes(o.id))break;p.completed.push(o.id);}
 for(const o of OPPONENTS){const r=value.records?.[o.id];if(r&&typeof r==='object')p.records[o.id]={wins:count(r.wins),losses:count(r.losses),draws:count(r.draws),bestRounds:Number.isSafeInteger(r.bestRounds)&&r.bestRounds>0?r.bestRounds:null,lastOutcome:['win','loss','draw'].includes(r.lastOutcome)?r.lastOutcome:null};}
 p.settledRuns=Array.isArray(value.settledRuns)?[...new Set(value.settledRuns.filter(id=>typeof id==='string'&&id.length<100))]:[];
 if(typeof value.selectedDeckId==='string'&&value.selectedDeckId.length<160)p.selectedDeckId=value.selectedDeckId;
 return p;
}
export function stageStatus(progress,id){const p=normalizeProgress(progress),i=OPPONENTS.findIndex(o=>o.id===id);if(i<0)return 'locked';return p.completed.includes(id)?'cleared':i<=p.completed.length?'ready':'locked';}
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
export function summary(progress){const p=normalizeProgress(progress);return {arenaId:ARENA_ID,name:ARENA.name,cleared:p.completed.length,total:OPPONENTS.length,complete:p.completed.length===OPPONENTS.length,nextOpponent:OPPONENTS[p.completed.length]?.id||null};}
export function opponentDeck(content,id){const o=opponent(id),d=content.assaultPresets.find(d=>d.id===o?.deckId);if(!d)throw Error('Arena opponent deck is unavailable.');return {...structuredClone(d),...(o.commonCards?{commonCards:[...o.commonCards]}:{})};}
