import {E,fixture,at} from './strict-bramble-crew-travel-fixture.mjs';
export {E,at};export const id='burrow.3.b',end={type:'end'};
export function match(on,{trained=false}={}){
 const f=fixture(id,[],{},undefined,null,on,['build_tunnel_entrance','build_tunnel_entrance']),{s,u,h,z,y,t,g}=f;
 h.position=at(-1,2);z.position=at(0,-1);y.position=at(-2,2);t.position=at(0,0);g.position=at(1,-2);
 const cards=Object.keys(s.cardInstances).filter(k=>s.cardInstances[k].definitionId==='build_tunnel_entrance'&&s.cardInstances[k].owner==='S');
 if(cards.length!==2)throw Error('Need two real construction cards');for(let k of cards){for(let zone of ['hand','drawPile','discardPile'])s.players.S[zone]=s.players.S[zone].filter(x=>x!==k);s.players.S.hand.push(k);if(trained){s.cardInstances[k].training={level:15,stats:{},evolutions:['build_tunnel_entrance.1.a'],hooks:{'bespoke.build_tunnel_entrance.1.a':{}}};}}
 const builds=[{type:'play',mode:'printed',actorId:u.id,cardId:cards[0],hex:at(0,2)},{type:'play',mode:'printed',actorId:u.id,cardId:cards[1],hex:at(1,-1)}];
 const out={type:'travel',actorId:u.id,buildingId:'S:b0',exitId:'S:b1',hex:at(1,0)};
 const ordinary={type:'travel',actorId:u.id,buildingId:'S:b1',exitId:'S:b0',hex:at(1,1)};
 const alternate={...ordinary,hex:at(2,-1),crewEvolution:{id}};
 const commands=[...builds,end,end,out,end,end];
 return {...f,commands,ordinary,alternate,out,builds};
}
