import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import {circuitBindings as bindings} from '../dist/progression/circuit-crew.js';
const D=structuredClone(legacyFixture);E.configure(D);const xy=(q,r)=>({q,r}),cp=structuredClone,seen=new Set(),edge=(x,y)=>E.dist(x,y)===1;
const jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id}),step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path}),end={type:'end'};
const fx=(id,more=[])=>{const who=id.split('.')[0],pool=[who,...['zip','volt','patch','spark'].filter(x=>x!==who)].slice(0,4),d=E.completeDeck({characters:pool,commonCards:[]}),dn=E.completeDeck({characters:[/^glint\.2\./.test(id)?'fuse':'ram',/^glint\.[13]\./.test(id)?'architect':'glint','bastion','hook'],commonCards:[]}),ids=[id,...more],training={level:15,evolutions:ids,hooks:Object.fromEntries(ids.map(k=>['circuitCrew.'+k,true])),stats:{}},s=E.createMatch({objective:'assault',mapId:'atrium',south:d,north:dn,deploymentMode:'paid',progression:{version:1,rulesId:'circuit-cases',kind:'solo',cap:15,teams:{S:{[who]:training},N:{}}}});const [u,h,z,y]=pool.map(k=>s.units['S:'+k]),[t,g]=dn.characters.map(k=>s.units['N:'+k]);for(const [unit,p] of [[u,xy(0,1)],[h,xy(1,0)],[z,xy(-1,1)],[y,xy(0,2)],[t,xy(0,0)],[g,xy(-1,0)]])Object.assign(unit,{position:p,deployments:1,health:E.unitMaxHealth(unit),shield:0});s.players.S.energy=s.players.N.energy=6;return {s,u,h,z,y,t,g,id};};
const apply=(s,c)=>{const old=JSON.stringify(s);let n=E.apply(s,cp(c));A.equal(old,JSON.stringify(s));A.deepEqual(n,E.apply(JSON.parse(old),cp(c)));E.invariants(n);return n;};
const ticket=(s,u,k,data={},ttl=3)=>((u.cx??={})[k]={...data,until:s.globalTurn+ttl});
const hand=(s,actor,def)=>{const t=actor.team,p=s.players[t],deck=[...p.hand,...p.drawPile,...p.discardPile];let k=deck.find(k=>s.cardInstances[k].definitionId===def)||deck.at(-1);s.cardInstances[k].definitionId=def;for(const zone of ['hand','drawPile','discardPile'])p[zone]=p[zone].filter(x=>x!==k);p.hand.push(k);return {type:'play',actorId:actor.id,cardId:k};};
const build=(s,a,def,p)=>{let c={...hand(s,a,def),hex:p};const n=apply(s,c);return [n,Object.values(n.buildings).find(v=>v.cardId===c.cardId)];};
function structure(f,who,p,team='S',active=true){const c=hand(f.s,team==='S'?f.u:f.t,who),def=E.CA[who].effect.buildingId,u={id:team+':test:'+who,characterId:def,kind:E.CH[def].kind,isBuilding:true,team,position:p,health:E.CH[def].maxHealth,shield:0,spores:0,mark:null,cardId:c.cardId,readyAtOwnerTurn:active?0:20};f.s.players[team].hand=f.s.players[team].hand.filter(x=>x!==c.cardId);f.s.buildings[u.id]=u;return u;}
const tagged=(s,id)=>s.events.some(ev=>ev.type==='circuitEvolution'&&ev.choice===id);
function chosen(f,c,args,check){const {s,u,id}=f,cmd={...c,circuit:{id,ownerId:u.id,...args}},b=cp(s);delete b.units[u.id].training;A.throws(()=>E.apply(b,cmd),/Circuit/);const p=cp(s);p.players[p.activeTeam].energy=0;A.throws(()=>E.apply(p,cmd));const n=apply(s,cmd);A.ok(tagged(n,id),id);A.ok(n.players[s.activeTeam].energy<s.players[s.activeTeam].energy);check(n,n.units[u.id],n.units[f.h.id],n.units[f.t.id]);seen.add(id);return n;}
function arm(f,args={}){const {s,u,id}=f,p={id,ownerId:u.id,...args},b=cp(s);delete b.units[u.id].training;A.throws(()=>E.apply(b,{type:'end',circuitOrder:p}),/Circuit/);const n=apply(s,{type:'end',circuitOrder:p});A.ok(n.units[u.id].cx.intent);return n;}
const cycle=(f,p,check)=>{const n=apply(arm(f,p),end);A.ok(tagged(n,f.id));check(n,n.units[f.u.id],n.units[f.h.id]);seen.add(f.id);return n;};
function fired(f,s,c,check){const n=apply(s,c);A.ok(tagged(n,f.id));check(n,n.units[f.u.id],n.units[f.h.id],n.units[f.t.id]);seen.add(f.id);return n;}
for(const id of ['coil.2.a','coil.2.b','coil.3.a','coil.3.b','loom.1.a','loom.1.b','loom.2.a','relay.1.a','relay.1.b','relay.2.a','relay.3.b'])test(id+' resolves one real shield-share budget',()=>{const f=fx(id),{s,u,h,z,y,t}=f;const old=s.players.S.turnsStarted;
 z.position=xy(1,1);y.position=xy(-2,2);const sorted=[h,z].sort((a,b)=>a.id.localeCompare(b.id,'en'));const [first,last]=sorted;let rec=last,p={targetId:rec.id};if(id==='coil.2.a'){y.position=first===z?xy(2,1):xy(2,-1);p.targetId=y.id;}if(id==='coil.3.b')ticket(s,u,'broken');
 if(id==='coil.2.b'||id==='loom.2.a')u.shield=3;if(id==='loom.1.b'){rec.health--;rec.spores=1;}if(id==='relay.1.b')rec.basicMoveTurn=s.globalTurn;if(id==='relay.3.b')first.power=2;if(id==='relay.2.a'){const b=structure(f,'build_relay_pylon',xy(2,-1));p.targetId=b.id;f.z.characterId==='volt'&& (z.position=xy(1,-1));u.position=xy(0,1);s.units['S:volt'].position=xy(2,-2);rec=first;}
 if(id==='coil.3.a'){y.position=xy(1,-1);p={targetId:y.id,helperId:t.id};}
 const c=hand(s,u,id==='coil.3.a'?'sig_brace':'cmd_guard');chosen(f,c,p,(n,a,b,tgt)=>{const get=v=>n.units[v.id];switch(id){
 case 'coil.2.a':A.ok(get(y).shield);A.ok(a.shield<3);break;case 'coil.2.b':A.equal(a.shield,2);A.equal(get(rec).shield,1);break;case 'coil.3.a':A.equal(get(y).shield,1);A.deepEqual(tgt.position,t.position);break;
 case 'coil.3.b':A.ok(!a.cx?.broken);A.ok(get(rec).shield);break;
 case 'loom.1.a':case 'relay.1.a':case 'relay.1.b':A.equal(get(rec).shield,1);A.equal(get(first).shield,0);break;
 case 'loom.1.b':A.equal(get(rec).spores,0);A.equal(get(first).shield,0);break;case 'loom.2.a':A.equal(a.shield,3);A.equal(get(first).shield,1);break;
 case 'relay.2.a':A.ok(Object.values(n.units).some(v=>v.cx?.signalOrigin));break;case 'relay.3.b':A.equal(get(rec).power,2);A.equal(get(first).power,0);break;}});});
