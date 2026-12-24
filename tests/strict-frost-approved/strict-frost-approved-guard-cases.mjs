import fs from 'node:fs';import assert from 'node:assert/strict';import {E,fixture as source,records} from './strict-frost-signatures-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const play=(actorId,cardId,targetId)=>({type:'play',cardId,mode:'printed',actorId,targetId}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),end={type:'end'};
const casespec={
 'sig_rimeguard_shell.2.a':{route:[end,play('N:spark','N:c3','S:flurry')],proof:[['S:flurry','health',2,1],['S:rimeguard','shield',2,3]]},
 'sig_glaze_polish.3.a':{route:[end,jab('N:spark','S:sleet'),jab('N:ram','S:sleet')],proof:[['S:sleet','health',3,0]]},
};
function fixture(id,on){let r=records.find(x=>x.id===id),f=source(r,false,!!r.localOnlyReserved.length);f.s=structuredClone(f.s);if(!on){let t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks?.['rimeSig.'+id];}return f}
function cmds(id,on){let c=fixture(id,on).c;if(!on)delete c.rimeSignature;return[c,...casespec[id].route]}
const cases=Object.entries(casespec).map(([id,x])=>{const probes=x.proof.map(([id,field])=>({pool:'units',id,field}));const active=x.proof.map(z=>z[2]),control=x.proof.map(z=>z[3]);return {id,create:on=>fixture(id,on).s,positive:{commands:(_s,on)=>cmds(id,on),probes,active,control},negative:{commands:()=>cmds(id,false),probes,active:control,control}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
