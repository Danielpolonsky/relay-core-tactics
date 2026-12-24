import * as E from '../../dist/engine.js';import {fx as rail} from './rail-spells-fixture.mjs';import {fx as move} from './circuit-movement-final-fixture.mjs';import {fx as third} from './circuit-signatures2-fixture.mjs';import {fixture as neutral} from './neutral-fixture.mjs';
const end={type:'end'},P=(q,r)=>({q,r});
function fixture(id,on){
 let f,b;
 if(id.startsWith('fac_rail')){f=rail(id,on);b={...f.cmd};delete b.railOrder;return {s:f.s,c:f.cmd,b};}
 if(id==='cmd_shove.1.b'||id==='cmd_repair.2.a'){f=neutral(id,on);return {s:f.s,c:f.c,b:f.b};}
 const [card,a,k]=id.split('.');f=(card==='sig_grapple'||card==='sig_slipstream'?third:move)(card,a+k,on);
 b={...f.c};delete b.circuitVariant;return{s:f.s,c:f.c,b};
}
export {E,fixture,end};