for(const id of ['volt.1.a','volt.2.a','volt.2.b','volt.3.b','sentinel.1.b','sentinel.2.a','sentinel.3.a','sentinel.3.b'])test(id+' actual own-turn start, component and guard budget',()=>{const f=fx(id),{s,u,h}=f;f.z.position=xy(-1,1);const volts=s.units['S:volt'];if(volts)volts.position=u===volts?u.position:xy(-1,1);
 if(id==='volt.1.a')u.shield=3;if(id==='volt.3.b')u.shield=2;if(id==='sentinel.1.b')h.health--;
 let p={targetId:h.id},b;if(id==='sentinel.3.b'||id==='sentinel.2.a'){b=structure(f,'build_charge_generator',xy(1,1));p={targetId:b.id};if(id==='sentinel.3.b')u.shield=2;}
 cycle(f,p,(n,a,h2)=>{switch(id){case 'volt.1.a':A.equal(a.shield,3);A.ok([f.h,f.z,f.y].some(h=>n.units[h.id].shield===1));break;
 case 'volt.2.a':A.equal(a.shield,0);A.ok(a.cx.cell.n);{const m=apply(n,step(a,xy(1,1)));A.equal(m.units[a.id].shield,1);A.ok(!m.units[a.id].cx?.cell);}break;
 case 'volt.2.b':A.ok(a.cx.reserveHit.n);A.equal(a.shield,0);break;case 'volt.3.b':A.equal(a.shield,0);A.equal(h2.shield,2);break;
 case 'sentinel.1.b':case 'sentinel.3.a':A.equal(a.shield,0);A.equal(h2.shield,1);break;
 default:A.equal(a.cx.buildingGuard.ref,b.id);A.equal(a.cx.buildingGuard.n,id==='sentinel.3.b'?2:1);A.equal(n.buildings[b.id].shield,0);}});
});
for(const id of ['loom.2.b','spark.3.b','bastion.1.a','bastion.1.b','bastion.2.a','bastion.2.b','bastion.3.b','sentinel.1.a'])test(id+' real incoming hostile hit with guard precommitment',()=>{const f=fx(id),{s,u,h,t}=f;let patient=u,p={};
 if(id==='loom.2.b'||id==='spark.3.b'){patient=h;h.health=1;u.shield=1;p.targetId=h.id;if(id==='spark.3.b')ticket(s,u,'storedSpark',{n:1});}
 if(id==='bastion.2.a'){h.health--;p.targetId=h.id;}if(id==='bastion.3.b'){u.health=1;u.shield=1;t.power=2;}
 if(id==='bastion.2.b'||id==='sentinel.1.a'){f.z.position=xy(-2,2);patient=structure(f,'build_charge_generator',xy(-1,1));patient.health=4;u.shield=1;}
 const n=arm(f,p);fired(f,n,jab(t,patient),(m,a,v)=>{switch(id){case 'loom.2.b':A.equal(v.health,1);A.equal(a.shield,0);break;case 'spark.3.b':A.equal(v.health,1);A.ok(!a.cx?.storedSpark);break;
 case 'bastion.1.a':A.ok(a.cx.anchor);A.equal(a.health,u.health-2);break;case 'bastion.1.b':A.ok(a.cx.standFast);A.equal(a.health,u.health-3);break;case 'bastion.2.a':A.equal(v.shield,1);A.equal(a.health,u.health-3);break;
 case 'bastion.2.b':case 'sentinel.1.a':A.ok(m.buildings[patient.id]);A.equal(m.buildings[patient.id].health,patient.health-3);break;
 case 'bastion.3.b':A.equal(a.health,1);A.equal(a.shield,0);A.ok(a.root);break;}});});


