import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {generalChoices} from '../dist/progression/generals.js';import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';
const E=await import(process.env.RELAY_GENERAL_ENGINE||'../dist/engine.js'), content=structuredClone(legacyFixture);E.configure(content);
const ids=['mechanarch','matriarch','kingbriar','wintermere'], limits=[[4,8,15],[4,8,15],[5,10,15],[5,10,15]], rosters=[['spark','zip','patch','coil'],['vesper','mycel','leech','wisp'],['flint','scout','oak','pip'],['flurry','sleet','snowcap','icicle']];
const r={...(await import('../dist/progression/tuning.js')).STAGING_RULES,id:'generalsProof',winsPerDrop:3,copiesPerDrop:2,costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)]))};
const curves=(base,at,mid,at2,end)=>Array.from({length:15},(_,i)=>i+1>=at2?end:i+1>=at?mid:base);
const growth=(path,values)=>({label:path,path,values});
const rows=ids.map((id,i)=>({id,kind:'general',name:content.generals.find(g=>g.id===id).name,ownerId:null,faction:content.generals.find(g=>g.id===id).faction,rarity:'legendary',
 grows:[growth('maxHealth',curves(12,6,13,12,14)),...(i===0?[growth('ability.ops.0.amount',curves(1,4,2,11,3))]:i===1?[growth('basicAttack',curves(1,8,2,15,2)),growth('progression.stripOnSaturatedSpore',curves(0,12,1,15,1))]:i===2?[growth('ability.ops.1.amount',curves(1,5,2,12,3))]:[growth('basicAttack',curves(2,10,3,15,3))])],milestones:limits[i].map((level,j)=>({id:id+'.'+(j+1),level,name:'Milestone '+(j+1),choices:['a','b'].map(k=>({...generalChoices[id+'.'+(j+1)+'.'+k],params:{}}))}))}));
const cat=compileCatalog({content,rows,rules:r,rarities:Object.fromEntries(ids.map(id=>[id,'legendary'])),allowedHooks:new Set(Object.values(generalChoices).map(x=>x.hook))});
const hex=(q,r)=>({q,r}), positions=[hex(-1,2),hex(0,2),hex(-2,3),hex(-3,3),hex(0,1),hex(-1,1),hex(1,0),hex(1,-1)];
const southDeck=i=>E.completeDeck({generalId:ids[i],characters:rosters[i],commonCards:i===0?['build_relay_pylon']:i===1?['build_spore_organ']:[]});
const northDeck=E.completeDeck({generalId:'mechanarch',characters:['spark','zip','patch','coil'],commonCards:['cmd_shove','cmd_swap']});
function selected(i,bits){return Array.from({length:3},(_,j)=>ids[i]+'.'+(j+1)+'.'+(((bits>>j)&1)?'b':'a'));}
function start(i,bits=0,cap=15,opposing=northDeck){const id=ids[i],south=southDeck(i),sel=selected(i,bits);const progression=composeMatch(cat,{kind:'ranked',arenaId:'test',arenaCaps:{test:cap},south,north:opposing,allOwned:true,profiles:{S:{generals:{[id]:{level:15,unlockedEvolutions:sel}}},N:{generals:{}}}});
 const s=E.createMatch({objective:'assault',south,north:opposing,deploymentMode:'paid',progression});const g='S:'+id, [a,b,c,d]=rosters[i].map(x=>'S:'+x), [f,h,j,k]=opposing.characters.map(x=>'N:'+x);
 s.units[g].position=hex(-1,3);[a,b,c,d,f,h,j,k].forEach((u,j)=>{s.units[u].position=positions[j];s.units[u].health=E.unitMaxHealth(s.units[u]);s.units[u].deployments=1;});s.players.S.energy=6;E.invariants(s);return {s,g,a,b,c,d,f,h,j,k};}
