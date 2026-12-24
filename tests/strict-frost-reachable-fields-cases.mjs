// A terrain/receiver evolution sometimes authorizes an action that is not a
// legal stock option. These fixtures explicitly establish the distinction:
// same board and paid card, a legal ordinary fallback, and rejection of the
// desired stock command. Both branches replay ALL their actual legal orders.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {E,fx,fieldBindings} from './strict-frost-fields-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const N='N:ram',C='N:coil',K='N:spark',R='S:rimeguard',D='S:drift',S='S:sleet';
const end={type:'end'},step=(actorId,...cells)=>({type:'basic',action:'step',actorId,path:cells.map(([q,r])=>({q,r}))}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const cross=(who,source,...cells)=>({...step(who,...cells),rimeCross:source});
const markS={sourceTeam:'S',expiresAfterSourceTurn:2};
const mods={
 'fac_rime_shatter.2.b':f=>{f.s.units[C].chill=1},
 'fac_rime_frostbite.2.b':f=>{f.s.units[N].chill=2},
 'fac_rime_flashfreeze.2.a':f=>{f.s.units[N].chill=1},
 'sig_drift_froststep.2.b':f=>{f.c.hex={q:-2,r:2}},
};
// stock target replacement is used only where the desired targetless/Warm
// cast is explicitly rejected. Later move alternatives are legal closest
// fallback endpoints, and complete legalActions confirms desired endpoint
// not otherwise reachable.
const data={
 'fac_rime_frostbite.1.a':{target:C,route:[end,step(K,[1,1],[1,0])],probe:[[K,'chill',1,0]]},
 'fac_rime_frostbite.2.a':{target:C,route:[],probe:[[N,'mark',markS,null],[N,'warm',{untilOwnerTurn:3},{untilOwnerTurn:3}]]},
 'fac_rime_flashfreeze.3.a':{target:C,route:[],probe:[[N,'mark',markS,null],[N,'warm',{untilOwnerTurn:3},{untilOwnerTurn:3}]]},
 'fac_rime_shatter.2.b':{target:C,route:[],probe:[[N,'mark',markS,null],[N,'shield',1,2]]},
 'fac_rime_frostbite.1.b':{target:C,route:[{...jab(S,N),rimeLookout:R}],other:[jab(S,C)],probe:[[N,'health',6,7]],unblockedJab:true},
 'sig_drift_froststep.2.b':{route:[cross(D,D,[-1,1],[0,0],[1,0])],other:[step(D,[-2,1])],probe:[[D,'position',{q:1,r:0},{q:-2,r:1}]],endpoint:true},
 'sig_whiteout_veil.3.b':{route:[cross(D,R,[1,0],[2,-1])],other:[step(D,[1,1])],probe:[[D,'position',{q:2,r:-1},{q:1,r:1}]],endpoint:true},
 'fac_rime_slide.3.a':{route:[step(R,[2,-1],[3,-1])],other:[step(R,[2,-1])],probe:[[R,'position',{q:3,r:-1},{q:2,r:-1}]],endpoint:true},
 'fac_rime_slide.3.b':{route:[end,end,cross(D,R,[1,1],[2,1])],other:[end,end,step(D,[1,0])],probe:[[D,'position',{q:2,r:1},{q:1,r:0}]],endpoint:true},
 'fac_rime_frostbite.2.b':{route:[end,step(N,[2,-1])],other:[end,step(C,[0,-2])],probe:[[N,'position',{q:2,r:-1},{q:1,r:-1}],[N,'frozen',{untilOwnerTurn:2},{untilOwnerTurn:1}]],endpoint:true},
 'fac_rime_flashfreeze.2.a':{route:[end,step(N,[2,-1])],other:[end,step(C,[0,-2])],probe:[[N,'position',{q:2,r:-1},{q:1,r:-1}],[N,'frozen',{untilOwnerTurn:2},{untilOwnerTurn:1}]],endpoint:true},
};
function fixture(id,enabled){const f=fx(id);f.s=structuredClone(f.s);mods[id]?.(f);if(!enabled){const t=f.s.cardInstances[f.c.cardId].training;t.evolutions=t.evolutions.filter(x=>x!==id);delete t.hooks[fieldBindings[id].hook];}return f}
function commands(id,variant){const x=data[id],f=fixture(id,true),c=structuredClone(f.c);delete c.rimeField;const ctrl=fixture(id,false).s;
 assert.throws(()=>E.apply(ctrl,f.c),'unequipped variant unexpectedly accepted');
 if(x.target){assert.throws(()=>E.apply(f.s,c),'unavailable primary stock target unexpectedly legal');c.targetId=x.target;}
 const ordinary=[c,...(x.other||x.route)];if(x.endpoint||x.unblockedJab){
  let base=ctrl;for(const action of ordinary.slice(0,-1))base=E.apply(base,action);
  const want=structuredClone(x.route.at(-1));delete want.rimeCross;delete want.rimeLookout;
  assert.throws(()=>E.apply(base,want),'desired command not actually gated');
  if(x.endpoint)assert.ok(!E.legalActions(base,{actorId:want.actorId,mode:'step'}).some(o=>JSON.stringify(o.path.at(-1))===JSON.stringify(want.path.at(-1))),'desired endpoint reachable without variant');
 }
 return variant?[f.c,...x.route]:ordinary;
}
const cases=Object.entries(data).map(([id,x])=>({id,create:on=>fixture(id,on).s,positive:{commands:(_,on)=>commands(id,on),probes:x.probe.map(([id,field])=>({pool:'units',id,field})),active:x.probe.map(x=>x[2]),control:x.probe.map(x=>x[3])},negative:{commands:()=>commands(id,false),probes:x.probe.map(([id,field])=>({pool:'units',id,field})),active:x.probe.map(x=>x[3]),control:x.probe.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