for(const id of ['spark.2.b','fuse.2.a','glint.2.a','glint.2.b','hook.1.b','hook.2.a'])test(id+' reserve an actual return shot; no additional retaliation',()=>{
 const f=fx(id),{s,u,h,t,g}=f;let p={},att=t,cmd;jab(t,u);
 if(id==='fuse.2.a'){t.shield=2;p.hex=xy(1,1);}if(id==='glint.2.a'||id==='glint.2.b'){
 u.position=xy(-2,-1);t.position=xy(-2,1);h.position=xy(-1,-1);zMove(f);g.position=xy(-1,2);u.shield=2;
 // Damage via legal Scatterburst (not a direct LOS Jab); body's alternate origin is unobstructed.
 cmd=hand(s,t,'sig_scatterburst');cmd.hex=xy(-1,-1);if(id==='glint.2.a')p.targetId=h.id;else ticket(s,u,'departure',{hex:xy(-1,-1)});
 }
 let n=arm(f,p);if(cmd)n.players.N.energy=6;const c=cmd||jab(att,u),v=fired(f,n,c,(m,a,v,enemy)=>{
 switch(id){case 'spark.2.b':A.equal(enemy.health,t.health);A.equal(a.cx.storedSpark.n,1);break;case 'fuse.2.a':A.equal(enemy.shield,2);A.deepEqual(a.cx.fuse.hex,p.hex);break;
 case 'glint.2.a':case 'glint.2.b':A.ok(enemy.health<t.health);A.ok(m.events.some(e=>e.type==='counterfire'));break;
 case 'hook.1.b':case 'hook.2.a':A.equal(enemy.health,t.health);A.ok(a.cx[id==='hook.1.b'?'braceOne':'braceSource']);break;}});
 if(id==='spark.2.b'){n=apply(v,end);const m=apply(n,jab(u,t));A.ok(!m.units[u.id].cx?.storedSpark);A.equal(m.units[t.id].health,t.health-E.CH.spark.basicAttack-1);}
 if(id.startsWith('hook.')){v.units[f.y.id].position=xy(-2,2);const m=apply(v,{...hand(v,t,'cmd_shove'),targetId:u.id});A.deepEqual(m.units[u.id].position,u.position);A.ok(!m.units[u.id].cx?.braceOne&&!m.units[u.id].cx?.braceSource);}
});function zMove(f){f.z.position=xy(1,1);f.y.position=xy(1,-1);}
for(const id of ['spark.1.a','spark.3.a','loom.3.a','loom.3.b','relay.3.a','ram.2.b'])test(id+' one legal alternate origin; stock cast rejected',()=>{const f=fx(id),{s,u,h,z,y,t,g}=f;
 u.position=xy(-2,-1);t.position=xy(-2,1);h.position=xy(-1,-1);z.position=xy(-1,1);y.position=xy(0,2);g.position=xy(1,-1);let c,p={};
 if(id.startsWith('spark')){ticket(s,u,'attacker',{ref:t.id,hex:t.position,origin:h.position});p.targetId=h.id;c={...hand(s,u,'sig_tag'),targetId:t.id};}
 if(id.startsWith('loom')||id==='relay.3.a'){z.position=t.position;t.position=xy(0,0);h.shield=3;
 if(id==='loom.3.a'||id==='relay.3.a')ticket(s,u,'recipient',{ref:h.id,hex:h.position});else ticket(s,u,'thread',{hex:h.position});
 c={...hand(s,u,id==='relay.3.a'?'sig_relay_orders':'sig_link_line'),...(id==='loom.3.a'?{targetIds:[h.id,z.id]}:{targetId:z.id})};if(id==='relay.3.a')z.basicMoveTurn=s.globalTurn;}
 if(id==='ram.2.b'){u.position=xy(0,1);h.position=xy(2,-1);z.position=xy(-1,1);const b=structure(f,'build_relay_pylon',xy(1,1)),b2=structure(f,'build_charge_generator',xy(2,1),'N');p.targetId=b.id;c=jab(u,b2);}
 A.throws(()=>E.apply(s,c));chosen(f,c,p,(m,a)=>{if(id.startsWith('spark')){A.ok(m.units[t.id].mark);A.ok(!a.cx?.attacker);}else if(id==='ram.2.b')A.ok(!m.buildings[c.targetId]||m.buildings[c.targetId].health<s.buildings[c.targetId].health);else A.equal(m.units[z.id].shield,1);});
});
for(const id of ['fuse.1.a','fuse.2.b','fuse.3.a','fuse.3.b'])test(id+' scatterblast center, one splash budget with friendly fire',()=>{const f=fx(id),{s,u,h,z,y,t,g}=f;let point=xy(0,0),p={},a=u,extra=false;
 if(id==='fuse.1.a'){ticket(s,u,'fuse',{hex:point});p.targetId=h.id;}
 if(id==='fuse.2.b'||id==='fuse.3.a'){u.position=xy(-2,-1);if(id==='fuse.3.a'){h.position=xy(-1,-1);z.position=xy(1,0);p.targetId=h.id;}point=xy(-2,1);t.position=point;ticket(s,u,id==='fuse.2.b'?'splashPoint':'fuse',{hex:point});}
 if(id==='fuse.3.b'){a=u;g.position=xy(-2,2);p.ownerId=u.id;}
 const c={...hand(s,a,'sig_scatterburst'),hex:point};chosen(f,c,p,(m,a,v,target)=>{if(id!=='fuse.1.a')A.ok(target.health<t.health);if(id==='fuse.1.a'){A.equal(v.health,h.health);A.equal(a.health,u.health);A.equal(target.health,t.health);A.ok(a.cx.pendingBlast);A.ok(!a.cx?.fuse);const endState=apply(m,end);A.equal(endState.units[t.id].health,t.health-2);A.ok(endState.units[h.id].health<h.health);A.ok(!endState.units[u.id].cx?.pendingBlast);}if(id==='fuse.3.b'){A.equal(a.health,u.health);A.equal(a.shield,1);}if(id==='fuse.2.b'||id==='fuse.3.a')A.ok(!a.cx?.fuse&&!a.cx?.splashPoint);});});
