import {fixture,E,P} from './bloom-final-fixture.mjs';
export {E,P};export const end={type:'end'};
export function start(id,on,variant=8,layout=0){const f=fixture(id,{variant,layout,on}),{s,A,F,G,Q,T,V,W,J,b,card}=f;for(const u of [A,F,G,Q,T,V,W,J])Object.assign(u,{health:E.unitMaxHealth(u),shield:0,spores:0,root:null,mark:null});s.players.S.energy=6;
 const place=(u,q,r,props={})=>Object.assign(u,{position:P(q,r),...props});
 const hand=(c,t='S')=>{const k=Object.keys(s.cardInstances).find(x=>s.cardInstances[x].owner===t&&s.cardInstances[x].definitionId===c);if(!k)throw Error('missing '+c);for(const z of ['hand','drawPile','discardPile'])s.players[t][z]=s.players[t][z].filter(x=>x!==k);s.players[t].hand.push(k);return k};
 const plain=(extra={})=>({type:'play',mode:'printed',actorId:A.id,cardId:card,...extra}),cast=(extra={},options={})=>({...plain(extra),...on&&{bloomSpell:{id,...options}}});
 const step=(u,path)=>({type:'basic',action:'step',actorId:u.id,path}),jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id});
 return {...f,place,hand,plain,cast,step,jab};
}
