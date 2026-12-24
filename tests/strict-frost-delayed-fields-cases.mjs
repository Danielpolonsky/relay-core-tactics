// Hand-reviewed continuation fixtures: all later commands are ordinary legal
// gameplay in both enabled and ordinary stock-control states. Probe the actual
// receiving board resource after the reserved packet was spent (not events).
import fs from 'node:fs';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const N='N:ram',C='N:coil',V='N:volt',K='N:spark',R='S:rimeguard',D='S:drift',F='S:flurry';
const end={type:'end'}, step=(actorId,...cells)=>({type:'basic',action:'step',actorId,path:cells.map(([q,r])=>({q,r}))}), jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),play=(actorId,cardId,targetId)=>({type:'play',mode:'printed',actorId,cardId,targetId});
const marked={sourceTeam:'N',expiresAfterSourceTurn:2},warm={untilOwnerTurn:2};
const specs={
 'sig_flurry_snowball.2.a':[[end,step(N,[2,-1]),step(C,[1,-1])],[[C,'chill',1,0]]],
 'sig_flurry_snowball.3.a':[[play(R,'S:c7',N),step(R,[1,-1])],[[R,'shield',2,1]]],
 'sig_flurry_snowball.3.b':[[end,step(N,[2,-2])],[[N,'chill',1,2],[N,'health',11,8]]],
 'sig_rimeguard_shelter.3.a':[[end,play(N,'N:c5',F)],[[F,'health',4,1]]],
 'sig_snowcap_blanket.2.b':[[step(R,[1,0])],[[R,'shield',3,2]]],
 'sig_snowcap_blanket.3.b':[[end,play('N:rimeguard','N:c7',D)],[[D,'chill',1,2]]],
 'sig_drift_froststep.3.a':[[step(F,[2,-1])],[[F,'warm',warm,null]]],
 'sig_drift_froststep.3.b':[[jab(D,K)],[[D,'health',7,6]]],
 'sig_hail_hailstone.3.a':[[end,step(N,[1,-1])],[[N,'chill',1,0]]],
 'sig_permafrost_avalanche.2.b':[[end,step(C,[0,-2]),step(N,[0,-1])],[[N,'chill',2,1]]],
 'sig_permafrost_avalanche.3.a':[[end,step(N,[2,-1]),step(C,[1,-1])],[[C,'chill',2,1]]],
 'sig_permafrost_avalanche.3.b':[[step(R,[1,0]),end,play(K,'N:c12',D)],[[D,'position',{q:0,r:1},{q:0,r:0}]]],
 'sig_glaze_compress.2.a':[[jab(D,K)],[[D,'health',7,5]]],
 'sig_hoarfang_howl.3.b':[[end,step(K,[1,1],[1,0])],[[K,'chill',1,0]]],
 'sig_meltwick_glow.3.a':[[end,{type:'play',mode:'printed',actorId:N,cardId:'N:c4',targetIds:[D]}],[[D,'shield',1,0]]],
 'sig_meltwick_glow.3.b':[[end,{type:'play',mode:'printed',actorId:N,cardId:'N:c4',targetIds:[D]}],[[D,'mark',null,marked]]],
 'fac_rime_frostbite.3.a':[[end,step(N,[2,-1]),step(C,[1,-1])],[[C,'chill',1,0]]],
 'fac_rime_flashfreeze.2.b':[[end,step(V,[2,-2])],[[V,'chill',1,0]]],
 'fac_rime_shatter.3.a':[[end,step(V,[2,-2])],[[V,'chill',1,0]]],
 'fac_rime_snowdrift.3.a':[[end,step(N,[1,0])],[[N,'position',{q:2,r:-1},{q:1,r:0}]]],
 'fac_rime_snowdrift.3.b':[[step(R,[1,0])],[[R,'shield',1,0]]],
 'fac_rime_shelter.2.a':[[step(R,[1,0])],[[R,'shield',2,0]]],
 'fac_rime_shelter.3.a':[[step(D,[1,1])],[[F,'shield',3,0]]],
 'fac_rime_slide.1.b':[[end,jab(N,R)],[[R,'position',{q:2,r:-1},{q:1,r:0}]]],
 'fac_rime_whiteout.2.b':[[step(F,[2,-2])],[[F,'chill',0,1]]],
 'fac_rime_whiteout.3.a':[[end,step(N,[2,-2])],[[N,'chill',2,1]]],
};
function fixture(id,enabled){const f=fx(id);f.s=structuredClone(f.s);if(id==='sig_flurry_snowball.3.a'){for(const p of ['hand','drawPile','discardPile'])f.s.players.S[p]=f.s.players.S[p].filter(x=>x!=='S:c7');f.s.players.S.hand.push('S:c7');}if(!enabled){const t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return f}
function commands(id,variant,route){const c=fixture(id,true).c;if(!variant)delete c.rimeField;return [c,...route]}
const cases=Object.entries(specs).map(([id,[route,v]])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false,route),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