for(const id of ['glint.1.a','glint.3.a','glint.3.b'])test(id+' retarget one hit without duplicating primary or bounce',()=>{const f=fx(id),{s,u,h,t,g}=f;const e=s.units['N:bastion'];Object.assign(e,{position:id==='glint.3.a'?xy(2,-1):xy(1,-1),health:E.unitMaxHealth(e),deployments:1});const p={targetId:e.id,helperId:h.id};let c;
 if(id==='glint.3.b'){delete p.helperId;t.shield=1;u.power=1;e.armorUsedTurn=s.globalTurn;c=jab(u,t);}else{ticket(s,u,'reflector',{ref:t.id,hex:t.position});g.id==='N:glint'&& (g.position=xy(-1,0));if(id==='glint.1.a'){p.targetId=e.id;e.position=xy(1,-1);}c={...hand(s,u,'sig_ricochet'),targetId:t.id};}chosen(f,c,p,(m,a,_,v)=>{if(id==='glint.3.b'){A.equal(v.health,t.health);A.equal(v.shield,0);A.equal(m.units[e.id].health,e.health-1);}else{A.ok(!a.cx?.reflector);A.ok(m.events.some(x=>x.type==='damage'&&x.unitId===p.targetId));}});});
for(const id of ['zip.1.a','zip.2.a','zip.2.b','zip.3.a','zip.3.b'])test(id+' real paid move/swap and no duplicate movement shield',()=>{const f=fx(id),{s,u,h,z,t}=f;h.position=xy(1,1);z.position=xy(-1,1);let c=step(u,xy(1,0)),p={targetId:h.id};if(id==='zip.2.b'){u.shield=2;c={...hand(s,u,'cmd_swap'),targetId:h.id};p={};}
 if(id==='zip.2.a'||id==='zip.3.a'){c={...hand(s,u,'sig_slipstream'),path:[h.position,xy(2,1)]};}
 if(id==='zip.3.b')p.hex=xy(1,2);const n=chosen(f,c,p,(m,a,v)=>{switch(id){case 'zip.1.a':A.equal(v.shield,1);A.equal(a.shield,0);break;case 'zip.2.b':A.equal(a.shield,1);A.equal(v.shield,1);A.deepEqual(a.position,h.position);break;case 'zip.3.b':A.deepEqual(v.position,p.hex);A.equal(a.shield,1);break;default:A.equal(a.cx.baton.ref,h.id);A.equal(v.shield,0);}});
 if(id==='zip.2.a'||id==='zip.3.a'){const m=apply(n,step(u,xy(1,2)));A.equal(m.units[h.id].shield,1);A.equal(m.units[u.id].shield,0);A.ok(!m.units[u.id].cx?.baton);}
});
for(const id of ['hook.1.a','hook.2.b','hook.3.a'])test(id+' real aligned pull conserves damage/steps and shield',()=>{const f=fx(id),{s,u,h,t}=f;let target=t;u.position=xy(0,2);f.y.position=xy(-2,2);h.position=xy(1,1);t.position=xy(0,-1);let p={};
 if(id==='hook.2.b'){h.position=xy(0,-1);t.position=xy(1,-1);target=h;h.shield=2;}
 else {ticket(s,u,'tether',{ref:t.id,hex:t.position});if(id==='hook.1.a'){h.health--;p.targetId=h.id;}else p.hex=xy(1,2);}
 chosen(f,{...hand(s,u,'sig_grapple'),targetId:target.id},p,(m,a,v,b)=>{if(id==='hook.2.b'){A.equal(v.shield,1);A.equal(a.shield,1);A.equal(v.health,h.health);A.deepEqual(v.position,xy(0,1));}else{A.deepEqual(b.position,xy(0,0));A.equal(b.health,t.health);if(id==='hook.1.a')A.equal(v.shield,1);else A.deepEqual(a.position,p.hex);}});});


