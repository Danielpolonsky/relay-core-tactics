import {E,fx,xy,hand,ticket,structure,jab,step,end} from './strict-circuit-crew-fixture.mjs';
export const share=['coil.2.a','coil.2.b','coil.3.a','coil.3.b','loom.1.a','loom.1.b','loom.2.a','relay.1.a','relay.1.b','relay.3.b'];
export const cycle=['volt.1.a','volt.2.a','volt.3.b','sentinel.1.b','sentinel.3.a'];
export const defend=['loom.2.b','spark.3.b','bastion.2.a','bastion.2.b','bastion.3.b','sentinel.1.a'];
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t}=f;let p={},c,commands,plain;
 if(share.includes(id)){
 z.position=xy(1,1);y.position=xy(-2,2);const [first,last]=[h,z].sort((a,b)=>a.id.localeCompare(b.id,'en'));let rec=last;p={targetId:rec.id};f.first=first;f.rec=rec;
 if(id==='coil.2.a'){y.position=first===z?xy(2,1):xy(2,-1);p.targetId=y.id;}if(id==='coil.3.b')ticket(s,u,'broken');
 if(id==='coil.2.b'||id==='loom.2.a')u.shield=3;if(id==='loom.1.b'){rec.health--;rec.spores=1;}if(id==='relay.1.b')rec.basicMoveTurn=s.globalTurn;if(id==='relay.3.b')first.power=2;
 if(id==='coil.3.a'){y.position=xy(1,-1);p={targetId:y.id,helperId:t.id};}
 c=hand(s,u,id==='coil.3.a'?'sig_brace':'cmd_guard');commands=[{...c,circuit:{id,ownerId:u.id,...p}}];plain=[c];
 }else if(cycle.includes(id)){
 z.position=xy(-1,1);const volts=s.units['S:volt'];if(volts)volts.position=u===volts?u.position:xy(-1,1);
 if(id==='volt.1.a')u.shield=3;if(id==='volt.3.b')u.shield=2;if(id==='sentinel.1.b')h.health--;
 p={targetId:h.id};commands=[{type:'end',circuitOrder:{id,ownerId:u.id,...p}},end];plain=[end,end];if(id==='volt.2.a'){commands.push(step(u,xy(1,1)));plain.push(step(u,xy(1,1)));}
 }else if(defend.includes(id)){
 let patient=u;
 if(id==='loom.2.b'||id==='spark.3.b'){patient=h;h.health=1;u.shield=1;p.targetId=h.id;if(id==='spark.3.b')ticket(s,u,'storedSpark',{n:1});}
 if(id==='bastion.2.a'){h.health--;p.targetId=h.id;}if(id==='bastion.3.b'){u.health=1;u.shield=1;t.power=2;}
 if(id==='bastion.2.b'||id==='sentinel.1.a'){z.position=xy(-2,2);patient=structure(f,'build_charge_generator',xy(-1,1));patient.health=4;u.shield=1;}
 f.patient=patient;commands=[{type:'end',circuitOrder:{id,ownerId:u.id,...p}},jab(t,patient)];plain=[end,jab(t,patient)];
 }
 return {...f,commands,plain};
}
