import legacyFixture from './legacy-content.mjs';
import {match as burrowRealTrip,end as tripEnd} from './burrow-real-trip-fixture.mjs';import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';
const data=structuredClone(legacyFixture);E.configure(data);
const at=(q,r)=>({q,r}),S='S:',N='N:',normal=['pip','hazel','bramble','scout','oak'];
function fixture(id,additional=[],stats={},lineup=normal,enemy=null){
 const owner=id.split('.')[0],ds=E.completeDeck({characters:[owner,...lineup.filter(k=>k!==owner)].slice(0,4),commonCards:[]}),dn=E.completeDeck({characters:enemy||['coil','ram','patch','volt'],commonCards:[]});
 if(!dn.characters.every(k=>E.CH[k]))throw Error('invalid opp');
 const train={stats,evolutions:[id,...additional],level:15,hooks:Object.fromEntries([id,...additional].map(v=>['brambleCrew.'+v,true]))},s=E.createMatch({objective:'assault',south:ds,north:dn,mapId:'atrium',deploymentMode:'paid',progression:{version:1,rulesId:'bramble-unit',kind:'solo',cap:15,teams:{S:{[owner]:train},N:{}}}});
 const [u,h,z,y]=ds.characters.map(k=>s.units[S+k]),[t,g]=dn.characters.map(k=>s.units[N+k]);
 for(const [v,p] of [[u,at(0,1)],[h,at(1,-1)],[z,at(-1,0)],[y,at(-1,2)],[t,at(0,0)],[g,at(1,-2)]]){v.position=p;v.health=E.unitMaxHealth(v);v.deployments=1;}s.players.S.energy=8;s.players.N.energy=8;
 return {s,u,h,z,y,t,g,id,step:(p={})=>({type:'basic',action:'step',actorId:u.id,path:[at(1,0)],crewEvolution:{id,...p}}),jab:(p={})=>({type:'basic',action:'jab',actorId:u.id,targetId:t.id,crewEvolution:{id,...p}})};
}
const seen=new Set();function run(s,c){const prev=JSON.stringify(s),n=E.apply(s,c);A.equal(JSON.stringify(s),prev);A.deepEqual(n,E.apply(JSON.parse(prev),structuredClone(c)));A.equal(n.history.length,s.history.length+1);return n;}
function compare(f,c,cb){let n=run(f.s,c);const stock=structuredClone(c);delete stock.crewEvolution;delete stock.brambleOrders;const ordinary=run(f.s,stock);cb(n,ordinary);if(c.crewEvolution){A.ok(n.events.some(e=>e.choice===c.crewEvolution.id));const naked=structuredClone(f.s);delete naked.units[c.actorId].training;A.throws(()=>E.apply(naked,c),/Bramble/);seen.add(c.crewEvolution.id);}return n;}
function cast(s,a,def,t,c){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===a.team&&s.cardInstances[k].definitionId===def);A.ok(i,def);for(const k of ['hand','drawPile','discardPile'])s.players[a.team][k]=s.players[a.team][k].filter(v=>v!==i);s.players[a.team].hand.push(i);return {type:'play',actorId:a.id,cardId:i,targetId:t?.id,...c};}
for(const id of ['pip.1.a','pip.1.b','pip.2.a','pip.2.b','pip.3.b','maple.1.a','maple.1.b','maple.2.a','maple.2.b','burrow.1.a','burrow.1.b','burrow.2.a'])test(id+' | actual paid Move, printed shield counterfactual, locked/invalid',()=>{
 let f=fixture(id),{u,h,z,t,s}=f,p={};if(id==='maple.1.a')h.position=at(0,2);if(id==='pip.2.b'){z.position=at(1,1);z.shield=1;p.sourceId=z.id;}if(id==='maple.1.b')u.shield=1;
 if(id==='pip.1.b')u.mark={sourceTeam:'N',expiresAfterSourceTurn:9};if(id==='maple.2.a'){u.spores=1;h.shield=3;}if(id==='maple.2.b')h.mark={sourceTeam:'N',expiresAfterSourceTurn:9};p.targetId=h.id;
 const got=compare(f,f.step(p),(n,b)=>{const a=n.units[u.id],v=n.units[h.id];A.equal(n.players.S.energy,b.players.S.energy);A.equal(n.players.S.energy,s.players.S.energy-1);if(['pip.1.a','maple.1.a'].includes(id)){A.equal(a.shield,0);A.equal(v.shield,1);}
 if(id==='pip.1.b'){A.equal(a.mark,null);A.equal(a.shield,0);A.ok(b.units[u.id].mark);}
 if(id==='pip.2.b'){A.equal(n.units[z.id].shield,0);A.equal(v.shield,1);A.equal(a.shield,1);}
 if(id==='maple.1.b'){A.equal(a.shield,0);A.equal(v.shield,1);}if(id==='maple.2.a'){A.equal(a.spores,0);A.equal(a.shield,0);}
 if(id==='maple.2.b'){A.equal(v.mark,null);A.equal(a.shield,0);}
 if(['pip.2.a','pip.3.b','burrow.1.b','burrow.2.a'].includes(id))A.equal(a.shield,0);
 if(id==='burrow.1.a'){A.equal(a.shield,1);A.deepEqual(a.bramble.burrowEntrance.hex,u.position);}});
 if(id==='pip.2.a'||id==='burrow.2.a'){const v=got.units[h.id];v.position=at(0,2);const n=run(got,{type:'basic',action:'step',actorId:v.id,path:[u.position]});A.equal(n.units[h.id].shield,1+(E.CH[h.characterId].passive?.type==='runnerShield'?1:0));}
 if(id==='pip.3.b'||id==='burrow.1.b'){let n=run(got,{type:'end'});const b=n.units[t.id],a=n.units[u.id];b.position=at(0,0);const m=run(n,{type:'basic',action:'jab',actorId:b.id,targetId:a.id});if(id==='pip.3.b')A.deepEqual(m.units[u.id].position,u.position);else A.equal(m.units[u.id].health,n.units[u.id].health-Math.max(0,E.CH[b.characterId].basicAttack-1));}
 A.throws(()=>E.apply(got,f.step(p)));});
