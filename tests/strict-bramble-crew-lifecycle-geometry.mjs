import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
export const menders=['hazel.1.a','hazel.1.b','hazel.2.a','hazel.3.b','willow.1.b','willow.2.a'];
export const tucks=['tuck.1.a','tuck.1.b','tuck.2.b','tuck.3.b'];
export const armor=['bramble.1.b','oak.1.a','oak.2.a','oak.2.b','oak.3.b'];
export const sigs=['hazel.3.a','bramble.3.a','tuck.3.a','willow.1.a','burrow.3.a','oak.3.a','nib.1.a','maple.3.a','maple.3.b','kingnut.1.a'];
const end={type:'end'};
function cast(s,a,def,t,c){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);for(const k of ['hand','drawPile','discardPile'])s.players[a.team][k]=s.players[a.team][k].filter(v=>v!==i);s.players[a.team].hand.push(i);return {type:'play',actorId:a.id,cardId:i,targetId:t?.id,...c};}
export function prepare(id,on){
 const f=fixture(id,[],menders.includes(id)?{'passive.heal':2}:{},undefined,null,on),{s,u,h,z,y,t}=f;let active,control,c;
 if(menders.includes(id)){
 h.position=at(1,0);z.position=at(-1,1);const am=x=>E.unitMaxHealth(x);h.health=am(h)-2;z.health=am(z)-2;
 s.units['S:hazel']&&id.startsWith('willow')&&(s.units['S:hazel'].position=at(-3,1));if(z.characterId==='hazel'&&id.startsWith('willow')){z.position=at(-3,1);z.health=am(z);}
 const normal=[h,z].filter(x=>E.dist(x.position,u.position)===1).sort((a,b)=>a.id.localeCompare(b.id,'en'))[0],second=[h,z].find(x=>x!==normal);f.normal=normal;f.second=second;
 if(id==='willow.1.b')normal.mark={sourceTeam:'N',expiresAfterSourceTurn:9};
 if(id==='hazel.2.a')u.bramble={reserve:{id:second.id,until:s.globalTurn+3}};
 const arg={targetId:second.id,helperId:normal.id};active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id,...arg}}]},end];control=[end,end];
 if(id==='willow.2.a'){const move={type:'basic',action:'step',actorId:normal.id,path:[at(1,1)]};active.push(move);control.push(move);}
 }else if(tucks.includes(id)){
 if(id==='tuck.3.b'){h.position=at(-1,1);c=f.step({targetId:h.id});}
 else {t.health=1;t.shield=id.startsWith('tuck.2')?1:0;h.health=1;y.position=at(-2,2);u.power=2;c=f.jab({});}
 }else if(armor.includes(id)){
 h.position=at(1,0);z.position=at(-1,1);u.shield=id==='oak.2.b'||id==='oak.3.b'?2:0;
 const own=id==='oak.2.b',victim=own?u:id==='oak.2.a'?z:h;
 const p={targetId:h.id,helperId:z.id};
 c={type:'basic',action:'jab',actorId:t.id,targetId:victim.id};f.victim=victim;
 active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id,...p}}]},c];control=[end,c];c=null;
 }else if(sigs.includes(id)){
 const now=s.globalTurn,marker=(name,mark)=>{(u.bramble??={})[name]={...mark,until:now+2};},d=E.CH[u.characterId].signatureCardIds[0];let target=h,args={},ce={};h.position=at(1,0);z.position=at(-1,1);
 if(id==='hazel.3.a'){marker('reserve',{id:z.id});z.health--;h.health--;}
 if(id==='bramble.3.a'||id==='oak.3.a')ce={targetId:h.id};
 if(id==='tuck.3.a'){t.shield=1;target=t;marker('callingCard',{hex:at(1,1)});ce={hex:at(1,1)};}
 if(id==='willow.1.a'){marker('trailhead',{id:h.id,hex:at(0,2)});h.basicMoveTurn=now;}
 if(id==='burrow.3.a'){marker('burrowEntrance',{hex:at(1,1)});args.hex=at(1,1);ce={targetId:z.id};}
 if(id==='nib.1.a'){marker('cacheSupport',{id:z.id});ce={hex:at(-1,2)};y.position=at(-2,2);}
 if(id.startsWith('maple.')){target=t;if(id==='maple.3.b')t.mark={sourceTeam:'S',expiresAfterSourceTurn:8};}
 if(id==='kingnut.1.a'){target=h;h.basicJabTurn=now;marker('escort',{id:z.id});}
 c=cast(s,u,d,target,{...args,crewEvolution:{id,...ce}});
 }
 if(c){const plain={...c};delete plain.crewEvolution;active=[c];control=[plain]}
 return {...f,active,control};
}