function act(s,c){E.invariants(s);const j=JSON.stringify(s),q=E.apply(s,c);assert.equal(JSON.stringify(s),j,'immutable');assert.deepEqual(q,E.apply(JSON.parse(j),JSON.parse(JSON.stringify(c))),'JSON replay');E.invariants(q);return q;}
function bad(s,c){const j=JSON.stringify(s);assert.throws(()=>E.apply(s,c));assert.equal(JSON.stringify(s),j);}
const end=s=>act(s,{type:'end'}),step=(s,u,...path)=>act(s,{type:'basic',action:'step',actorId:u,path}),jab=(s,a,t)=>act(s,{type:'basic',action:'jab',actorId:a,targetId:t});
function cardInHand(s,team,def){const p=s.players[team],k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===def);assert.ok(k,def);if(!p.hand.includes(k)){for(const row of ['drawPile','discardPile'])p[row]=p[row].filter(id=>id!==k);p.hand.push(k);}return k;}
function withBuilding(z,card,position){const {s,d}=z;s.units[d].position=hex(-2,2);const b=act(s,{type:'play',actorId:d,cardId:cardInHand(s,'S',card),hex:position});Object.assign(z,{s:b});const building=E.structures(b,'S')[0];building.readyAtOwnerTurn=b.players.S.turnsStarted;b.players.S.energy=6;return building.id;}
const fixture=(id,chosenBits=null,cap=15)=>{const [owner,m,k]=id.split('.'),i=ids.indexOf(owner),bits=chosenBits??(k==='b'?(1<<(Number(m)-1)):0),z=start(i,bits,cap,id==='mechanarch.2.b'?E.completeDeck({generalId:'kingbriar',characters:rosters[2],commonCards:['sig_burrow_trap']}):northDeck),{g,a,b,c,d,f,h}=z;
 if(id==='mechanarch.2.b'){let n=end(z.s);n=act(n,{type:'play',actorId:h,cardId:cardInHand(n,'N','sig_burrow_trap'),hex:hex(-2,2)});z.s=end(n);z.s.players.S.energy=6;}
 let target=a,p={id};
 switch(id){
 case 'mechanarch.1.a':case 'mechanarch.3.a':case 'kingbriar.3.a':p.secondId=b;break;
 case 'mechanarch.2.a':case 'mechanarch.3.b':case 'matriarch.2.a':{z.s.units[c].position=hex(-3,4);const building=withBuilding(z,i===1?'build_spore_organ':'build_relay_pylon',hex(-2,3));if(id==='mechanarch.3.b')target=building;else{p.secondId=building;target=i===1?h:a;}break;}
 case 'matriarch.1.a':case 'wintermere.1.a':target=f;p.secondId=h;break;
 case 'matriarch.1.b':target=null;p.hex=hex(-2,4);break;
 case 'matriarch.2.b':z.s.units[f].spores=1;target=f;break;
 case 'matriarch.3.a':target=f;p.secondId=a;z.s.units[a].spores=1;break;
 case 'matriarch.3.b':{z.s.units[d].position=hex(-2,2);z.s.units[f].position=hex(-1,1);z.s.units[h].position=hex(0,1);const k=withBuilding(z,'build_spore_organ',hex(-2,1));target=f;z.s.units[f].spores=2;p.secondId=k;break;}
 case 'kingbriar.1.a':z.s.units[a].basicMoveTurn=z.s.globalTurn;p.secondId=b;break;
 case 'kingbriar.1.b':z.s.units[a].mark={sourceTeam:'N',expiresAfterSourceTurn:2};break;
 case 'kingbriar.2.a':p.secondId=c;z.s.units[a].basicMoveTurn=z.s.globalTurn;break;
 case 'wintermere.1.b':target=f;p.hex=hex(1,1);break;
 case 'wintermere.2.a':target=f;p.secondId=h;z.s.units[h].chill=1;break;
 case 'wintermere.2.b':target=f;z.s.units[f].warm={untilOwnerTurn:2};break;
 case 'wintermere.3.a':target=f;break;
 case 'wintermere.3.b':target=f;p.secondId=b;z.s.units[b].chill=2;break;
 }
 const action={type:'general',actorId:g,...(target?{targetId:target}:{}),generalEvolution:p};return {...z,t:target,other:p.secondId,action};};