for(const id of ['nib.1.b','kingnut.1.b','scrapper.1.b','flint.2.b','scout.1.b','nib.2.b','scout.2.b','flint.1.b','scout.2.a','nib.3.b','scout.1.a','nib.1.a','kingnut.1.a','scrapper.1.a','scrapper.2.a','kingnut.2.b','scrapper.2.b','scrapper.3.a','scrapper.3.b'])test(id+' | real paid pack Jab compared to default damage, positive and no helper',()=>{
 const f=fixture(id),{s,u,t,h,z,g}=f;h.position=at(1,0);z.position=at(-1,1);if(id==='flint.2.b')h.bramble={brokenAt:s.globalTurn};if(id==='nib.2.b')h.shield=3;if(id==='scout.2.a')u.bramble={lookout:{id:h.id,until:s.globalTurn}};if(id==='scout.2.b'){t.mark={sourceTeam:'S',expiresAfterSourceTurn:10};g.position=at(0,2);}if(['kingnut.2.b','scrapper.3.b'].includes(id)){t.health=1;z.shield=1;}
 const c=f.jab({helperId:h.id,targetId:id==='scout.2.b'?g.id:z.id,hex:at(1,1)}),n=compare(f,c,(v,b)=>{A.equal(v.players.S.energy,b.players.S.energy);const tr=v.units[t.id],a=v.units[u.id],hh=v.units[h.id],zz=v.units[z.id];if(['nib.1.b','kingnut.1.b','scrapper.1.b','flint.2.b','scout.1.b','nib.2.b','scout.2.b','flint.1.b','scout.2.a','nib.3.b','scrapper.2.b','scrapper.3.a'].includes(id))A.equal(tr.health,b.units[t.id].health+1);if(id==='nib.1.b')A.equal(a.shield,1);if(['kingnut.1.b','scrapper.1.b','flint.2.b'].includes(id))A.equal(hh.shield,1);if(['scout.1.b','nib.2.b'].includes(id))A.ok(tr.mark);if(id==='scout.2.b'){A.equal(tr.mark,null);A.deepEqual(v.units[g.id].mark,t.mark);}
 if(['flint.1.b','scout.2.a','nib.3.b'].includes(id)){const r=id==='nib.3.b'?zz:hh;A.equal(r.bramble.packBonus.n,1);const follow=run(v,{type:'basic',action:'jab',actorId:r.id,targetId:t.id});A.equal(follow.units[r.id].bramble?.packBonus,undefined);}
 if(['scout.1.a','nib.1.a','kingnut.1.a'].includes(id))A.ok(Object.values(a.bramble).some(x=>x.id===hh.id));if(id.startsWith('scrapper.1.a')||id==='scrapper.2.a')A.equal(hh.bramble.angle.target,t.id);if(id==='kingnut.2.b')A.deepEqual(zz.bramble.shotOrigin.hex,t.position);if(id==='scrapper.2.b')A.deepEqual(hh.position,c.crewEvolution.hex);if(id==='scrapper.3.a'){A.deepEqual(a.position,h.position);A.deepEqual(hh.position,u.position);}if(id==='scrapper.3.b')A.equal(a.bramble.borrowShield.id,z.id);});
 const bad=structuredClone(s);for(const v of Object.values(bad.units).filter(v=>v.team==='S'&&v.id!==u.id&&!v.isGeneral))v.position=null;A.throws(()=>E.apply(bad,c));});
