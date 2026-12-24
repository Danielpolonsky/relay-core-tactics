import {E,fixture,at} from './strict-bramble-crew-travel-fixture.mjs';
const end={type:'end'},jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id});
function draw(s,a,def){const id=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);if(!id)throw Error(def);for(const key of ['hand','drawPile','discardPile'])s.players[a.team][key]=s.players[a.team][key].filter(x=>x!==id);s.players[a.team].hand.push(id);return id}
export function prep(id,on){let tunnel=id.startsWith('waykeeper'),f=fixture(id,[],{},undefined,id==="scrapper.2.a"?["molt","vesper","thorn","prism"]:null,on,tunnel?['build_tunnel_entrance','build_tunnel_entrance']:[]),{s,u,h,z,y,t,g}=f;let active,control;
 if(id==='scrapper.2.a'||id==='scrapper.3.b'){
  h.position=at(1,0);z.position=at(-1,1);if(id==='scrapper.2.a'){t.shield=3;t.health=E.unitMaxHealth(t);let c=jab(u,t);active=[{...c,crewEvolution:{id,helperId:h.id}},jab(h,t)];control=[c,jab(h,t)];}
  else {t.health=1;z.shield=1;g.position=at(1,1);let c=jab(u,t);active=[{...c,crewEvolution:{id,helperId:h.id,targetId:z.id}},end,jab(g,u)];control=[c,end,jab(g,u)]}
 }else{
 const available=Object.keys(s.cardInstances).filter(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='build_tunnel_entrance'),mk=(id,pos)=>{const cardId=available.shift();for(const zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(x=>x!==cardId);return{id,position:pos,team:'S',kind:'tunnel',characterId:'tunnel_entrance',health:E.CH.tunnel_entrance.maxHealth,shield:0,isBuilding:true,readyAtOwnerTurn:0,cardId}};s.buildings.in=mk('in',at(0,2));s.buildings.out=mk('out',at(1,-1));h.position=at(-1,2);z.position=at(-1,1);y.position=at(-2,2);let travel={type:'travel',actorId:u.id,buildingId:'in',exitId:'out',hex:at(1,0)};
 if(id==='waykeeper.2.a'){t.position=at(2,-2);g.position=at(1,-2);let hit={type:'basic',action:'jab',actorId:t.id,targetId:'out'};active=[{...travel,crewEvolution:{id}},end,hit];control=[travel,end,hit]}
 if(id==='waykeeper.2.b'){const next={type:'travel',actorId:h.id,buildingId:'in',exitId:'out',hex:at(0,-1)},hit=jab(t,h);active=[{...travel,crewEvolution:{id,targetId:h.id}},next,end,hit];control=[travel,next,end,hit]}
 if(id==='waykeeper.3.a'){let cardId=draw(s,u,E.CH[u.characterId].signatureCardIds[0]);let c={type:'play',cardId,mode:'printed',actorId:u.id,hex:at(-1,-1)};let remove={type:'structure',action:'dismantle',buildingId:'in'};active=[travel,remove,{...c,crewEvolution:{id}}];control=[travel,remove,{...c,hex:at(1,1)}]}
 }
 return {...f,active,control}}
