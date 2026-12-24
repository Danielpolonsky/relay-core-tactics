import fs from 'node:fs';import assert from 'node:assert/strict';import {fixture,E,P} from './bloom-final-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const u=(id,field,on,off)=>({pool:'units',id,field,on,off}), p=(field,on,off)=>({pool:'players',id:'S',field,on,off});
const step=(actorId,q,r)=>({type:'basic',action:'step',actorId,path:[P(q,r)]}),end={type:'end'};
const U={
 // Fixed printed dose trades away damage: moving ram onto trap receives spores.
 'sig_vesper_seed.1.a':{cast:{targetId:'N:hook'},choice:{hex:P(0,-2)},follow:[end,step('N:ram',0,-2)],probes:[u('N:ram','spores',3,2),u('N:hook','health',1,0)],negative:[u('N:hook','health',0,0)]},
 // Trap transfers one dose to the adjacent infectee; a different ram enters with no spores.
 'sig_vesper_seed.3.a':{setup:f=>{f.J.position=P(3,-1);f.J.spores=0},cast:{targetId:'N:hook'},choice:{v:'N:zip'},follow:[end,step('N:ram',2,-1)],probes:[u('N:ram','spores',2,0),u('N:zip','spores',3,2)],negative:[u('N:hook','health',0,0)]},
 // Actual draw pile ordering: first choice leaves next-but-one at bottom rather than next.
 'sig_oracle_vision.1.a':{cast:{targetId:'N:hook'},choice:{index:0},probes:[p('drawPile',['S:c13','S:c7','S:c10','S:c6','S:c12','S:c9','S:c5'],['S:c5','S:c13','S:c7','S:c10','S:c6','S:c12','S:c9'])]},
 // Deferred draw on infected target's paid movement: actual six-card hand vs five.
 'sig_oracle_vision.3.b':{cast:{targetId:'N:hook'},choice:{},follow:[end,step('N:hook',0,-2)],probes:[p('hand',['S:c3','S:c11','S:c8','S:c2','S:c1','S:c5'],['S:c3','S:c11','S:c8','S:c2','S:c1'])],negative:[p('hand',['S:c3','S:c11','S:c8','S:c2','S:c1'],['S:c3','S:c11','S:c8','S:c2','S:c1'])]},
 // Ordinary lethal rupture and reduced lethal rupture both kill ram; next entrant gets only the retained spore.
 'sig_oracle_doom.2.a':{cast:{targetId:'N:ram'},choice:{},follow:[end,step('N:zip',1,-2)],probes:[u('N:zip','spores',3,2)],negative:[u('N:ram','health',0,0)]},
 // Existing husk converts expired pool into one shield; actual friendly entry.
 'sig_brood_pool.3.a':{cast:{hex:P(2,-1)},choice:{},follow:[step('S:vesper',2,-1)],probes:[u('S:vesper','shield',2,1)],negative:[u('S:vesper','shield',1,1)]},
 // Counterpoint holds three damage points; ram enters, shield spent rather than free damage now.
 'sig_brood_chorus.3.a':{cast:{targetId:'N:hook'},choice:{hex:P(0,-2),hold:'hit'},follow:[end,step('N:ram',0,-2)],probes:[u('N:ram','shield',0,3),u('N:hook','health',1,0)],negative:[u('N:hook','health',0,0)]},
};
function get(id,on){const x=U[id],f=fixture(id,{layout:x.layout??0,variant:x.variant??0,on});x.setup?.(f);return f;}
function cmds(id,on,positive){const x=U[id],f=get(id,on);return [{type:'play',mode:'printed',actorId:f.A.id,cardId:f.card,...x.cast,...(on&&positive?{bloomSpell:{id,...x.choice}}:{})},...(positive?x.follow??[]:x.negFollow??[])]}
const cases=Object.entries(U).filter(([id])=>!process.env.FOCUS||id===process.env.FOCUS).map(([id,x])=>{const pos=x.probes,neg=x.negative??pos.map(z=>({...z,on:z.off}));return {id,create:on=>get(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:pos.map(({pool,id,field})=>({pool,id,field})),active:pos.map(z=>z.on),control:pos.map(z=>z.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:neg.map(({pool,id,field})=>({pool,id,field})),active:neg.map(z=>z.off),control:neg.map(z=>z.off)}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