function arm(f,p){return run(f.s,{type:'end',brambleOrders:[{actorId:f.u.id,choice:{id:f.id,...p}}]});}
function bothEnd(f,p){return run(arm(f,p),{type:'end'});}
for(const id of ['hazel.1.a','hazel.1.b','hazel.2.a','hazel.2.b','hazel.3.b','willow.1.b','willow.2.a','willow.2.b','willow.3.b'])test(id+' | select before opponent turn; conserve one actual Mender budget',()=>{
 const f=fixture(id,[],{'passive.heal':2}),{s,u,h,z,t}=f;h.position=at(1,0);z.position=at(-1,1);const am=(x)=>E.unitMaxHealth(x);h.health=am(h)-2;z.health=am(z)-2;
 // Other menders do not heal adjacent to either wounded test patient.
 s.units['S:hazel']&&id.startsWith('willow')&&(s.units['S:hazel'].position=at(-3,1));if(z.characterId==='hazel'&&id.startsWith('willow')){z.position=at(-3,1);z.health=am(z);}
 const normal=[h,z].filter(x=>E.dist(x.position,u.position)===1).sort((a,b)=>a.id.localeCompare(b.id,'en'))[0],second=[h,z].find(x=>x!==normal);
 if(id==='hazel.2.b'){h.health=am(h);z.health=am(z);s.units['S:bramble'].health=E.unitMaxHealth(s.units['S:bramble']);}
 if(id==='willow.1.b')normal.mark={sourceTeam:'N',expiresAfterSourceTurn:9};
 if(id==='willow.2.b'){normal.spores=2;s.buildings.x={id:'x',team:'S',kind:'cache',characterId:'acorn_cache',position:at(2,-1),readyAtOwnerTurn:0,health:4,isBuilding:true};/* Cache pulse must not pre-heal its test patient: structure asleep until after pulse, but active at Mender? Instead retain several missing HP. */normal.health=1;}
 if(id==='hazel.2.a')u.bramble={reserve:{id:second.id,until:s.globalTurn+3}};
 const arg={targetId:second.id,helperId:normal.id};let n=bothEnd(f,arg);
 const a=n.units[u.id],primary=n.units[normal.id],other=n.units[second.id];A.equal(n.globalTurn,s.globalTurn+2);
 if(id==='hazel.1.a'||id==='hazel.2.a'){A.equal(other.health,am(second));A.equal(primary.health,normal.health);}
 if(id==='hazel.1.a')A.equal(a.bramble.reserve.id,primary.id);
 if(id==='hazel.1.b'){A.equal(primary.health,normal.health+1);A.equal(primary.shield,1);}
 if(id==='hazel.2.b'){A.equal(a.bramble.firstWound.n,2);const v=n.units[h.id];v.health=am(v);v.shield=0;const enemy=n.units[t.id];enemy.position=at(1,1);/* own-turn wounds via friendly damaging zone/hit tested at module boundary below */ }
 if(id==='hazel.3.b'){A.equal(primary.health,normal.health+1);A.equal(other.health,second.health+1);A.ok(n.brambleSpent[u.id+':'+id]);}
 if(id==='willow.1.b'){A.equal(primary.mark,null);A.equal(primary.health,normal.health);}
 if(id==='willow.2.a'){A.equal(primary.health,normal.health);A.ok(primary.bramble.lateHeal);const m=run(n,{type:'basic',action:'step',actorId:primary.id,path:[at(1,1)]});A.equal(m.units[primary.id].health,am(primary));}
 if(id==='willow.2.b'){A.equal(primary.spores,1);A.ok(primary.health<am(primary));}
 if(id==='willow.3.b'){A.deepEqual(a.bramble.willowCoin.hex,normal.position);A.equal(primary.health,normal.health);}
 const na=structuredClone(s);delete na.units[u.id].training;A.throws(()=>E.apply(na,{type:'end',brambleOrders:[{actorId:u.id,choice:{id,...arg}}]}),/equipped/);
});
for(const id of ['dart.1.a','dart.1.b','dart.2.a','dart.3.b'])test(id+' | two legal hexes, no ordinary bypass left, real subsequent action',()=>{
 const f=fixture(id),{s,u,h,t}=f;h.position=at(0,-1);t.position=at(-1,0);f.z.position=at(-2,1);const cmd={...f.step({targetId:h.id}),path:[at(1,0),at(1,-1)]};let n=compare(f,cmd,(m,b)=>{A.equal(m.units[u.id].runningShotTurn,null);A.equal(b.units[u.id].runningShotTurn,s.globalTurn);});
 let a=n.units[u.id],v=n.units[t.id];v.position=at(0,0);v.shield=1;v.health=E.unitMaxHealth(v);
 if(id==='dart.2.a'){const z=run(n,{type:'basic',action:'jab',actorId:h.id,targetId:t.id});A.equal(z.units[t.id].shield,1);A.equal(z.units[h.id].bramble.heldPierce,undefined);}
 if(id==='dart.1.a'||id==='dart.1.b'){const z=run(n,{type:'basic',action:'jab',actorId:u.id,targetId:t.id});A.equal(z.units[t.id].shield,0);if(id==='dart.1.a')A.deepEqual(z.units[u.id].position,at(1,0));else A.ok(z.units[t.id].mark);}
 if(id==='dart.3.b'){const m=run(n,{type:'end'}),z=run(m,{type:'basic',action:'jab',actorId:t.id,targetId:u.id});A.deepEqual(z.units[u.id].position,at(1,0));}
 A.throws(()=>E.apply(s,{...cmd,path:[at(1,0)]}));});
for(const id of ['tuck.1.a','tuck.1.b','tuck.2.a','tuck.2.b','tuck.3.b'])test(id+' | replacement or bounty only on legal basic KO; paid retreat trade swaps',()=>{
 const f=fixture(id),{s,u,h,t}=f;if(id==='tuck.3.b'){h.position=at(-1,1);const n=compare(f,f.step({targetId:h.id}),(n,b)=>{A.deepEqual(n.units[u.id].position,h.position);A.deepEqual(n.units[h.id].position,u.position);A.deepEqual(b.units[u.id].position,at(1,0));});A.ok(n.brambleSpent[u.id+':'+id]);return;}
 t.health=1;t.shield=id.startsWith('tuck.2')?1:0;h.health=1;f.y.position=at(-2,2);u.power=2;
 const m=compare(f,f.jab({}),(n,b)=>{A.equal(n.units[t.id].position,null);A.deepEqual(b.units[u.id].position,t.position);
 if(id==='tuck.1.a'){A.deepEqual(n.units[u.id].position,u.position);A.deepEqual(n.units[u.id].bramble.callingCard.hex,t.position);}if(id==='tuck.1.b')A.deepEqual(n.units[u.id].position,at(0,2));if(id==='tuck.2.a')A.deepEqual(n.units[u.id].bramble.tuckCoin.hex,t.position);if(id==='tuck.2.b')A.equal(n.units[h.id].shield,1);});
 const invalid=structuredClone(s);if(id.startsWith('tuck.2'))invalid.units[t.id].shield=0;else invalid.units[t.id].health=15;A.throws(()=>E.apply(invalid,f.jab({})));});
