import {make,E,S,P,end} from './structure-fixture.mjs';
const M={sourceTeam:'N',expiresAfterSourceTurn:10};
const spare=(f,h)=>{f.place('N:hook',-2,1);let card=Object.keys(f.s.cardInstances).find(k=>f.s.cardInstances[k].definitionId==='build_spore_organ'&&f.s.cardInstances[k].owner==='S');for(let z of ['hand','drawPile','discardPile'])f.s.players.S[z]=f.s.players.S[z].filter(k=>k!==card);f.s.buildings['S:fixture-organ']={id:'S:fixture-organ',characterId:'spore_organ',kind:'organ',isBuilding:true,team:'S',position:P(-1,0),health:h,shield:0,spores:0,mark:null,cardId:card,readyAtOwnerTurn:0};};
const setNorthCard=(f,id)=>{let card=Object.keys(f.s.cardInstances).find(k=>f.s.cardInstances[k].definitionId===id&&f.s.cardInstances[k].owner==='N');for(let z of ['hand','drawPile','discardPile'])f.s.players.N[z]=f.s.players.N[z].filter(k=>k!==card);f.s.players.N.hand.push(card);return card;};
const u=(id,field,on,off,before)=>({pool:'units',id,field,on,off,before}),b=(id,field,on,off,before)=>({pool:'buildings',id,field,on,off,before});
const V={
 // Root heals an adjacent living build by its printed two only if all crew full.
 'build_mycel_root.2.b':{prep:f=>{spare(f,2);return [end,end]},probes:[b('S:fixture-organ','health',4,2,2)]},
 // Husk spends one hull to intercept one of Hook's two-point Jab against organ.
 'sig_grafter_husk.1.a':{prep:f=>{spare(f,4);return [end,end,end,{type:'basic',actorId:'N:hook',action:'jab',targetId:'S:fixture-organ'}]},probes:[b('S:fixture-organ','health',3,2,4),b('S:b0','health',7,8,8)]},
 // Natural wither occurs at owner turn 4, then wounded Vesper takes one health by legal step.
 'sig_grafter_husk.1.b':{prep:f=>{f.unit('S:vesper').health=2;return[end,end,end,end,end,end,{type:'basic',actorId:'S:vesper',action:'step',path:[P(0,0)]}]},probes:[u('S:vesper','health',3,2,2),b('S:b0','position',null,null,P(0,0))]},
 // Evolved Husk withers on actual enemy entry, ordinary one remains.
 'sig_grafter_husk.2.a':{prep:f=>{f.place('N:zip',2,-1);return[end,end,end,{type:'basic',action:'step',actorId:'N:zip',path:[P(1,-1)]}]},probes:[b('S:b0','position',null,P(0,0),P(0,0))]},
 // Enemy at (-3,2) is two hexes from marked ally; three-point Crossfire becomes two, Husk pays one.
 'sig_grafter_husk.2.b':{prep:f=>{f.place('N:hook',-3,2);f.unit('S:vesper').mark=M;let card=setNorthCard(f,'cmd_bolt');return [end,end,end,{type:'play',mode:'printed',actorId:'N:hook',cardId:card,targetId:'S:vesper'}]},probes:[u('S:vesper','health',2,1,4),b('S:b0','health',7,8,8)]},
 // Organ with one HP is destroyed by enemy basic hit; Husk retires and wounded ally gains one.
 'sig_grafter_husk.3.a':{prep:f=>{spare(f,1);f.unit('S:vesper').health=1;return[end,end,end,{type:'basic',actorId:'N:hook',action:'jab',targetId:'S:fixture-organ'}]},probes:[u('S:vesper','health',2,1,1),b('S:b0','position',null,P(0,0),P(0,0)),b('S:fixture-organ','position',null,null,P(-1,0))]},
 // Ram's two four-point building Jabs KO eight-hull Husk before natural expiry; Ram infected once.
 'sig_grafter_husk.3.b':{prep:f=>{f.place('N:patch',0,-3);f.place('N:zip',3,-1);f.place('N:hook',-3,1);f.place('N:ram',1,-1);const j={type:'basic',actorId:'N:ram',action:'jab',targetId:'S:b0'};return[end,end,end,j,end,end,j]},probes:[u('N:ram','spores',1,0,0),b('S:b0','position',null,null,P(0,0))]},
};
function f(id,on){const x=make(id,on);x.commands=V[id].prep(x);return x}
const cases=Object.entries(V).map(([id,v])=>{const probes=v.probes.map(({pool,id,field})=>({pool,id,field}));return {id,create:on=>f(id,on).s,positive:{commands:(_s,on)=>{const x=f(id,on);return [x.build,...x.commands]},probes,active:v.probes.map(p=>p.on),control:v.probes.map(p=>p.off)},negative:{commands:(_s,on)=>[f(id,on).build],probes,active:v.probes.map(p=>p.before),control:v.probes.map(p=>p.before)}}});
export default {engine:E,rows:S.rows,rulesId:S.rules.id,cases,all:false};
