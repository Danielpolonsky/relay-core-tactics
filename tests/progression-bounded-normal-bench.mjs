// Private seeded composed Lv15 decision benchmark. No network or live write.
// Run serially: node tests/progression-bounded-normal-bench.mjs
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import stage from '../dist/campaign/catalog.private.json' with {type:'json'};
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
import {chooseAction,EVOLVED_SEARCH_LIMITS} from '../dist/bot.js';
import assert from 'node:assert/strict';
E.configure(C);
const cat=compileStagingCatalog({...stage,content:C,rarities:Object.fromEntries(stage.rows.map(r=>[r.id,r.rarity]))}),presets=C.assaultPresets,results=[];
for(const faction of ['robots','aliens','squirrels','frost']){
 const south=presets.find(d=>E.factionOf(d)===faction),north=presets.find(d=>E.factionOf(d)===(faction==='robots'?'frost':'robots'));
 const progression=composeMatch(cat,{kind:'friend-equalized',equalLevel:15,south,north});
 for(const scenario of ['start','midboard']){
  const s=E.createMatch({south,north,objective:'assault',seed:1357,mapId:'atrium',progression});s.players.S.energy=scenario==='midboard'?6:4;
  if(scenario==='midboard'){
   const spaces={S:[[0,0],[0,1],[-1,1],[-1,-1]],N:[[1,0],[1,-1],[2,-1],[0,-1]]};for(const t of ['S','N']){let i=0;for(const u of E.alive(s,t).filter(x=>!x.isGeneral)){const p=spaces[t][i++];u.position={q:p[0],r:p[1]};u.shield=i%3;u.health=Math.max(1,u.health-i%2);if(t==='N'&&i%2)u.mark={sourceTeam:'S',expiresAfterSourceTurn:s.players.S.turnsStarted+1};if(faction==='frost'&&i===2)u.chill=1;}}
  }
  E.invariants(s);const before=JSON.stringify(s),diag={},time=performance.now(),cmd=chooseAction(s,{difficulty:'standard',diagnostics:diag}),ms=performance.now()-time,r=E.apply(s,cmd);
  E.invariants(r);assert.equal(JSON.stringify(s),before);assert(diag.attempts<=EVOLVED_SEARCH_LIMITS.standard.attempts&&diag.work<=EVOLVED_SEARCH_LIMITS.standard.work);
  const result={faction,scenario,ms:Math.round(ms),action:cmd,attempts:diag.attempts,work:diag.work,roots:diag.rootAttempts,replies:diag.replyCount,lanes:Object.keys(diag.lanes),evolved:Object.values(diag.lanes).reduce((n,v)=>n+v.evolved,0),accepted:Object.values(diag.lanes).reduce((n,v)=>n+v.accepted,0)};
  results.push(result);console.log(JSON.stringify(result));
 }
}
console.log(JSON.stringify({maxMs:Math.max(...results.map(x=>x.ms)),meanMs:results.reduce((n,r)=>n+r.ms,0)/results.length,positions:results.length,budget:EVOLVED_SEARCH_LIMITS.standard}));