for(const id of ['bramble.1.a','bramble.1.b','bramble.2.a','bramble.2.b','oak.1.a','oak.2.a','oak.2.b','oak.3.b'])test(id+' | actual incoming paid hit, one armor pool, stock counterfactual',()=>{
 const f=fixture(id),{u,h,z,s,t}=f;h.position=at(1,0);z.position=at(-1,1);u.shield=id==='oak.2.b'||id==='oak.3.b'?2:0;
 const own=['bramble.1.a','bramble.2.b','oak.2.b'].includes(id),struct=id==='bramble.2.a',victim=own?u:id==='oak.2.a'?z:h;
 if(struct){s.buildings.tree={id:'tree',team:'S',kind:'cache',characterId:'acorn_cache',position:at(-1,1),readyAtOwnerTurn:0,health:4,shield:0,isBuilding:true};z.position=at(-1,2);}
 const p={targetId:struct?'tree':h.id,helperId:z.id},allowOrder=id!=='bramble.2.b';
 let n=allowOrder?arm(f,p):run(s,{type:'end'});const c={type:'basic',action:'jab',actorId:t.id,targetId:struct?'tree':victim.id},m=run(n,c);
 if(['bramble.1.b','oak.1.a','oak.2.a'].includes(id)){A.equal(m.units[victim.id].health,n.units[victim.id].health-E.jabPower(t)+1);A.equal(m.units[u.id].armorUsedTurn,m.globalTurn);}
 if(id==='bramble.2.a')A.equal(m.buildings.tree.health,n.buildings.tree.health-E.jabPower(t)+1);if(id==='bramble.1.a')A.equal(m.units[u.id].bramble.guardOffer.ids[0],h.id);if(id==='bramble.2.b')A.deepEqual(m.units[u.id].bramble.sightPeg.hex,u.position);if(id==='oak.2.b'){A.equal(m.units[h.id].shield,1);A.equal(m.units[u.id].shield,2-E.jabPower(t));}if(id==='oak.3.b'){A.equal(m.units[h.id].shield,2-E.jabPower(t));A.equal(m.units[u.id].shield,0);}
 if(allowOrder){const bad=structuredClone(f.s);delete bad.units[u.id].training;A.throws(()=>E.apply(bad,{type:'end',brambleOrders:[{actorId:u.id,choice:{id,...p}}]}));}
});
function armedSig(f,def,t,extra={}){return cast(f.s,f.u,def,t,{crewEvolution:{id:f.id,...extra},...extra.command});}
for(const id of ['hazel.3.a','bramble.3.a','tuck.3.a','willow.1.a','willow.3.a','burrow.3.a','oak.3.a','nib.1.a','nib.2.a','nib.3.a','maple.3.a','maple.3.b','kingnut.1.a','scout.3.b','pip.3.a'])test(id+' | actual crew signature paid from hand; lost prerequisite fails',()=>{
 const f=fixture(id),{u,h,z,y,t,s}=f,now=s.globalTurn,marker=(name,mark)=>{(u.bramble??={})[name]={...mark,until:now+2};},d=E.CH[u.characterId].signatureCardIds[0];let target=h,args={},ce={},needed=null;h.position=at(1,0);z.position=at(-1,1);
 if(id==='hazel.3.a'){marker('reserve',{id:z.id});z.health--;h.health--;needed='reserve';}
 if(id==='bramble.3.a'||id==='oak.3.a')ce={targetId:h.id};
 if(id==='tuck.3.a'){t.shield=1;target=t;marker('callingCard',{hex:at(1,1)});ce={hex:at(1,1)};needed='callingCard';}
 if(id==='willow.1.a'||id==='willow.3.a'){marker('trailhead',{id:h.id,hex:at(0,2)});h.basicMoveTurn=now;needed='trailhead';}
 if(id==='burrow.3.a'){marker('burrowEntrance',{hex:at(1,1)});args.hex=at(1,1);ce={targetId:z.id};needed='burrowEntrance';}
 if(id.startsWith('nib.')){marker('cacheSupport',{id:z.id});needed='cacheSupport';ce={hex:at(-1,2)};y.position=at(-2,2);}
 if(id.startsWith('maple.')){target=t;if(id==='maple.3.b')t.mark={sourceTeam:'S',expiresAfterSourceTurn:8};}
 if(id==='kingnut.1.a'){target=h;h.basicJabTurn=now;marker('escort',{id:z.id});needed='escort';}
 if(id==='scout.3.b'){target=t;h.position=at(1,0);z.position=at(-1,0);ce={targetId:z.id};marker('lookout',{id:h.id});needed='lookout';}
 if(id==='pip.3.a'){args.path=[at(1,0),at(1,-1)];ce={hex:at(1,1)};}
 const c=cast(s,u,d,target,{...args,crewEvolution:{id,...ce}});const n=compare(f,c,(n,b)=>{A.equal(n.players.S.energy,b.players.S.energy);A.equal(n.players.S.hand.includes(c.cardId),false);const a=n.units[u.id],v=n.units[h.id],w=n.units[z.id];if(id==='hazel.3.a'){A.equal(v.health,E.unitMaxHealth(v));A.equal(w.health,E.unitMaxHealth(w));}
 if(id==='bramble.3.a'||id==='oak.3.a'){A.deepEqual(a.bramble.guardOffer.ids,[h.id]);A.equal(v.shield,2);}
 if(id==='tuck.3.a'){A.deepEqual(a.position,ce.hex);A.equal(a.shield,0);A.equal(n.units[t.id].shield,0);}
 if(id==='willow.1.a'){A.deepEqual(v.bramble.trailGuardPending.hex,at(0,2));A.equal(v.shield,0);A.notEqual(v.basicMoveTurn,now);}
 if(id==='willow.3.a'){A.deepEqual(v.bramble.returnPath.hex,at(0,2));A.notEqual(v.basicMoveTurn,now);const z=run(n,{type:'basic',action:'step',actorId:h.id,path:[u.position,at(0,2)]});A.deepEqual(z.units[h.id].position,at(0,2));}
 if(id==='burrow.3.a'){A.deepEqual(a.position,args.hex);A.equal(a.shield,0);A.equal(w.shield,1);}
 if(id==='nib.1.a'){A.equal(a.shield,0);A.equal(w.shield,1);}
 if(id==='nib.2.a'){A.ok(a.bramble.nibCache);A.equal(w.shield,0);const m=run(n,{type:'end'}),after=run(m,{type:'basic',action:'jab',actorId:t.id,targetId:z.id});A.equal(after.units[z.id].health,m.units[z.id].health-E.jabPower(m.units[t.id])+1);A.equal(after.units[u.id].bramble.nibCache,undefined);}
 if(id==='nib.3.a'){A.ok(a.bramble.nibCache);const m=run(n,{type:'basic',action:'step',actorId:z.id,path:[ce.hex]});A.equal(m.units[z.id].shield,1);A.equal(a.shield,0);}
 if(id==='maple.3.a'){A.deepEqual(a.position,t.position);A.deepEqual(a.bramble.mapleHome.hex,u.position);}
 if(id==='maple.3.b'){A.deepEqual(a.mark,t.mark);A.equal(n.units[t.id].mark,null);}
 if(id==='kingnut.1.a'){A.equal(w.power,1);A.equal(v.power||0,0);A.notEqual(v.basicJabTurn,now);}
 if(id==='scout.3.b'){A.equal(w.bramble.lentSight.id,h.id);A.ok(n.units[t.id].mark);}
 if(id==='pip.3.a'){A.deepEqual(a.bramble.waypoint.hex,ce.hex);const m=run(n,{type:'basic',action:'step',actorId:u.id,path:[h.position,ce.hex]});A.deepEqual(m.units[u.id].position,ce.hex);}
 });
 if(needed){const na=structuredClone(s);delete na.units[u.id].bramble[needed];A.throws(()=>E.apply(na,c));}
});
for(const id of ['bramble.3.b','oak.1.b'])test(id+' | successful paid push blocked without a phantom movement or full-pull damage',()=>{
 const f=fixture(id),{u,h,t,s}=f;const v=id==='oak.1.b'?u:h;h.position=at(1,0);t.position=id==='oak.1.b'?at(0,0):at(1,-1);const c={type:'end',brambleOrders:[{actorId:u.id,choice:{id,...(id==='bramble.3.b'?{targetId:h.id}:{})}}]};const n=run(s,c),b=run(s,{type:'end'});const shove=cast(n,n.units[t.id],'cmd_shove',n.units[v.id],{});cast(b,b.units[t.id],'cmd_shove',b.units[v.id],{});const m=run(n,shove),ordinary=run(b,shove);A.deepEqual(m.units[v.id].position,v.position);A.notDeepEqual(ordinary.units[v.id].position,v.position);A.equal(m.players.N.energy,n.players.N.energy-1);A.ok(m.events.some(e=>e.type==='brambleForcedGuard'));A.ok(!m.events.some(e=>e.type==='move'&&e.unitId===v.id));A.equal(m.units[u.id].armorUsedTurn,m.globalTurn);
});
function tunnels(f){const mk=(id,pos)=>({id,position:pos,team:'S',kind:'tunnel',characterId:'tunnel_entrance',health:4,shield:0,isBuilding:true,readyAtOwnerTurn:0});f.s.buildings.in=mk('in',at(0,2));f.s.buildings.out=mk('out',at(1,-1));f.h.position=at(1,1);f.z.position=at(0,-1);f.y.position=at(-2,2);return {type:'travel',actorId:f.u.id,buildingId:'in',exitId:'out',hex:at(1,0)};}
for(const id of ['waykeeper.1.a','waykeeper.1.b','waykeeper.2.a','waykeeper.2.b','waykeeper.3.a','waykeeper.3.b','burrow.2.b'])test(id+' | legal paid paired travel with actual destinations and one charge',()=>{
 const f=fixture(id),{s,u,h,z,t}=f;let c=tunnels(f);h.position=at(-1,2);const p=id==='waykeeper.1.a'?{targetId:z.id}:id==='waykeeper.1.b'||id==='waykeeper.2.b'||id==='burrow.2.b'?{targetId:h.id}:id==='waykeeper.3.b'?{sourceId:z.id,targetId:h.id}:{};
 if(id==='waykeeper.1.a')z.position=at(1,-1),s.buildings.out.position=at(2,-1);if(id==='burrow.2.b')u.shield=1;if(id==='waykeeper.3.b'){z.shield=1;h.health--;}
 if(id==='waykeeper.3.a'){const n=run(run(s,c),{type:'structure',action:'dismantle',buildingId:'in'});const d=E.CH[u.characterId].signatureCardIds[0],play=cast(n,n.units[u.id],d,null,{hex:at(-1,-1),crewEvolution:{id}});const m=run(n,play);A.ok(Object.values(m.buildings).some(b=>b.characterId==='decoy_drey'&&E.eq(b.position,play.hex)));const naked=structuredClone(n);delete naked.units[u.id].bramble.dreyExit;A.throws(()=>E.apply(naked,play));return;}
 c={...c,crewEvolution:{id,...p}};const m=run(s,c),a=m.units[u.id];A.deepEqual(a.position,c.hex);A.equal(m.players.S.energy,s.players.S.energy-1);A.equal(a.basicMoveTurn,s.globalTurn);
 if(id==='waykeeper.1.a'){A.equal(a.shield,0);A.equal(m.units[z.id].shield,1);}
 if(id==='waykeeper.1.b'||id==='burrow.2.b'){A.equal(a.shield,0);A.equal(m.units[h.id].shield,1);}
 if(id==='waykeeper.2.a'){A.equal(a.shield,0);A.ok(m.buildings.out.bramble.tunnelGuard);}
 if(id==='waykeeper.2.b'){A.equal(a.shield,0);A.equal(a.bramble.tunnelParcel.id,h.id);m.units[u.id].position=at(2,-2);const z=run(m,{type:'travel',actorId:h.id,buildingId:'in',exitId:'out',hex:c.hex});A.equal(z.units[h.id].bramble.burrowGuard.n,1);A.equal(z.units[u.id].bramble.tunnelParcel,undefined);}
 if(id==='waykeeper.3.b'){A.equal(a.shield,1);A.equal(m.units[z.id].shield,0);A.equal(m.units[h.id].shield,1);}
 const na=structuredClone(s);delete na.units[u.id].training;A.throws(()=>E.apply(na,c));const blocked=structuredClone(s);blocked.units[u.id].root={untilOwnerTurn:5};A.throws(()=>E.apply(blocked,c));});
