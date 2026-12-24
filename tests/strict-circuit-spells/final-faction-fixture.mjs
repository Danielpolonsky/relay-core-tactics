import * as E from '../../dist/engine.js';import {fx as area} from './circuit-area-fixture.mjs';import {fixture as support} from './circuit-support-last-fixture.mjs';import {fx as rail} from './rail-spells-fixture.mjs';import {fx as move} from './circuit-movement-final-fixture.mjs';import {fx as third} from './circuit-signatures2-fixture.mjs';import{fixture as neutral}from './neutral-fixture.mjs';
const P=(q,r)=>({q,r}),end={type:'end'},step=(actorId,p)=>({type:'basic',action:'step',actorId,path:[p]}),jab=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
function fixture(id,on){
 let f,c,b,follow=[],baseFollow=null;
 if(id==='fac_discharge.3.b'||id==='fac_vent.2.b'){f=area(id,on);c=f.cmd;b=f.base;if(id==='fac_discharge.3.b'){f.s.units['S:volt'].position=P(-1,-3);f.s.buildings['S:gun'].position=P(-1,-2);f.s.units['N:ram'].position=P(0,-3);f.s.units['N:patch'].position=P(-2,1);follow=[{type:'structure',action:'fire',buildingId:'S:gun',actorId:'S:gun',targetId:'N:patch',dischargeAim:true}];baseFollow=[end];}else{f.s.units['S:patch'].position=P(1,1);f.s.units['N:zip'].position=P(0,1);}}
 if(id==='fac_reboot.2.b'){f=support(id,on);c=f.cmd;b=f.base;}
 if(id==='fac_rail.3.b'){f=rail(id,on);c=f.cmd;b={...c};delete b.railOrder;c.railOrder.via='S:spark';const s=f.s,a=s.units['S:spark'],n=s.units['N:zip'];a.position=P(2,-1);n.position=P(2,1);for(const u of [a,n]){u.deployments=1;u.health=E.unitMaxHealth(u);}follow=[{...jab('S:spark','N:zip'),railBreach:true}];baseFollow=[end];}
 if(id==='cmd_shove.3.b'){f=neutral(id,on);c=f.c;b=f.b;const u=f.s.units;u['S:patch'].position=P(-1,-2);u['N:patch'].position=P(0,-2);u['S:spark'].position=P(-2,-1);u['N:zip'].position=P(-2,1);c.shoveOrder.hex=P(-1,-1);follow=[{...jab('S:spark','N:zip'),sightOrder:'shove'}];baseFollow=[end];}
 if(id==='sig_volt_capacitor.1.b'){f=third('sig_volt_capacitor','1b',on);c=f.c;b={...c};delete b.circuitVariant;}
 if(id==='sig_bastion_siege.2.a'){f=move('sig_bastion_siege','2a',on);c=f.c;b={...c};delete b.circuitVariant;follow=[end,end];baseFollow=[end,{type:'structure',buildingId:'N:gun',action:'fire',targetId:'S:rook'}];}
 return{s:f.s,c,b,follow,baseFollow:baseFollow||follow};
}
export{E,fixture,end};