const stable=x=>JSON.stringify(x),hasEvent=(s,t,u)=>(s.events||[]).some(e=>e.type===t&&(!u||e.unitId===u));
for(const [id,definition] of Object.entries(generalChoices))test(id+' '+definition.name+' : real E.apply, legal variant, charging, replay, bad actors and cap',()=>{
 const z=fixture(id),{s,g,t,a,b,c,f,h,other,action}=z;const qi=s.players.S.energy,price=E.CH[s.units[g].characterId].ability.energy;
 const choices=E.legalActions(s,{mode:'general',actorId:g});assert(choices.some(x=>stable(x)===stable(action)),'legalActions must return real variant');const q=act(s,action),u=q.units;
 assert.equal(q.players.S.energy,qi-price);assert.equal(q.units[g].generalAbilityTurn,q.globalTurn);assert(hasEvent(q,'royalEvolution',g));bad(q,action);
 let wrong=structuredClone(s);wrong.players.S.energy=price-1;bad(wrong,action);bad(s,{...action,generalEvolution:{...action.generalEvolution,nonexistent:1}});bad(s,{...action,generalEvolution:{...action.generalEvolution,id:id.slice(0,-1)+(id.endsWith('a')?'b':'a')}});
 switch(id){
 case 'mechanarch.1.a':assert.equal(u[a].shield,3);assert.equal(u[a].power||0,0);assert.equal(u[b].power,1);break;
 case 'mechanarch.1.b':{assert.equal(u[a].shield,3);assert.equal(u[a].power||0,0);let n=end(q);n.units[b].position=hex(1,1);n.units[h].position=hex(0,2);const push=cardInHand(n,'N','cmd_shove');const pos={...n.units[a].position};n=act(n,{type:'play',actorId:h,targetId:a,cardId:push});assert.deepEqual(n.units[a].position,pos);assert(hasEvent(n,'royalSteadfast',a));assert(!n.units[a].royalOrders?.steadfast);break;}
 case 'mechanarch.2.a':assert.equal(u[t].power,1);assert.equal(u[t].shield,3);wrong=structuredClone(s);wrong.buildings[other].readyAtOwnerTurn=99;bad(wrong,action);break;
 case 'mechanarch.2.b':{const before=q.units[h].health;let n=step(q,a,hex(-2,2));assert(hasEvent(n,'royalStandbyHit',a));assert.equal(before-n.units[h].health,2);break;}
 case 'mechanarch.3.a':{let n=step(q,a,hex(-2,2));assert(hasEvent(n,'royalPowerRelayed',a));assert(!n.units[a].royalOrders?.packet);assert(n.units[b].royalOrders?.packet);n=jab(n,b,f);assert(hasEvent(n,'royalCircuitHit',b));assert(!n.units[b].royalOrders?.packet);break;}
 case 'mechanarch.3.b':case 'matriarch.3.b':{const k=id.startsWith('matriarch')?other:t;assert(q.buildings[k].royalOrders.guard);assert.equal(q.buildings[k].shield||0,0);if(id.startsWith('matriarch'))assert.equal(u[t].spores,3);let n=end(q);n.units[h].position=E.dirs.map(d=>E.add(n.buildings[k].position,d)).find(p=>E.free(n,p)||E.eq(p,n.units[h].position));const hp=n.buildings[k].health;n=jab(n,h,k);assert(hasEvent(n,'royalGuard',k));assert(!n.buildings[k].royalOrders.guard);assert(n.buildings[k].health>=hp-E.CH[n.units[h].characterId].basicAttack+1);break;}
 case 'matriarch.1.a':assert.equal(u[t].spores,1);assert.equal(u[other].spores,1);break;
 case 'matriarch.1.b':case 'wintermere.1.b':{const p=action.generalEvolution.hex;assert(q.zones.some(z=>z.royalRune));if(id.startsWith('winter'))assert.equal(u[t].chill,1);let n=end(q);if(id.startsWith('matriarch'))n.units[h].position=hex(-1,4);else n.units[h].position=hex(0,2),n.units[b].position=hex(-2,2);n=step(n,h,p);assert.equal(n.units[h][id.startsWith('matriarch')?'spores':'chill'],id.startsWith('matriarch')?2:1);assert.equal(n.zones.filter(z=>z.royalRune).length,0);break;}
 case 'matriarch.2.a':assert.equal(u[t].spores,2);wrong=structuredClone(s);wrong.buildings[other].readyAtOwnerTurn=99;bad(wrong,action);break;
 case 'matriarch.2.b':{assert.equal(u[t].spores,1);let n=end(q);n=step(n,t,hex(1,1));assert.equal(n.units[t].spores,3);assert(hasEvent(n,'royalHostTriggered',t));break;}
 case 'matriarch.3.a':assert.equal(u[a].spores,0);assert.equal(u[t].spores,2);assert.equal(act(s,{...action,generalEvolution:{...action.generalEvolution,giveRest:false}}).units[t].spores,1);break;
 case 'kingbriar.1.a':assert.equal(u[a].basicMoveTurn,null);assert.equal(u[b].shield,3);assert.equal(u[a].shield,0);break;
 case 'kingbriar.1.b':assert.equal(u[a].mark,null);assert.equal(u[a].shield,3);break;
 case 'kingbriar.2.a':assert.equal(u[a].basicMoveTurn,null);assert.equal(u[a].shield,3);break;
 case 'kingbriar.2.b':{let n=step(q,a,hex(-2,2));assert.equal(n.units[a].basicMoveTurn,null);assert.equal(n.units[a].extraMoveReadiedTurn,n.globalTurn);n=step(n,a,hex(-1,2));assert.equal(n.units[a].basicMoveTurn,n.globalTurn);break;}
 case 'kingbriar.3.a':{const primary=hex(-2,2),secondary=hex(1,1), cmd={type:'basic',action:'step',actorId:a,path:[primary],royalRoadPath:[secondary]};bad(q,{...cmd,royalRoadPath:[secondary,hex(1,2)]});const n=act(q,cmd);assert.deepEqual(n.units[b].position,secondary);assert.equal(n.players.S.energy,q.players.S.energy-1);assert.equal(n.units[b].basicMoveTurn,n.globalTurn);assert(hasEvent(n,'royalRoad',a));break;}
 case 'kingbriar.3.b':{assert(u[a].royalOrders?.guard);assert(u[g].royalShieldDebt);let n=end(q);n=jab(n,h,a);assert(hasEvent(n,'royalGuard',a));n=end(n);const before=n.units[b].shield;n=act(n,{type:'general',actorId:g,targetId:b});assert.equal(n.units[b].shield,before);assert(!n.units[g].royalShieldDebt);break;}
 case 'wintermere.1.a':assert.equal(u[t].chill,1);assert.equal(u[other].chill,1);wrong=structuredClone(s);wrong.units[other].warm={untilOwnerTurn:5};bad(wrong,action);break;
 case 'wintermere.2.a':assert.equal(u[t].chill,2);assert.equal(u[other].chill,1);wrong=structuredClone(s);wrong.units[other].chill=0;bad(wrong,action);break;
 case 'wintermere.2.b':assert(u[t].mark);assert(!u[t].chill&&!u[t].frozen);break;
 case 'wintermere.3.a':{assert.equal(u[t].chill,1);let n=end(q),warm=structuredClone(n);n=step(n,t,hex(1,1));assert.equal(n.units[t].chill,2);warm.units[t].warm={untilOwnerTurn:5};warm=step(warm,t,hex(1,1));assert.equal(warm.units[t].chill,1);break;}
 case 'wintermere.3.b':assert.equal(u[t].chill,1);assert.equal(u[b].chill,1);break;
 }});
