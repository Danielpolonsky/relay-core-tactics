import fs from 'node:fs';import assert from 'node:assert/strict';import {fixture,E,P} from './bloom-root-follow-fixture.mjs';
const stage=JSON.parse(fs.readFileSync(new URL('../../private-progression/strict-stage.json',import.meta.url)));
const u=(id,field,on,off)=>({pool:'units',id,field,on,off}), M={sourceTeam:'N',expiresAfterSourceTurn:10},newMark={sourceTeam:'N',expiresAfterSourceTurn:2};
const step=(actorId,q,r)=>({type:'basic',action:'step',actorId,path:[P(q,r)]}),end={type:'end'};
const setDischarge=f=>{const s=f.s;let c=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='N'&&s.cardInstances[k].definitionId==='fac_discharge');let p=s.players.N;p.drawPile=p.drawPile.filter(x=>x!==c);if(!p.hand.includes(c))p.hand.push(c);f.F.position=P(-2,1);f.F.health=6;f.G.mark=null};
const discharge={type:'play',mode:'printed',cardId:'N:c3',actorId:'N:hook',targetId:'S:thorn'};
const choices={
 // KO trap remains in the vacated cell, actual next legal paid entrant receives one spore.
 'sig_vesper_seed.3.b':{cast:{targetId:'N:hook'},choice:{},edit:f=>f.T.root=null,follow:[end,step('N:patch',-1,-1)],probes:[u('N:patch','spores',1,0)],negative:[u('N:hook','health',0,0)]},
 // Dormant payload is transferred only on actual entry rather than spreading to every neighbor.
 'sig_vesper_bloom.3.a':{cast:{targetId:'N:ram'},choice:{},follow:[end,step('N:ram',2,-2),step('N:zip',1,-2)],probes:[u('N:ram','spores',1,2),u('N:patch','spores',0,3),u('N:zip','spores',3,3)],negative:[u('N:patch','spores',3,3)],extra:s=>assert.equal(s.units['N:zip'].spores,2)},
 // Prophecy's warned Ram survives the initial reduced hit, then the actual move triggers bonus lethal damage.
 'sig_oracle_doom.3.a':{cast:{targetId:'N:ram'},choice:{},probes:[u('N:ram','health',1,0),u('N:ram','shield',0,0)],negative:[u('N:ram','health',0,0)],supplement:[end,step('N:ram',2,-2)],verify:s=>assert.equal(s.units['N:ram'].health,0)},
 // Early Veil resists an actual new Mark delivered by hostile Shared Discharge.
 'sig_wisp_veil.2.a':{cast:{targetId:'S:prism'},choice:{},northCommon:['fac_discharge'],edit:setDischarge,follow:[end,discharge],probes:[u('S:prism','mark',null,newMark)],negative:[u('S:prism','mark',null,null)]},
 // Beacon redirects the entire printed shield parcel to the linked adjacent ally after actual Mark interception.
 'sig_wisp_veil.3.a':{cast:{targetId:'S:prism'},choice:{v:'S:vesper'},northCommon:['fac_discharge'],edit:setDischarge,follow:[end,discharge],probes:[u('S:vesper','shield',3,0),u('S:prism','shield',2,3),u('S:prism','mark',null,newMark)],negative:[u('S:prism','shield',3,3)]},
 // Field cleanse waits until ally actually enters, then removes its mark instead of cleansing the first recipient.
 'sig_wisp_veil.2.b':{cast:{targetId:'S:prism'},choice:{},edit:f=>{f.A.root=null;f.G.root=null},follow:[step('S:prism',-1,2),step('S:vesper',-1,1)],probes:[u('S:vesper','mark',null,M),u('S:prism','mark',M,null)],negative:[u('S:prism','mark',null,null)]},
 // Wounded incoming ally receives the delayed cleanse, preserving the first recipient's prior mark.
 'sig_wisp_veil.3.b':{cast:{targetId:'S:prism'},choice:{},edit:f=>{f.A.root=null;f.G.root=null},follow:[step('S:prism',-1,2),step('S:vesper',-1,1)],probes:[u('S:vesper','mark',null,M),u('S:prism','mark',M,null)],negative:[u('S:prism','mark',null,null)]},
 // Ally trap shields the legal friendly entrant rather than applying enemy spores.
 'sig_brood_pool.1.a':{cast:{hex:P(0,-2)},choice:{},edit:f=>{f.F.position=P(-1,-2);f.F.shield=0},follow:[step('S:vesper',0,-2)],probes:[u('S:vesper','shield',3,0)],negative:[u('S:vesper','shield',0,0)]},
 // Ground Watch gives up one spore; hostile runner's entry grants two instead of three.
 'sig_brood_pool.1.b':{cast:{hex:P(2,-1)},choice:{v:'S:vesper'},edit:f=>{f.V.spores=0},follow:[end,step('N:zip',2,-1)],probes:[u('N:zip','spores',2,3)],negative:[u('N:zip','spores',0,0)]},
 // Origin trap arms when Brood leaves. No stock trap may be placed underneath crew.
 'sig_brood_pool.2.a':{cast:{hex:P(0,0)},alt:{hex:P(0,-2)},choice:{},edit:f=>{f.T.root=null},follow:[step('S:brood',0,1),end,step('N:patch',0,0)],probes:[u('N:patch','spores',3,0)],negative:[u('N:patch','spores',0,0)]},
 // Host Watch extends legal range by a hex, and the particular infected enemy receives the dose.
 'sig_brood_pool.2.b':{cast:{hex:P(1,-3)},alt:{hex:P(0,-2)},choice:{v:'N:ram'},edit:f=>{f.J.spores=1;f.J.root=null},follow:[end,step('N:ram',1,-3)],probes:[u('N:ram','spores',3,1)],negative:[u('N:ram','spores',1,1)]},
 // Expiry with no entrant transfers one existing spore from adjacent ally; five actual pass orders.
 'sig_brood_pool.3.b':{cast:{hex:P(2,-1)},choice:{v:'S:vesper',w:'N:patch'},follow:[end,end,end,end,end],probes:[u('S:vesper','spores',1,2),u('N:patch','spores',3,2)],negative:[u('S:vesper','spores',2,2)]},
 // Delay three damage until the actual designated enemy crosses the chosen neighboring hex.
 'sig_brood_chorus.2.b':{cast:{targetId:'N:hook'},choice:{hex:P(0,-2)},edit:f=>{f.W.health=6;f.W.shield=0},follow:[end,step('N:hook',0,-2)],probes:[u('N:hook','health',3,3),u('N:hook','spores',3,0)],negative:[u('N:hook','health',3,3)]},
 // Shield spent for actual swap with ally rather than blink to ordinary legal free cell.
 'sig_wisp_rift.2.a':{variant:1,cast:{hex:P(1,0)},alt:{hex:P(0,-2)},choice:{v:'S:vesper'},probes:[u('S:wisp','position',P(1,0),P(0,-2)),u('S:vesper','position',P(0,0),P(1,0)),u('S:wisp','shield',0,1)],negative:[u('S:wisp','position',P(0,-2),P(0,-2))]},
};
function get(id,on){const x=choices[id],f=fixture(id,{layout:x.layout??0,variant:x.variant??0,on,northCommon:x.northCommon??[]});x.edit?.(f);return f;}
function cmd(id,on,selected){const x=choices[id],f=get(id,on);return {type:'play',mode:'printed',actorId:f.A.id,cardId:f.card,...(on&&selected?x.cast:x.alt??x.cast),...(on&&selected?{bloomSpell:{id,...x.choice}}:{})}}
function cmds(id,on,positive){const x=choices[id];return [cmd(id,on,positive),...(positive?x.follow??[]:[])]}
const cases=Object.entries(choices).filter(([id])=>!process.env.FOCUS||id===process.env.FOCUS).map(([id,x])=>{
 if(x.alt)assert.throws(()=>E.apply(get(id,false).s,{...cmd(id,false,false),...x.cast}));
 if(x.supplement){let s=E.apply(get(id,true).s,cmd(id,true,true));for(let c of x.supplement){s=E.apply(JSON.parse(JSON.stringify(s)),c);E.invariants(s)}x.verify(s)}
 if(x.extra){let s=E.apply(get(id,true).s,cmd(id,true,true));for(let c of x.follow.slice(0,-1))s=E.apply(s,c);x.extra(s)}
 const pos=x.probes,neg=x.negative;return {id,create:on=>get(id,on).s,positive:{commands:(_s,on)=>cmds(id,on,true),probes:pos.map(({pool,id,field})=>({pool,id,field})),active:pos.map(z=>z.on),control:pos.map(z=>z.off)},negative:{commands:(_s,on)=>cmds(id,on,false),probes:neg.map(({pool,id,field})=>({pool,id,field})),active:neg.map(z=>z.off),control:neg.map(z=>z.off)}}});
export default {engine:E,rows:stage.rows,rulesId:stage.rules.id,cases,all:false};
