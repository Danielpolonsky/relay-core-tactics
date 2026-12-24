import assert from 'node:assert/strict';
import {E,fx,xy,hand,ticket,structure,jab} from './strict-circuit-crew-fixture.mjs';
export const ids=['spark.1.a','spark.3.a','loom.3.a','loom.3.b','relay.3.a','ram.2.b','fuse.2.b','fuse.3.a'];
export function prepare(id,on){
const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let c,p={};
if(id.startsWith('fuse')){
 const point=xy(-2,1);u.position=xy(-2,-1);if(id==='fuse.3.a'){h.position=xy(-1,-1);z.position=xy(1,0);p.targetId=h.id;}t.position=point;ticket(s,u,id==='fuse.2.b'?'splashPoint':'fuse',{hex:point});c={...hand(s,u,'sig_scatterburst'),hex:point};
}else{
 u.position=xy(-2,-1);t.position=xy(-2,1);h.position=xy(-1,-1);z.position=xy(-1,1);y.position=xy(0,2);g.position=xy(1,-1);
 if(id.startsWith('spark')){ticket(s,u,'attacker',{ref:t.id,hex:t.position,origin:h.position});p.targetId=h.id;c={...hand(s,u,'sig_tag'),targetId:t.id};}
 if(id.startsWith('loom')||id==='relay.3.a'){z.position=t.position;t.position=xy(0,0);h.shield=3;
 if(id==='loom.3.a'||id==='relay.3.a')ticket(s,u,'recipient',{ref:h.id,hex:h.position});else ticket(s,u,'thread',{hex:h.position});
 c={...hand(s,u,id==='relay.3.a'?'sig_relay_orders':'sig_link_line'),...(id==='loom.3.a'?{targetIds:[h.id,z.id]}:{targetId:z.id})};if(id==='relay.3.a')z.basicMoveTurn=s.globalTurn;}
 if(id==='ram.2.b'){u.position=xy(0,1);h.position=xy(2,-1);z.position=xy(-1,1);const b=structure(f,'build_relay_pylon',xy(1,1)),b2=structure(f,'build_charge_generator',xy(2,1),'N');p.targetId=b.id;c=jab(u,b2);f.build=b2;}
}
if(id.startsWith('spark'))g.position=xy(-1,-2);
if(id==='loom.3.a'||id==='loom.3.b'||id==='relay.3.a')y.position=xy(-1,-2);
if(id==='ram.2.b')t.position=xy(0,0);
const active={...c,circuit:{id,ownerId:u.id,...p}};
assert.throws(()=>E.apply(s,c));
if(!on)assert.throws(()=>E.apply(s,active));
const alternatives=E.legalActions(s,{actorId:c.actorId,...c.cardId?{cardId:c.cardId}:{mode:'jab'}}).filter(a=>!a.circuit);
return {...f,c,active,alternatives};
}
