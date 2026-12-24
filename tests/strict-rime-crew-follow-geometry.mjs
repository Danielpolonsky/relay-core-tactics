import {fx,xy,E,cast,jab,step,set} from './strict-rime-crew-fixture.mjs';
export const ids=['flurry.2.a','hoarfang.3.b','meltwick.1.a','meltwick.2.a','meltwick.2.b','permafrost.2.a','rimeguard.1.b','permafrost.1.a'];
const end={type:'end'};
export function prepare(id,on){
 const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;let c,p={},follow=[],active,control;
 if(id==='flurry.2.a'){c=jab(u,t);follow=[end,step(t,xy(1,-1))]}
 if(id==='hoarfang.3.b'){t.chill=1;p.targetId=h.id;c=jab(u,t);follow=[jab(h,t)]}
 if(id.startsWith('meltwick.')){h.chill=1;c=cast(f,'sig_meltwick_trail',h);p.targetId=z.id;z.position=xy(2,-1);z.health--;
 if(id==='meltwick.1.a')follow=[step(h,xy(1,-1))];
 if(id==='meltwick.2.a')follow=[step(z,xy(2,-2))];
 if(id==='meltwick.2.b'){z.health--;follow=[step(h,xy(1,-1)),step(z,h.position)];}}
 if(id==='permafrost.2.a'){set(s,u,'brace',{hex:u.position},4);active=[{type:'end',rimeOrder:{actorId:u.id,choice:{id,targetId:h.id}}},jab(t,h)];control=[end,jab(t,h)];}
 if(id==='rimeguard.1.b'||id==='permafrost.1.a'){
 h.position=xy(2,-1);const board=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='N');const card=Object.values(E.CA).find(v=>v.id==='cmd_push')||Object.values(E.CA).find(v=>v.effect.handler==='push');s.cardInstances[board].definitionId=card.id;for(const zone of ['hand','drawPile','discardPile'])s.players.N[zone]=s.players.N[zone].filter(x=>x!==board);s.players.N.hand.push(board);const push={type:'play',actorId:t.id,cardId:board,targetId:u.id};
 active=[{type:'end',rimeOrder:{actorId:u.id,choice:{id}}},...id==='permafrost.1.a'?[jab(t,u)]:[],push];control=[end,...id==='permafrost.1.a'?[jab(t,u)]:[],push];}
 if(c){active=[{...c,rime:{id,...p}},...follow];control=[c,...follow]}
 return {...f,active,control};
}