for(const id of ['rook.1.a','rook.1.b','rook.2.a','rook.2.b','rook.3.a','rook.3.b'])test(id+' a real knockout buys a single advancement or banner',()=>{const f=fx(id),{s,u,h,t}=f;t.health=1;if(id==='rook.2.a')u.root={untilOwnerTurn:3};let p={},c=jab(u,t);
 if(id==='rook.3.a'){// Fresh independent mastery really earns its one rally fallback from a paid KO.
 const next=apply(s,c);A.ok(next.units[u.id].cx.rally);f.s=next;f.g.position=xy(-1,0);const gg=next.units[f.g.id];c={...hand(next,u,'sig_lunge'),path:[t.position,xy(-1,1)],targetId:gg.id};next.units[f.z.id].position=xy(-2,2);}
 if(id==='rook.3.b')p.targetId=h.id;const n=chosen(f,c,p,(n,a,v,b)=>{if(id==='rook.3.a'){A.deepEqual(a.position,xy(-1,1));A.ok(!a.cx?.rally);return;}A.equal(b.position,null);A.deepEqual(a.position,u.position);if(id==='rook.1.b'||id==='rook.2.a')A.deepEqual(a.cx.banner.hex,t.position);if(id==='rook.3.b')A.deepEqual(v.position,t.position);if(id==='rook.1.a')A.deepEqual(a.cx.rally.hex,t.position);});
 if(id==='rook.2.b'){const m=apply(n,step(h,xy(1,-1)));A.deepEqual(m.units[u.id].position,t.position);A.ok(!m.units[u.id].cx.delayed);}
 if(id==='rook.1.b'||id==='rook.2.a'){const m=apply(n,step(h,t.position));A.equal(m.units[h.id].shield,2);A.ok(!m.units[u.id].cx?.banner);}
});
test('hook.3.b earns an actual optional follow lane, only after opponent displaces adjacent ally',()=>{const f=fx('hook.3.b'),{s,u,h,t}=f;const n=arm(f);n.units[f.z.id].position=xy(-2,2);n.units[t.id].position=xy(1,-1);n.units[h.id].position=xy(1,0);
 const c={...hand(n,t,'cmd_shove'),targetId:h.id},m=fired(f,n,c,(m,a)=>A.deepEqual(a.cx.lifeline.hex,h.position));const v=apply(m,end),w=apply(v,step(u,h.position,xy(0,0)));A.deepEqual(w.units[u.id].position,xy(0,0));A.ok(!w.units[u.id].cx?.lifeline);
});
for(const id of ['volt.3.a','bastion.3.a','ram.2.a','ram.3.a','ram.3.b'])test(id+' trades only the actual printed attack/cast/placement opportunity',()=>{const f=fx(id),{s,u,h,z,t}=f;let c,p={};
 if(id==='volt.3.a'){h.shield=3;c={...hand(s,u,'sig_volt_capacitor'),targetId:h.id};p.targetId=z.id;}
 if(id==='bastion.3.a'){const b=structure(f,'build_relay_pylon',xy(1,1));b.health--;ticket(s,u,'anchor');p.targetId=b.id;c=hand(s,u,'sig_bastion_battery');}
 if(id==='ram.2.a'){const b=structure(f,'build_charge_generator',xy(1,1),'N');t.position=xy(1,2);t.shield=2;p.targetId=t.id;c=jab(u,b);}
 if(id.startsWith('ram.3.')){const b=structure(f,'build_charge_generator',xy(1,1),'N');b.health=1;const m=apply(s,jab(u,b));A.deepEqual(m.units[u.id].cx.rubble.hex,b.position);f.s=m;
 if(id==='ram.3.a'){m.units[h.id].position=xy(-1,1);m.units[z.id].position=xy(-2,2);c=step(h,u.position,b.position);}else{m.units[h.id].position=xy(-1,-1);c={...hand(m,h,'build_relay_pylon'),hex:xy(2,1)};}}
 chosen(f,c,p,(m,a,v,b)=>{if(id==='volt.3.a'){A.equal(v.shield,3);A.equal(m.units[z.id].shield,1);}
 if(id==='bastion.3.a')A.equal(m.buildings[p.targetId].health,s.buildings[p.targetId].health+1);
 if(id==='ram.2.a'){A.equal(b.shield,1);A.equal(m.buildings[c.targetId]?.health??0,s.buildings[c.targetId].health-3);}
 if(id==='ram.3.a')A.deepEqual(v.position,xy(1,1));if(id==='ram.3.b')A.deepEqual(Object.values(m.buildings).find(x=>x.team==='S').position,c.hex);});
});
test('sentinel.2.b enemy destroys actual connected structure, shield diverted only on next powered start',()=>{const f=fx('sentinel.2.b'),{s,u,h,t,g}=f;f.z.position=xy(0,2);f.y.position=xy(-2,2);const b=structure(f,'build_relay_pylon',xy(-1,1));b.health=1;const n=arm(f,{targetId:h.id}),m=fired(f,n,jab(t,b),(m,a)=>{A.deepEqual(a.cx.surge.ref,h.id);A.ok(!m.buildings[b.id]);});const v=apply(m,end);A.equal(v.units[h.id].shield,1);A.equal(v.units[u.id].shield,0);});
for(const id of ['architect.1.a','architect.1.b','architect.2.a','architect.2.b','architect.3.a','architect.3.b'])test(id+' real construction, actual footprint and dormant completion',()=>{const f=fx(id),{s,u,h,z,y,t}=f;let pos=xy(1,1),p={},def=id==='architect.3.a'?'sig_architect_siege':'build_charge_generator',surv;
 if(id==='architect.1.a'){u.position=xy(-2,-1);h.position=xy(-1,-1);pos=xy(-2,1);ticket(s,u,'plan',{hex:pos});p.targetId=h.id;}
 if(id==='architect.2.a'||id==='architect.3.b'){u.position=xy(-2,-1);h.position=xy(-1,-1);pos=xy(0,0);if(id==='architect.2.a')ticket(s,u,'plan',{hex:xy(-1,-1)});else{ticket(s,u,'emergency',{hex:xy(-1,-1),seq:s.nextCommandSequence});p.targetId=h.id;}
 t.position=xy(1,-1);pos=xy(0,-1);if(id==='architect.2.a')h.position=xy(1,1);const candidates=E.cells(s).filter(x=>E.dist(u.position,x)>2&&E.dist(x,xy(-1,-1))<=2&&E.los(s,xy(-1,-1),x)&&E.free(s,x)&&E.dist(x,Object.values(s.units).find(v=>v.team==='N'&&v.isGeneral).position)>2);pos=candidates[0];A.ok(pos);}
 if(id==='architect.1.b')h.health--;if(id==='architect.2.b'){surv=structure(f,'build_relay_pylon',xy(0,0));surv.health--;t.position=xy(1,-1);p.targetId=surv.id;}
 if(id==='architect.3.a')ticket(s,u,'plan',{hex:pos});
 const c={...hand(s,u,def),hex:pos};const n=chosen(f,c,p,(m,a,v)=>{const b=Object.values(m.buildings).find(v=>v.cardId===c.cardId);A.ok(b);A.deepEqual(b.position,pos);A.equal(E.buildingActive(m,b),false);
 if(id==='architect.1.b')A.equal(v.shield,1);if(id==='architect.2.b'){A.equal(m.buildings[surv.id].health,surv.health+1);A.equal(s.players.S.energy-m.players.S.energy,E.CA[def].energy);}
 if(id==='architect.3.a')A.equal(b.cx.survey.ref,u.id);if(id==='architect.3.b')A.ok(m.circuitSpent[u.id+':'+id]);});});
