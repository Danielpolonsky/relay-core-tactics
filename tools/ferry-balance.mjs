// Single-process, seeded smoke test. Leave project files and saved matches alone.
// node tools/ferry-balance.mjs [--trained] [--matrix] [--reverse] [--fresh] [--rounds=2] [--mode=assault|heist]
// node tools/ferry-balance.mjs --compare-frost [--matched] [--plan]
// node tools/ferry-balance.mjs --league --rounds=4 --level=1 --difficulty=standard [--server-bots]
// Add --ranked-opening for current ranked rules or --reply-energy for the older energy-only opening. --original-bloom keeps the pre-launch Bloom roster.
// Compare an experimental one-unit Bloom substitution with the original seats and seeds.
// Add --bloom-swap=stalker:mycel --focus=aliens. Use --seed-offset=1000000 for independent draws.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {createBot} from '../dist/bot.js';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {composeMatch} from '../dist/progression/match.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';

E.configure(content);
const arg=(name,def)=>process.argv.find(s=>s.startsWith('--'+name+'='))?.split('=')[1]??def;
const compare=process.argv.includes('--compare-frost'),matched=process.argv.includes('--matched'),plan=process.argv.includes('--plan');
const league=process.argv.includes('--league'),serverBots=process.argv.includes('--server-bots');
const rankedOpening=process.argv.includes('--ranked-opening');
const replyEnergy=rankedOpening||process.argv.includes('--reply-energy');
assert.ok(!replyEnergy||league);
const swap=arg('bloom-swap',''),focus=arg('focus',''),offset=Number(arg('seed-offset',0));
const spells=arg('bloom-orders','');
if(spells)assert.ok(league&&spells.split(',').length===2,'Replace both Swaps with exactly two shared orders');
assert.ok(Number.isSafeInteger(offset)&&offset>=0&&offset<1e8);
assert.ok(league||!swap&&!focus&&!offset);
assert.ok(!serverBots||league,'Use the league matrix for the server planner');
const rounds=Number(arg('rounds',compare?2:1)),mode=arg('mode',compare||league?'assault':'both'),trained=process.argv.includes('--trained')||league;
const level=Number(arg('level',3)),difficulty=arg('difficulty',league?'standard':'easy');
assert.ok(['standard','easy'].includes(difficulty)&&[1,3].includes(level));
assert.ok(!league||!compare&&mode==='assault');
assert.ok(Number.isSafeInteger(rounds)&&rounds>0&&rounds<=12);
assert.ok(['both','assault','heist'].includes(mode));
const modes=mode==='both'?['assault','heist']:[mode];
const roster=['robots','aliens','squirrels','frost'];
assert.ok(!focus||roster.includes(focus));
const matrix=league||compare||process.argv.includes('--matrix');
const reverse=process.argv.includes('--reverse'),fresh=process.argv.includes('--fresh');
assert.ok(!fresh||matrix&&!compare,'--fresh is for an independent full matrix');
assert.ok(!compare||mode==='assault'&&!trained&&!reverse,'Frost comparison uses baseline Assault with paired seating');
assert.ok(compare||!matched&&!plan,'--matched and --plan require --compare-frost');
// Capture the exact input bytes before the first game. The engine's compatibility
// hash deliberately excludes some content changes, such as preset adjustments.
const sourceSha256=plan?undefined:Object.fromEntries([
 serverBots?'server/edge-bot.mjs':'dist/bot.js','dist/engine.js','dist/content.json'
].map(file=>[file,createHash('sha256').update(readFileSync(new URL('../'+file,import.meta.url))).digest('hex')]));
const pairs=roster.flatMap((south,i)=>roster.slice(i+1).map(north=>[south,north]));
function starter(objective,faction,variant){
 const assault=objective==='assault',id=(assault?'assault_':'')+faction+'_easy';
 const src=(assault?content.assaultPresets:content.presets).find(x=>x.id===id);
 const hail=faction==='frost'&&assault&&(league||variant===1);
 const improved=hail&&(content.assaultPresets.find(p=>p.id==='assault_frost_hail')||{...src,characters:src.practiceCharacters});
 if(hail)assert.deepEqual(improved.characters,['flurry','rimeguard','hail','icicle']);
 let recipe=improved||src;
 if(league&&faction==='aliens'&&!swap&&!spells&&!process.argv.includes('--original-bloom')){
  recipe=content.assaultPresets.find(d=>d.id==='assault_bloom_signal');
  assert.ok(recipe);
 }
 if(league&&faction==='aliens'&&swap){
  const [a,b]=swap.split(':');
  assert.ok(recipe.characters.includes(a)&&!recipe.characters.includes(b)&&content.characters.some(u=>u.id===b&&u.faction===faction));
  const characters=recipe.characters.map(x=>x===a?b:x);
  const n=characters.reduce((sum,id)=>sum+E.CH[id].signatureCardIds.length,0);
  assert.ok(n>=2);
  recipe={...recipe,characters,commonCards:recipe.commonCards.slice(0,14-n)};
 }
 if(league&&faction==='aliens'&&spells){
  const replacements=spells.split(',');
  recipe={...recipe,commonCards:recipe.commonCards.map(c=>c==='cmd_swap'?replacements.shift():c)};
  assert.equal(replacements.length,0);
 }
 const deck=E.completeDeck(recipe);
 E.validateDeck(deck,{size:assault?4:3});
 if(assault)deck.generalId=content.generals.find(g=>g.faction===faction).id;
 return deck;
}
async function play(options){
 const initial=E.createMatch({...options,rankedOpening});
 if(replyEnergy&&!rankedOpening)initial.openingRule='ranked-reply-v1';
 const bots=serverBots?{S:edgeBotOrder,N:edgeBotOrder}:{S:createBot(),N:createBot()};
 let state=initial;
 while(state.phase!=='ended'&&state.history.length<600){
  const order=bots[state.activeTeam](state);
  state=E.apply(state,order);
  E.invariants(state);
  if(state.history.length%8===0)await yieldToHost();
 }
 assert.equal(state.phase,'ended',options.mapId+' timed out');
 assert.deepEqual(state.history.reduce((s,order)=>E.apply(s,order),initial),state);
 return {map:state.mapId,objective:state.objective,seed:options.seed,first:options.firstTeam,
  seats:['S','N'].map(t=>state.players[t].faction),winner:state.winner,reason:state.resultReason,
  turns:state.completedPlayerTurns,commands:state.history.length};
}
const games=[];
for(let round=0;round<rounds;round++)for(const objective of modes)
for(const [k,pair] of (matrix?pairs:[null]).entries())for(const [i,map] of content.maps.entries()){
 if(compare&&!pair.includes('frost'))continue;
 if(focus&&!pair.includes(focus))continue;
 const ix=(round+i)%4;
 // Hold the draw seed and deck pair constant across all five maps. In a
 // second matrix round reverse the physical seats as well as the opener.
 const matchup=pair??[roster[ix],roster[(ix+1+round%3)%4]];
 const [a,b]=(Boolean(pair&&round%2)!==reverse)?[...matchup].reverse():matchup;
 const seed=league?89107+offset+level*101+round*14081+k*389+i*17:fresh?155716+round*12781+k*593+i*131:compare&&!matched?204926+round*4829+k*97+i*13:
  4731+(matrix?k:i)*197+(matrix?Math.floor(round/2):round)*1301;
 for(const variant of compare?[0,1]:[null]){
  const south=starter(objective,a,variant),north=starter(objective,b,variant);
  const progression=trained?composeMatch(releaseProgressionCatalog(),{kind:'friend-equalized',south,north,equalLevel:level}):null;
  for(const firstTeam of ['S','N']){
   const row=plan?{map:map.id,objective,seed,first:firstTeam,seats:[a,b]}:
    await play({mapId:map.id,south,north,firstTeam,objective,deploymentMode:'paid',difficulty,seed,progression});
   if(compare)row.variant=variant;
   if(league)Object.assign(row,{level,difficulty,league,serverBots,swap,spells,replyEnergy,...(rankedOpening?{rankedOpening}:{})});
   console.log(JSON.stringify(row));
   games.push(row);
  }
 }
}
for(const objective of modes)for(const variant of compare?[0,1]:[null]){
 if(plan)continue;
 const rows=games.filter(g=>g.objective===objective&&(!compare||g.variant===variant));
 const boards=Object.fromEntries(content.maps.map(({id})=>{
  const set=rows.filter(g=>g.map===id),turns=set.map(g=>g.turns);
  return [id,{meanTurns:Number((turns.reduce((sum,n)=>sum+n,0)/set.length).toFixed(1)),min:Math.min(...turns),max:Math.max(...turns),
   firstWins:set.filter(g=>g.winner===g.first).length,capped:set.filter(g=>/turncap/i.test(g.reason)).length}];
 }));
 const result={objective,trained,level:trained?level:1,difficulty,league,serverBots,swap,spells,offset,replyEnergy,...(rankedOpening?{rankedOpening}:{}),fresh,contentHash:E.CONTENT_HASH,matches:rows.length,
  firstWins:rows.filter(g=>g.winner===g.first).length,southWins:rows.filter(g=>g.winner==='S').length,draws:rows.filter(g=>!g.winner).length,
  placements:Object.fromEntries(roster.map(f=>[f,{wins:rows.filter(g=>g.winner&&g.seats[g.winner==='S'?0:1]===f).length,
   games:rows.filter(g=>g.seats.includes(f)).length}])),
  capped:rows.filter(g=>/turncap/i.test(g.reason)).length,
  commands:rows.reduce((n,g)=>n+g.commands,0),boards};
 if(compare){
  result.frost=variant===0?'snowcap':'hail';
  result.byOpponent=Object.fromEntries(roster.filter(f=>f!=='frost').map(f=>{
   const set=rows.filter(g=>g.seats.includes(f));
   return [f,{wins:set.filter(g=>g.winner&&g.seats[g.winner==='S'?0:1]==='frost').length,games:set.length}];
  }));
 }
 console.log('SUMMARY '+JSON.stringify({...result,sourceSha256}));
}
