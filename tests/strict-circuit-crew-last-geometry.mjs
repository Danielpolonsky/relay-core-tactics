import assert from 'node:assert/strict';
import {E,fx,xy,hand,ticket,structure,jab,step,end} from './strict-circuit-crew-fixture.mjs';
export const ids=['hook.2.b','bastion.1.a','bastion.1.b','architect.1.a','architect.2.a','architect.3.b','spark.2.b','fuse.1.a','fuse.2.a','volt.2.a','ram.3.a','ram.3.b','rook.3.a','relay.2.a'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let c,p={},active,control,stock,follow=[],pre=[];
 if(id==='hook.2.b'){u.position=xy(0,2);y.position=xy(-2,2);h.position=xy(0,-1);t.position=xy(1,-1);g.position=xy(0,4);h.shield=2;c={...hand(s,u,'sig_grapple'),targetId:h.id};stock={...c,targetId:g.id};}
 if(id==='bastion.1.a'||id==='bastion.1.b'){y.position=xy(-2,2);const push={...hand(s,t,'cmd_shove'),targetId:u.id};active=[{type:'end',circuitOrder:{id,ownerId:u.id}},jab(t,u),push];control=[end,jab(t,u),push];}
 if(id.startsWith('architect.')){
 let pos=xy(1,1),def='build_charge_generator';
 if(id==='architect.1.a'){u.position=xy(-2,-1);h.position=xy(-1,-1);pos=xy(-2,1);ticket(s,u,'plan',{hex:pos});p.targetId=h.id;}
 if(id==='architect.2.a'||id==='architect.3.b'){u.position=xy(-2,-1);h.position=xy(-1,-1);if(id==='architect.2.a')ticket(s,u,'plan',{hex:xy(-1,-1)});else{ticket(s,u,'emergency',{hex:xy(-1,-1),seq:s.nextCommandSequence});p.targetId=h.id;}
 t.position=xy(1,-1);if(id==='architect.2.a')h.position=xy(1,1);const candidates=E.cells(s).filter(x=>E.dist(u.position,x)>2&&E.dist(x,xy(-1,-1))<=2&&E.los(s,xy(-1,-1),x)&&E.free(s,x)&&E.dist(x,Object.values(s.units).find(v=>v.team==='N'&&v.isGeneral).position)>2);pos=candidates[0];}
 c={...hand(s,u,def),hex:pos};stock={...c,hex:xy(-1,-3)};f.newPos=pos;
 }
 if(id==='spark.2.b'){active=[{type:'end',circuitOrder:{id,ownerId:u.id}},jab(t,u),end];control=[end,jab(t,u),end];}
 if(id==='fuse.1.a'){const point=xy(0,0);ticket(s,u,'fuse',{hex:point});p.targetId=h.id;c={...hand(s,u,'sig_scatterburst'),hex:point};}
 if(id==='fuse.2.a'){t.shield=2;p.hex=xy(1,1);active=[{type:'end',circuitOrder:{id,ownerId:u.id,...p}},jab(t,u)];control=[end,jab(t,u)];}
 if(id==='volt.2.a'){z.position=xy(-1,1);p.targetId=h.id;active=[{type:'end',circuitOrder:{id,ownerId:u.id,...p}},end];control=[end,end];}
 if(id==='ram.3.a'||id==='ram.3.b'||id==='rook.3.a'||id==='relay.2.a')return {...f,active,control};
 if(c){active=[{...c,circuit:{id,ownerId:u.id,...p}},...follow];control=[stock||c,...follow];if(stock){assert.throws(()=>E.apply(s,c));if(!on)assert.throws(()=>E.apply(s,active[0]));}}
 return {...f,active,control};
}
