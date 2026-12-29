import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as E from '../dist/engine.js';import * as BL from '../dist/progression/bloom-crew.js';
const content=structuredClone(legacyFixture);E.configure(content);
const pt=(q,r)=>({q,r}),copy=structuredClone, end={type:'end'}, jab=(u,v)=>({type:'basic',action:'jab',actorId:u.id,targetId:v.id});
const use=(s,cmd)=>{const before=JSON.stringify(s),out=E.apply(s,cmd);assert.equal(JSON.stringify(s),before);assert.deepEqual(out,E.apply(JSON.parse(before),cmd));E.invariants(out);return out;};
function setup(id,enabled=true){
 const name=id.split('.')[0],roster=[...new Set([name,'brood','vesper','prism','oracle','wisp'])].slice(0,4),south=E.completeDeck({characters:roster,commonCards:['build_spore_organ']}),north=E.completeDeck({characters:['brood','prism','leech','maw']});
 const tr={version:1,rulesId:'bloom-public',kind:'solo',cap:15,teams:{S:{[name]:{level:15,stats:{},hooks:enabled?{['bespoke.'+id]:{}}:{},evolutions:enabled?[id]:[]}},N:{}}};
 let s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:tr});
 const a=s.units['S:'+name],b=s.units['S:'+roster[1]],h=s.units['S:'+roster[2]],v=s.units['N:maw'],z=s.units['N:prism'],w=s.units['N:brood'];
 for(const [x,q,r] of [[a,0,0],[b,0,1],[h,1,0],[v,0,-1],[z,1,-1],[w,-1,0]]){x.position=pt(q,r);x.health=E.unitMaxHealth(x);x.deployments=1;x.spores=0;}s.players.S.energy=6;
 return {s,a,b,h,v,z,w,id};
}
function organ(f,pos=pt(-1,1)){const b={...E.CH.spore_organ,id:'S:test-organ',characterId:'spore_organ',team:'S',position:pos,health:E.CH.spore_organ.maxHealth-1,readyAtOwnerTurn:0,shield:0,spores:0,deployments:1,kind:'organ',isBuilding:true};b.cardId=Object.keys(f.s.cardInstances).find(k=>f.s.cardInstances[k].definitionId==='build_spore_organ'&&f.s.cardInstances[k].owner==='S');for(const zone of ['hand','drawPile','discardPile'])f.s.players.S[zone]=f.s.players.S[zone].filter(k=>k!==b.cardId);f.s.buildings[b.id]=b;return b;}
function step(f,enabled,target=null){const o={type:'bloomOrder',actorId:f.a.id,choiceId:f.id,...(target?{targetId:target.id}:{})};
 if(!enabled){assert.throws(()=>E.apply(f.s,o));return f.s;}
 assert.ok(E.legalActions(f.s,{mode:'bloomOrder',actorId:f.a.id}).some(a=>JSON.stringify(o)===JSON.stringify(a)),f.id+' missing public legal option');let s=use(f.s,o);assert.throws(()=>E.apply(s,o));assert.equal(s.players.S.energy,f.s.players.S.energy);return s;}
const val=(yes)=>Number(!!yes);
function caseOf(id,prepare,play,verify){
 test(id+' | public legal action and apply: chosen, unchosen, deterministic replay',()=>{for(const enabled of [true,false]){
 const f=setup(id,enabled),to=prepare(f,enabled);let s=step(f,enabled,to);s=play(f,s,enabled);verify(f,s,enabled);}});}
