// Run from the repository root. One round = 160 games, with each pair opening
// once apiece on the same map and seed. Five rounds cover every map per pair.
// node tools/ferry-rivals.mjs [--rounds=5] [--seed-offset=1000000] [--plan]
// node tools/ferry-rivals.mjs --focus=aliens [--bloom-swap=leech:thorn] [--ranked-opening | --reply-energy]
// node tools/ferry-rivals.mjs --arena=beacon-sound --level=15 --evolved [--plan]
// --level sets collection levels before the arena cap. --evolved equips the
// starter's first eligible choice per milestone. Ranked rivals use numeric training.
// --limit=1 stops after one matched pair (two games). Nothing is persisted.
// S is always the starter, N is the ranked rival. Summary wins count starter
// victories, while firstWins counts whoever opened, regardless of which seat.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {TRACKS} from '../dist/progression/campaign.js';
import {newCollection,validateCollection} from '../dist/progression/collection.js';
import {previewEffectiveBranches} from '../dist/progression/match.js';
import {BOT_PROFILES,opponentDeck} from '../dist/bot-opponents.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {RANKED_ARENA_CAPS} from '../server/release-economy.mjs';
import {rankedAITraining,rankedBotDifficulty,verifyRankedBot} from '../server/ranked-ai.mjs';
import {edgeBotOrder} from '../server/edge-bot.mjs';

const {values:args}=parseArgs({options:{
 rounds:{type:'string',default:'1'},limit:{type:'string'},focus:{type:'string'},
 'seed-offset':{type:'string',default:'0'},'bloom-swap':{type:'string'},
 arena:{type:'string'},level:{type:'string'},evolved:{type:'boolean',default:false},
 'ranked-opening':{type:'boolean',default:false},'reply-energy':{type:'boolean',default:false},'original-bloom':{type:'boolean',default:false},plan:{type:'boolean',default:false}
}});
const rounds=Number(args.rounds),offset=Number(args['seed-offset']),limit=Number(args.limit??Number.MAX_SAFE_INTEGER);
const focus=args.focus,swap=args['bloom-swap'],rankedOpening=args['ranked-opening'],replyEnergy=rankedOpening||args['reply-energy'];
const arenaId=args.arena??'lily-pool',requestedLevel=Number(args.level??1);
assert.ok(Object.hasOwn(RANKED_ARENA_CAPS,arenaId),'--arena must be one of '+Object.keys(RANKED_ARENA_CAPS).join(', '));
assert.ok(Number.isInteger(requestedLevel)&&requestedLevel>=1&&requestedLevel<=15&&
 (args.level===undefined||args.level===String(requestedLevel)),'--level must be an integer from 1 to 15');