test('all 73 previously unimplemented Circuit crew IDs require verified public action and state assertions',()=>A.deepEqual([...seen].sort(),Object.keys(bindings).sort()));

import {spec,stockHooks} from './progression-circuit-crew-layout.mjs';import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';import {CHOICE_BINDINGS as allBindings} from '../dist/progression/implemented.js';
const rows=spec.map(([id,kind,faction,rarity,ownerId,stats,miles])=>({id,kind,faction,rarity,ownerId,grows:stats.map(([path,label,values])=>({path,label,values})),milestones:miles.map(([level,g],i)=>({id:id+'.'+(i+1),level,choices:['a','b'].map((side,j)=>{const k=id+'.'+(i+1)+'.'+side,bind=allBindings[k]||stockHooks[k];return {id:k,name:k,summary:k,requires:g[j],hook:bind?.hook||'staging.unavailable',params:bind?.params,disabled:!bind};})}))}));
const cat=compileCatalog({content:D,rows,rules:{...MILESTONES,id:'circuit-matrix',costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)])),winsPerDrop:3,copiesPerDrop:2},allowedHooks:new Set(['staging.unavailable',...Object.values({...stockHooks,...allBindings}).map(x=>x.hook)])});
for(const r of rows.filter(x=>x.kind==='crew'))test(r.id+' eight branch builds × actual own/peer thresholds × ranked and equalized caps',()=>{
 const peer=E.CH[r.id].signatureCardIds[0],pr=rows.find(x=>x.id===peer),deck=E.completeDeck({characters:[r.id,...['zip','volt','patch','spark'].filter(k=>k!==r.id)].slice(0,4),commonCards:[]});
 for(let pattern=0;pattern<8;pattern++){
 const choices=r.milestones.map((m,i)=>m.choices[(pattern>>i)&1]); for(const cap of new Set([1,5,10,15,...r.milestones.flatMap(m=>[m.level-1,m.level]),...(pr?.milestones||[]).flatMap(m=>[m.level-1,m.level])])){
 for(const peerLevel of new Set([1,15,...(pr?.milestones||[]).flatMap(m=>[m.level-1,m.level])])){const items=Object.fromEntries(rows.map(x=>[x.id,{level:x.id===peer?peerLevel:15,unlockedEvolutions:x===r?choices.map(x=>x.id):[]}]));
 const ranked=composeMatch(cat,{kind:'ranked',arenaId:'a',arenaCaps:{a:cap},south:deck,north:deck,profiles:{S:{items},N:{items}},allOwned:true}).teams.S[r.id];
 const allowed=choices.filter((ch,i)=>r.milestones[i].level<=cap&&ch.requires.every(q=>Math.min(peerLevel,cap)>=q.level));
 A.deepEqual(ranked?.evolutions||[],allowed.map(x=>x.id));for(const ch of choices)for(const g of ch.requires)A.equal(g.level,pr.milestones[g.atPeerMilestoneIndex].level);
 for(const g of r.grows)A.equal(ranked?.stats?.[g.path]??g.values[0],g.values[cap-1]);
 if(peerLevel===15){const select=Object.fromEntries(allowed.map(c=>[c.id.slice(0,-2),c.id]));const snap=composeMatch(cat,{kind:'friend-equalized',equalLevel:cap,south:deck,north:deck,branchSelections:{S:{[r.id]:select}}}).teams.S[r.id];for(const c of allowed)A.ok(snap.evolutions.includes(c.id));}
 }}}
});

