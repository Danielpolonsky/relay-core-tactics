import {E,fixture,at} from './strict-bramble-crew-travel-fixture.mjs';
const end={type:'end'},step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path}),jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id});
const put=(s,a,card)=>{let id=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===card);for(let z of ['hand','drawPile','discardPile'])s.players[a.team][z]=s.players[a.team][z].filter(x=>x!==id);s.players[a.team].hand.push(id);return id};
const play=(s,a,card,x)=>({type:'play',mode:'printed',actorId:a.id,cardId:put(s,a,card),...x});const arm=(f,on)=>on?{type:'end',brambleOrders:[{actorId:f.u.id,choice:{id:f.id}}]}:end;
export function prep(id,on){
 let willow=id.startsWith('willow'),f=fixture(id,[],willow?{'passive.heal':2}:{},willow?['pip','scout','bramble','oak']:undefined,null,on,id==='willow.2.b'?['build_acorn_cache']:[]);let {s,u,h,z,y,t,g}=f;
 let active,control,A=(cmd)=>({...cmd,crewEvolution:{id}}),pair=(x,tail=[])=>[on?A(x):x,...tail];
 if(['pip.2.a','burrow.2.a'].includes(id)){h.position=at(0,2);let m=step(u,at(1,0));active=[{...m,crewEvolution:{id,...id==='burrow.2.a'&&{targetId:h.id}}},step(h,at(0,1))];control=[m,step(h,at(0,1))];}
 if(id==='pip.3.a'){h.position=at(1,0);let m=play(s,u,'sig_pip_scamper',{path:[at(1,0),at(1,-1)]});let cross=step(u,at(1,0),at(1,1));active=[{...m,crewEvolution:{id,hex:at(1,1)}},cross];control=[m,step(u,at(2,-1),at(3,-1))];}
 if(id==='pip.3.b'||id==='burrow.1.b'){let m=step(u,at(1,0));t.position=at(0,0);active=[A(m),end,jab(t,u)];control=[m,end,jab(t,u)];}
 if(id==='burrow.1.a'){h.position=at(0,2);z.position=at(-1,2);y.position=at(-2,1);let m=step(u,at(1,0));active=[A(m),step(h,at(-1,2),at(-2,2))];control=[m,step(h,at(0,1),at(-1,1))];}
 if(willow){h.position=at(1,0);z.position=at(-3,1);y.position=at(-2,2);h.health=E.unitMaxHealth(h)-2; // Pip only wounded adjacent patient
 if(id==='willow.2.a'){active=[arm(f,true),end];control=[end,end];let move=step(h,at(1,1));f.follow=move;}
 if(id==='willow.2.b'){h.spores=2;h.health=1;let cardId=put(s,u,'build_acorn_cache');s.players.S.hand=s.players.S.hand.filter(x=>x!==cardId);s.buildings.cache={id:'cache',position:at(1,1),team:'S',kind:'cache',characterId:'acorn_cache',health:2,shield:0,isBuilding:true,readyAtOwnerTurn:0,cardId};active=[arm(f,true),end];control=[end,end];}
 if(id==='willow.3.b'){h.position=at(1,0);z.position=at(1,1);let hm=step(h,at(1,-1)),zm=step(z,at(1,0));active=[arm(f,true),end,hm,zm];control=[end,end,hm,zm];}
 if(id==='willow.1.a'||id==='willow.3.a'){h.position=at(0,2);z.position=at(-3,1);y.position=at(-2,2);let sig=play(s,u,'sig_willow_trail',{targetId:h.id}); // actual Mender then spent Move
 let hm=step(h,at(1,1),at(1,0));let retreat=step(h,at(0,1),at(0,2));
 if(id==='willow.1.a'){active=[end,end,hm,A(sig),step(h,at(1,1),at(0,2))];control=[end,end,hm,sig,step(h,at(1,1),at(0,2))];}
 else{active=[end,end,hm,A(sig),retreat];control=[end,end,hm,sig,step(h,at(1,1),at(1,2))];}
 }}
 return {...f,active,control};
}
if(process.argv[1].includes('explore'))for(let id of ['pip.2.a','pip.3.a','pip.3.b','burrow.1.a','burrow.1.b','burrow.2.a','willow.1.a','willow.2.a','willow.2.b','willow.3.a','willow.3.b']){
 console.log(id);for(let on of [true,false]){try{const f=prep(id,on);let s=f.s;E.invariants(s);let cs=on?f.active:f.control;let k=0;for(let c of cs){s=E.apply(JSON.parse(JSON.stringify(s)),c);E.invariants(s);k++;let x=[f.u,f.h,f.z].map(v=>{let a=s.units[v.id];return [v.id,a.position,a.health,a.shield,a.spores]});console.log(on,k,JSON.stringify(x))}if(f.follow){s=E.apply(s,f.follow);console.log(on,'extra',s.units[f.h.id].health)}}catch(e){console.log(on,e.message)}}}
