import assert from 'node:assert/strict';
import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
function cast(s,a,def,t,c){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);for(const k of ['hand','drawPile','discardPile'])s.players[a.team][k]=s.players[a.team][k].filter(v=>v!==i);s.players[a.team].hand.push(i);return {type:'play',actorId:a.id,cardId:i,targetId:t?.id,...c};}
export const ids=['flint.1.a','flint.2.a','flint.3.a','flint.3.b','scout.3.a','kingnut.3.a'];
export function prepare(id,on){
 const f=fixture(id,[],{},id==='kingnut.3.a'?undefined:['scout','pip','hazel','bramble'],null,on),{s,u,h,z,y,t,g}=f;let c,active;
 if(id==='kingnut.3.a'){u.position=at(-3,0);h.position=at(1,0);z.position=at(2,-1);u.bramble={escort:{id:h.id,until:s.globalTurn}};z.basicJabTurn=s.globalTurn;y.position=at(-2,-1);active=cast(s,u,'sig_kingnut_decree',z,{crewEvolution:{id}});}
 else {u.position=at(-2,-1);t.position=at(-2,1);h.position=id==='flint.2.a'?at(-1,-1):at(-1,0);z.position=at(0,-1);y.position=at(0,1);g.position=at(-1,-2);assert.equal(E.los(s,u.position,t.position),false);
 if(id==='flint.2.a')u.root={untilOwnerTurn:2};if(id==='scout.3.a'){z.position=at(0,0);u.bramble={lookout:{id:z.id,until:s.globalTurn}};}if(id==='flint.3.b'){z.position=at(-1,-1);z.bramble={paidDeparture:{hex:at(-3,1),watched:[t.id],until:s.globalTurn}};}
 const spell=id==='scout.3.a'||id==='flint.3.a',p={id,helperId:h.id,...(id==='flint.3.b'?{sourceId:z.id}:{})};active=spell?cast(s,u,E.CH[u.characterId].signatureCardIds[0],t,{crewEvolution:p}):f.jab(p);}
 c={...active};delete c.crewEvolution;assert.throws(()=>E.apply(s,c));if(!on)assert.throws(()=>E.apply(s,active));
 const alternatives=E.legalActions(s,{actorId:c.actorId,...c.cardId?{cardId:c.cardId}:{mode:'jab'}}).filter(a=>!a.crewEvolution);
 return {...f,active,alternatives};
}
