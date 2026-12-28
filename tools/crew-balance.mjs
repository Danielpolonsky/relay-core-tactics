// Stream one JSON line per game, keeping the four related games together.
// nice -n 16 node tools/crew-balance.mjs [rounds] [edge|signatures] [startRound]
// Level one, paid General Assault, ranked opening, all maps and opponents.
// Use the staging catalog explicitly. This does not certify release evidence.
import assert from 'node:assert/strict';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {composeMatch} from '../dist/progression/match.js';
import {stagingProgressionCatalog} from '../server/progression-catalog.mjs';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {validateBattleCommand} from '../server/battle-command-schema.mjs';
import {playMatch} from './ferry-match.mjs';

E.configure(content);
const catalog=stagingProgressionCatalog();
const rounds=Number(process.argv[2]??1),policy=process.argv[3]??'edge',start=Number(process.argv[4]??0);
assert.ok(Number.isInteger(rounds)&&rounds>0&&Number.isInteger(start)&&start>=0&&start+rounds<=100);
assert.ok(['edge','signatures'].includes(policy));
const factions=content.factions.map(f=>f.id);
const mixed=factions.flatMap((f,i)=>factions.slice(i+1).map(g=>[f,g]));
const mirrors=factions.map(f=>[f,f]);
const neutral=content.assaultPresets.find(d=>d.id==='assault_first_crew').commonCards;

// Shuffle each pool once, then deal consecutive groups of four. Across five
// rounds each faction has 75 mixed slots of four for its 25 crew.
function pool(f,weight){
 const list=content.characters.filter(c=>c.faction===f&&
  (weight==='mixed'||(weight==='light'?c.deploymentCost<=2:c.deploymentCost>=3))).map(c=>c.id);
 assert.ok(weight==='mixed'?list.length===25:list.length>=4);
 let x=31073+factions.indexOf(f);
 for(let i=list.length-1;i>0;i--){
  x=(Math.imul(x,1664525)+1013904223)>>>0;
  const j=Math.floor(x/2**32*(i+1));
  [list[i],list[j]]=[list[j],list[i]];
 }
 return list;
}
function deck(faction,weight,index){
 const ids=pool(faction,weight);
 const characters=Array.from({length:4},(_,j)=>ids[(index*4+j)%ids.length]);
 const generalId=content.generals.find(g=>g.faction===faction).id;
 const d=E.completeDeck({faction,characters,generalId,commonCards:neutral});
 E.validateDeck(d,{size:4});
 return d;
}

// A separate stress policy tries printed signatures from hand before falling
// back to the server bot. Both old and new signatures get the same priority.
// Never mix this coverage sample with unmodified server bot results.
function signatures(s){
 const p=s.players[s.activeTeam];
 for(const cardId of p.hand){
  const d=E.matchCardDefinition(s,cardId);
  if(d.kind!=='signature'||d.energy>p.energy||!s.units[s.activeTeam+':'+d.actor]?.position)continue;
  const actions=E.legalActions(s,{cardId,mode:'printed'});
  if(actions.length)return actions[(s.globalTurn+s.history.length)%actions.length];
 }
 return edgeBotOrder(s);
}
const order=policy==='edge'?edgeBotOrder:signatures;
function opening(s,t){
 const p=s.players[t],ids=pile=>pile.map(k=>s.cardInstances[k].definitionId);
 return [s.rngByTeam[t],ids(p.hand),ids(p.drawPile)];
}
async function block(left,right,mapId,blockSeed,scenario){
 let reference;
 for(const reverse of [false,true])for(const firstTeam of ['S','N']){
  const [south,north]=reverse?[right,left]:[left,right];
  // The engine derives North's stream by XOR. Preserve the same shuffle for
  // each deck when the seats switch. Check both piles against the first game.
  const seed=reverse?(blockSeed^0x7f4a7c15)>>>0:blockSeed;
  const progression=composeMatch(catalog,{kind:'friend-equalized',south,north,equalLevel:1});
  const initial=E.createMatch({south,north,seed,mapId,firstTeam,progression,objective:'assault',
   difficulty:'standard',deploymentMode:'paid',rankedOpening:true});
  const piles=(reverse?['N','S']:['S','N']).map(t=>opening(initial,t));
  reference??=piles;
  assert.deepEqual(piles,reference);
  E.invariants(initial);
  const decks=[south.characters,north.characters],usage={},signals=[],extra={};
  function observe(s,a){
   validateBattleCommand(a);
   if(a.type==='ultimateSignal')signals.push(s.activeTeam);
   if(a.mantle)extra[a.type]=(extra[a.type]||0)+1;
   const u=s.units[a.actorId??a.unitId];
   if(!u||u.isGeneral)return;
   const key=a.type==='play'?E.matchCardDefinition(s,a.cardId).kind:a.action||a.type;
   const counts=usage[u.characterId]??={};
   counts[key]=(counts[key]||0)+1;
  }
  try{
   const row=await playMatch(initial,seed,{S:order,N:order},observe);
   console.log(JSON.stringify({...row,scenario,policy,blockSeed,reverse,decks,usage,signals,extra}));
  }catch(err){
   console.error({policy,scenario,blockSeed,seed,mapId,firstTeam,decks});
   throw err;
  }
 }
}
for(let round=start;round<start+rounds;round++){
 const counters=Object.fromEntries(factions.map(f=>[f,round*3*content.maps.length]));
 for(const [i,{id}] of content.maps.entries()){
  const index=round*content.maps.length+i;
  for(const [k,[a,b]] of [...mixed,...mirrors].entries()){
   const mirror=a===b;
   const left=deck(a,mirror?'light':'mixed',mirror?index:counters[a]++);
   const right=deck(b,mirror?'heavy':'mixed',mirror?index:counters[b]++);
   await block(left,right,id,581239+index*13007+k*659,mirror?'weight':'mixed');
  }
 }
}
