import {E,fx,xy,hand,ticket,structure,jab,step,end} from './strict-circuit-crew-fixture.mjs';
export const ids=['spark.2.b','fuse.2.a','glint.2.a','glint.2.b','hook.1.b','hook.2.a','sentinel.2.a','sentinel.2.b','sentinel.3.b','volt.2.b'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let p={},follow=[],prep=[],active,control;
 if(id==='spark.2.b'||id==='fuse.2.a'||id.startsWith('glint.')||id.startsWith('hook.')){
 let cmd;
 if(id==='fuse.2.a'){t.shield=2;p.hex=xy(1,1);}
 if(id.startsWith('glint.')){u.position=xy(-2,-1);t.position=xy(-2,1);h.position=xy(-1,-1);z.position=xy(1,1);y.position=xy(1,-1);g.position=xy(-1,2);u.shield=2;cmd={...hand(s,t,'sig_scatterburst'),hex:xy(-1,-1)};if(id==='glint.2.a')p.targetId=h.id;else ticket(s,u,'departure',{hex:xy(-1,-1)});}
 follow=[cmd||jab(t,u)];
 if(id==='spark.2.b')follow.push(end,jab(u,t));
 if(id.startsWith('hook.')){y.position=xy(-2,2);follow.push({...hand(s,t,'cmd_shove'),targetId:u.id});}
 if(id==='fuse.2.a'){const burst={...hand(s,u,'sig_scatterburst'),hex:p.hex};follow.push(end,burst);}
 }else if(id.startsWith('sentinel.')){
 z.position=xy(0,2);y.position=xy(-2,2);
 const building=structure(f,id==='sentinel.2.b'?'build_relay_pylon':'build_charge_generator',id==='sentinel.2.b'?xy(-1,1):xy(1,1));f.build=building;
 if(id==='sentinel.2.b'){building.health=1;p.targetId=h.id;follow=[jab(t,building),end];}
 else {p.targetId=building.id;if(id==='sentinel.3.b')u.shield=2;t.position=xy(1,0);h.position=xy(0,0);follow=[end,end,jab(t,building)];}
 } else if(id==='volt.2.b'){p={targetId:h.id};follow=[end,end,jab(t,u)];}
 active=[{type:'end',circuitOrder:{id,ownerId:u.id,...p}},...follow];control=[end,...follow];
 return {...f,active,control};
}