for(const id of ['flint.1.a','flint.2.a','flint.3.a','flint.3.b','scout.3.a'])test(id+' | obstructed real-map LOS, paid hit/cast; ordinary command fails',()=>{
 const f=fixture(id,[],{},['scout','pip','hazel','bramble']),{s,u,h,z,y,t}=f;u.position=at(-2,-1);t.position=at(-2,1);h.position=id==='flint.2.a'?at(-1,-1):at(-1,0);z.position=at(0,-1);y.position=at(0,1);f.g.position=at(2,-1);A.equal(E.los(s,u.position,t.position),false);
 if(id==='flint.2.a')u.root={untilOwnerTurn:2};if(id==='scout.3.a'){z.position=at(0,0);u.bramble={lookout:{id:z.id,until:s.globalTurn}};}if(id==='flint.3.b'){z.position=at(-1,-1);z.bramble={paidDeparture:{hex:at(-3,1),watched:[t.id],until:s.globalTurn}};}
 const spell=id==='scout.3.a'||id==='flint.3.a',p={id,helperId:h.id,...(id==='flint.3.b'?{sourceId:z.id}:{})};let cmd=spell?cast(s,u,E.CH[u.characterId].signatureCardIds[0],t,{crewEvolution:p}):f.jab(p);const m=run(s,cmd);const stock={...cmd};delete stock.crewEvolution;A.throws(()=>E.apply(s,stock));const naked=structuredClone(s);delete naked.units[u.id].training;A.throws(()=>E.apply(naked,cmd));A.ok(m.events.some(e=>e.choice===id));
 if(id==='scout.3.a')A.ok(m.units[t.id].mark);else A.ok(m.units[t.id].health<t.health);
 if(id==='flint.2.a'){A.deepEqual(m.units[u.id].root,u.root);const clear=structuredClone(s);clear.units[u.id].root=null;A.throws(()=>E.apply(clear,cmd));}
 if(id==='flint.3.b')A.ok(m.brambleSpent[u.id+':'+id]);
 if(id==='flint.3.a'){A.equal(m.units[u.id].bramble.flintSignal.id,t.id);const helper=m.units[h.id];helper.position=at(-1,1);for(const v of Object.values(m.units).filter(v=>v.team==='S'&&v.id!==h.id&&E.dist(v.position||at(5,5),m.units[t.id].position)===1))v.position=at(1,1);const hit={type:'basic',action:'jab',actorId:h.id,targetId:t.id},noMark=structuredClone(m);delete noMark.units[u.id].bramble.flintSignal;const a=run(m,hit),b=run(noMark,hit);A.equal(a.units[t.id].health,b.units[t.id].health-1);A.equal(a.units[u.id].bramble.flintSignal,undefined);}
});
for(const id of ['kingnut.2.a','kingnut.3.a','kingnut.3.b'])test(id+' | real escort injury, alternative Decree reach, or conserved power transfer',()=>{
 const f=fixture(id),{s,u,h,z,t}=f;h.position=at(1,0);z.position=at(-1,1);if(id==='kingnut.2.a'){u.bramble={escort:{id:h.id,until:s.globalTurn}};z.bramble={lastEnemyHit:{by:t.id,until:s.globalTurn}};z.health--;const cmd=f.jab({helperId:h.id,targetId:z.id});compare(f,cmd,(m,b)=>{A.equal(m.units[z.id].shield,1);A.equal(m.units[t.id].health,b.units[t.id].health+1);});const no=structuredClone(s);delete no.units[z.id].bramble;A.throws(()=>E.apply(no,cmd));}
 if(id==='kingnut.3.a'){u.position=at(-3,0);h.position=at(1,0);z.position=at(2,-1);u.bramble={escort:{id:h.id,until:s.globalTurn}};z.basicJabTurn=s.globalTurn;const c=cast(s,u,'sig_kingnut_decree',z,{crewEvolution:{id}}),m=run(s,c);A.equal(m.units[z.id].power,1);A.notEqual(m.units[z.id].basicJabTurn,s.globalTurn);let stock={...c};delete stock.crewEvolution;A.throws(()=>E.apply(s,stock));const na=structuredClone(s);delete na.units[u.id].bramble;A.throws(()=>E.apply(na,c));}
 if(id==='kingnut.3.b'){z.position=at(-1,2);h.basicJabTurn=s.globalTurn;const c=cast(s,u,'sig_kingnut_decree',h,{}),m=run(s,c);A.ok(m.units[h.id].bramble.royalBonus);const a={type:'basic',actorId:z.id,action:'step',path:[at(0,1)],bramblePass:{from:h.id,to:z.id}};m.units[u.id].position=at(0,2);const n=run(m,a);A.equal(n.units[z.id].power,1);A.equal(n.units[h.id].power,0);A.ok(n.brambleSpent[u.id+':'+id]);const no=structuredClone(m);delete no.units[h.id].bramble.royalBonus;A.throws(()=>E.apply(no,a));}
});
for(const id of ['dart.2.b','dart.3.a'])test(id+' | no free retreat: paid long Move, real Safe Trail refresh, paid retreat, paid Jab',()=>{
 const f=fixture(id,[],{},['willow','scout','bramble']),{s,u,h,z,y,t}=f;h.position=at(0,1);u.position=at(-1,1);z.position=at(1,-1);y.position=at(-1,2);t.position=at(0,-1);const first={type:'basic',actorId:u.id,action:'step',path:[at(0,0),at(1,0)],crewEvolution:{id,targetId:z.id}};let n=run(s,first);const retreat={type:'basic',actorId:u.id,action:'step',path:[at(0,0)]};A.throws(()=>E.apply(n,retreat),/basic Move/);const paid=cast(n,h,'sig_willow_trail',u,{});n=run(n,paid);const before=n.players.S.energy;n=run(n,retreat);A.equal(n.players.S.energy,before-1);const shooter=id==='dart.3.a'?z:u;const jab={type:'basic',actorId:shooter.id,action:'jab',targetId:t.id};n.units[t.id].shield=3;const noPierce=structuredClone(n);if(noPierce.units[shooter.id].bramble)delete noPierce.units[shooter.id].bramble.heldPierce;const baseHit=run(noPierce,jab),m=run(n,jab);A.equal(m.players.S.energy,n.players.S.energy-1);if(id==='dart.2.b'){A.equal(m.units[t.id].shield,baseHit.units[t.id].shield);A.deepEqual(n.units[u.id].bramble.shotOrigin.hex,at(1,0));}else{A.equal(m.units[t.id].health,baseHit.units[t.id].health-1);A.equal(m.units[t.id].shield,baseHit.units[t.id].shield+1);A.equal(m.units[z.id].bramble.heldPierce,undefined);A.equal(n.units[u.id].runningShotTurn,null);}
 const na=structuredClone(s);delete na.units[u.id].training;A.throws(()=>E.apply(na,first));});
