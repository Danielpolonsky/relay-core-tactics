import assert from 'node:assert/strict';
import {appendFileSync,existsSync,readFileSync} from 'node:fs';
import content from '../dist/content.json' with {type:'json'};
import * as E from '../dist/engine.js';
import {edgeBotOrder} from '../server/edge-bot.mjs';
import {assaultFixture} from './assault-fixture.mjs';
const factions=['robots','aliens','squirrels','frost'];
function game(row){
 const start=assaultFixture(row);
 let s=start,damage=null,general=null,opens={};
 const stats=()=>({turns:0,unused:0,passes:0,largestHpDeficit:0,cards:{},deploys:{},choices:[],firstCombat:null});
 const metrics={S:stats(),N:stats()};
 let lastTurn=0;
 const count=(record,id)=>{record[id]=(record[id]||0)+1};
 while(s.phase!=='ended'){
  assert(s.history.length<600);
  const team=s.activeTeam,p=s.players[team],turn=s.completedPlayerTurns+1;
  const name=id=>s.cardInstances[id].definitionId;
  if(!opens[team])opens[team]={hand:p.hand.map(name),plays:[],line:[]};
  const o=opens[team],a=edgeBotOrder(s);
  const m=metrics[team];
  if(turn!==lastTurn){
   m.turns++;
   if(a.type==='end')m.passes++;
   // Count distinct order types by actor or card definition, not individual
   // paths or targets. This measures breadth, not decision quality.
   if(measureChoices){
    const options=new Set();
    for(const cmd of E.legalActions(s)){
     if(['cycle','end','concede'].includes(cmd.type))continue;
     const id=cmd.cardId?name(cmd.cardId):cmd.unitId||cmd.actorId||cmd.buildingId||'';
     options.add([cmd.type,cmd.action||'',id].join('/'));
    }
    m.choices.push(options.size);
   }
   lastTurn=turn;
  }
  if(a.type==='end')m.unused+=p.energy;
  if(a.type==='deploy')count(m.deploys,s.units[a.unitId].characterId);
  if(a.type==='play')count(m.cards,name(a.cardId));
  if(turn<=2){
   if(!o.checked&&(a.type!=='deploy'||o.line.length)){
    o.checked=true;
    o.plays=[...new Set(E.legalActions(s,{mode:'printed'}).filter(x=>x.type==='play').map(x=>name(x.cardId)))];
   }
   o.line.push([a.action||a.type,a.unitId&&s.units[a.unitId].characterId,a.cardId&&name(a.cardId)].filter(Boolean).join('/'));
  }
  s=E.apply(s,a); E.invariants(s);
  for(const seat of ['S','N']){
   const own=E.general(s,seat),enemy=E.general(s,E.other(seat));
   if(own?.position&&enemy?.position)metrics[seat].largestHpDeficit=Math.max(metrics[seat].largestHpDeficit,enemy.health-own.health);
  }
  for(const e of s.events)if(e.type==='damage'&&e.amount>0&&e.sourceId!==e.unitId){
   damage??=turn;
   const source=E.entity(s,e.sourceId),target=E.entity(s,e.unitId);
   if(source&&target&&source.team!==target.team&&e.amount>(e.absorbed||0))metrics[source.team].firstCombat??=turn;
   if(s.units[e.unitId]?.isGeneral)general??=turn;
  }
 }
 assert.deepEqual(s.history.reduce((n,a)=>E.apply(n,a),start),s);
 return {...row,metrics,opens,damage,general,turns:s.completedPlayerTurns+(s.history.at(-1).type==='end'?0:1),winner:s.winner,reason:s.resultReason};
}
// node tools/assault-study.mjs <private-output.jsonl> <matches> [first-round] [--choices]
// One complete round has 64 games. Existing rows are validated before resume.
const [file,count,offset='0']=process.argv.slice(2).filter(x=>x!=='--choices');
const measureChoices=process.argv.includes('--choices');
assert(file&&Number.isSafeInteger(+count)&&+count>0&&Number.isSafeInteger(+offset)&&+offset>=0,'Expected output file, positive match count, optional non-negative round');
const prior=existsSync(file)?readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse):[];
let index=0;
outer:for(let round=+offset;;round++)for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){
 const pair=[factions[i],factions[i+j]];
 const seed=310001+round*101+j*10+i,mapId=content.maps[(round+i+j)%content.maps.length].id;
 for(const firstTeam of ['S','N'])for(const rankedOpening of [false,true])for(const seats of [pair,[...pair].reverse()]){
  if(index>=Number(count))break outer;
  if(j===0&&seats!==pair)continue;
  const row={seed,mapId,seats,firstTeam,rankedOpening};
  if(index<prior.length){assert.equal(prior[index].metrics.S.choices.length>0,measureChoices);for(const k in row)assert.deepEqual(prior[index][k],row[k]);}
  else appendFileSync(file,JSON.stringify(game(row))+'\n');
  index++;
 }
}
