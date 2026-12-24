import assert from 'node:assert/strict';import fs from 'node:fs';
import {generalChoices} from '../dist/progression/generals.js';import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';
const E=await import(process.env.RELAY_GENERAL_ENGINE||'../dist/engine.js'), content=JSON.parse(fs.readFileSync(new URL('../dist/content.json',import.meta.url)));E.configure(content);
const ids=['mechanarch','matriarch','kingbriar','wintermere'], limits=[[4,8,15],[4,8,15],[5,10,15],[5,10,15]], rosters=[['spark','zip','patch','coil'],['vesper','mycel','leech','wisp'],['flint','scout','oak','pip'],['flurry','sleet','snowcap','icicle']];
const r={...(await import('../dist/progression/tuning.js')).STAGING_RULES,id:'generalsProof',winsPerDrop:3,copiesPerDrop:2,costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)]))};
const stage=JSON.parse(fs.readFileSync(new URL('../private-progression/strict-stage.json',import.meta.url),'utf8'));
const rows=stage.rows.filter(r=>r.kind==='general');
const cat=compileCatalog({content,rows,rules:stage.rules,rarities:Object.fromEntries(ids.map(id=>[id,'legendary'])),allowedHooks:new Set(Object.values(generalChoices).map(x=>x.hook))});
const hex=(q,r)=>({q,r}), positions=[hex(-1,2),hex(0,2),hex(-2,3),hex(-3,3),hex(0,1),hex(-1,1),hex(1,0),hex(1,-1)];
const southDeck=i=>E.completeDeck({generalId:ids[i],characters:rosters[i],commonCards:i===0?['build_relay_pylon']:i===1?['build_spore_organ']:[]});
const northDeck=E.completeDeck({generalId:'mechanarch',characters:['spark','zip','patch','coil'],commonCards:['cmd_shove','cmd_swap']});
function selected(i,bits){return Array.from({length:3},(_,j)=>ids[i]+'.'+(j+1)+'.'+(((bits>>j)&1)?'b':'a'));}
function start(i,bits=0,cap=15,opposing=northDeck,only=null,on=true){const id=ids[i],south=southDeck(i),sel=only?(on?[only]:[]):selected(i,bits);const progression=composeMatch(cat,{kind:'ranked',arenaId:'test',arenaCaps:{test:cap},south,north:opposing,allOwned:true,profiles:{S:{generals:{[id]:{level:15,unlockedEvolutions:sel}}},N:{generals:{}}}});
 const s=E.createMatch({objective:'assault',south,north:opposing,deploymentMode:'paid',progression});const g='S:'+id, [a,b,c,d]=rosters[i].map(x=>'S:'+x), [f,h,j,k]=opposing.characters.map(x=>'N:'+x);
 s.units[g].position=hex(-1,3);[a,b,c,d,f,h,j,k].forEach((u,j)=>{s.units[u].position=positions[j];s.units[u].health=E.unitMaxHealth(s.units[u]);s.units[u].deployments=1;});s.players.S.energy=6;E.invariants(s);return {s,g,a,b,c,d,f,h,j,k};}
function act(s,c){E.invariants(s);const j=JSON.stringify(s),q=E.apply(s,c);assert.equal(JSON.stringify(s),j,'immutable');assert.deepEqual(q,E.apply(JSON.parse(j),JSON.parse(JSON.stringify(c))),'JSON replay');E.invariants(q);return q;}
function bad(s,c){const j=JSON.stringify(s);assert.throws(()=>E.apply(s,c));assert.equal(JSON.stringify(s),j);}
const end=s=>act(s,{type:'end'}),step=(s,u,...path)=>act(s,{type:'basic',action:'step',actorId:u,path}),jab=(s,a,t)=>act(s,{type:'basic',action:'jab',actorId:a,targetId:t});
function cardInHand(s,team,def){const p=s.players[team],k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===def);assert.ok(k,def);if(!p.hand.includes(k)){for(const row of ['drawPile','discardPile'])p[row]=p[row].filter(id=>id!==k);p.hand.push(k);}return k;}
function withBuilding(z,card,position){const {s,d}=z;s.units[d].position=hex(-2,2);const b=act(s,{type:'play',actorId:d,cardId:cardInHand(s,'S',card),hex:position});Object.assign(z,{s:b});const building=E.structures(b,'S')[0];building.readyAtOwnerTurn=b.players.S.turnsStarted;b.players.S.energy=6;return building.id;}
const fixture=(id,on=true,chosenBits=null,cap=15)=>{const [owner,m,k]=id.split('.'),i=ids.indexOf(owner),bits=chosenBits??(k==='b'?(1<<(Number(m)-1)):0),z=start(i,bits,cap,id==='mechanarch.2.b'?E.completeDeck({generalId:'kingbriar',characters:rosters[2],commonCards:['sig_burrow_trap']}):northDeck,id,on),{g,a,b,c,d,f,h}=z;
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

export {fixture,E,generalChoices,hex,cardInHand};