import {spec} from './progression-bramble-crew-layout.mjs';import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import{composeMatch}from '../dist/progression/match.js';import{brambleBindings,brambleIds}from '../dist/progression/bramble-crew.js';
const table=spec.map(([id,kind,faction,rarity,ownerId,curves,levels])=>({id,kind,faction,rarity,ownerId,grows:curves.map(([path,label,values])=>({path,label,values})),milestones:levels.map(([level,pr],i)=>({id:id+'.'+(i+1),level,choices:['a','b'].map((side,b)=>{let k=id+'.'+(i+1)+'.'+side;return {id:k,name:k,summary:k,hook:brambleBindings[k]?.hook||'staging.unavailable',disabled:!brambleBindings[k],requires:pr[b]};})}))}));
const cat=compileCatalog({content:data,rows:table,rules:{...MILESTONES,id:'bramble-test',costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)])),winsPerDrop:3,copiesPerDrop:2},allowedHooks:new Set(['staging.unavailable',...brambleIds.map(id=>brambleBindings[id].hook)])});
for(const r of table.filter(x=>x.kind==='crew'))test(r.id+' | every authentic threshold and peer gate, eight loadouts, ranked caps, effective numbers, independent levels',()=>{
 const deck=E.completeDeck({characters:[r.id,...normal.filter(x=>x!==r.id)].slice(0,4),commonCards:[]});for(let bits=0;bits<8;bits++){const chosen=r.milestones.map((m,i)=>m.choices[(bits>>i)&1]);
 for(const cap of [1,...new Set(r.milestones.flatMap(m=>[m.level-1,m.level]))]){const make=low=>{const items=Object.fromEntries(table.map(x=>[x.id,{level:x.id===low?1:15,unlockedEvolutions:x.id===r.id?chosen.map(x=>x.id):[]}]));
 return composeMatch(cat,{kind:'ranked',arenaId:'a',arenaCaps:{a:cap},south:deck,north:deck,profiles:{S:{items},N:{items:{}}},allOwned:true});};
 const snap=make(null),t=snap.teams.S[r.id];for(const [i,ch] of chosen.entries()){A.equal(!!t?.hooks?.[brambleBindings[ch.id].hook],cap>=r.milestones[i].level&&ch.requires.every(k=>cap>=k.level));for(const gate of ch.requires){const weak=make(gate.id).teams.S[r.id];A.equal(!!weak?.hooks?.[brambleBindings[ch.id].hook],false);A.deepEqual(weak?.stats,t?.stats);}}
 for(const g of r.grows){const val=t?.stats?.[g.path]??g.values[0];A.equal(val,g.values[cap-1]);}}
 }});
