import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import * as BC from '../dist/progression/bloom-crew-complete.js';import * as BL from '../dist/progression/bloom-crew.js';
import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';import {CARD_RARITY,UNIT_RARITY} from '../dist/rarity.js';
const content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const pt=(q,r)=>({q,r}),co=p=>pt(...p),set=(...xs)=>new Set(xs),end={type:'end'};
function game(id,{roster=[],rosterN=[],cards=[],cardsN=[],on=true,coords={},prep=null,firstTeam='S',extras=[]}={}){
 const name=id.split('.')[0],team=[...new Set([name,...roster,'wisp','vesper','brood','prism'])].slice(0,4),nt=[...new Set([...rosterN,'maw','brood','vesper','wisp'])].slice(0,4);const common=(xs)=>xs.filter(x=>!x.startsWith('sig_'));
 const south=E.completeDeck({characters:team,commonCards:common(cards)}),north=E.completeDeck({characters:nt,commonCards:common(cardsN)});
 const pp={version:1,rulesId:'cabinet-15-draft-1',kind:'solo',cap:15,teams:{S:{[name]:{level:15,stats:{},hooks:on?Object.fromEntries([id,...extras].map(k=>['bespoke.'+k,true])):{},evolutions:on?[id,...extras]:[]}},N:{}}};
 let s=E.createMatch({south,north,objective:'assault',deploymentMode:'paid',progression:pp,firstTeam});for(const t of ['S','N']){s.players[t].turnsStarted=6;s.players[t].energy=6;}
 const aliases={a:'S:'+name,b:'S:'+team[1],h:'S:'+team[2],i:'S:'+team[3],v:'N:'+nt[0],z:'N:'+nt[1],w:'N:'+nt[2],y:'N:'+nt[3]};
 for(const [k,pos] of Object.entries(coords)){const u=s.units[aliases[k]];u.position=co(pos);u.health=E.unitMaxHealth(u);u.spores=0;u.deployments=1;}
 function stack(t,defs){const p=s.players[t],heap=[...p.hand,...p.drawPile,...p.discardPile];p.hand=[];p.discardPile=[];for(const d of defs){const j=heap.findIndex(x=>s.cardInstances[x].definitionId===d);assert.notEqual(j,-1,'card not in deck '+d);p.hand.push(heap.splice(j,1)[0]);}p.drawPile=heap;}
 stack('S',cards);stack('N',cardsN);
 const f={id,aliases,get s(){return s},u(k){return s.units[aliases[k]||k]||s.buildings[k];},card(d,t=s.activeTeam){return s.players[t].hand.find(id=>s.cardInstances[id].definitionId===d);},
 cmd(x){const before=JSON.stringify(s);const out=E.apply(s,x);assert.equal(JSON.stringify(s),before);assert.deepEqual(out,E.apply(JSON.parse(before),structuredClone(x)));E.invariants(out);s=out;return s;},
 end(){return f.cmd(end)},round(){f.end();return f.end()},jab(k,target){return f.cmd({type:'basic',action:'jab',actorId:aliases[k],targetId:aliases[target]||target});},
 move(k,...ps){return f.cmd({type:'basic',action:'step',actorId:aliases[k],path:ps.map(co)});},
 order(k){const o={type:'bloomOrder',actorId:aliases.a,choiceId:id,...(k?{targetId:aliases[k]||k}:{})};assert.ok(E.legalActions(s,{mode:'bloomOrder',actorId:aliases.a}).some(q=>JSON.stringify(q)===JSON.stringify(o)));f.cmd(o);assert.throws(()=>E.apply(s,o));},
 cast(k,d,tar,arg,raw={}){const cardId=f.card(d);assert.ok(cardId,'no card '+d);const cmd={type:'play',actorId:aliases[k],cardId,mode:'printed',...(Array.isArray(tar)?{hex:co(tar)}:tar?{targetId:aliases[tar]||tar}:{}),...(arg?{bloomCrew:{id,...arg}}:{}),...raw};if(arg){assert.ok(E.legalActions(s,{actorId:aliases[k],cardId,includeCrewEvolutions:true}).some(q=>JSON.stringify(q)===JSON.stringify(cmd)||Object.entries(cmd).every(([k,v])=>JSON.stringify(q[k])===JSON.stringify(v))),id+' variant not in public enumeration '+JSON.stringify(cmd));}
 const paid=s.players[s.activeTeam].energy-E.CA[d].energy;f.cmd(cmd);assert.equal(s.players[s.activeTeam].energy,paid);assert.ok(!s.players[s.activeTeam].hand.includes(cardId));},
 field(k){return f.u('a').bloomMemory?.[k]},};
 if(prep)prep(f);E.invariants(s);return f;
}
const duel={a:[0,0],v:[0,-1],b:[0,1],z:[1,-1],h:[-1,1]};
const spreadMap={a:[-1,0],v:[0,-1],z:[1,-1],w:[0,-2],b:[0,1]};
const p=k=>k&&[k.q,k.r];const val=(f,k)=>f.u(k).health,sh=(f,k)=>f.u(k).shield,sp=(f,k)=>f.u(k).spores;
const loss=(f,k,n=1)=>f.u(k).health-=n;
function host(f,kind,pos,{wound=0,until=0}={}){const def={husk:'living_husk',root:'mycel_root',organ:'spore_organ'}[kind],card={husk:'sig_grafter_husk',root:'build_mycel_root',organ:'build_spore_organ'}[kind];const b={id:'S:fixture-host',characterId:def,kind,isBuilding:true,team:'S',position:co(pos),health:E.CH[def].maxHealth-wound,shield:0,spores:0,mark:null,cardId:f.card(card),readyAtOwnerTurn:1,expiresAfterOwnerTurn:until};assert.ok(b.cardId);f.s.players.S.hand=f.s.players.S.hand.filter(x=>x!==b.cardId);f.s.buildings[b.id]=b;return b.id;}

export {game,E,pt,co,duel,spreadMap,host,loss,end};
