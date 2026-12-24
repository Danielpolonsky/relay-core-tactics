// End-to-end private playtest. Every command, including the end of a turn, is chosen
// by the same full planner used by the browser worker. No injected positions, hidden
// information, scripted moves or early wins. This is behavior evidence, not balance.
import fs from 'node:fs';import assert from 'node:assert/strict';import {performance} from 'node:perf_hooks';
import * as E from '../dist/engine.js';import {createBot} from '../dist/bot.js';import {composeMatch} from '../dist/progression/match.js';import {stage} from './private-progression-checkpoint.mjs';
const {content,catalog}=stage();E.configure(content);const deck=f=>E.completeDeck({...content.assaultPresets.find(x=>x.id==='assault_'+f+'_easy'),generalId:content.generals.find(x=>x.faction===f).id});
function chooseBranches(d,level,v){const p={};for(const id of [d.generalId,...d.characters,...d.commonCards,...d.characters.flatMap(c=>catalog.byId[c].signatureIds)]){const row=catalog.byId[id];for(const [i,m] of row.milestones.entries()){if(level<m.level)continue;const choices=m.choices.filter(x=>!x.disabled&&x.requires.every(g=>level>=g.level));if(choices.length)(p[id]??={})[m.id]=choices[(i+v)%choices.length].id;}}return p;}
const cases=[['robots','aliens',5,0],['squirrels','frost',10,1],['frost','robots',15,1],['aliens','squirrels',15,0]];
const selected=process.argv[2]===undefined?cases.map((x,i)=>i):[Number(process.argv[2])],games=[];
for(const idx of selected){assert.ok(Number.isInteger(idx)&&idx>=0&&idx<cases.length);const [f,g,level,v]=cases[idx],south=deck(f),north=deck(g),seed=8491+idx;const progression=composeMatch(catalog,{kind:'friend-equalized',equalLevel:level,south,north,branchSelections:{S:chooseBranches(south,level,v),N:chooseBranches(north,level,1-v)}});let s=E.createMatch({south,north,seed,mapId:'atrium',objective:'assault',deploymentMode:'paid',mode:'solo',progression});s.difficulty='very-easy';
 const bots={S:createBot(),N:createBot()},commands=[],milliseconds=[],variants={},start=JSON.parse(JSON.stringify(s));
 while(s.phase==='actions'&&commands.length<650){const before=performance.now(),active=s.activeTeam,a=bots[active](s);milliseconds.push(performance.now()-before);const next=E.apply(s,a,{record:false});E.invariants(next);commands.push(a);
  for(const k of Object.keys(a).filter(k=>/^(rime|bramble|circuit|bloom|bown|packOrder|packTransfer|infrastructureOrder)/.test(k)))variants[k]=(variants[k]??0)+1;s=next;}
 assert.equal(s.phase,'ended','planner reached the 650-command safety ceiling');let replay=start;for(const a of JSON.parse(JSON.stringify(commands))){replay=E.apply(replay,a,{record:false});E.invariants(replay);}assert.deepEqual(s,replay);
 const sorted=milliseconds.toSorted((a,b)=>a-b);games.push({seed,faction:f,opponent:g,level,policy:'friend-equalized',difficulty:'very-easy',winner:s.winner??null,reason:s.resultReason??null,turns:s.completedPlayerTurns,commandCount:commands.length,variants,p95WallMs:Math.round(sorted[Math.floor((sorted.length-1)*.95)]),maxWallMs:Math.round(sorted.at(-1)),commands});}
console.log(JSON.stringify({policy:'real worker planner on both seats for every command; exact JSON replay and state invariants throughout',games},null,2));
