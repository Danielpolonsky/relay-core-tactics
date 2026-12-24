import {fx,xy,E,ice,freeze,cast,jab,step,set} from './strict-rime-crew-fixture.mjs';
const end={type:'end'};
export const sigs=['icicle.1.a','icicle.3.a','hoarfang.3.a','permafrost.3.b','glaze.3.b','glaze.1.a','sleet.1.a','flurry.1.a','flurry.3.a','hail.1.a','hail.3.a','hail.3.b','whiteout.3.b'];
export const moves=['flurry.2.b','drift.1.b','drift.2.a','drift.2.b','drift.3.b'];
export const thaws=['whiteout.2.a','whiteout.2.b'];
export const guard=['rimeguard.1.a','rimeguard.2.a','rimeguard.2.b','rimeguard.3.a','rimeguard.3.b','permafrost.1.b'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let p={},c,follow=[],active,control;
 if(sigs.includes(id)){
 if(id.startsWith('icicle.')){c=cast(f,'sig_icicle_pierce',t);set(s,u,'track',{id:t.id,hex:id==='icicle.3.a'?xy(1,-1):t.position});t.chill=1;if(id==='icicle.1.a'){t.root={untilOwnerTurn:4};t.shield=2;}else{g.chill=1;p.targetId=g.id;}}
 if(id==='hoarfang.3.a'){c=cast(f,'sig_hoarfang_fang',t);set(s,u,'preyStep',{id:t.id,hex:xy(1,1)});t.chill=1;}
 if(id==='permafrost.3.b'){c=cast(f,'sig_permafrost_fist',t);t.chill=1;}
 if(id.startsWith('glaze.')){c=cast(f,'sig_glaze_polish',h);h.chill=1;if(id==='glaze.3.b'){u.shield=3;h.shield=0;}else{set(s,u,'mirror',{id:z.id,hex:z.position});p.targetId=y.id;}}
 if(id==='sleet.1.a'){c=cast(f,'sig_sleet_feather',t);set(s,u,'feather',{id:t.id,hex:xy(1,-1)});set(s,u,'oldFeather',{id:t.id,hex:xy(1,-1)});follow=[end,step(t,xy(1,-1))];}
 if(id.startsWith('flurry.')){c=cast(f,'sig_flurry_pounce');c.path=[xy(1,1)];set(s,u,'print',{hex:id==='flurry.1.a'?u.position:xy(1,1)});if(id==='flurry.3.a'){t.position=xy(1,2);p.targetId=t.id;}}
 if(id.startsWith('hail.')){c=cast(f,'sig_hail_storm');set(s,u,'forecast',{id:t.id,hex:t.position});p.hex=xy(1,-1);}
 if(id==='whiteout.3.b'){c=cast(f,'sig_whiteout_veil');c.hex=xy(1,1);set(s,u,'veil',{hex:u.position});}
 }else if(moves.includes(id)){
 h.position=xy(0,2);z.position=xy(-2,2);y.position=xy(-3,2);g.position=xy(-1,0);const p1=xy(1,0),p2=xy(1,-1);
 if(id==='flurry.2.b'){t.position=p2;g.position=xy(0,0);ice(s,t);c=step(u,p1);follow=[jab(u,g),end,step(g,u.position)];}
 else if(id==='drift.3.b'){h.position=xy(1,1);c=step(u,p1);p={targetId:h.id,hex:xy(0,2)};}
 else {c=step(u,p1,p2);p=id==='drift.1.b'?{hex:p1}:{};if(id==='drift.1.b')follow=[jab(u,t)];if(id==='drift.2.a')follow=[end,end,{...step(u,p1),rime:{id}}];if(id==='drift.2.b'){h.chill=1;follow=[step(h,u.position)]}}
 }else if(thaws.includes(id)){
 u.chill=1;c={type:'thaw',targetId:u.id};if(id==='whiteout.2.a'){set(s,u,'depart',{hex:xy(1,-1)});follow=[step(h,xy(1,-1))];}else follow=[end,jab(t,h)];p={targetId:h.id};
 }else if(guard.includes(id)){
 let v=h;if(id==='rimeguard.2.b'){h.health--;h.chill=2;}
 if(id==='rimeguard.3.b'){v=Object.values(s.units).find(x=>x.isGeneral&&x.team==='S');u.position=xy(-1,3);t.position=xy(-2,3);g.position=xy(-1,2);h.position=xy(1,-1);}
 f.victim=v;active=[{type:'end',rimeOrder:{actorId:u.id,choice:{id,targetId:v.id}}},jab(t,v)];control=[end,jab(t,v)];
 if(id==='rimeguard.3.a'){const spell=cast(f,'sig_rimeguard_shell');active.push(end,{...spell,rime:{id}});control.push(end,spell);}
 if(id==='rimeguard.3.b'){active.push(jab(g,u));control.push(jab(g,u));}
 }
 if(c){active=[{...c,rime:{id,...p}},...follow];control=[c,...follow.map(x=>{const b={...x};delete b.rime;return b;})]}
 return {...f,active,control};
}
