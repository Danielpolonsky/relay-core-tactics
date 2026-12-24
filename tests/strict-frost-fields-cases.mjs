// Reviewed exact rime-fields fixtures, isolated selected choice vs ordinary paid cast.
// Each material probe follows the explicitly described trade (recipient, shield,
// chill, Mark, movement, etc.) and existing positive fixture assertion. Literal
// expected values reflect printed level and initial resources in that fixture.
// Do not treat unrelated state differences, event messages, or illegal ordinary
// casts as evidence. Delayed triggers need separate follow-through scenarios.
import fs from 'node:fs';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const enemyMark={sourceTeam:'N',expiresAfterSourceTurn:3}, allyMark={sourceTeam:'S',expiresAfterSourceTurn:2}, warm={untilOwnerTurn:2};
const N='N:ram',C='N:coil',V='N:volt',K='N:spark',D='S:drift',F='S:flurry',S='S:rimeguard',L='S:sleet';
const specs={
 'sig_flurry_snowball.1.a':[[N,'chill',0,1],[C,'chill',1,0]],
 'sig_flurry_snowball.1.b':[[N,'shield',0,1]],
 'sig_flurry_snowball.2.b':[[N,'chill',0,2],[C,'chill',1,0]],
 'sig_sleet_read.2.b':[[D,'mark',null,enemyMark],[N,'mark',enemyMark,allyMark]],
 'sig_sleet_read.3.a':[[N,'mark',null,allyMark],[C,'mark',enemyMark,null]],
 'sig_sleet_read.3.b':[[N,'chill',0,2],[C,'chill',2,0]],
 'sig_rimeguard_shelter.1.b':[[D,'shield',0,1],[D,'mark',null,enemyMark]],
 'sig_icicle_cut.1.a':[[N,'health',7,6],[N,'mark',allyMark,null]],
 'sig_icicle_cut.1.b':[[N,'chill',0,1]],
 'sig_icicle_cut.2.b':[[D,'mark',null,enemyMark],[N,'health',9,8]],
 'sig_icicle_cut.3.a':[[N,'health',10,9],[C,'health',10,11]],
 'sig_snowcap_blanket.1.b':[[D,'shield',0,1],[S,'shield',0,1],[L,'shield',0,1],[C,'chill',0,1],[V,'chill',0,1],[K,'chill',0,1]],
 'sig_snowcap_blanket.2.a':[[D,'chill',0,1],[N,'chill',0,1]],
 'sig_drift_froststep.1.b':[[S,'chill',1,0],[D,'chill',0,1],[S,'warm',null,warm]],
 'sig_hail_hailstone.2.a':[[N,'position',{q:1,r:-2},{q:2,r:-2}],[N,'health',7,6]],
 'sig_hail_hailstone.2.b':[[N,'position',{q:1,r:-2},{q:2,r:-2}]],
 'sig_hail_hailstone.3.b':[[N,'health',8,7],[N,'mark',allyMark,null]],
 'sig_permafrost_avalanche.1.a':[[C,'health',7,5],[C,'chill',0,1]],
 'sig_permafrost_avalanche.2.a':[[N,'position',{q:2,r:-2},{q:1,r:-1}],[N,'health',9,7]],
 'sig_glaze_compress.1.b':[[D,'chill',1,0],[F,'chill',0,1],[F,'warm',warm,null]],
 'sig_glaze_compress.3.a':[[D,'health',7,8],[F,'health',5,4]],
 'sig_glaze_compress.3.b':[[D,'shield',0,1],[F,'shield',1,0]],
 'sig_whiteout_veil.1.b':[[D,'mark',null,enemyMark],[N,'chill',0,1]],
 'sig_whiteout_veil.2.b':[[S,'mark',enemyMark,null],[D,'mark',null,enemyMark],[N,'chill',0,1]],
 'sig_whiteout_veil.3.a':[[D,'shield',1,0],[N,'chill',0,1]],
 'sig_hoarfang_howl.1.b':[[N,'chill',0,1],[V,'chill',1,0]],
 'sig_hoarfang_howl.3.a':[[D,'power',0,1],[F,'chill',0,1],[K,'chill',1,0]],
 'sig_meltwick_glow.1.a':[[D,'warm',null,warm]],
 'sig_meltwick_glow.1.b':[[D,'shield',0,1],[L,'shield',2,1]],
 'fac_rime_frostbite.3.b':[[D,'chill',0,1],[N,'chill',0,2]],
 'fac_rime_flashfreeze.1.b':[[N,'mark',allyMark,null],[N,'chill',1,2]],
 'fac_rime_flashfreeze.3.b':[[D,'mark',null,enemyMark],[F,'mark',enemyMark,null],[N,'chill',1,2]],
 'fac_rime_icebolt.1.b':[[N,'health',5,6],[N,'chill',0,1]],
 'fac_rime_icebolt.3.b':[[N,'frozen',null,{untilOwnerTurn:1}]],
 'fac_rime_shatter.1.a':[[N,'health',5,4],[N,'chill',1,0],[N,'warm',null,{untilOwnerTurn:1}]],
 'fac_rime_shatter.1.b':[[N,'health',4,3],[N,'chill',1,0]],
 'fac_rime_shatter.2.a':[[N,'health',6,5],[C,'health',8,9]],
 'fac_rime_shatter.3.b':[[D,'chill',0,1],[N,'health',6,5]],
 'fac_rime_snowdrift.1.a':[[C,'chill',0,1],[V,'chill',0,1],[K,'chill',0,1]],
 'fac_rime_snowdrift.1.b':[[N,'chill',0,1],[C,'chill',2,1]],
 'fac_rime_snowdrift.2.b':[[N,'chill',0,1]],
 'fac_rime_shelter.1.b':[[D,'shield',0,1],[D,'mark',null,enemyMark]],
 'fac_rime_shelter.3.b':[[D,'shield',0,3],[F,'shield',1,0]],
 'fac_rime_slide.1.a':[[D,'position',{q:1,r:1},{q:0,r:1}]],
 'fac_rime_slide.2.a':[[D,'shield',1,0]],
 'fac_rime_slide.2.b':[[D,'mark',null,enemyMark]],
 'fac_rime_whiteout.2.a':[[C,'chill',1,2]],
 'fac_rime_whiteout.3.b':[[C,'chill',0,1],[V,'mark',allyMark,null],[V,'chill',0,1]],
};
// Disabled control retains same exact authored stats and all other choices;
// the non-armed ordinary play must be identical, proving no hidden trigger.
function fixture(id,enabled){const f=fx(id);f.s=structuredClone(f.s);if(!enabled){const t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return f}
function commands(id,variant){const c=fixture(id,true).c;if(!variant)delete c.rimeField;return [c]}
const cases=Object.entries(specs).map(([id,v])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
