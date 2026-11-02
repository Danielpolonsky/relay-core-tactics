// Mirrored difficulty calibration, with legal commands, exact replays and timing.
// node tests/bot-selfplay.mjs --pair=standard,easy --objective=assault --seeds=2
// --baseline=<git SHA> compares against that revision's Standard bot.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as E from '../dist/engine.js';
import {createBot,DIFFICULTIES} from '../dist/bot.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const option=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.split('=').slice(1).join('=');
const objective=option('objective')||'assault',seedCount=Number(option('seeds')||1);
assert.ok(['assault','heist'].includes(objective));assert.ok(Number.isInteger(seedCount)&&seedCount>=1&&seedCount<=100);
const pairs=option('pair')?[option('pair').split(',')]:[['easy','very-easy'],['standard','easy'],['hard','standard'],['nightmare','hard']];
const revision=option('baseline');let baseline;
if(revision){
 assert.match(revision,/^[a-f0-9]{7,40}$/i);
 const directory=path.resolve('artifacts/ai-baseline-'+revision);fs.mkdirSync(directory,{recursive:true});
 for(const name of ['bot.js','engine.js'])fs.writeFileSync(path.join(directory,name),execFileSync('git',['show',revision+':dist/'+name]));
 const engine=await import(pathToFileURL(path.join(directory,'engine.js')));engine.configure(content);
 baseline=(await import(pathToFileURL(path.join(directory,'bot.js')))).chooseAction;
}
const results=[],started=new Date().toISOString();
for(const [pairIndex,pair] of pairs.entries()){
 assert.equal(pair.length,2);assert.ok(pair.every(id=>DIFFICULTIES.some(d=>d.id===id)));
 for(let n=0;n<seedCount;n++)for(const strongTeam of ['S','N']){
  const presets=objective==='assault'?content.assaultPresets:content.presets;
  const faction=option('faction')||['robots','aliens','squirrels','frost'][(pairIndex+n)%4];
  const deck=presets.find(d=>E.factionOf(d)===faction),seed=Number(option('seed')||4817)+n*271+pairIndex*73;
  let s=E.createMatch({objective,south:deck,north:deck,seed,mapId:option('map')||content.maps[(pairIndex+n)%content.maps.length].id});
  const initial=structuredClone(s),bots={S:createBot(),N:createBot()},times={S:[],N:[]};let commands=0;
  while(s.phase!=='ended'&&commands<650){
   const team=s.activeTeam,difficulty=team===strongTeam?pair[0]:pair[1];s.difficulty=difficulty;
   const begin=performance.now(),action=baseline&&team!==strongTeam?baseline(s,{difficulty:'standard'}):bots[team](s);
   const elapsed=performance.now()-begin;
   if(elapsed>1000&&elapsed>Math.max(0,...times[team])){fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync(`artifacts/bot-slowest-${objective}-${pair.join('-')}-${team}.json`,JSON.stringify(s));}
   times[team].push(elapsed);s=E.apply(s,action);E.invariants(s);commands++;
  }
  assert.equal(s.phase,'ended','Match must finish');
  let replay=initial;for(const action of s.history)replay=E.apply(replay,action);replay.difficulty=s.difficulty;assert.deepEqual(replay,s);
  const timing=team=>{const sorted=times[team].toSorted((a,b)=>a-b);return {mean:Math.round(sorted.reduce((a,b)=>a+b,0)/sorted.length),p95:Math.round(sorted[Math.floor((sorted.length-1)*.95)]),max:Math.round(sorted.at(-1))};};
  const result={pair,baseline:revision||null,objective,faction,map:s.mapId,seed,strongTeam,winner:s.winner,strongWon:s.winner===strongTeam,reason:s.resultReason,turns:s.completedPlayerTurns,commands,timing:{strong:timing(strongTeam),weak:timing(E.other(strongTeam))}};
  results.push(result);console.log(JSON.stringify(result));
  const reportName=`artifacts/bot-selfplay-${objective}-${pairs.length===1?pair.join('-'):'ladder'}${revision?'-baseline-'+revision:''}.json`;
  fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync(reportName,JSON.stringify({started,contentHash:E.CONTENT_HASH,sourceHash:execFileSync('git',['hash-object','dist/bot.js'],{encoding:'utf8'}).trim(),results},null,2)+'\n');
 }
}
console.log(`Finished ${results.length} mirrored matches: stronger won ${results.filter(r=>r.strongWon).length}; draws ${results.filter(r=>!r.winner).length}. Small samples do not establish a universal difficulty ranking.`);
