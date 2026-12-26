// node tools/ferry-campaign-sample.mjs [--seed-offset=1000000] [--second]
// A Normal planner stands in for the player. These are comparative bot
// results, not predictions of human win rates. No accounts or files are saved.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {setImmediate as yieldToHost} from 'node:timers/promises';
import {parseArgs} from 'node:util';
import * as engine from '../dist/engine.js';
import {TRACKS} from '../dist/progression/campaign.js';
import {composeMatch} from '../dist/progression/match.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
import {prepareAccountCollection,chooseStarter,lockedDeck,campaignEncounter} from '../server/collection-lifecycle.mjs';
import {edgeBotOrder} from '../server/edge-bot.mjs';

const {values}=parseArgs({options:{second:{type:'boolean',default:false},'seed-offset':{type:'string',default:'0'}}});
const offset=Number(values['seed-offset']);
assert.ok(Number.isSafeInteger(offset)&&offset>=0&&offset<1e8,'Invalid --seed-offset');
const c=releaseProgressionCatalog(),d={c,content:c.content,engine};
engine.configure(d.content);
const hash=()=>createHash('sha256').update(readFileSync(new URL('../server/edge-bot.mjs',import.meta.url))).digest('hex');
const botHash=hash();
console.log(JSON.stringify({contentHash:engine.CONTENT_HASH,botHash,offset,player:'standard',trials:30}));

function general(deck){
 engine.validateDeck(deck,{size:4});
 return {...deck,generalId:c.content.generals.find(g=>g.faction===engine.factionOf(deck)).id};
}
function play(options){
 const start=engine.createMatch(options);
 let state=start;
 while(state.phase==='actions'&&state.history.length<600){
  const view=state.activeTeam==='S'?{...state,difficulty:'standard'}:state;
  state=engine.apply(state,edgeBotOrder(view));
  engine.invariants(state);
 }
 assert.equal(state.phase,'ended');
 assert.ok(['generalDefeated','crewExhausted','generalTurnCap'].includes(state.resultReason));
 assert.deepEqual(state.history.reduce((s,order)=>engine.apply(s,order),start),state);
 return {winner:state.winner,reason:state.resultReason,commands:state.history.length};
}

const results=[];
for(const starter of TRACKS){
 const profile=chooseStarter(d,prepareAccountCollection(d),starter.faction);
 const south=general(lockedDeck(d,profile,{},starter.deckId));
 for(const track of TRACKS){
  if(track===starter)continue;
  // Test the second encounter without giving the starter any upgrades.
  // Only this disposable simulation profile gets the prerequisite flag.
  const entrant=structuredClone(profile);
  if(values.second)entrant.campaign.clears.push(track.opponents[0].id);
  const {stageId,deck,mapId,difficulty}=campaignEncounter(d,entrant,track.opponents[values.second?1:0].id);
  assert.equal(difficulty,values.second?'easy':'very-easy');
  const north=general(deck);
  const progression=composeMatch(c,{kind:'solo',south,north,profiles:{S:profile}});
  const pairs=[];
  for(let i=0;i<15;i++)for(const firstTeam of ['S','N']){
   // Pair the same draw and both openers across all three opposing decks.
   const seed=47137+offset+983*i;
   const match=play({south,north,progression,mapId,difficulty,firstTeam,seed,
    mode:'solo',objective:'assault',deploymentMode:'paid'});
   pairs.push({seed,firstTeam,...match});
   await yieldToHost();
  }
  const wins=pairs.filter(g=>g.winner==='S');
  const row={starter:starter.faction,deck:starter.deckId,rival:stageId,mapId,difficulty,games:pairs.length,
   wins:wins.length,openingWins:wins.filter(g=>g.firstTeam==='S').length,replyWins:wins.filter(g=>g.firstTeam==='N').length,
   draws:pairs.filter(g=>!g.winner).length,capped:pairs.filter(g=>g.reason==='generalTurnCap').length};
  console.log(JSON.stringify({...row,pairs}));
  results.push(row);
 }
}
assert.equal(hash(),botHash,'The planner changed during this run. Repeat against stable files.');
console.log('SUMMARY '+JSON.stringify({botHash,contentHash:engine.CONTENT_HASH,offset,matches:results.length*30,results}));