for(let i=0;i<ids.length;i++)test(ids[i]+' | 8 independent loadouts × all 15 arena caps, numbers and opposing XP isolated',()=>{for(let bits=0;bits<8;bits++)for(let cap=1;cap<=15;cap++){
 const {s,g}=start(i,bits,cap),sel=selected(i,bits),u=s.units[g],active=limits[i].map((l,k)=>cap>=l?sel[k]:null).filter(Boolean);
 assert.deepEqual(u.training?.evolutions||[],active);assert.equal(E.unitMaxHealth(u),rows[i].grows[0].values[cap-1]);assert(!s.units['N:mechanarch'].training);
 const actions=E.legalActions(s,{mode:'general',actorId:g});assert(actions.every(a=>!a.generalEvolution||active.includes(a.generalEvolution.id)));
 if(active.length===0)bad(s,{type:'general',actorId:g,targetId:'S:'+rosters[i][0],generalEvolution:{id:sel[0]}});
 }});

for(const id of Object.keys(generalChoices))test(id+' | exercised in every matching full build, and either side of its actual arena gate',()=>{
 const [owner,slot,side]=id.split('.'),i=ids.indexOf(owner),j=+slot-1,boundary=limits[i][j];for(let bits=0;bits<8;bits++){if((((bits>>j)&1)?'b':'a')!==side)continue;
 for(const cap of new Set([boundary-1,boundary,15])){const z=fixture(id,bits,cap);if(cap<boundary)bad(z.s,z.action);else assert(hasEvent(act(z.s,z.action),'royalEvolution',z.g));}
 }});
