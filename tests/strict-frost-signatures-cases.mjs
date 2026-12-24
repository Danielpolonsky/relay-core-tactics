// Reviewed concrete branches from progression-rime-signatures-live.test.mjs.
// Existing setup earns prerequisite facts through real engine commands. Compare
// the exact chosen spell against its legal ordinary cast, and assert the
// particular resource specified in that printed choice. Delayed triggers and
// branches whose ordinary control is illegal are intentionally not asserted.
import fs from 'node:fs';import {E,fixture as source,records,choices} from './strict-frost-signatures-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const N='N:ram',K='N:spark',L='S:sleet',R='S:rimeguard',F='S:flurry',D='S:drift',I='S:icicle',H='S:hail';
const warm={untilOwnerTurn:2},coldWarm={untilOwnerTurn:1},mark={sourceTeam:'N',expiresAfterSourceTurn:4},freeze={untilOwnerTurn:1};
const specs={
 'sig_flurry_pounce.1.b':[[L,'chill',0,1],[L,'warm',warm,null]],
 'sig_flurry_pounce.3.b':[[L,'position',{q:-1,r:2},{q:0,r:1}]],
 'sig_sleet_feather.2.b':[[F,'mark',null,mark]],
 'sig_rimeguard_shell.2.b':[[R,'shield',1,3],[F,'shield',0,1]],
 'sig_icicle_pierce.1.a':[[N,'health',2,1],[N,'warm',null,coldWarm]],
 'sig_icicle_pierce.1.b':[[N,'health',2,1],[N,'chill',1,0],[N,'warm',null,coldWarm]],
 'sig_icicle_pierce.2.a':[[K,'health',0,4],[N,'health',3,0]],
 'sig_icicle_pierce.2.b':[[K,'shield',0,1],[N,'health',2,1]],
 'sig_icicle_pierce.3.a':[[K,'shield',0,1]],
 'sig_snowcap_cocoa.1.b':[[F,'mark',null,mark]],
 'sig_snowcap_cocoa.3.a':[[L,'health',4,3]],
 'sig_snowcap_cocoa.3.b':[[L,'health',4,3]],
 'sig_drift_skate.1.b':[[D,'shield',1,3],[R,'mark',null,mark]],
 'sig_drift_skate.2.b':[[F,'position',{q:-1,r:2},{q:0,r:1}]],
 'sig_hail_storm.1.a':[[K,'health',4,3],[K,'shield',1,0],[K,'chill',1,2]],
 'sig_hail_storm.1.b':[[H,'position',{q:-1,r:1},{q:0,r:0}],[N,'health',5,4],[N,'shield',1,0],[N,'chill',1,2]],
 'sig_hail_storm.2.a':[[K,'health',4,3],[N,'chill',2,0],[N,'frozen',null,freeze]],
 'sig_hail_storm.3.b':[[K,'health',4,3],[N,'chill',1,2]],
 'sig_permafrost_fist.2.a':[[N,'health',0,1],[N,'position',null,{q:1,r:-1}]],
 'sig_permafrost_fist.2.b':[[K,'chill',0,1],[K,'frozen',freeze,null],[N,'chill',1,0],[N,'frozen',null,freeze]],
 'sig_glaze_polish.1.b':[[F,'shield',1,3],[F,'mark',null,mark]],
 'sig_glaze_polish.2.a':[[F,'shield',1,3],[F,'warm',null,warm],[L,'shield',3,1]],
 'sig_glaze_polish.3.b':[[F,'chill',1,0],[F,'warm',null,warm],[L,'chill',0,1],[L,'warm',warm,null]],
 'sig_whiteout_deepfreeze.1.a':[['p:S','drawPile',['S:c13','S:c7','S:c10','S:c4','S:c6','S:c12','S:c9','S:c1'],['S:c5','S:c13','S:c7','S:c10','S:c4','S:c6','S:c12','S:c9']],['p:S','hand',['S:c3','S:c11','S:c8','S:c2','S:c5'],['S:c3','S:c11','S:c8','S:c2','S:c1']]],
 'sig_whiteout_deepfreeze.2.b':[['p:S','drawPile',['S:c13','S:c7','S:c10','S:c4','S:c6','S:c12','S:c9','S:c5'],['S:c5','S:c13','S:c7','S:c10','S:c4','S:c6','S:c12','S:c9']]],
 'sig_hoarfang_fang.1.a':[[K,'chill',2,1],[N,'health',3,2]],
 'sig_hoarfang_fang.1.b':[[N,'health',3,2],[N,'chill',1,0],[N,'warm',null,coldWarm]],
 'sig_hoarfang_fang.2.b':[[K,'shield',0,1],[N,'health',3,2]],
 'sig_hoarfang_fang.3.a':[[N,'position',{q:2,r:-2},{q:1,r:-1}]],
 'sig_meltwick_trail.1.b':[[L,'mark',null,mark]],
};
function fixture(id,on){let f=source(records.find(x=>x.id===id),false,false);f.s=structuredClone(f.s);if(!on){let t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks?.['rimeSig.'+id];}return f;}
function commands(id,variant){let c=fixture(id,true).c;if(!variant)delete c.rimeSignature;return [c]}
const cases=Object.entries(specs).map(([id,v])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