test('earned shield break → next real paid share, not a forged, expired or second allocation',()=>{const f=fx('coil.3.b'),{u,h,t}=f;u.shield=1;let n=apply(f.s,end);n=apply(n,jab(t,u));A.ok(n.units[u.id].cx.broken);n=apply(n,end);const c={...hand(n,u,'cmd_guard'),circuit:{id:f.id,targetId:h.id}};
 const expired=cp(n);expired.units[u.id].cx.broken.until=n.globalTurn-1;A.throws(()=>E.apply(expired,c),/Circuit/);const m=apply(n,c);A.ok(!m.units[u.id].cx?.broken);const again={...hand(m,u,'cmd_guard'),circuit:c.circuit};A.throws(()=>E.apply(m,again));});
test('counter recorded before Tag; counter-recursion suppressed and expired LOS receipts refused',()=>{const f=fx('spark.1.a'),{u,h,t}=f;u.position=xy(-1,1);f.z.position=xy(1,1);t.position=xy(-2,1);let n=apply(f.s,end);n=apply(n,jab(t,u));A.equal(n.units[u.id].cx.attacker.ref,t.id);A.equal(n.events.filter(e=>e.type==='counterfire').length,1);n=apply(n,end);const k=n.units[u.id].cx.attacker;n.units[u.id].position=xy(-2,-1);n.units[t.id].position=xy(-2,1);const c={...hand(n,u,'sig_tag'),targetId:t.id,circuit:{id:f.id}};const expired=cp(n);expired.units[u.id].cx.attacker.until=n.globalTurn-1;A.throws(()=>E.apply(expired,c),/range|Circuit/);A.ok(apply(n,c).units[t.id].mark);});
test('Loom full-shield share anchors only the second Link Line recipient; one full-health anchor alone buys no free cast',()=>{const f=fx('loom.3.a'),{s,u,h,z}=f;u.position=xy(-2,-1);h.position=xy(-1,-1);z.position=xy(-2,1);h.shield=2;let n=apply(s,hand(s,u,'cmd_guard'));A.equal(n.units[h.id].shield,3);A.equal(n.units[u.id].cx.recipient.ref,h.id);const c={...hand(n,u,'sig_link_line'),targetIds:[h.id,z.id],circuit:{id:f.id}};A.throws(()=>E.apply(n,{...c,targetIds:[h.id]}));A.throws(()=>E.apply(n,{...c,targetIds:[z.id,h.id]}));A.equal(apply(n,c).units[z.id].shield,1);});
test('engine never duplicates deferred direct/retaliation damage, and removes defender ticket when target dies',()=>{const f=fx('spark.2.b'),{u,t}=f;const m=apply(arm(f),jab(t,u));A.equal(m.units[u.id].cx.storedSpark.n,1);
 m.units[u.id].health=1;m.units[f.g.id].position=xy(1,1);const lethal={...hand(m,f.g,'cmd_strike'),targetId:u.id};const v=apply(m,lethal);A.equal(v.units[u.id].position,null);A.ok(!v.units[u.id].cx);});
