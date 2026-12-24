import assert from 'node:assert/strict';
import * as E from '../dist/engine.js';
import C from '../dist/content.json' with {type:'json'};
import D from '../dist/campaign/catalog.private.json' with {type:'json'};
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
import {getRarity} from '../dist/rarity.js';
import {newCollection} from '../dist/progression/collection.js';
E.configure(C);
export const catalog=compileStagingCatalog({content:C,rows:D.rows,rules:D.rules,acceptedChoices:D.acceptedChoices,rarities:Object.fromEntries(D.rows.map(r=>[r.id,getRarity(r.kind==='spell'?'card':'unit',r.id)]))});
export const P=(q,r)=>({q,r}),A='S:rook',B='S:patch',V='S:ram',Q='S:volt',T='N:zip',U='N:ram',W='N:patch',O='N:rook';
export const unit=(s,id)=>s.units[id],move=(actorId,...path)=>({type:'basic',action:'step',actorId,path}),end={type:'end'};
export const cCard=(s,id,team='S')=>Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===id);
export function hand(s,id,team='S'){
 const cardId=cCard(s,id,team);assert(cardId,'real deck card '+id);
 for(const z of ['hand','drawPile','discardPile'])s.players[team][z]=s.players[team][z].filter(i=>i!==cardId);
 s.players[team].hand.push(cardId);return cardId;
}
export function fixture(id,enabled=true,{cap=15,heist=false,runner=false}={}){
 const south=E.completeDeck({characters:heist?['rook','patch','ram']:['rook','patch','ram',runner?'zip':'volt'],commonCards:[id,'cmd_dash','cmd_swap','sig_repulsor']});
 const north=E.completeDeck({characters:heist?['zip','ram','patch']:['zip','ram','patch','rook'],commonCards:['cmd_dash','cmd_swap','sig_repulsor']});
 south.generalId='mechanarch';north.generalId='mechanarch';
 const owned=d=>newCollection(catalog,{starters:[...d.characters,...d.commonCards]});
 const sp=owned(south),np=owned(north);sp.items[id].level=15;if(enabled)sp.items[id].unlockedEvolutions=[id+'.3.b'];
 const progression=composeMatch(catalog,{kind:'ranked',arenaId:'actual-test',arenaCaps:{'actual-test':cap},south,north,profiles:{S:sp,N:np}});
 const s=E.createMatch({south,north,objective:heist?'heist':'assault',mapId:'atrium',progression});s.players.S.energy=6;
 const coords={[A]:[0,0],[B]:[0,1],[V]:[-1,1],[Q]:[0,-1],[T]:[1,0],[U]:[1,-2],[W]:[2,-2],[O]:[-2,-1]};
 for(const [key,pos] of Object.entries(coords)){const u=unit(s,key);if(u){u.position=P(...pos);u.shield=0;u.mark=null;}}
 if(id==='sig_repulsor'){unit(s,B).position=P(2,-2);unit(s,T).position=P(1,-1);unit(s,W).position=P(2,1);unit(s,T).shield=2;}
 if(runner){unit(s,B).position=P(1,1);unit(s,'S:zip').position=P(0,1);}
 if(heist)s.core={mode:'carried',carrierId:T};
 hand(s,id);hand(s,'cmd_dash');E.invariants(s);
 return s;
}
export const repulsor=(s,use=true)=>({type:'play',mode:'printed',actorId:A,cardId:cCard(s,'sig_repulsor'),targetId:T,...use&&{circuitVariant:{k:'3b'}}});
export const phase=(s,use=true,to=P(-1,0))=>({type:'play',mode:'printed',actorId:A,cardId:cCard(s,'sig_relay_gate'),hex:to,...use&&{circuitVariant:{k:'3b'}}});
export function apply(s,c){const saved=JSON.stringify(s),r=E.apply(s,c);E.invariants(r);assert.deepEqual(E.apply(JSON.parse(saved),structuredClone(c)),r,'deterministic replay');assert.equal(saved,JSON.stringify(s),'original state unchanged');return r;}
export const row=id=>D.rows.find(r=>r.id===id);
export {E,C,D};
