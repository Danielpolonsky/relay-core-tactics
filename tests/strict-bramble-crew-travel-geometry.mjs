import {E,fixture,at} from './strict-bramble-crew-travel-fixture.mjs';
const end={type:'end'};
function cast(s,a,def,t,c){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);for(const k of ['hand','drawPile','discardPile'])s.players[a.team][k]=s.players[a.team][k].filter(v=>v!==i);s.players[a.team].hand.push(i);return {type:'play',actorId:a.id,cardId:i,targetId:t?.id,...c};}
export const travel=['waykeeper.1.a','waykeeper.1.b','waykeeper.2.a','waykeeper.3.b','burrow.2.b'];
export const armor=['bramble.3.b','oak.1.b'];
export const misc=['kingnut.2.a','hazel.2.b','bramble.2.a','nib.2.a','nib.3.a'];
export function prepare(id,on){
 const enemy=id==='hazel.2.b'?['spark','ram','patch','volt']:null;
 const f=fixture(id,[],{},undefined,enemy,on,travel.includes(id)?["build_tunnel_entrance","build_tunnel_entrance"]:id==="bramble.2.a"?["build_acorn_cache"]:[]),{s,u,h,z,y,t}=f;let active,control,c,p={};
 if(travel.includes(id)){
 const available=Object.keys(s.cardInstances).filter(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='build_tunnel_entrance');const mk=(id,pos)=>{const cardId=available.shift();for(const zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(x=>x!==cardId);return{id,position:pos,team:'S',kind:'tunnel',characterId:'tunnel_entrance',health:E.CH.tunnel_entrance.maxHealth,shield:0,isBuilding:true,readyAtOwnerTurn:0,cardId}};s.buildings.in=mk('in',at(0,2));s.buildings.out=mk('out',at(1,-1));h.position=at(-1,2);z.position=at(0,-1);y.position=at(-2,2);c={type:'travel',actorId:u.id,buildingId:'in',exitId:'out',hex:at(1,0)};
 p=id==='waykeeper.1.a'?{targetId:z.id}:id==='waykeeper.1.b'||id==='burrow.2.b'?{targetId:h.id}:id==='waykeeper.3.b'?{sourceId:z.id,targetId:h.id}:{};
 if(id==='waykeeper.1.a'){z.position=at(1,-1);s.buildings.out.position=at(2,-1);}if(id==='burrow.2.b')u.shield=1;if(id==='waykeeper.3.b'){z.shield=1;h.health--;}
 active=[{...c,crewEvolution:{id,...p}}];control=[c];
 }else if(armor.includes(id)){
 const v=id==='oak.1.b'?u:h;f.v=v;h.position=at(1,0);t.position=id==='oak.1.b'?at(0,0):at(1,-1);
 const shove=cast(s,t,'cmd_shove',v,{});
 active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id,...(id==='bramble.3.b'?{targetId:h.id}:{})}}]},shove];control=[end,shove];
 }else if(id==='kingnut.2.a'){
 h.position=at(1,0);z.position=at(-1,1);u.bramble={escort:{id:h.id,until:s.globalTurn}};z.bramble={lastEnemyHit:{by:t.id,until:s.globalTurn}};z.health--;
 c=f.jab({helperId:h.id,targetId:z.id});active=[c];const plain={...c};delete plain.crewEvolution;control=[plain];
 }else if(id==='hazel.2.b'){
 h.position=at(1,0);t.position=at(1,-1);const hit={type:'basic',action:'jab',actorId:h.id,targetId:t.id};active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id}}]},end,hit];control=[end,end,hit];
 }else if(id==='bramble.2.a'){
 h.position=at(1,0);z.position=at(-2,1);y.position=at(-2,2);const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='build_acorn_cache');for(const zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(x=>x!==cardId);s.buildings.tree={id:'tree',team:'S',kind:'cache',characterId:'acorn_cache',position:at(-1,1),readyAtOwnerTurn:0,health:E.CH.acorn_cache.maxHealth,shield:0,isBuilding:true,cardId};const hit={type:'basic',action:'jab',actorId:t.id,targetId:'tree'};f.tree=s.buildings.tree;active=[{type:'end',brambleOrders:[{actorId:u.id,choice:{id,targetId:'tree',helperId:z.id}}]},hit];control=[end,hit];
 }else if(id.startsWith('nib.')){
 h.position=at(1,0);z.position=at(-1,1);y.position=at(-2,2);u.bramble={cacheSupport:{id:z.id,until:s.globalTurn+2}};const cc=cast(s,u,E.CH[u.characterId].signatureCardIds[0],h,{}),p={hex:at(-1,2)};const follow=id==='nib.2.a'?[end,{type:'basic',action:'jab',actorId:t.id,targetId:z.id}]:[{type:'basic',action:'step',actorId:z.id,path:[p.hex]}];active=[{...cc,crewEvolution:{id,...p}},...follow];control=[cc,...follow];
 }
 return {...f,active,control};
}
