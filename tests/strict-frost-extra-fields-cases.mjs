// Additional distinct, manually reviewed board placements and commands. For
// delayed fields both sides take the same legal future path and the actual
// intended receiver's health, shield, Mark, or status is sampled.
import fs from 'node:fs';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const N='N:ram',C='N:coil',V='N:volt',K='N:spark',R='S:rimeguard',D='S:drift',F='S:flurry',S='S:sleet';
const end={type:'end'},step=(actorId,...cells)=>({type:'basic',action:'step',actorId,path:cells.map(([q,r])=>({q,r}))}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const markS={sourceTeam:'S',expiresAfterSourceTurn:2},markN={sourceTeam:'N',expiresAfterSourceTurn:3};
const mod={
 'sig_hoarfang_howl.2.a':f=>{f.s.units[N].position={q:1,r:0};const k='S:c12';for(const p of ['hand','drawPile','discardPile'])f.s.players.S[p]=f.s.players.S[p].filter(x=>x!==k);f.s.players.S.hand.push(k)},

 'sig_icicle_cut.3.b':f=>{const k='N:c8';for(const p of ['hand','drawPile','discardPile'])f.s.players.N[p]=f.s.players.N[p].filter(x=>x!==k);f.s.players.N.hand.push(k)},
 'fac_rime_snowdrift.2.a':f=>{f.s.units[K].position={q:2,r:1}},

 'sig_snowcap_blanket.3.a':f=>{f.s.units[F].position={q:1,r:2}},
 'sig_whiteout_veil.2.a':f=>{f.s.units[V].position={q:3,r:-1}},

 'sig_drift_froststep.1.a':f=>{f.s.units[D].chill=1},
 'sig_permafrost_avalanche.1.b':f=>{f.s.units[K].position={q:1,r:0}},
 'sig_hoarfang_howl.1.a':f=>{f.s.units[S].position={q:-2,r:3}},
 'sig_meltwick_glow.2.b':f=>{f.s.units[S].position={q:-2,r:3};f.s.units[S].mark=markN},
 'fac_rime_whiteout.1.b':f=>{f.s.units[K].position={q:1,r:0}},
 'sig_hoarfang_howl.2.b':f=>{f.s.units[D].power=2},
};
const specs={
 'sig_hoarfang_howl.2.a':[[{type:'play',actorId:D,cardId:'S:c12',targetId:N},jab(D,K)],[[K,'health',5,6],[N,'health',5,4]]],

 'sig_icicle_cut.3.b':[[end,{type:'play',cardId:'N:c8',mode:'printed',actorId:N},end],[[N,'shield',2,3],[N,'health',10,9]]],
 'fac_rime_snowdrift.2.a':[[end,step(K,[1,1],[1,0])],[[K,'chill',1,0]]],

 'sig_snowcap_blanket.3.a':[[step(F,[1,1])],[[F,'shield',3,0]]],
 'sig_whiteout_veil.2.a':[[end,step(V,[2,-1])],[[V,'chill',1,0]]],
 'fac_rime_icebolt.2.b':[[end,step(V,[2,-2])],[[V,'shield',1,2]]],
 'fac_rime_icebolt.3.a':[[end,step(V,[2,-2])],[[V,'chill',2,0]]],
 'fac_rime_shelter.2.b':[[jab(D,K),step(D,[1,1])],[[D,'shield',2,0]]],

 'sig_drift_froststep.1.a':[[step(D,[0,0])],[[D,'chill',0,1],[D,'warm',{untilOwnerTurn:2},null]]],
 'sig_hail_hailstone.1.b':[[step(R,[-1,0]),end,{type:'play',cardId:'N:c12',mode:'printed',actorId:C,targetId:R}],[[R,'position',{q:-1,r:0},{q:-2,r:1}]]],
 'sig_sleet_read.1.b':[[end,step(V,[2,-2])],[[V,'mark',markS,null]]],
 'sig_sleet_read.2.a':[[end,step(V,[2,-2])],[[V,'mark',markS,null]]],
 'sig_rimeguard_shelter.2.a':[[end,{type:'play',cardId:'N:c4',mode:'printed',actorId:N,targetId:D},jab(K,D)],[[D,'health',7,6]]],
 'sig_rimeguard_shelter.3.b':[[jab(D,K),step(D,[1,1])],[[D,'shield',3,1]]],
 'sig_permafrost_avalanche.1.b':[[],[[K,'health',5,3],[K,'chill',0,1]]],
 'sig_hoarfang_howl.1.a':[[],[[S,'power',1,0]]],
 'sig_hoarfang_howl.2.b':[[],[[D,'power',0,2],[F,'power',2,1]]],
 'sig_meltwick_glow.2.b':[[],[[S,'mark',null,markN]]],
 'fac_rime_whiteout.1.b':[[],[[V,'chill',1,0],[K,'chill',0,1]]],
};
function fixture(id,enabled){const f=fx(id);f.s=structuredClone(f.s);mod[id]?.(f);if(!enabled){const t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return f}
function commands(id,variant,route){const c=fixture(id,true).c;if(!variant)delete c.rimeField;return [c,...route]}
const cases=Object.entries(specs).map(([id,[route,v]])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
