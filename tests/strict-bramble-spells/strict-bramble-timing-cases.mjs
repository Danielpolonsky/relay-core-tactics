import fs from 'node:fs';import assert from 'node:assert/strict';import {fx as common,E,P,O,U,V,J,A,W,mark,step,end,jab,go} from './bramble-common-fixtures.mjs';import {fx as owned} from './strict-bramble-owned-fixture.mjs';import {fx as supply} from './strict-bramble-supplies-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const p=(id,field,on,off)=>({pool:'units',id,field,on,off});const zone=P(2,-1),C='N:coil',D='S:dart',X='S:scrapper';
function put(s,key){for(const k of ['hand','drawPile','discardPile'])s.players.S[k]=s.players.S[k].filter(x=>x!==key);s.players.S.hand.push(key);}
const casesV={
 'sig_willow_rally.2.b':{fx:common,option:'brambleSpell',setup:f=>{delete f.cmd.targetId;f.o.u=U;f.u.health--;},p:[p(U,'health',3,4)],follow:[step(U,P(1,1))],final:[p(U,'health',4,4)]},
 'fac_picnic.2.a':{fx:supply,option:'supplyOrder',p:[p(U,'health',2,4)],follow:[step(U,P(1,1))],final:[p(U,'health',4,4)]},
 'sig_tuck_ransom.2.b':{fx:common,option:'brambleSpell',p:[p(A,'health',5,1)],follow:[end,step(A,zone)],final:[p(A,'health',1,1)]},
 'sig_nib_volley.3.a':{fx:common,option:'brambleSpell',setup:f=>f.o.p=zone,p:[p(A,'health',3,2)],follow:[end,step(A,zone)],final:[p(A,'health',2,2)]},
 'sig_nib_volley.3.b':{fx:common,option:'brambleSpell',setup:f=>{const c=Object.keys(f.s.cardInstances).find(i=>f.s.cardInstances[i].owner==='S'&&f.s.cardInstances[i].definitionId==='cmd_shove');put(f.s,c);f.follow={type:'play',actorId:O,cardId:c,targetId:A};},p:[p(A,'health',3,2)],follow:f=>[f.follow],final:[p(A,'health',2,2)]},
 'sig_flint_slingshot.3.b':{fx:owned,option:'bown',normal:{targetId:C},p:[p(C,'health',7,6)],follow:[end,step(C,P(0,-1))],final:[p(C,'health',6,6)]},
 'sig_maple_pantry.1.b':{fx:common,option:'brambleSpell',setup:f=>{f.cmd.targetId=U;f.u.health-=2;f.u.mark={...mark};f.u.spores=1;f.o.how='mark';},p:[p(U,'health',3,4),p(U,'spores',1,0)],followOn:[{type:'brambleRelease',actorId:U}],final:[p(U,'health',4,4),p(U,'spores',1,0)]}
};
function setup(id,on){const v=casesV[id],f=v.fx(id,on);v.setup?.(f);return f}
function cmd(f,id,on,use){const v=casesV[id];if(on&&use)return f.cmd;const c=v.fx===owned?{type:'play',actorId:f.a.id,cardId:f.cardId,mode:'printed',...v.normal}:{...f.cmd};delete c[v.option];return c}
function command(id,on,use){const v=casesV[id],f=setup(id,on),c=cmd(f,id,on,use);
 // Independent complete follow-through assertion, including control and active exact game commands, not a receipt substitute.
 let r=go(f.s,c);const follow=(typeof v.follow==='function'?v.follow(f):v.follow)||[];for(const a of [...follow,...(on&&use?v.followOn||[]:[])])r=go(r,a);
 for(const m of v.final)assert.deepEqual(r.units[m.id][m.field]??null,on&&use?m.on:m.off,id+' delayed resolution '+m.id+' '+m.field);
 return c;
}
const cases=Object.entries(casesV).map(([id,v])=>({id,create:on=>setup(id,on).s,positive:{commands:(_s,on)=>[command(id,on,true)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.on),control:v.p.map(x=>x.off)},negative:{commands:(_s,on)=>[command(id,on,false)],probes:v.p.map(({pool,id,field})=>({pool,id,field})),active:v.p.map(x=>x.off),control:v.p.map(x=>x.off)}}));
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
