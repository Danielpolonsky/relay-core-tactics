// Delayed Rime signature proof. Real commands are from the independently tested
// follow-through fixture, reviewed against the specific trigger text. Each
// positive tests the resulting board resource after the follow-up, not just a
// ticket or event. The same ordinary sequence is the unarmed negative.
import fs from 'node:fs';import {E,fixture as source,records} from './strict-frost-signatures-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const end={type:'end'},step=(actorId,...path)=>({type:'basic',action:'step',actorId,path}),play=(actorId,cardId,targetId)=>({type:'play',cardId,mode:'printed',actorId,targetId}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),p=(q,r)=>({q,r});
const K='N:spark',N='N:ram',F='S:flurry',R='S:rimeguard',D='S:drift',L='S:sleet',M={sourceTeam:'N',expiresAfterSourceTurn:4},cold={untilOwnerTurn:2};
const routes={
 'sig_flurry_pounce.2.b':[[end,step(K,p(0,0))],[[K,'chill',2,1]]],
 'sig_flurry_pounce.3.a':[[step(L,p(0,0))],[[K,'chill',2,1]]],
 'sig_sleet_feather.1.b':[[end,step(K,p(1,-2),p(2,-2))],[[K,'chill',0,1],[K,'frozen',cold,null]]],
 'sig_rimeguard_shell.1.b':[[end,play(K,'N:c3',F)],[[F,'health',2,1],[N,'chill',1,2]]],
 'sig_rimeguard_shell.3.a':[[play(R,'S:c4',F)],[[R,'shield',2,3],[F,'shield',3,2]]],
 'sig_icicle_pierce.3.b':[[end,play('N:flurry','N:c7',F)],[[F,'chill',0,1]]],
 'sig_snowcap_cocoa.2.a':[[end,play(K,'N:c3',F)],[[F,'health',4,2]]],
 'sig_snowcap_cocoa.2.b':[[step(F,p(0,1)),step(L,p(1,0),p(1,1))],[[L,'health',4,3]]],
 'sig_drift_skate.2.a':[[step(F,p(0,1),p(-1,2),p(0,2))],[[D,'shield',1,3],[F,'shield',3,1]]],
 'sig_drift_skate.3.a':[[step(F,p(-1,2))],[[D,'shield',1,3],[F,'shield',3,1]]],
 'sig_permafrost_fist.3.b':[[end,step(K,p(1,-1))],[[K,'chill',0,1],[K,'frozen',cold,null]]],
 'sig_whiteout_deepfreeze.1.b':[[end,step(K,p(1,-2),p(2,-2))],[[K,'chill',2,1]]],
 'sig_whiteout_deepfreeze.2.a':[[end,step(K,p(1,-2),p(2,-2))],[[K,'chill',2,1],['p:S','drawPile',['S:c1','S:c13','S:c10','S:c12','S:c9'],['S:c13','S:c10','S:c12','S:c9']]]],
 'sig_whiteout_deepfreeze.3.a':[[end,step(K,p(1,-2),p(2,-2))],[[K,'frozen',cold,null],['p:S','drawPile',['S:c13','S:c10','S:c12','S:c9'],['S:c13','S:c10','S:c12','S:c9']]]],
 'sig_hoarfang_fang.3.b':[[step(F,p(1,-1))],[[F,'chill',0,1]]],
 'sig_meltwick_trail.2.a':[[step(F,p(0,1))],[[F,'basicMoveTurn',null,1]]],
 'sig_meltwick_trail.3.a':[[step(F,p(0,1)),step(L,p(1,0))],[[L,'basicMoveTurn',null,1]]],
 'sig_meltwick_trail.3.b':[[step(F,p(0,1))],[[F,'mark',null,M]]],
};
function fixture(id,on){let f=source(records.find(x=>x.id===id),false,true);f.s=structuredClone(f.s);if(!on){let t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks?.['rimeSig.'+id];}return f;}
function commands(id,variant){let c=fixture(id,true).c;if(!variant)delete c.rimeSignature;return [c,...structuredClone(routes[id][0])]}
const cases=Object.entries(routes).map(([id,[_,v]])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
