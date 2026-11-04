import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import {createBot} from '../dist/bot.js';
E.configure(JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url))));
const results=[];
for(const objective of ['assault','heist'])for(const firstTeam of ['S','N']){
 const presets=objective==='assault'?E.C.assaultPresets:E.C.presets;
 const south=presets.find(d=>E.factionOf(d)===(firstTeam==='S'?'robots':'frost'));
 const north=presets.find(d=>E.factionOf(d)===(firstTeam==='S'?'aliens':'squirrels'));
 let s=E.createMatch({objective,deploymentMode:'paid',south,north,firstTeam,difficulty:'easy',seed:firstTeam==='S'?20261029:20261030});
 const initial=structuredClone(s),bots={S:createBot(),N:createBot()},counts={deploy:0,redeploy:0,ko:0,permanent:0};
 while(s.phase==='actions'&&s.history.length<600){const action=bots[s.activeTeam](s);s=E.apply(s,action);E.invariants(s);for(const e of s.events){if(e.type==='deploy')counts[e.redeployment?'redeploy':'deploy']++;if(e.type==='ko'){counts.ko++;if(e.permanent)counts.permanent++;}}}
 assert.equal(s.phase,'ended');assert.ok(counts.deploy>=2);let replay=initial;for(const action of s.history)replay=E.apply(replay,action);assert.deepEqual(replay,s);
 const result={objective,firstTeam,south:south.name,north:north.name,winner:s.winner,reason:s.resultReason,turns:s.completedPlayerTurns,commands:s.history.length,...counts};results.push(result);console.log(JSON.stringify(result));
}
fs.mkdirSync(new URL('../artifacts/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../artifacts/deployment-selfplay.json',import.meta.url),JSON.stringify({contentHash:E.CONTENT_HASH,results},null,2));
