// Timing matters even where the spell's eventual printed resource equals stock.
// Official strict proof observes the immediate legal deferral; this module also
// independently asserts that the real paid/end-turn follow-through produces the
// literal eventual payoff, replays exactly, consumes the ticket, and never
// duplicates the ordinary budget.
import assert from 'node:assert/strict';import fs from 'node:fs';import {E,fixture as source,records} from './strict-frost-signatures-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const p=(q,r)=>({q,r}),step=(actorId,...path)=>({type:'basic',action:'step',actorId,path}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId}),play=(actorId,cardId,targetId)=>({type:'play',cardId,mode:'printed',actorId,targetId}),end={type:'end'};
const K='N:spark',N='N:ram',D='S:drift',F='S:flurry',H='S:hail',freeze={untilOwnerTurn:1};
const deferred={
 'sig_hail_storm.3.a':{initial:[[H,'shield',1,0],[K,'health',4,3],[N,'health',4,2],[N,'chill',2,0]],route:[end,step(N,p(2,-2)),step(K,p(1,-1))],after:[[H,'shield',0],[K,'health',3],[N,'health',2],[N,'frozen',{untilOwnerTurn:2}]]},
 'sig_sleet_feather.3.b':{initial:[[N,'chill',1,0],[N,'frozen',null,freeze]],route:[play('S:sleet','S:c7',N)],after:[[N,'chill',0],[N,'warm',{untilOwnerTurn:1}]]},
 'sig_rimeguard_shell.3.b':{initial:[[K,'chill',1,2],[N,'chill',1,2]],route:[step('S:rimeguard',p(-1,1)),end,step(K,p(0,0))],after:[[K,'chill',2],[N,'chill',1]]},
 'sig_drift_skate.3.b':{initial:[[D,'shield',1,3]],route:[step(D,p(0,0)),jab(D,N)],after:[[D,'shield',3]]},
 'sig_hail_storm.2.b':{initial:[[H,'shield',1,0],[K,'health',4,3],[N,'health',5,4],[K,'chill',1,2],[N,'chill',1,2]],route:[end,end],after:[[H,'shield',0],[K,'health',3],[N,'health',4],[K,'chill',1],[N,'chill',1]]},
 'sig_glaze_polish.2.b':{initial:[[F,'shield',1,3]],route:[step(F,p(0,1))],after:[[F,'shield',3]]},
 'sig_whiteout_deepfreeze.3.b':{initial:[['p:S','drawPile',['S:c1','S:c13','S:c10','S:c12','S:c9'],['S:c13','S:c10','S:c12','S:c9']],['p:S','hand',['S:c3','S:c11','S:c2','S:c7','S:c5','S:c8','S:c6','S:c4'],['S:c3','S:c11','S:c2','S:c7','S:c5','S:c8','S:c6','S:c4','S:c1']]],route:[play('S:whiteout','S:c6',N)],after:[['p:S','drawPile',['S:c13','S:c10','S:c12','S:c9']],['p:S','hand',['S:c3','S:c11','S:c2','S:c7','S:c5','S:c8','S:c4','S:c1']]]},
};
const alternative={
 'sig_flurry_pounce.2.a':{ordinary:c=>({...c,path:[p(-1,1)]}),probe:[['S:flurry','position',p(0,0),p(-1,1)],[K,'chill',2,1]]},
 'sig_sleet_feather.2.a':{ordinary:c=>({...c,targetId:K}),probe:[[F,'shield',2,1],[N,'warm',{untilOwnerTurn:1},{untilOwnerTurn:1}],[K,'frozen',null,freeze]]},
 'sig_sleet_feather.3.a':{ordinary:c=>({...c,targetId:K}),route:[end,step(N,p(2,-2))],probe:[[N,'chill',0,2],[N,'frozen',{untilOwnerTurn:2},null]]},
 'sig_permafrost_fist.3.a':{ordinary:c=>({...c,targetId:K}),route:[end,play(N,'N:c12',F)],probe:[[F,'position',p(1,0),p(1,1)]]},
 'sig_meltwick_trail.2.b':{ordinary:c=>c,route:[{...step(F,p(2,-1),p(3,-1)),rimeCross:'S:meltwick'}],controlRoute:[step(F,p(1,1),p(2,1))],probe:[[F,'position',p(3,-1),p(2,1)],['p:S','energy',4,4]]},
};
const sample=(s,id,k)=>id.startsWith('p:')?s.players[id.slice(2)][k]??null:s.units[id][k]??null;
function fixture(id,on){let useLife=!!records.find(x=>x.id===id).localOnlyReserved.length;let f=source(records.find(x=>x.id===id),false,useLife);f.s=structuredClone(f.s);if(!on){let t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks?.['rimeSig.'+id];}return f;}
function commands(id,variant,follow=false){let c=fixture(id,true).c;if(!variant)delete c.rimeSignature;
 if(deferred[id])return [c,...(follow?structuredClone(deferred[id].route):[])];
 let a=alternative[id];if(!variant)c=a.ordinary(c);
 return [c,...structuredClone((variant?a.route:a.controlRoute??a.route)||[])];
}
function checked(s,cs){for(let c of cs){let before=JSON.stringify(s),n=E.apply(s,structuredClone(c));assert.deepEqual(n,E.apply(JSON.parse(before),structuredClone(c)));assert.equal(JSON.stringify(s),before);E.invariants(n);s=n;}return s}
for(let [id,a] of Object.entries(deferred)){
 const s=checked(fixture(id,true).s,commands(id,true,true));
 for(let [unit,k,v] of a.after)assert.deepEqual(sample(s,unit,k),v,id+' payoff '+unit+' '+k);
 assert.ok(!s.rimeSigTickets?.some(x=>x.id===id),id+' paid ticket persisted');
}
// The active cross goes across an occupied friendly tile. Identical crossing
// command without an earned permit is rejected; the ordinary negative uses
// a legal alternative two-step move at the same cost.
{const id='sig_meltwick_trail.2.b',s=checked(fixture(id,false).s,[commands(id,false)[0]]);assert.throws(()=>E.apply(s,alternative[id].route[0]));}
const all={...Object.fromEntries(Object.entries(deferred).map(([id,a])=>[id,a.initial])),...Object.fromEntries(Object.entries(alternative).map(([id,a])=>[id,a.probe]))};
const cases=Object.entries(all).map(([id,v])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>commands(id,false),probes:v.map(([id,field])=>id.startsWith('p:')?{pool:'players',id:id.slice(2),field}:{pool:'units',id,field}),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
