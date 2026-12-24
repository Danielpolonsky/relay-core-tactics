import {E,fx,xy,hand,ticket,structure,jab,step,end} from './strict-circuit-crew-fixture.mjs';
export const fuse=['fuse.1.a','fuse.3.b'];
export const glint=['glint.1.a','glint.3.a','glint.3.b'];
export const zip=['zip.1.a','zip.2.a','zip.2.b','zip.3.a','zip.3.b'];
export const hook=['hook.1.a','hook.2.b','hook.3.a'];
export const rook=['rook.1.a','rook.1.b','rook.2.a','rook.2.b','rook.3.b'];
export const misc=['volt.3.a','bastion.3.a','ram.2.a','architect.1.b','architect.2.b'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let p={},c,follow=[];
 if(fuse.includes(id)){
 const point=xy(0,0);if(id==='fuse.1.a'){ticket(s,u,'fuse',{hex:point});p.targetId=h.id;follow=[end];}
 if(id==='fuse.3.b'){g.position=xy(-2,2);p.ownerId=u.id;}c={...hand(s,u,'sig_scatterburst'),hex:point};
 }else if(glint.includes(id)){
 const e=s.units['N:bastion'];f.e=e;Object.assign(e,{position:id==='glint.3.a'?xy(2,-1):xy(1,-1),health:E.unitMaxHealth(e),deployments:1});p={targetId:e.id,helperId:h.id};
 if(id==='glint.3.b'){delete p.helperId;t.shield=1;u.power=1;e.armorUsedTurn=s.globalTurn;c=jab(u,t);}else{ticket(s,u,'reflector',{ref:t.id,hex:t.position});g.id==='N:glint'&&(g.position=xy(-1,0));if(id==='glint.1.a'){p.targetId=e.id;e.position=xy(1,-1);}c={...hand(s,u,'sig_ricochet'),targetId:t.id};}
 }else if(zip.includes(id)){
 h.position=xy(1,1);z.position=xy(-1,1);c=step(u,xy(1,0));p={targetId:h.id};if(id==='zip.2.b'){u.shield=2;c={...hand(s,u,'cmd_swap'),targetId:h.id};p={};}
 if(id==='zip.2.a'||id==='zip.3.a'){c={...hand(s,u,'sig_slipstream'),path:[h.position,xy(2,1)]};follow=[step(u,xy(1,2))];}
 if(id==='zip.3.b')p.hex=xy(1,2);
 }else if(hook.includes(id)){
 let target=t;u.position=xy(0,2);y.position=xy(-2,2);h.position=xy(1,1);t.position=xy(0,-1);
 if(id==='hook.2.b'){h.position=xy(0,-1);t.position=xy(1,-1);target=h;h.shield=2;}
 else {ticket(s,u,'tether',{ref:t.id,hex:t.position});if(id==='hook.1.a'){h.health--;p.targetId=h.id;}else p.hex=xy(1,2);}
 c={...hand(s,u,'sig_grapple'),targetId:target.id};
 }else if(rook.includes(id)){
 t.health=1;if(id==='rook.2.a')u.root={untilOwnerTurn:3}; c=jab(u,t);if(id==='rook.3.b')p.targetId=h.id;
 }else if(misc.includes(id)){
 if(id==='volt.3.a'){h.shield=3;c={...hand(s,u,'sig_volt_capacitor'),targetId:h.id};p.targetId=z.id;}
 if(id==='bastion.3.a'){const b=structure(f,'build_relay_pylon',xy(1,1));b.health--;ticket(s,u,'anchor');p.targetId=b.id;f.build=b;c=hand(s,u,'sig_bastion_battery');}
 if(id==='ram.2.a'){const b=structure(f,'build_charge_generator',xy(1,1),'N');t.position=xy(1,2);t.shield=2;p.targetId=t.id;c=jab(u,b);f.build=b;}
 if(id.startsWith('architect')){if(id==='architect.1.b')h.health--;if(id==='architect.2.b'){const b=structure(f,'build_relay_pylon',xy(0,0));b.health--;t.position=xy(1,-1);p.targetId=b.id;f.build=b;}c={...hand(s,u,'build_charge_generator'),hex:xy(1,1)};}
 }
 return {...f,active:[{...c,circuit:{id,ownerId:u.id,...p}},...follow],control:[c,...follow]};
}