const own=(f,s)=>use(s,jab(f.a,f.v)),defend=(f,s)=>use(use(s,end),jab(f.v,f.a)),next=(f,s)=>use(use(s,end),end);
caseOf('vesper.1.b',f=>{f.a.spores=2},own,(f,s,e)=>{assert.equal(s.units[f.a.id].spores,2-val(e));assert.equal(s.units[f.v.id].spores,val(!e));});
caseOf('stalker.1.b',f=>{f.v.spores=3},own,(f,s,e)=>{assert.equal(!!s.units[f.v.id].mark,e);assert.equal(s.units[f.v.id].spores,3);});
caseOf('oracle.1.b',f=>{f.v.spores=1;},own,(f,s,e)=>{assert.equal(!!s.units[f.v.id].mark,e);assert.equal(s.units[f.z.id].spores,val(!e));});
caseOf('eclipse.2.b',f=>{f.v.spores=f.z.spores=f.w.spores=3;},own,(f,s,e)=>assert.equal(!!s.units[f.v.id].mark,e));
caseOf('leech.1.b',f=>{f.a.health-=2;f.z.shield=1;return f.z;},own,(f,s,e)=>{assert.equal(s.units[f.z.id].shield,val(!e));assert.equal(s.units[f.a.id].health,f.a.health+(e?0:E.jabPower(f.a)));});
caseOf('maw.1.b',f=>{f.a.health-=3;f.v.health=E.jabPower(f.a)+1;},own,(f,s,e)=>{assert.equal(!!s.units[f.v.id].root,e);assert.equal(s.units[f.v.id].health,1);assert.equal(s.units[f.a.id].health,f.a.health+(e?0:3));});
for(const id of ['molt.1.b','carapace.1.b'])caseOf(id,f=>{f.a.spores=2;},defend,(f,s,e)=>{assert.equal(s.units[f.a.id].spores,2-val(e));assert.equal(s.units[f.a.id].health,f.a.health-E.jabPower(f.v)+val(!e));});
caseOf('thorn.1.b',f=>{f.v.shield=2;},defend,(f,s,e)=>{assert.equal(s.units[f.v.id].shield,1);assert.equal(s.events.some(x=>x.type==='counterfire'),!e);});
caseOf('mycel.1.b',f=>{f.b.health-=2;f.b.spores=2},next,(f,s,e)=>{assert.equal(s.units[f.b.id].spores,2-val(e));assert.equal(s.units[f.b.id].health,f.b.health+val(!e));});
caseOf('nexus.1.b',f=>{f.b.health-=2;f.b.mark={sourceTeam:'N',expiresAfterSourceTurn:10};},next,(f,s,e)=>{assert.equal(!!s.units[f.a.id].mark,e);assert.equal(!!s.units[f.b.id].mark,!e);if(e)assert.deepEqual(s.units[f.a.id].mark,f.b.mark);});
caseOf('grafter.1.b',f=>{f.host=organ(f);return f.host;},next,(f,s,e)=>{assert.equal(s.buildings[f.host.id].health,f.host.health+val(e));assert.equal(s.units[f.a.id].shield,val(!e));});
for(const id of ['vesper.2.a','brood.1.b'])caseOf(id,f=>{if(id.startsWith('brood'))f.v.spores=3;return f.z;},own,(f,s,e)=>assert.equal(s.units[f.z.id].spores,val(e)));
caseOf('vesper.2.b',f=>{f.b.spores=2;return f.b;},own,(f,s,e)=>{assert.equal(s.units[f.b.id].spores,2-val(e));assert.equal(s.units[f.v.id].spores,1);});
caseOf('vesper.3.b',f=>{f.v.spores=3;f.z.spores=1;return f.z;},own,(f,s,e)=>{assert.equal(!!s.units[f.z.id].mark,e);assert.equal(!!s.bloomMatchUses?.[f.a.id+':'+f.id],e);});
caseOf('leech.2.a',f=>{f.a.health--;f.b.spores=2;return f.b;},own,(f,s,e)=>{assert.equal(s.units[f.b.id].spores,2-val(e));assert.equal(s.units[f.a.id].health,f.a.health+val(!e));});
caseOf('leech.2.b',f=>{f.a.health--;},own,(f,s,e)=>assert.equal(!!s.units[f.a.id].bloomCounterWard,e));
caseOf('leech.1.a',()=>{},(f,s)=>defend(f,own(f,s)),(f,s,e)=>{assert.equal(s.units[f.a.id].health,f.a.health-E.jabPower(f.v)+val(e));assert.ok(!s.units[f.a.id].bloomLeechBank);});
caseOf('maw.1.a',f=>{f.b.health--;return f.b;},own,(f,s,e)=>assert.equal(s.units[f.b.id].health,f.b.health+val(e)));
caseOf('maw.2.a',f=>{f.a.health-=2;f.v.health=1;return f.b},own,(f,s,e)=>{assert.equal(s.units[f.a.id].health,f.a.health+val(!e));assert.equal(!!s.units[f.a.id].bloomMawBank,e);});
caseOf('oracle.2.a',f=>{f.v.spores=1;return f.z;},own,(f,s,e)=>{assert.equal(s.units[f.w.id].spores,val(!e));assert.equal(s.units[f.z.id].spores,1);});
caseOf('oracle.2.b',f=>{f.v.spores=1;f.old=f.s.players.S.drawPile.slice(0,2);},own,(f,s,e)=>assert.deepEqual(s.players.S.drawPile.slice(0,2),e?[...f.old].reverse():f.old));
caseOf('eclipse.1.b',f=>{f.v.spores=1;return f.z;},own,(f,s,e)=>{assert.equal(s.units[f.v.id].spores,val(!e));assert.equal(s.units[f.z.id].spores,1);assert.equal(s.units[f.w.id].spores,val(!e));});
caseOf('prism.2.b',f=>{f.v.spores=1;f.b.spores=2;return f.b;},own,(f,s,e)=>{assert.equal(s.units[f.b.id].spores,2-val(e));assert.equal(s.units[f.z.id].spores+s.units[f.w.id].spores,2+val(e));});
caseOf('thorn.2.a',()=>{},defend,(f,s,e)=>{assert.equal(!!s.units[f.v.id].root,e);assert.equal(s.units[f.v.id].health,f.v.health-val(!e));});
caseOf('thorn.3.b',f=>{f.z.root={untilOwnerTurn:9};return f.z},defend,(f,s,e)=>{assert.equal(s.units[f.z.id].health,f.z.health-val(e));assert.equal(s.units[f.v.id].health,f.v.health-val(!e));});
caseOf('mycel.1.a',f=>{f.b.health--;f.h.health--;return f.h;},next,(f,s,e)=>assert.equal(s.units[f.h.id].health,f.h.health+val(e)));
caseOf('mycel.2.a',f=>{f.host=organ(f);f.b.position=pt(-2,1);f.b.health-=2;return f.host},next,(f,s,e)=>assert.equal(s.units[f.b.id].health,f.b.health+val(e)));
caseOf('mycel.2.b',f=>{f.host=organ(f);f.a.shield=1;f.b.health--;},next,(f,s,e)=>{assert.equal(s.units[f.b.id].shield,val(e));assert.equal(s.units[f.b.id].health,f.b.health+val(!e));});
caseOf('nexus.2.a',f=>{f.a.shield=2;f.b.health--;},next,(f,s,e)=>{assert.equal(s.units[f.b.id].shield,e?2:0);assert.equal(s.units[f.b.id].health,f.b.health+val(!e));});
caseOf('nexus.2.b',f=>{f.a.shield=1;f.b.health-=3;},(f,s)=>next(f,next(f,s)),(f,s,e)=>{assert.equal(s.units[f.b.id].shield,val(e));assert.equal(s.units[f.b.id].health,f.b.health+2-val(e));});
caseOf('grafter.2.b',f=>{f.host=organ(f);f.a.shield=1;return f.b;},next,(f,s,e)=>{assert.equal(s.units[f.a.id].shield,e?0:2);assert.equal(s.units[f.b.id].shield,val(e));});
for(const id of ['molt.2.a','carapace.1.a','carapace.2.a'])caseOf(id,f=>{f.b.health--;f.v.position=pt(-1,1);return f.b},(f,s)=>use(use(s,end),jab(f.v,f.b)),(f,s,e)=>assert.equal(s.units[f.b.id].health,f.b.health-E.jabPower(f.v)+val(e)));
for(const id of ['molt.2.b','carapace.2.b'])caseOf(id,f=>{f.v=f.z;f.v.position=pt(-2,1);f.host=organ(f);return f.host},(f,s)=>use(use(s,end),jab(f.v,f.host)),(f,s,e)=>assert.equal(s.buildings[f.host.id].health,f.host.health-E.jabPower(f.v)+val(e)));
caseOf('stalker.2.b',f=>{f.v.health=1;},own,(f,s,e)=>assert.deepEqual(s.units[f.a.id].position,e?f.v.position:f.a.position));
for(const id of ['wisp.1.b','wisp.2.b'])caseOf(id,f=>{f.a.spores=2;if(id==='wisp.2.b'){f.host=organ(f,pt(-1,1));f.b.position=pt(-1,2);f.b.health--;return f.b;}},(f,s)=>use(s,{type:'basic',action:'step',actorId:f.a.id,path:[pt(-1,1+(id==='wisp.2.b'?1:0))].map(h=>id==='wisp.2.b'?pt(0,1):h)}),(f,s,e)=>{assert.equal(s.units[f.a.id].shield,val(!e));if(id==='wisp.1.b')assert.equal(s.units[f.a.id].spores,e?0:2);else assert.equal(s.units[f.b.id].shield,val(e));});
test('unavailable target or missing prerequisites falls through to normal printed infection; no enemy order',()=>{const f=setup('vesper.1.b');let s=step(f,true);let m=own(f,s);assert.equal(m.units[f.v.id].spores,1);assert.ok(!m.events.some(x=>x.type==='bloomEvolution'));let n=use(s,end);assert.throws(()=>E.apply(n,{type:'bloomOrder',actorId:f.a.id,choiceId:f.id}));});
test('armor interception + mastery protects only active still-adjacent guard target and never refunds a second hit',()=>{const f=setup('carapace.1.a');let t=f.a.training;f.a.training={...t,hooks:{...t.hooks,'bespoke.carapace.3.a':{}},evolutions:[...t.evolutions,'carapace.3.a']};f.v.position=pt(-1,1);let s=step(f,true,f.b);s=use(use(s,end),jab(f.v,f.b));assert.equal(s.units[f.a.id].bloomArmorAid,f.b.id);s=use(s,end);assert.equal(s.units[f.b.id].shield,1);assert.ok(!s.units[f.a.id].bloomArmorAid);});
import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';
import {composeMatch} from '../dist/progression/match.js';import {CARD_RARITY,UNIT_RARITY} from '../dist/rarity.js';
const gateRows=JSON.parse(fs.readFileSync(new URL('./progression-bloom-crew-gates.json',import.meta.url)));
for(const r of gateRows)for(const m of r.milestones)for(const c of m.choices){if(!BL.bloomDeltas[c.id]){c.hook='staging.unavailable';c.disabled=true;}}
const cat=compileCatalog({content,rows:gateRows,rules:{...MILESTONES,id:'bloom-designtest',costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)])),winsPerDrop:3,copiesPerDrop:2},rarities:{...CARD_RARITY,...UNIT_RARITY},allowedHooks:new Set(['staging.unavailable',...Object.values(BL.bloomDeltas).map(c=>c.hook)])});
for(const r of gateRows.filter(r=>r.kind==='crew'))test(r.id+' | catalog v3.2 milestones, effective cap and exact peer gate',()=>{const chars=[r.id,...content.characters.filter(c=>c.faction==='aliens'&&c.id!==r.id).map(c=>c.id)].slice(0,4),deck=E.completeDeck({characters:chars}),row=cat.byId[r.id];
 for(const m of row.milestones)for(const c of m.choices){if(c.disabled)continue;
 const check=(cap,lvl,peer,lives)=>{const p={items:{[r.id]:{level:lvl,unlockedEvolutions:[c.id]}}};for(const g of c.requires)p.items[g.id]={level:peer,unlockedEvolutions:[]};const tr=composeMatch(cat,{kind:'ranked',arenaId:'arena',arenaCaps:{arena:cap},profiles:{S:p,N:{items:{}}},allOwned:true,south:deck,north:deck});const s=E.createMatch({south:deck,north:deck,objective:'assault',progression:tr});assert.equal(BL.bloomHas(s.units['S:'+r.id],c.id),lives,'gate mismatch '+c.id);};
 const peer=Math.max(1,...c.requires.map(g=>g.level)),trigger=Math.max(peer,m.level);check(15,m.level-1,peer,false);check(trigger-1,15,15,false);check(trigger,m.level,peer,true);if(peer>1){check(15,15,peer-1,false);} }});
