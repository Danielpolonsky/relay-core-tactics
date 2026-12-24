// Legitimate route and visibility gates. Both paths execute legal paid
// commands. The desired stock endpoint/line-of-sight is independently rejected.
import fs from 'node:fs';
import A from 'node:assert/strict';
import {E,fx,xy,cast,jab,step} from './strict-rime-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const tag=(c,id,p={})=>({...c,rime:{id,...p}});
const draw=(s,t,def)=>{const k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===t&&s.cardInstances[k].definitionId===def);A.ok(k);for(const z of ['hand','drawPile','discardPile'])s.players[t][z]=s.players[t][z].filter(x=>x!==k);s.players[t].hand.push(k);return k;};
function setup(id,on){
 const f=id==='whiteout.3.b'?fx(id,['whiteout.1.a'],true):fx(id,[],on),{s,u,h,z,y,t,g}=f;
 if(id==='whiteout.3.b'){if(!on){u.training=structuredClone(u.training);u.training.evolutions=['whiteout.1.a'];delete u.training.hooks['rimeCrew.'+id];}u.position=xy(-1,1);u.chill=1;z.position=xy(0,1);y.position=xy(-1,2);t.position=xy(-2,-1);g.position=xy(-2,2);cast(f,'sig_whiteout_veil');cast(f,'sig_whiteout_deepfreeze',t);}
 if(id.startsWith('hoarfang.')){h.position=xy(1,0);z.position=xy(0,2);y.position=xy(-1,1);t.chill=1;if(id==='hoarfang.2.a')t.health=3;draw(s,'S','cmd_dash');draw(s,'S','cmd_shove');}
 return f;
}
function route(id,on){
 const f=setup(id,true),{s,u,h,t,g}=f;let lead,desire,fallback;
 if(id==='drift.1.a'){
  lead=[step(u,xy(0,2),xy(-1,2))];desire={type:'basic',action:'step',actorId:'S:whiteout',path:[xy(-1,2),xy(0,2)],rimeLane:u.id};
  fallback={type:'basic',action:'step',actorId:'S:whiteout',path:[xy(-2,3),xy(-1,3)]};
 }else if(id.startsWith('hoarfang.')){
  lead=[jab(u,t)];if(id==='hoarfang.1.a')lead.push({type:'play',actorId:u.id,cardId:draw(s,'S','cmd_shove'),targetId:t.id});
  lead.push({type:'play',actorId:u.id,cardId:draw(s,'S','cmd_dash'),mode:'printed',path:[xy(-1,2),xy(-2,2)]});
  desire=tag(step(u,xy(-1,1),xy(0,0)),id);fallback=step(u,xy(-1,2),xy(0,1));
 }else if(id==='whiteout.3.b'){
  const blink={...cast(f,'sig_whiteout_veil'),hex:xy(-1,0)},p=cast(f,'sig_whiteout_deepfreeze',t);
  const pre=[{type:'thaw',targetId:u.id},blink,step(u,xy(-2,1))];
  const stock=pre.reduce((a,c)=>E.apply(a,c),setup(id,false).s);
  A.throws(()=>E.apply(stock,tag(p,'whiteout.1.a')),'unchanged departure veil can reach hidden target');A.throws(()=>E.apply(stock,p),'ordinary target has sight unexpectedly');
  return on?[pre[0],tag(blink,id),pre[2],tag(p,'whiteout.1.a')]:[...pre,{...p,targetId:g.id}];
 }else throw Error(id);
 const stock=lead.reduce((a,c)=>E.apply(a,c),setup(id,false).s),naked=structuredClone(desire);delete naked.rime;delete naked.rimeLane;
 A.throws(()=>E.apply(stock,naked),'ordinary crossing unexpectedly legal');
 A.ok(!E.legalActions(stock,{actorId:desire.actorId,mode:'step'}).some(x=>E.eq(x.path.at(-1),desire.path.at(-1))),'stock can reach same destination');
 return [...lead,on?desire:fallback];
}
const specs={
 'drift.1.a':[['S:whiteout','position',xy(0,2),xy(-1,3)]],
 'whiteout.3.b':[['N:ram','chill',2,0]],
 'hoarfang.1.a':[['S:hoarfang','position',xy(0,0),xy(0,1)]],
 'hoarfang.2.a':[['S:hoarfang','position',xy(0,0),xy(0,1)]],
};
const cases=Object.entries(specs).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_,on)=>route(id,on),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>route(id,false),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
