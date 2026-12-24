import * as E from '../../dist/engine.js';import {fixture as n} from './neutral-fixture.mjs';
const P=(q,r)=>({q,r}),end={type:'end'},step=(actorId,p)=>({type:'basic',action:'step',actorId,path:Array.isArray(p)?p:[p]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const variants=['cmd_swap.3.b','cmd_guard.3.a','cmd_mark.2.a','cmd_mark.2.b','cmd_mark.3.a','cmd_bolt.2.b','cmd_repair.2.b','cmd_repair.3.b','cmd_cleanse.3.b','cmd_jam.3.a'];
function fixture(id,on){
 const f=n(id,on),s=f.s,u=s.units;let follow=[],baseFollow=null;
 if(id==='cmd_swap.3.b')follow=[jab('S:ram','N:zip')];
 if(id==='cmd_guard.3.a')follow=[end,end];
 if(id==='cmd_mark.2.a'||id==='cmd_mark.3.a'){const card=Object.keys(s.cardInstances).find(c=>s.cardInstances[c].owner==='S'&&s.cardInstances[c].definitionId==='cmd_shove'&&s.players.S.hand.includes(c));follow=[{type:'play',actorId:'S:patch',targetId:'N:patch',cardId:card},step('S:zip',[P(1,-1),P(1,-2)]),end,step('N:zip',[P(1,0),P(1,-1)]),end];if(id==='cmd_mark.3.a'){const bolt=Object.keys(s.cardInstances).find(c=>s.cardInstances[c].owner==='S'&&s.cardInstances[c].definitionId==='cmd_bolt'&&s.players.S.hand.includes(c));baseFollow=[...follow,{type:'play',actorId:'S:patch',targetId:'N:zip',cardId:bolt}];follow.push({...baseFollow.at(-1),sightOrder:'flag'});}}
 if(id==='cmd_mark.2.b'){u['S:patch'].position=P(-2,1);u['S:zip'].position=P(-1,0);u['N:patch'].position=P(-3,0);const card=Object.keys(s.cardInstances).find(c=>s.cardInstances[c].owner==='S'&&s.cardInstances[c].definitionId==='cmd_bolt'&&s.players.S.hand.includes(c));follow=[{type:'play',actorId:'S:zip',targetId:'N:patch',cardId:card,sightOrder:'scope'}];baseFollow=[end];}
 if(id==='cmd_repair.2.b'){const dest=P(0,2);s.zones=[{team:'N',kind:'hit',position:dest,amount:3,sourceId:'N:leech'}];follow=[step('S:ram',dest)];}
 if(id==='cmd_repair.3.b'){u['N:leech'].position=P(2,-1);follow=[end,jab('N:leech','S:zip')];}
 if(id==='cmd_cleanse.3.b'){follow=[step('S:zip',[P(0,-1),P(-1,-1)])];baseFollow=[end];}
 if(id==='cmd_jam.3.a'){u['S:patch'].position=P(0,-4);u['S:ram'].position=P(1,-4);u['N:patch'].position=P(4,-4);f.c.hex=P(4,-4);f.b=end;}
 return {...f,follow,baseFollow:baseFollow||follow};
}
export {E,fixture,variants};
