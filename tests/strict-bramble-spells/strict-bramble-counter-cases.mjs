import fs from 'node:fs';import {fx,E,P,O,U,V,J,A,W,mark,step,end,jab} from './bramble-common-fixtures.mjs';import {fx as owned} from './strict-bramble-owned-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const u=(id,field,on,off)=>({pool:'units',id,field,on,off});
function take(f,team,id){const p=f.s.players[team],key=Object.keys(f.s.cardInstances).find(x=>f.s.cardInstances[x].definitionId===id&&f.s.cardInstances[x].owner===team);for(const zone of ['hand','drawPile','discardPile'])p[zone]=p[zone].filter(x=>x!==key);p.hand.push(key);return key;}
const shove={type:'play',actorId:A,cardId:'N:c10',targetId:U};
const entries={
 'sig_hazel_feast.3.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;take(f,'N','cmd_shove');},follow:[end,shove],p:[u(U,'position',P(1,0),P(1,1)),u(U,'shield',0,1)]},
 'sig_willow_rally.1.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;take(f,'N','cmd_shove');},follow:[end,shove],p:[u(U,'position',P(1,0),P(1,1))]},
 'sig_willow_rally.2.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;},p:[u(U,'health',3,4)]},
 'sig_tuck_ransom.3.a':{setup:f=>{f.t.health=1;f.o.u=U;},p:[u(A,'health',1,0)]},
 'sig_kingnut_crown.1.a':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.mark={...mark};f.o.direction=0;},p:[u(U,'mark',null,mark)]},
 'sig_kingnut_crown.3.b':{setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;f.s.units[V].position=P(1,1);f.o.v=V;},follow:[step(U,P(0,1))],p:[u(U,'shield',0,1),u(V,'shield',1,0)]},
};
function setup(id,on){let f=fx(id,on);entries[id].setup(f);return f}
function cmds(id,on,yes,follow){const f=setup(id,on),c={...f.cmd};if(!on||!yes)delete c.brambleSpell;return [c,...(follow?entries[id].follow||[]:[])];}
const cases=Object.entries(entries).filter(([id])=>!['sig_willow_rally.2.b','sig_tuck_ransom.3.a'].includes(id)).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>cmds(id,on,false,true),probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