caseOf('maw.3.b',f=>{f.a.health-=4;f.v.shield=1;f.v.spores=2;},own,(f,s,e)=>{const v=s.units[f.v.id],a=s.units[f.a.id];assert.equal(v.shield,0);assert.equal(v.spores,2-val(e));assert.equal(v.health,f.v.health-2);assert.equal(a.health,f.a.health+(e?0:2));assert.equal(!!v.root,e);assert.equal(!!s.bloomMatchUses?.[f.a.id+':'+f.id],e);assert.equal(s.players.S.energy,5);if(e)assert.equal(v.root.untilOwnerTurn,s.players.N.turnsStarted+1);});
for(const [name,shield,hp,spores,root] of [['no prior shield',0,6,2,false],['exactly shield-only',3,6,2,false],['uninfected',1,6,0,false],['lethal',1,2,2,false],['already Rooted',1,6,2,true]])test('Starving Host guard: '+name+' keeps printed lifesteal and does not consume the match charge',()=>{const f=setup('maw.3.b');f.a.health-=5;f.v.shield=shield;f.v.health=hp;f.v.spores=spores;if(root)f.v.root={untilOwnerTurn:5};let s=own(f,step(f,true));assert.ok(!s.bloomMatchUses?.[f.a.id+':'+f.id]);assert.ok(!s.events.some(e=>e.type==='bloomEvolution'));assert.equal(s.units[f.a.id].health,f.a.health+Math.min(hp,Math.max(0,3-shield)));});
test('Starving Host cannot be armed a second time even on a new turn; stock hits still heal',()=>{const f=setup('maw.3.b');f.a.health-=5;f.v.shield=1;f.v.spores=2;let s=next(f,own(f,step(f,true)));s.units[f.v.id].shield=1;assert.ok(!E.legalActions(s,{mode:'bloomOrder',actorId:f.a.id}).some(x=>x.choiceId===f.id));assert.throws(()=>E.apply(s,{type:'bloomOrder',actorId:f.a.id,choiceId:f.id}));const hp=s.units[f.a.id].health,sp=s.units[f.v.id].spores;s=own(f,s);assert.equal(s.units[f.a.id].health,hp+2);assert.equal(s.units[f.v.id].spores,sp);});