test('player-selectable choices: genuine reachable command present, absent options filtered; low level fallback and LOS alternatives',()=>{
 let f=fixture('pip.1.b');f.u.mark={sourceTeam:'N',expiresAfterSourceTurn:8};const stock={type:'basic',actorId:f.u.id,action:'step',path:[at(1,0)]};
 A.ok(E.bramblePublicChoices(f.s,stock).some(a=>a.crewEvolution?.id==='pip.1.b'));A.ok(E.legalActions(f.s,{mode:'step',actorId:f.u.id,includeCrewEvolutions:true}).some(a=>a.crewEvolution?.id==='pip.1.b'));
 f.u.mark=null;A.equal(E.bramblePublicChoices(f.s,stock).length,0);f=fixture('flint.1.a');f.u.position=at(-2,-1);f.t.position=at(-2,1);f.h.position=at(-1,0);
 A.ok(E.legalActions(f.s,{mode:'jab',actorId:f.u.id,includeCrewEvolutions:true}).some(a=>a.crewEvolution?.id==='flint.1.a'&&a.targetId===f.t.id));
 f=fixture('oak.2.a');f.h.position=at(1,0);f.z.position=at(-1,1);A.ok(E.bramblePublicChoices(f.s,{type:'end'}).some(c=>c.brambleOrders?.[0].choice.helperId===f.h.id));
 A.equal(brambleIds.length,90);A.equal(new Set(brambleIds).size,90);
});
test('no revival of spent royal power when another power source later buffs that crew',()=>{
 const f=fixture('kingnut.3.b'),{s,u,h,z,t}=f;h.position=at(1,0);z.position=at(-1,2);const royal=cast(s,u,'sig_kingnut_decree',h,{});let n=run(s,royal);A.ok(n.units[h.id].bramble.royalBonus);n=run(n,{type:'basic',actorId:h.id,action:'jab',targetId:t.id});A.equal(n.units[h.id].power,0);A.equal(n.units[h.id].bramble.royalBonus,undefined);n.units[h.id].power=1;n.units[u.id].position=at(0,2);A.throws(()=>E.apply(n,{type:'basic',action:'step',actorId:z.id,path:[at(0,1)],bramblePass:{from:h.id,to:z.id}}));
});
test('Hazel banks a real unused Mender heal, then pays it only on the first genuine counterfire wound',()=>{
 const f=fixture('hazel.2.b',[],{},normal,['spark','ram','patch','volt']),{s,u,h,t}=f;h.position=at(1,0);t.position=at(1,-1);const m=bothEnd(f,{});A.ok(m.units[u.id].bramble.firstWound);const c={type:'basic',actorId:h.id,action:'jab',targetId:t.id},before=structuredClone(m);delete before.units[u.id].bramble.firstWound;const n=run(m,c),b=run(before,c);A.equal(n.units[h.id].health,b.units[h.id].health+1);A.equal(n.units[u.id].bramble.firstWound,undefined);
});
test('a hostile paid swap against anchored Oak does not move or exchange marks; the original shield/once budget stays intact',()=>{
 const f=fixture('oak.1.b'),{s,u,h}=f;const enemies=E.completeDeck({characters:['maple','hazel','kingnut','bramble'],commonCards:[]}),friends=E.completeDeck({characters:['oak','pip','hazel','scout'],commonCards:[]});const game=E.createMatch({south:friends,north:enemies,objective:'assault',deploymentMode:'paid',progression:{version:1,rulesId:'swap',kind:'solo',cap:15,teams:{S:{oak:s.units[u.id].training},N:{maple:{level:15,stats:{},evolutions:['maple.3.b'],hooks:{'brambleCrew.maple.3.b':true}}}}}});const oak=game.units['S:oak'],maple=game.units['N:maple'];for(const [v,p]of [[oak,at(0,0)],[maple,at(1,0)]]){v.position=p;v.health=E.unitMaxHealth(v);v.deployments=1;}oak.mark={sourceTeam:'N',expiresAfterSourceTurn:7};const m=run(game,{type:'end',brambleOrders:[{actorId:oak.id,choice:{id:'oak.1.b'}}]});m.players.N.energy=4;const c=cast(m,maple,'sig_maple_trade',oak,{crewEvolution:{id:'maple.3.b'}}),n=run(m,c);A.deepEqual(n.units[oak.id].position,oak.position);A.deepEqual(n.units[maple.id].position,maple.position);A.deepEqual(n.units[oak.id].mark,oak.mark);A.equal(n.units[maple.id].mark,null);A.ok(!n.brambleSpent?.[maple.id+':maple.3.b']);A.equal(n.players.N.hand.includes(c.cardId),false);
});

