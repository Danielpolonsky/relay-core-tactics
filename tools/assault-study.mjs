import assert from 'node:assert/strict';
import {appendFileSync,existsSync,readFileSync} from 'node:fs';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {composeMatch} from '../dist/progression/match.js';
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs';
E.configure(content);
const catalog=releaseProgressionCatalog();
const factions=['robots','aliens','squirrels','frost'];
function deck(f){
 const id=({aliens:'assault_bloom_signal',frost:'assault_frost_hail'})[f]||'assault_'+f+'_easy';
 const d=E.completeDeck(content.assaultPresets.find(x=>x.id===id));
 E.validateDeck(d,{size:4});
 d.generalId=content.generals.find(g=>g.faction===f).id;
 return d;
}
function game(row){
 const {seed,mapId,seats,firstTeam,rankedOpening}=row;
 const [south,north]=seats.map(deck);
 const progression=composeMatch(catalog,{kind:'friend-equalized',south,north,equalLevel:3});
 const start=E.createMatch({south,north,seed,mapId,firstTeam,rankedOpening,progression,objective:'assault',deploymentMode:'paid',difficulty:'standard'});
 let s=start,damage=null,general=null,opens={};
 while(s.phase!=='ended'){
  assert(s.history.length<600);
  const team=s.activeTeam,p=s.players[team],turn=s.completedPlayerTurns+1;
  const name=id=>s.cardInstances[id].definitionId;
  if(!opens[team])opens[team]={hand:p.hand.map(name),plays:[],line:[]};
  const o=opens[team],a=edgeBotOrder(s);
  if(turn<=2){
   if(!o.checked&&(a.type!=='deploy'||o.line.length)){
    o.checked=true;
    o.plays=[...new Set(E.legalActions(s,{mode:'printed'}).filter(x=>x.type==='play').map(x=>name(x.cardId)))];
   }
   o.line.push([a.action||a.type,a.unitId&&s.units[a.unitId].characterId,a.cardId&&name(a.cardId)].filter(Boolean).join('/'));
  }
  s=E.apply(s,a); E.invariants(s);
  for(const e of s.events)if(e.type==='damage'&&e.amount>0&&e.sourceId!==e.unitId){
   damage??=turn;
   if(s.units[e.unitId]?.isGeneral)general??=turn;
  }
 }
 assert.deepEqual(s.history.reduce((n,a)=>E.apply(n,a),start),s);
 return {...row,opens,damage,general,turns:s.completedPlayerTurns+(s.history.at(-1).type==='end'?0:1),winner:s.winner,reason:s.resultReason};
}
const [file,count]=process.argv.slice(2);
const prior=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
let index=0;
outer:for(let round=0;;round++)for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){
 const pair=[factions[i],factions[i+j]];
 const seed=310001+round*101+j*10+i,mapId=content.maps[(round+i+j)%content.maps.length].id;
 for(const firstTeam of ['S','N'])for(const rankedOpening of [false,true])for(const seats of [pair,[...pair].reverse()]){
  if(index>=Number(count))break outer;
  if(j===0&&seats!==pair)continue;
  const row={seed,mapId,seats,firstTeam,rankedOpening};
  if(index<prior.length){for(const k in row)assert.deepEqual(prior[index][k],row[k]);}
  else appendFileSync(file,JSON.stringify(game(row))+'\n');
  index++;
 }
}