assert.ok(Number.isSafeInteger(rounds)&&rounds>0&&rounds<=12,'--rounds must be 1 to 12');
assert.ok(Number.isSafeInteger(offset)&&offset>=0&&offset<1e8,'Invalid --seed-offset');
assert.ok(Number.isSafeInteger(limit)&&limit>0,'--limit counts positive pairs of games');
assert.ok(focus===undefined||TRACKS.some(t=>t.faction===focus),'Unknown --focus faction');
assert.ok(swap===undefined||focus===undefined||focus==='aliens','Bloom swap needs the aliens starter');
assert.equal(new Set(BOT_PROFILES.map(b=>b.id)).size,20);
assert.equal(new Set(TRACKS.map(t=>t.faction)).size,4);
assert.equal(new Set(content.maps.map(m=>m.id)).size,5);
// Capture the exact input bytes before any games so concurrent source edits
// cannot retroactively change the planner and preset identities in the report.
const sourceSha256=args.plan?undefined:Object.fromEntries([
 'server/edge-bot.mjs','dist/engine.js','dist/content.json'
].map(file=>[file,createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));

E.configure(content);
const catalog=releaseProgressionCatalog();
const arena={id:arenaId,cap:RANKED_ARENA_CAPS[arenaId]};
const playerLevel=Math.min(arena.cap,requestedLevel);
// Independent expectations for the private ranked-ai.mjs floors. Training
// itself always comes from the server resolver, including for low-level crews.
const rivalFloor={'lily-pool':1,'mushroom-grotto':2,'tool-shed':4,'old-oak':6,'beacon-sound':8};
const rivalLevel=Math.max(playerLevel,rivalFloor[arena.id]);
const extended=args.arena!==undefined||args.level!==undefined||args.evolved;
const training=extended?{arena:arena.id,arenaCap:arena.cap,requestedLevel,rivalLevel,evolved:args.evolved}:{};
const profile=trialProfile();
function trialProfile(){
 // Include every collectible so requirements outside the two decks can
 // qualify. This profile never enters a cabinet, reward journal or store.
 const starters=Object.values(catalog.byId).filter(r=>r.collectible&&r.kind!=='general').map(r=>r.id);
 const trial=newCollection(catalog,{starters});
 for(const g of Object.values(trial.generals))g.xp=catalog.rules.generalXPThresholds[requestedLevel-1];
 const owned={...trial.items,...trial.generals};
 for(const card of Object.values(owned))card.level=requestedLevel;
 if(args.evolved)for(const [id,card] of Object.entries(owned)){
  const {milestones}=previewEffectiveBranches(catalog,id,{profile:trial,cap:arena.cap});
  for(const m of milestones){
   const first=m.options.find(choice=>choice.eligible);
   if(first)card.unlockedEvolutions.push(first.id);
  }
 }
 return validateCollection(trial,catalog);
}
function withGeneral(deck){
 E.validateDeck(deck,{size:4});
 return {...deck,generalId:content.generals.find(g=>g.faction===E.factionOf(deck)).id};
}
function starter({faction,deckId}){
 if(faction==='aliens'&&(args['original-bloom']||swap!==undefined))deckId='assault_aliens_easy';
 let recipe=content.assaultPresets.find(d=>d.id===deckId);
 assert.equal(recipe?.faction,faction);
 if(faction==='aliens'&&swap!==undefined){
  const change=swap.split(':'),[from,to]=change;
  assert.ok(change.length===2&&recipe.characters.includes(from)&&!recipe.characters.includes(to)
   &&content.characters.some(c=>c.id===to&&c.faction===faction),'Invalid --bloom-swap=outgoing:incoming');
  const characters=recipe.characters.map(id=>id===from?to:id);
  const slots=14-E.personalCards({characters}).length;
  recipe={...recipe,characters,commonCards:recipe.commonCards.slice(0,slots)};
 }
 return withGeneral(E.completeDeck(recipe));
}
function loadout(south,north){
 const {level,progression}=rankedAITraining(catalog,{engine:E,south,north,profile,arenaId:arena.id,arenaCaps:RANKED_ARENA_CAPS});
 assert.equal(progression.cap,arena.cap);
 assert.equal(level,rivalLevel);
 for(const [side,deck,expected] of [['S',south,playerLevel],['N',north,rivalLevel]]){
  const team=progression.teams[side];
  const ids=[...new Set([...deck.characters,deck.generalId,...E.personalCards(deck),...deck.commonCards])]
   .filter(id=>catalog.byId[id]?.collectible).sort();
  // The production resolver omits unmodified level-one definitions.
  assert.deepEqual(Object.keys(team).sort(),expected===1?[]:ids);
  for(const id of ids){
   const unlocked=side==='S'?(profile.generals[id]??profile.items[id]).unlockedEvolutions:[];
   assert.equal(team[id]?.level??1,expected,side+' '+id+' effective level');
   assert.deepEqual(team[id]?.evolutions??[],unlocked,side+' '+id+' active branches');
  }
 }
 return progression;
}
// Replay the engine transition from the identical recorded rule.
function step(before,order){
 const next=E.apply(before,order);
 if(replyEnergy&&before.completedPlayerTurns===0&&next.completedPlayerTurns===1&&next.phase==='actions'){
  assert.equal(next.activeTeam,E.other(before.firstTeam));
  const player=next.players[next.activeTeam];
  assert.equal(player.turnsStarted,1);
  assert.equal(player.energy,3);
 }
 E.invariants(next);
 return next;
}
async function play(options,rival){
 const initial=E.createMatch({...options,rankedOpening});
 if(replyEnergy&&!rankedOpening)initial.openingRule='ranked-reply-v1';
 initial.botOpponentId=rival.id;
 initial.canonicalRankedAI=true;
 E.invariants(initial);
 let state=initial;
 while(state.phase!=='ended'&&state.history.length<600){
  // Only North has a ranked personality. Give all four starters the same
  // unweighted Normal planner, independent of the named rival they face.
  const view=state.activeTeam==='N'?state:{...state,botOpponentId:null,difficulty:'standard'};
  state=step(state,edgeBotOrder(view));
  if(state.history.length%16===0)await yieldToHost();
 }
 assert.equal(state.phase,'ended','Exceeded 600 orders');
 assert.ok(['generalDefeated','crewExhausted','generalTurnCap'].includes(state.resultReason));
 const s=E.general(state,'S').health,n=E.general(state,'N').health;
 assert.equal(state.winner,s===n?null:s>n?'S':'N');
 assert.deepEqual(state.history.reduce(step,initial),state,'Replay mismatch');
 return {winner:state.winner,reason:state.resultReason,turns:state.completedPlayerTurns,commands:state.history.length};
}

const rows=[];
let pairs=0;
schedule: for(let round=0;round<rounds;round++)for(const [i,track] of TRACKS.entries()){
 if(focus&&track.faction!==focus)continue;
 const south=starter(track);
 for(const [j,rival] of BOT_PROFILES.entries()){
  if(pairs===limit)break schedule;
  pairs++;
  const north=withGeneral(opponentDeck(rival,'assault'));
  const mapId=content.maps[(j+i+round)%content.maps.length].id;
  const difficulty=rankedBotDifficulty(rival,arena);
  verifyRankedBot({botOpponentId:rival.id,names:{N:rival.username},decks:{S:south,N:north},mapId,difficulty},arena);
  const progression=loadout(south,north);
  // Filtering, trial changes and the opening seat never alter the draw seed.
  const seed=73129+offset+((round*TRACKS.length+i)*BOT_PROFILES.length+j)*197;
  for(const firstTeam of ['S','N']){
   const row={round:round+1,seed,map:mapId,first:firstTeam,starter:track.faction,deck:south.id,
    crew:south.characters,rival:rival.id,rivalFaction:rival.faction,difficulty,level:playerLevel,swap:swap??null,replyEnergy,...(rankedOpening?{rankedOpening}:{})};
   if(extended)Object.assign(row,training,{starterEvolutions:Object.values(progression.teams.S).reduce((n,t)=>n+t.evolutions.length,0)});
   if(!args.plan){
    try{
     Object.assign(row,await play({south,north,mapId,firstTeam,difficulty,progression,seed,
      objective:'assault',deploymentMode:'paid',mode:'solo'},rival));
    }catch(error){console.error('Failed matchup',JSON.stringify(row));throw error;}
   }
   console.log(JSON.stringify(row));
   rows.push(row);
  }
 }
}
function stats(games){
 return {games:games.length,wins:games.filter(x=>x.winner==='S').length,draws:games.filter(x=>!x.winner).length,
  firstWins:games.filter(x=>x.first===x.winner).length,capped:games.filter(x=>x.reason==='generalTurnCap').length,
  starterWinsOpening:games.filter(x=>x.first==='S'&&x.winner==='S').length,
  starterWinsReplying:games.filter(x=>x.first==='N'&&x.winner==='S').length};
}
function groups(key){
 return Object.fromEntries([...new Set(rows.map(row=>row[key]))].map(id=>[id,stats(rows.filter(row=>row[key]===id))]));
}
if(!args.plan)console.log('SUMMARY '+JSON.stringify({contentHash:E.CONTENT_HASH,arena:arena.id,level:playerLevel,rounds,offset,
 swap:swap??null,replyEnergy,...(rankedOpening?{rankedOpening}:{}),matches:rows.length,...stats(rows),commands:rows.reduce((total,g)=>total+g.commands,0),
 placements:groups('starter'),boards:groups('map'),difficulties:groups('difficulty'),rivals:groups('rival'),sourceSha256,...training}));