test('Circuit selectors do not expose unequipped, illegal cost, used guard, enemy owner or malformed branch',()=>{const f=fx('coil.2.b'),{s,u,h,t}=f;u.shield=3;const c=hand(s,u,'cmd_guard'),op={id:f.id,ownerId:u.id,targetId:h.id};
 A.ok(E.circuitPublicChoices(s,c).some(x=>x.circuit?.targetId===h.id));A.ok(E.legalActions(s,{actorId:u.id,cardId:c.cardId,includeCrewEvolutions:true}).some(x=>x.circuit?.targetId===h.id));const zero=cp(s);zero.players.S.energy=0;A.deepEqual(E.circuitPublicChoices(zero,c),[]);
 for(const bad of [{...op,targetId:t.id},{...op,ownerId:t.id},{...op,id:'relay.2.a'},{...op,amount:50}])A.throws(()=>E.apply(s,{...c,circuit:bad}));
 const base=cp(s);delete base.collectionRules;A.throws(()=>E.apply(base,{...c,circuit:op}),/unavailable/);const armed=fx('sentinel.2.a');A.throws(()=>E.apply(armed.s,{type:'end',circuitOrder:{id:armed.id,ownerId:armed.u.id,targetId:armed.h.id}}),/structure/);
 const used=cp(s);used.circuitSpent={[u.id+':'+f.id]:true};A.throws(()=>E.apply(used,{...c,circuit:op}),/spent/);});
test('remote fuse needs actual return fire, a moved caster and a living adjacent spotter with normal sight and range',()=>{const f=fx('fuse.3.a'),{s,u,h,t}=f;u.position=xy(-2,1);t.position=xy(-1,1);f.z.position=xy(1,1);let n=apply(apply(s,end),jab(t,u));A.deepEqual(n.units[u.id].cx.fuse.hex,u.position);n=apply(n,end);n.units[u.id].position=xy(-2,-1);n.units[h.id].position=xy(-1,-1);
 const c={...hand(n,u,'sig_scatterburst'),hex:u.position,circuit:{id:f.id,targetId:h.id}};A.throws(()=>E.apply(n,{...c,circuit:{id:f.id}}));const far=cp(n);far.units[h.id].position=xy(3,-1);A.throws(()=>E.apply(far,c));let m=apply(n,c);A.ok(!m.units[u.id].cx?.fuse);});
test('architect salvage survey is usable only once, on a later paid activated gun shot with genuine alternate sight',()=>{const f=fx('architect.3.a'),{s,u,t,h,z,y}=f;u.position=xy(-1,-1);h.position=xy(0,-1);z.position=xy(0,-2);t.position=xy(-2,1);const pad=xy(-2,-1);ticket(s,u,'plan',{hex:pad});
 const c={...hand(s,u,'sig_architect_siege'),hex:pad,circuit:{id:f.id}},m=apply(s,c),b=Object.values(m.buildings).find(b=>b.kind==='cannon'),fire={type:'structure',action:'fire',buildingId:b.id,actorId:b.id,targetId:t.id};A.throws(()=>E.apply(m,fire));m.units['S:volt'].position=xy(-1,-2);const n=apply(apply(m,end),end);A.ok(E.powered(n,n.buildings[b.id]));A.ok(!E.los(n,pad,t.position));const v=apply(n,fire);A.ok(v.units[t.id].health<n.units[t.id].health);A.ok(!v.buildings[b.id].cx?.survey);A.throws(()=>E.apply(v,fire));});