test('burrow.3.b | actual paid outbound plus next-turn near-side return, same cost, one use',()=>{
 for(const trained of [false,true]){
  const f=burrowRealTrip(true,{trained}),q=burrowRealTrip(false,{trained});
  const ready=f.commands.reduce(run,f.s),control=q.commands.reduce(run,q.s),plain={...f.alternate};delete plain.crewEvolution;
  A.deepEqual(ready.units[f.u.id].bramble.tunnelEnds,{entry:'S:b0',exit:'S:b1',earnedAt:3,until:5});
  A.throws(()=>E.apply(ready,plain));A.throws(()=>E.apply(control,f.alternate));A.throws(()=>E.apply(ready,{...f.ordinary,crewEvolution:{id:'burrow.3.b'}}));
  const next=run(ready,f.alternate),ordinary=run(control,q.ordinary);
  A.deepEqual(next.units[f.u.id].position,at(2,-1));A.deepEqual(ordinary.units[q.u.id].position,at(1,1));
  A.equal(next.players.S.energy,ready.players.S.energy-1);A.equal(next.units[f.u.id].basicMoveTurn,ready.globalTurn);A.ok(next.brambleSpent[f.u.id+':burrow.3.b']);
  A.equal(next.units[f.u.id].bramble?.tunnelEnds,undefined);
 }
});
