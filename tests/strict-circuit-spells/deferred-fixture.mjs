import * as E from '../../dist/engine.js';
import {fx as first} from './circuit-final-fixture.mjs';import {fx as move} from './circuit-movement-final-fixture.mjs';import {fx as second} from './circuit-signatures1-fixture.mjs';import {fx as third} from './circuit-signatures2-fixture.mjs';
import {fixture as neutral} from './neutral-fixture.mjs';
const P=(q,r)=>({q,r}),end={type:'end'},step=(actorId,p)=>({type:'basic',action:'step',actorId,path:Array.isArray(p)?p:[p]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const variants={
 'sig_brace.1.a':[second,()=>[]],
 'sig_brace.3.a':[second,()=>[end,step('N:zip',P(0,1))]],
 'sig_link_line.3.a':[second,()=>[end,jab('N:rook','S:patch')]],
 'sig_siphon.2.b':[first,(f,on)=>[step('S:ram',f.c.circuitVariant.hex)]],
 'sig_intercept.2.b':[first,()=>[end,jab('N:zip','S:patch')]],
 'sig_intercept.3.a':[first,()=>[end,jab('N:zip','S:patch')]],
 'sig_primer.2.a':[first,()=>[end,step('N:zip',P(1,1))]],
 'sig_primer.3.b':[first,f=>[end,step('N:ram',f.s.units['N:zip'].position)]],
 'sig_backstep.2.b':[move,()=>[step('S:patch',P(0,0))]],
 'sig_bastion_siege.2.b':[move,f=>[end,step('N:ram',f.c.circuitVariant.hex)]],
 'sig_tag.1.b':[second,f=>[end,step('N:zip',f.c.circuitVariant.hex)]],
 'sig_tag.3.a':[second,()=>[jab('S:volt','N:rook')]],
 'sig_scatterburst.3.a':[second,()=>[step('S:patch',P(0,1)),end,step('N:rook',P(1,1))]],
 'sig_scatterburst.3.b':[second,()=>[step('S:patch',P(0,1))]],
 'sig_ricochet.2.b':[second,f=>[end,step('N:rook',f.c.circuitVariant.hex)]],
 'sig_slipstream.3.b':[third,f=>[end,jab('N:zip',f.A)]],
 'sig_relay_orders.1.a':[third,()=>[step('S:patch',P(0,1))]],
 'sig_relay_orders.3.a':[third,()=>[{type:'travel',buildingId:'S:gate1',exitId:'S:gate2',actorId:'S:patch',hex:P(-2,2)}]],
 'sig_relay_orders.3.b':[third,()=>[step('S:zip',[P(-1,1),P(0,1)])]],
 'cmd_strike.3.b':[null,()=>[jab('S:ram','N:zip')]],
 'cmd_swap.3.b':[null,()=>[jab('S:ram','N:zip'),jab('S:patch','N:zip')]],
 'cmd_guard.3.a':[null,()=>[end,jab('N:leech','S:zip')]],
 'cmd_mark.2.a':[null,()=>[]],
 'cmd_mark.3.a':[null,()=>[]],
 'cmd_bolt.2.b':[null,()=>[jab('S:zip','N:leech')]],
 'cmd_cleanse.2.b':[null,()=>[]],
};
function fixture(id,on){
 const [fn,follow]=variants[id];let f=fn?fn(id.split('.')[0],id.split('.').slice(1).join(''),on):neutral(id,on);
 if(id==='sig_brace.1.a')f.s.units['N:rook'].position=P(0,1);
 if(id==='sig_link_line.3.a')f.s.units['N:rook'].position=P(-1,2);
 let b=f.b||{...f.c};delete b.circuitVariant;
 return {s:f.s,c:f.c,b,follow:follow(f,on)};
}
export {E,fixture,variants};
