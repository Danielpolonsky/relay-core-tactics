import {E,fixture,at} from './strict-bramble-crew-fixture.mjs';
const moves=['pip.1.a','pip.1.b','pip.2.b','maple.1.a','maple.1.b','maple.2.a','maple.2.b'];
const jabs=['nib.1.b','kingnut.1.b','scrapper.1.b','flint.2.b','scout.1.b','nib.2.b','scout.2.b','scrapper.2.b','scrapper.3.a'];
export function prepare(id,on){
 let f=fixture(id,[],{},undefined,null,on),{u,h,z,t,s,g}=f,p={};
 if(moves.includes(id)){
 if(id==='maple.1.a')h.position=at(0,2);if(id==='pip.2.b'){z.position=at(1,1);z.shield=1;p.sourceId=z.id;}if(id==='maple.1.b')u.shield=1;
 if(id==='pip.1.b')u.mark={sourceTeam:'N',expiresAfterSourceTurn:9};if(id==='maple.2.a'){u.spores=1;h.shield=3;}if(id==='maple.2.b')h.mark={sourceTeam:'N',expiresAfterSourceTurn:9};p.targetId=h.id;
 return {...f,c:f.step(p)};}
 h.position=at(1,0);z.position=at(-1,1);if(id==='flint.2.b')h.bramble={brokenAt:s.globalTurn};if(id==='nib.2.b')h.shield=3;if(id==='scout.2.b'){t.mark={sourceTeam:'S',expiresAfterSourceTurn:10};g.position=at(0,2);}
 return {...f,c:f.jab({helperId:h.id,targetId:id==='scout.2.b'?g.id:z.id,hex:at(1,1)})};
}
export {moves,jabs};
