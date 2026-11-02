import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as E from '../dist/engine.js';
import {chooseAction} from '../dist/bot.js';

const C=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(C);
const preset=id=>{const d=C.assaultPresets.find(d=>d.id===id);assert.ok(d,id);return d;};
const foes=['assault_circuit_foundry','assault_bloom_evolution','assault_bramble_paths'];
const results=[];
for(const [i,foe]of foes.entries())for(const frostSeat of ['S','N']){
 const frostId=i===1?'assault_rime_shatter':'assault_rime_control',south=preset(frostSeat==='S'?frostId:foe),north=preset(frostSeat==='N'?frostId:foe),seed=41028+i*113;
 let s=E.createMatch({objective:'assault',south,north,firstTeam:'S',difficulty:'easy',mapId:C.maps[i].id,seed}),initial=structuredClone(s),commands=0;
 const mechanics={chill:0,freeze:0,shatter:0,thaw:0,build:0,evolve:0},timings=[],spells=new Set();
 while(s.phase!=='ended'&&commands<700){const start=performance.now(),a=chooseAction(s,{difficulty:'easy'});timings.push(performance.now()-start);if(a.type==='play')spells.add(s.cardInstances[a.cardId].definitionId);s=E.apply(s,a);E.invariants(s);for(const e of s.events)if(Object.hasOwn(mechanics,e.type))mechanics[e.type]++;commands++;}
 assert.equal(s.phase,'ended','Match must finish: '+foe+' frost '+frostSeat);
 let replay=initial;for(const a of s.history){replay=E.apply(replay,a);E.invariants(replay);}assert.deepEqual(replay,s,'Exact command replay: '+foe+' frost '+frostSeat);
 timings.sort((a,b)=>a-b);const result={id:results.length,frostSeat,frostDeck:frostId,opponent:foe,mapId:C.maps[i].id,seed,difficulty:'easy',winner:s.winner,winningFaction:s.winner?s.players[s.winner].faction:null,reason:s.resultReason,turns:s.completedPlayerTurns,commands,generalHealth:['S','N'].map(t=>E.general(s,t).health),mechanics,spellsPlayed:spells.size,medianBotMs:Math.round(timings[Math.floor(timings.length/2)]),maxBotMs:Math.round(timings.at(-1))};results.push(result);console.log(JSON.stringify(result));
}
const median=values=>[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)];
const summary={matches:results.length,generalDefeats:results.filter(r=>r.reason==='generalDefeated').length,turnCaps:results.filter(r=>r.reason==='generalTurnCap').length,draws:results.filter(r=>r.winner===null).length,frostWins:results.filter(r=>r.winningFaction==='frost').length,medianCompletedPlayerTurns:median(results.map(r=>r.turns)),commands:results.reduce((n,r)=>n+r.commands,0),mechanics:Object.fromEntries(Object.keys(results[0].mechanics).map(key=>[key,results.reduce((n,r)=>n+r.mechanics[key],0)]))};
const hash=file=>createHash('sha256').update(fs.readFileSync(new URL('../dist/'+file,import.meta.url))).digest('hex');
fs.writeFileSync(new URL('../rimebound-selfplay-results.json',import.meta.url),JSON.stringify({designVersion:C.designVersion,contentHash:E.CONTENT_HASH,engineHash:hash('engine.js'),botHash:hash('bot.js'),scope:'Six selected Easy-bot games, both frost seats against all three established factions. Correctness and replay evidence; not statistical balance validation.',summary,results},null,2)+'\n');
console.log('SUMMARY '+JSON.stringify(summary));
