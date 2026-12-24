import {fixture,E,hex,cardInHand} from './strict-generals-fixture.mjs';
export const list=['mechanarch.1.b','mechanarch.2.b','mechanarch.3.a','matriarch.1.b','matriarch.2.b','kingbriar.2.b','kingbriar.3.a','kingbriar.3.b','wintermere.1.b','wintermere.3.a'];
const end={type:'end'},step=(u,...path)=>({type:'basic',action:'step',actorId:u,path}),jab=(u,t)=>({type:'basic',action:'jab',actorId:u,targetId:t});
export function prepare(id,on){
 const f=fixture(id,on),{s,a,b,g,t,h,other}=f;
 let {generalEvolution,...plain}=f.action,active=[f.action],control=[plain],negative=[plain];
 if(id==='mechanarch.1.b'){s.units[b].position=hex(1,1);s.units[h].position=hex(0,2);const push={type:'play',actorId:h,targetId:a,cardId:cardInHand(s,'N','cmd_shove')};active.push(end,push);control.push(end,push);negative=control;}
 if(id==='mechanarch.2.b'||id==='kingbriar.2.b'){active.push(step(a,hex(-2,2)));control.push(step(a,hex(-2,2)));negative=control;}
 if(id==='mechanarch.3.a'){active.push(step(a,hex(-2,2)),jab(b,f.f));control.push(step(a,hex(-2,2)),jab(b,f.f));negative=control;}
 if(id==='matriarch.1.b'||id==='wintermere.1.b'){
 if(id==='matriarch.1.b'){s.units[h].position=hex(-1,4);plain={...plain,targetId:f.f};control=[plain];}
 else{s.units[h].position=hex(0,2);s.units[b].position=hex(-2,2);}
 active.push(end,step(h,generalEvolution.hex));control.push(end,step(h,generalEvolution.hex));negative=control;
 }
 if(id==='matriarch.2.b'||id==='wintermere.3.a'){active.push(end,step(t,hex(1,1)));control.push(end,step(t,hex(1,1)));negative=control;}
 if(id==='kingbriar.3.a'){const move=step(a,hex(-2,2));active.push({...move,royalRoadPath:[hex(1,1)]});control.push(move);negative=control;}
 if(id==='kingbriar.3.b'){const second={type:'general',actorId:g,targetId:b};active.push(end,jab(h,a),end,second);control.push(end,jab(h,a),end,second);negative=control;}
 return {...f,active,control,negative};
}
