import assert from 'node:assert/strict';
import {fx,xy,E,cast,jab,set} from './strict-rime-crew-fixture.mjs';
export const ids=['sleet.3.a','sleet.3.b','whiteout.1.a','whiteout.3.a','glaze.3.a','permafrost.3.a'];
export function prepare(id,on){
const f=fx(id,[],on),{s,u,h,z,t,g}=f;u.position=xy(-2,-1);const obs=xy(-2,1);t.position=obs;h.position=xy(-1,0);g.position=xy(1,-1);z.position=xy(1,0);f.y.position=xy(1,1);const visible=xy(-1,0);let c,p={},active;
if(id==='sleet.3.a'){set(s,u,'oldFeather',{id:t.id,hex:visible});set(s,u,'feather',{id:t.id,hex:visible});c=cast(f,'sig_sleet_feather',t);}
if(id==='sleet.3.b'){h.position=xy(-2,-1);u.position=visible;set(s,u,'feather',{id:t.id,hex:t.position});c=jab(h,t);active={...c,rimeSight:u.id};}
if(id.startsWith('whiteout.')){set(s,u,'veil',{hex:id.endsWith('3.a')?xy(0,0):visible});p=id.endsWith('3.a')?{hex:visible}:{};h.position=xy(-1,2);c=cast(f,'sig_whiteout_deepfreeze',t);}
if(id==='glaze.3.a'){set(s,u,'mirror',{id:h.id,hex:h.position});t.position=xy(0,0);z.position=obs;c=cast(f,'sig_glaze_polish',z);}
if(id==='permafrost.3.a'){u.position=xy(0,2);h.position=xy(0,1);t.position=xy(0,0);p.targetId=h.id;set(s,u,'brace',{hex:u.position});c=cast(f,'sig_permafrost_fist',t);}
if(['sleet.3.b','whiteout.1.a','whiteout.3.a','permafrost.3.a'].includes(id)){
 const actor=s.units[c.actorId],candidate=id==='permafrost.3.a'?xy(-1,2):xy(-1,-2);assert.ok(E.free(s,candidate)&&E.dist(candidate,actor.position)===1&&E.los(s,actor.position,candidate));g.position=candidate;
}
active??={...c,rime:{id,...p}};
assert.throws(()=>E.apply(s,c));
if(!on)assert.throws(()=>E.apply(s,active));
const alternatives=E.legalActions(s,{actorId:c.actorId,...c.cardId?{cardId:c.cardId}:{mode:'jab'}}).filter(a=>!a.rime&&!a.rimeSight&&a.targetId!==c.targetId);
return {...f,c,active,alternatives};
}
