// Paid-deployment bot calibration: how each difficulty deploys, spends energy and wins.
// node tests/deployment-calibration.mjs --pair=standard,easy --games=4 [--objective=assault] [--out=file]
// Mirrored decks per game (same faction both sides), seats alternate so first-move advantage cancels out.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {createBot} from '../dist/bot.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const option=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.split('=').slice(1).join('=');
const objective=option('objective')||'assault',games=Number(option('games')||4),pair=(option('pair')||'standard,easy').split(','),seed0=Number(option('seed')||9101);
const factions=['robots','aliens','squirrels','frost'],results=[];
for(let g=0;g<games;g++){
 const faction=factions[g%4],presets=objective==='assault'?content.assaultPresets:content.presets,deck=presets.filter(d=>E.factionOf(d)===faction)[Math.floor(g/4)%2]||presets.find(d=>E.factionOf(d)===faction);
 const strong=g%2?'N':'S',levelOf=t=>t===strong?pair[0]:pair[1];
 let s=E.createMatch({objective,deploymentMode:option('mode')||'paid',south:deck,north:deck,seed:seed0+g*131,mapId:content.maps[g%content.maps.length].id,firstTeam:g%4<2?'S':'N'});
 const bots={S:createBot(),N:createBot()},stats={S:{},N:{}};for(const t of ['S','N'])Object.assign(stats[t],{firstDeployTurn:null,deploys:0,redeploys:0,ko:0,permanent:0,unspent:0,turns:0,onBoardByTurn3:null,thinkMs:0,maxThinkMs:0,reserveTurns:0,koWaits:[]});
 const koAt={};let commands=0;
 while(s.phase==='actions'&&commands<700){
  const t=s.activeTeam,before=s;s.difficulty=levelOf(t);const start=performance.now(),action=bots[t](s),ms=performance.now()-start;stats[t].thinkMs+=ms;stats[t].maxThinkMs=Math.max(stats[t].maxThinkMs,ms);
  if(action.type==='end'){const st=stats[t];st.turns++;st.unspent+=before.players[t].energy;
   const reserve=Object.values(before.units).filter(u=>u.team===t&&!u.isGeneral&&!u.position&&u.deployments<2);if(reserve.some(u=>E.deployCost(before,u)<=before.players[t].energy+0&&E.deploymentHexes(before,u).length&&(u.deployAvailableOwnerTurn||0)<=before.players[t].turnsStarted))st.reserveTurns++;
   if(st.turns===3)st.onBoardByTurn3=Object.values(before.units).filter(u=>u.team===t&&!u.isGeneral&&u.position).length;}
  s=E.apply(s,action);E.invariants(s);commands++;
  for(const e of s.events){const u=s.units[e.unitId];if(!u)continue;const st=stats[u.team];
   if(e.type==='deploy'){if(e.redeployment){st.redeploys++;if(koAt[u.id]!=null)st.koWaits.push(s.players[u.team].turnsStarted-koAt[u.id]);}else{st.deploys++;if(st.firstDeployTurn===null)st.firstDeployTurn=s.players[u.team].turnsStarted;}}
   if(e.type==='ko'&&!u.isGeneral){st.ko++;if(e.permanent)st.permanent++;koAt[u.id]=s.players[u.team].turnsStarted;}}
 }
 assert.equal(s.phase,'ended','match finishes');
 const sum=t=>({level:levelOf(t),firstDeployTurn:stats[t].firstDeployTurn,deploys:stats[t].deploys,redeploys:stats[t].redeploys,ko:stats[t].ko,permanent:stats[t].permanent,avgUnspent:+(stats[t].unspent/Math.max(1,stats[t].turns)).toFixed(2),turnsWithAffordableReserveUnused:stats[t].reserveTurns,onBoardByTurn3:stats[t].onBoardByTurn3,avgThinkMs:Math.round(stats[t].thinkMs/Math.max(1,commands/2)),maxThinkMs:Math.round(stats[t].maxThinkMs),redeployWait:stats[t].koWaits});
 const r={game:g,faction,deck:deck.name,first:s.firstTeam,strong,winner:s.winner,strongWon:s.winner===strong,draw:s.winner===null,reason:s.resultReason,turns:s.completedPlayerTurns,S:sum('S'),N:sum('N')};
 results.push(r);console.log(JSON.stringify(r));
}
const strongWins=results.filter(r=>r.strongWon).length,draws=results.filter(r=>r.draw).length;
console.log(`SUMMARY ${pair[0]} vs ${pair[1]} (${objective}, paid): ${strongWins} wins, ${draws} draws, ${results.length-strongWins-draws} losses for ${pair[0]}`);
if(option('out'))fs.writeFileSync(option('out'),JSON.stringify({pair,objective,results},null,1));
