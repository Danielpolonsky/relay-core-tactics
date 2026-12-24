import * as E from '../../dist/engine.js';
import {fx as first} from './circuit-final-fixture.mjs';import {fx as move} from './circuit-movement-final-fixture.mjs';import {fx as second} from './circuit-signatures1-fixture.mjs';import {fx as third} from './circuit-signatures2-fixture.mjs';
const P=(q,r)=>({q,r}),end={type:'end'},step=(actorId,p)=>({type:'basic',action:'step',actorId,path:Array.isArray(p)?p:[p]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const configs={
'sig_link_line.1.a':second,'sig_link_line.3.b':second,'sig_reel_in.3.b':move,'sig_tag.1.a':second,'sig_pulse.1.a':first,'sig_pulse.3.a':first,'sig_pulse.3.b':first,'sig_primer.1.a':first,'sig_primer.2.a':first,'sig_primer.3.a':first,'sig_ricochet.3.a':second,'sig_ricochet.3.b':second,'sig_consume_signal.3.a':first,'sig_consume_signal.3.b':first,'sig_lunge.2.a':third,'sig_lunge.3.a':third,'sig_relay_orders.3.b':third,'sig_volt_arc.3.a':move,'sig_volt_arc.3.b':move,
};
function fixture(id,on){
 const f=configs[id](id.split('.')[0],id.split('.').slice(1).join(''),on),s=f.s,u=s.units,c=f.c,b={...c};delete b.circuitVariant;let follow=[],baseFollow=null,base=b,checkBase=false;
 if(id==='sig_link_line.1.a'){u['S:volt'].position=P(-4,3);checkBase=true;base=end;}
 if(id==='sig_link_line.3.b'){s.zones=[{team:'N',kind:'hit',position:P(-2,1),amount:2,sourceId:'N:rook'}];follow=[step('S:patch',P(-2,1))];}
 if(id==='sig_reel_in.3.b'){follow=[step('S:patch',[P(1,1),P(2,1)])];baseFollow=[end];}
 if(id==='sig_tag.1.a'){follow=[{...jab('S:patch','N:rook'),circuitSight:true}];baseFollow=[end];}
 if(id==='sig_pulse.1.a'||id==='sig_pulse.3.a'){u['N:patch'].mark={sourceTeam:'S',expiresAfterSourceTurn:5};if(id==='sig_pulse.3.a'){u['N:patch'].position=P(0,3);c.circuitVariant.peer='N:patch';}}
 if(id==='sig_pulse.3.b'||id==='sig_primer.1.a'||id==='sig_primer.3.a'||id==='sig_consume_signal.3.a'){follow=[{...jab(id==='sig_primer.3.a'||id==='sig_consume_signal.3.a'?'S:patch':'S:rook','N:patch'),circuitSight:true}];baseFollow=[end];}
 if(id==='sig_ricochet.3.a'){u['N:patch'].position=P(3,-1);follow=[{...jab('S:glint','N:patch'),circuitSight:true}];baseFollow=[end];}
 if(id==='sig_ricochet.3.b'){follow=[end,jab('N:rook','S:glint')];}
 if(id==='sig_consume_signal.3.b'){s.zones=[{team:'N',kind:'hit',position:P(-1,0),amount:2,sourceId:'N:zip'}];follow=[step('S:rook',P(-1,0))];}
 if(id==='sig_lunge.2.a'){follow=[step('S:rook',[P(0,1),P(1,0)])];baseFollow=[end];}
 if(id==='sig_lunge.3.a'){follow=[step('S:patch',[P(0,0),P(1,0)])];baseFollow=[end];}
 if(id==='sig_relay_orders.3.b'){follow=[step('S:zip',[P(-1,1),P(0,1)])];baseFollow=[end];}
 if(id==='sig_volt_arc.3.a'){u['N:patch'].position=P(2,-2);follow=[end,jab('N:ram','S:gun')];}
 if(id==='sig_volt_arc.3.b'){u['N:patch'].position=P(0,2);follow=[end,jab('N:patch','S:patch')];}
 return{s,c,b,base,follow,baseFollow:baseFollow||follow,checkBase};
}
export {E,fixture,configs,end};
