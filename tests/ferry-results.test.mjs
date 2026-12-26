import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {rankedResults} from '../tools/ferry-results.mjs';
import * as E from '../dist/engine.js';
import content from '../dist/content.json' with {type:'json'};
E.configure(content);

function fixture(id,kind='ranked',firstTeam='S',rule='energyAndShield'){
 const initial=E.createMatch({objective:'assault',deploymentMode:'paid',firstTeam,rankedOpening:rule==='energyAndShield'});
 if(rule==='energyOnly')initial.openingRule='ranked-reply-v1';
 return {id,kind,initial,participants:{S:'private-account'},state:{phase:'ended',winner:'S',resultReason:'generalDefeated'}};
}

test('balance report separates opponents and opening versions, counts player seats, and omits AI faction appearances',async()=>{
 const h=fixture('private-id'),a=fixture('rival','ranked-ai','N');
 const draw=fixture('draw','ranked-ai');
 draw.state={...draw.state,winner:null,resultReason:'generalTurnCap'};
 const data=await rankedResults([h,a,draw,fixture('old','ranked','N','original'),fixture('v1','ranked','S','energyOnly')]);
 assert.equal(data.ranked.original.opener.wins,0);
 assert.equal(data.ranked.energyOnly.opener.wins,1);
 const human=data.ranked.energyAndShield,ai=data['ranked-ai'].energyAndShield;
 assert.deepEqual(human.opener,{games:1,wins:1,draws:0});
 assert.equal(human.humanSecond.games,1);
 assert.equal(human.byFaction.aliens.games,1);
 assert.deepEqual(ai.opener,{games:2,wins:0,draws:1});
 assert.equal(ai.turnCaps,1);
 assert.equal(ai.humanFirst.draws,1);
 assert.equal(ai.humanSecond.wins,1);
 assert.deepEqual(ai.byFaction,{robots:{games:2,wins:1,draws:1}});
 assert.doesNotMatch(JSON.stringify(data),/private-|participants|hand|authorization|commands/);
});

test('an unfinished snapshot, duplicate terminal, timeout and concession cannot inflate combat wins',async()=>{
 const a=fixture('one'),c=fixture('two');
 c.state=E.apply(c.initial,{type:'concede',team:'N'});
 const input=[{...a,state:a.initial},a,a,c,{...c,id:'three',timedOutSeat:'N'},{kind:'campaign'}];
 const {ranked,skipped}=await rankedResults(input);
 assert.deepEqual(skipped,{other:1,repeated:1,unfinished:1});
 assert.equal(ranked.energyAndShield.concessions,1);
 assert.equal(ranked.energyAndShield.timeouts,1);
 assert.equal(ranked.energyAndShield.opener.games,1);
});

test('local report refuses unknown rules and malformed input without echoing raw data',async()=>{
 const a=fixture('one');
 a.initial.openingRule='unknown-private-string';
 await assert.rejects(rankedResults([a]),/Invalid ranked/);
 const tool=fileURLToPath(new URL('../tools/ferry-results.mjs',import.meta.url));
 for(const [input,status] of [[JSON.stringify(fixture('test')),0],['bad-private-json',1],[JSON.stringify(a),1]]){
  const r=spawnSync(process.execPath,[tool],{input,encoding:'utf8'});
  assert.equal(r.status,status);
  assert.doesNotMatch(r.stderr+r.stdout,/private/);
  if(!status)assert.equal(JSON.parse(r.stdout).ranked.energyAndShield.opener.games,1);
  else assert.equal(r.stdout,'');
 }
});