test('Royal selectors extend actual LOS and range, but never through a blocked sightline',()=>{
 for(const id of ['mechanarch.2.a','matriarch.2.a','kingbriar.2.a','wintermere.2.a']){
 const z=fixture(id),{s,g,t,other,action}=z,range=E.CH[s.units[g].characterId].ability.range, origin=E.entity(s,other),target=E.entity(s,t);
 const candidates=E.cells(s).filter(p=>E.free(s,p)&&E.dist(origin.position,p)<=range&&E.los(s,origin.position,p)&&(E.dist(s.units[g].position,p)>range||!E.los(s,s.units[g].position,p)));assert(candidates.length,id);target.position=candidates[0];bad(s,{type:'general',actorId:g,targetId:t});assert(hasEvent(act(s,action),'royalEvolution',g));
 const invalid=E.cells(s).find(p=>E.free(s,p)&&(E.dist(origin.position,p)>range||!E.los(s,origin.position,p)));target.position=invalid;bad(s,action);
 }});
test('Only actual immediate spore casts strip shield at saturation; delayed infection does not',()=>{
 const z=fixture('matriarch.2.b');z.s.units[z.f].spores=3;z.s.units[z.f].shield=1;assert.equal(act(z.s,z.action).units[z.f].shield,1);
 assert.equal(act(z.s,{type:'general',actorId:z.g,targetId:z.f}).units[z.f].shield,0);
});
test('Ordinary attacks cannot spend Standby; reserve expires at end of this turn',()=>{
 const z=fixture('mechanarch.2.b');let s=act(z.s,z.action);s=jab(s,z.a,z.h);assert(!hasEvent(s,'royalStandbyHit',z.a));s=end(s);assert(!s.units[z.a].royalOrders?.standby);
});
test('First Host expires without movement; Crown waits for paid movement, including beyond the next turn',()=>{
 for(const id of ['matriarch.2.b','wintermere.3.a']){const z=fixture(id);let s=end(end(act(z.s,z.action)));
 if(id.startsWith('matriarch'))assert(!s.units[z.t].royalOrders?.host);else{assert(s.units[z.t].royalOrders?.crown);s=end(s);s=step(s,z.t,hex(1,1));assert(hasEvent(s,'royalDelayedChill',z.t));}}
});
test('Royal Road companion honors a real movement restriction, updates most recent paid action, without second energy charge',()=>{
 const z=fixture('kingbriar.3.a'),q=act(z.s,z.action),cmd={type:'basic',action:'step',actorId:z.a,path:[hex(-2,2)],royalRoadPath:[hex(1,1)]};const toll=structuredClone(q);toll.units[z.b].taxBloom={};toll.units[z.b].shield=0;bad(toll,cmd);toll.units[z.b].shield=1;const paid=act(toll,cmd);assert.equal(paid.units[z.b].shield,0);assert.equal(paid.units[z.b].taxBloom,undefined);assert.deepEqual(paid.units[z.b].lastPaidBasic,{turn:q.globalTurn,action:'step'});assert.deepEqual(paid.units[z.a].lastPaidBasic,{turn:q.globalTurn,action:'step'});assert.equal(paid.players.S.energy,q.players.S.energy-1);assert.equal(paid.units[z.b].basicMoveTurn,q.globalTurn);
});
