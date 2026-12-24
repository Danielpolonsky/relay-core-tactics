// Actual antecendent paid actions earn the private receipts through normal
// gameplay. No rime tickets are pre-seeded. Board probes follow final use.
import fs from 'node:fs';
import A from 'node:assert/strict';
import {fx,xy,E,ice,cast,jab,step} from './strict-rime-crew-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url)));
const end={type:'end'},tag=(c,id,p={})=>({...c,rime:{id,...p}});
const deploy=(s,id,q,r)=>{const u=s.units[id];u.position=xy(q,r);u.health=E.unitMaxHealth(u);u.deployments=1;u.chill=0;u.frozen=null;return u;};
const draw=(s,t,def)=>{const k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===t&&s.cardInstances[k].definitionId===def);A.ok(k,def);for(const z of ['hand','drawPile','discardPile'])s.players[t][z]=s.players[t][z].filter(x=>x!==k);s.players[t].hand.push(k);return k;};
function setup(id,on){const f=fx(id,[],on),{s,u,h,z,y,t,g}=f;
 if(id.startsWith('hail.')){t.position=xy(1,0);h.position=xy(0,2);g.position=xy(3,-2);draw(s,'S','sig_hail_storm');}
 if(id==='flurry.3.a'){h.position=xy(0,2);t.position=xy(1,0);draw(s,'S','sig_flurry_pounce');}
 if(id==='flurry.2.b'){h.position=xy(0,2);z.position=xy(-2,2);y.position=xy(-3,2);t.position=xy(1,-1);g.position=xy(0,0);ice(s,t);deploy(s,'N:volt',1,1);}
 if(id==='sleet.1.a'){draw(s,'S','sig_sleet_feather');draw(s,'S','cmd_shove');}
 if(id==='snowcap.2.b'){u.chill=1;u.health-=2;h.chill=1;draw(s,'S','sig_snowcap_cocoa');draw(s,'S','sig_drift_froststep');}
 if(id==='drift.3.a'){h.position=xy(2,-1);z.position=xy(0,-1);y.position=xy(-3,2);t.position=xy(0,0);draw(s,'S','sig_drift_skate');}
 return f;}
function moves(id,on){const f=setup(id,true),{s,u,h,z,t,g}=f;
 if(id.startsWith('hail.')){const c=cast(f,'sig_hail_storm');return [jab(u,t),on?tag(c,id,id==='hail.3.b'?{hex:xy(2,-1)}:{}):c];}
 if(id==='flurry.3.a'){const c={...cast(f,'sig_flurry_pounce'),path:[u.position]};return [jab(u,t),step(u,xy(1,1)),on?tag(c,id,{targetId:t.id}):c];}
 if(id==='flurry.2.b')return [on?tag(step(u,xy(1,0)),id):step(u,xy(1,0)),jab(u,g),end,{type:'basic',action:'step',actorId:'N:volt',path:[xy(0,1)]}];
 if(id==='sleet.1.a'){const c=cast(f,'sig_sleet_feather',t),push={type:'play',actorId:u.id,cardId:draw(s,'S','cmd_shove'),targetId:t.id};return [jab(u,t),push,on?tag(c,id):c,end,step(g,xy(0,0))];}
 if(id==='snowcap.2.b'){const c=cast(f,'sig_snowcap_cocoa',h);return [on?tag(c,id):c,{...cast(f,'sig_drift_froststep'),hex:xy(1,1)}];}
 if(id==='drift.3.a'){const c={...cast(f,'sig_drift_skate'),path:[xy(2,-1),xy(3,-1)]},order=[step(u,xy(1,0),xy(1,-1)),on?tag(c,id,{targetId:h.id}):c,step(z,xy(1,-1))],lane=step(h,xy(1,-1),xy(1,0));let stock=setup(id,false).s;for(const x of [order[0],c,order[2]])stock=E.apply(stock,x);A.throws(()=>E.apply(stock,lane),'occupied midcell not gated');return [...order,on?{...lane,rimeLane:u.id}:step(h,xy(1,0))];}
 throw Error(id);
}
const specs={
 'hail.1.a':[['N:coil','health',6,7],['N:coil','chill',1,0]],
 'hail.3.a':[['N:ram','health',5,4],['N:ram','chill',1,2],['N:coil','health',6,7]],
 'hail.3.b':[['N:coil','health',6,7],['N:coil','chill',1,0]],
 'flurry.3.a':[['N:ram','chill',1,2]],
 'flurry.2.b':[['N:volt','chill',1,0],['N:coil','chill',0,1]],
 'sleet.1.a':[['N:coil','chill',2,0]],
 'snowcap.2.b':[['S:snowcap','health',5,4]],
 'drift.3.a':[['S:drift','shield',0,1],['S:sleet','shield',1,0],['S:sleet','position',xy(1,0),xy(1,0)]],
};
const cases=Object.entries(specs).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_,on)=>moves(id,on),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[2]),control:v.map(x=>x[3])},negative:{commands:()=>moves(id,false),probes:v.map(([id,field])=>({pool:'units',id,field})),active:v.map(x=>x[3]),control:v.map(x=>x[3])}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
