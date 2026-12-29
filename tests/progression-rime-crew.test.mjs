import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import {rimeBindings} from '../dist/progression/rime-crew.js';
const D=structuredClone(legacyFixture);E.configure(D);
const xy=(q,r)=>({q,r}),cp=structuredClone,empty={};const seen=new Set();
function fx(id,more=[]){const who=id.split('.')[0],pool=[who,...(who==='drift'?['sleet']:[]),...['glaze','drift','whiteout','sleet','snowcap'].filter(k=>k!==who)].slice(0,4),ds=E.completeDeck({characters:pool,commonCards:['sig_whiteout_veil','sig_drift_froststep']}),dn=E.completeDeck({characters:['ram','coil','patch','volt'],commonCards:[]}),ids=[id,...more],training={level:15,hooks:Object.fromEntries(ids.map(id=>['rimeCrew.'+id,true])),stats:{},evolutions:ids};
 const s=E.createMatch({objective:'assault',south:ds,north:dn,mapId:'atrium',deploymentMode:'paid',progression:{version:1,rulesId:'rime',kind:'solo',cap:15,teams:{S:{[who]:training},N:{}}}});
 const [u,h,z,y]=pool.map(k=>s.units['S:'+k]),[t,g]=dn.characters.map(k=>s.units['N:'+k]);
 for(const [v,p] of [[u,xy(0,1)],[h,xy(1,0)],[z,xy(-1,1)],[y,xy(-2,2)],[t,xy(0,0)],[g,xy(-1,0)]]){v.position=p;v.health=E.unitMaxHealth(v);v.deployments=1;v.chill=0;v.frozen=null;}s.players.S.energy=6;s.players.N.energy=6;return {s,u,h,z,y,t,g,id};
}
const paid=(s,c)=>{const old=JSON.stringify(s),next=E.apply(s,c);A.equal(old,JSON.stringify(s));A.deepEqual(next,E.apply(JSON.parse(old),cp(c)));E.invariants(next);return next;};
const set=(s,u,k,data,n=3)=>{(u.rime??={})[k]={...data,until:s.globalTurn+n};};
const ice=(s,t)=>t.frozen={untilOwnerTurn:s.players[t.team].turnsStarted+1};
const freeze=(f)=>ice(f.s,f.t);
function cast(f,def,t){const {s,u}=f,i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===u.team&&s.cardInstances[k].definitionId===def);A.ok(i,def);for(const k of ['hand','drawPile','discardPile'])s.players[u.team][k]=s.players[u.team][k].filter(v=>v!==i);s.players[u.team].hand.push(i);return {type:'play',actorId:u.id,cardId:i,...t&&{targetId:t.id}};}
const jab=(a,t)=>({type:'basic',action:'jab',actorId:a.id,targetId:t.id}),step=(a,...path)=>({type:'basic',action:'step',actorId:a.id,path});
function check(f,c,p,asserted){c={...c,rime:{id:f.id,...p}};const before=f.s.players.S.energy,got=paid(f.s,c);A.ok(got.players.S.energy<before);A.ok(got.events.some(x=>x.choice===f.id),f.id);asserted(got,got.units[f.u.id],got.units[f.t.id],got.units[f.h.id],got.units[f.z.id]);const naked=cp(f.s);delete naked.units[f.u.id].training;A.throws(()=>E.apply(naked,c),/Rime/);const poor=cp(f.s);poor.players.S.energy=0;A.throws(()=>E.apply(poor,c));seen.add(f.id);return got;}
function observe(f,c,asserted){const n=paid(f.s,c);asserted(n);seen.add(f.id);return n;}
for(const id of ['flurry.2.a','flurry.3.b','sleet.1.b','sleet.2.a','sleet.2.b','hail.1.b','hail.2.a','icicle.2.a','icicle.2.b','icicle.3.b','hoarfang.2.b','hoarfang.3.b'])test(id+' paid Jab trades only a real passive and preserves replay',()=>{
 let f=fx(id),{s,u,h,t,g}=f,p={};if(['flurry.3.b','hail.2.a','icicle.3.b','hoarfang.3.b'].includes(id))t.chill=1;if(id==='flurry.3.b'){ice(s,h);p.targetId=h.id;}if(id==='sleet.1.b'||id==='sleet.2.a')t.warm={untilOwnerTurn:5};if(id==='sleet.2.b'){p.targetId=h.id;u.shield=1;}
 if(id==='hail.2.a'){p.hex=xy(1,-1);}
 if(['icicle.2.a','icicle.2.b','hoarfang.2.b'].includes(id))freeze(f);if(id==='icicle.2.b'){h.chill=1;p.targetId=h.id;}if(id==='icicle.3.b'){g.chill=1;p.targetId=g.id;}if(id==='hoarfang.2.b')t.shield=2;if(id==='hoarfang.3.b')p.targetId=h.id;
 const m=check(f,jab(u,t),p,(n,a,b,c)=>{switch(id){case 'flurry.2.a':A.equal(b.chill,0);A.equal(a.rime.route.id,t.id);break;case 'flurry.3.b':A.equal(c.frozen,null);A.equal(b.chill,1);break;case 'sleet.1.b':A.equal(b.mark,null);A.equal(a.rime.sight.id,t.id);break;case 'sleet.2.a':A.ok(b.mark);A.equal(b.chill,0);break;case 'sleet.2.b':A.equal(c.shield,1);A.equal(a.shield,0);A.equal(b.chill,1);break;case 'hail.1.b':A.equal(b.chill,0);A.ok(a.rime.gauge);break;case 'hail.2.a':A.deepEqual(a.rime.forecast.hex,p.hex);break;case 'icicle.2.a':A.deepEqual(b.position,xy(0,-1));break;case 'icicle.2.b':A.equal(c.chill,0);break;case 'icicle.3.b':A.equal(n.units[g.id].health,g.health-1);break;case 'hoarfang.2.b':A.equal(b.shield,0);A.equal(b.health,t.health-1);break;case 'hoarfang.3.b':A.equal(c.rime.fang.target,t.id);break;}});
 if(id==='flurry.2.a'){const v=paid(paid(m,{type:'end'}),step(t,xy(1,-1)));A.ok(v.units[t.id].mark);}
 if(id==='hoarfang.3.b'){const v=paid(m,jab(h,t));A.ok(!v.units[h.id].rime?.fang);A.ok(v.units[t.id].health<=m.units[t.id].health-2);}
});
for(const id of ['snowcap.1.a','snowcap.2.a','snowcap.2.b','snowcap.3.a','snowcap.3.b','meltwick.1.a','meltwick.2.a','meltwick.2.b','meltwick.3.a','meltwick.3.b'])test(id+' actual Thaw spell; legal heal or shield allocation',()=>{
 const f=fx(id),{s,u,h,z,y}=f;h.chill=1;
 const magic=id.startsWith('snowcap')?'sig_snowcap_cocoa':'sig_meltwick_trail',c=cast(f,magic,h);let p={targetId:z.id};
 if(id==='snowcap.1.a'){h.health--;z.health--;}
 if(['snowcap.2.a','snowcap.3.b','meltwick.1.a','meltwick.2.a','meltwick.3.a','meltwick.3.b'].includes(id)){z.position=xy(2,-1);z.health--;}
 if(id==='snowcap.3.a'){z.health--;y.position=xy(2,-1);y.health--;p.helperId=y.id;}
 if(id==='meltwick.3.a'){set(s,u,'bearer',{id:h.id,hex:h.position,seq:s.nextCommandSequence-1});z.basicMoveTurn=s.globalTurn;}
 if(id==='meltwick.3.b')h.health--;
 const n=check(f,c,p,(n,a,t,b,d)=>{A.equal(b.chill,0);switch(id){case 'snowcap.1.a':case 'snowcap.2.a':case 'snowcap.3.b':A.equal(d.health,z.health+1);break;case 'snowcap.3.a':A.equal(d.health,z.health+1);A.equal(n.units[y.id].health,y.health+1);break;case 'snowcap.2.b':A.equal(a.rime.cup.n,1);break;case 'meltwick.1.a':A.equal(b.rime.lantern.id,z.id);break;case 'meltwick.2.a':A.equal(d.rime.selfLantern.n,1);break;case 'meltwick.2.b':A.deepEqual(a.rime.beacon.hex,h.position);break;case 'meltwick.3.a':A.notEqual(d.basicMoveTurn,s.globalTurn);break;case 'meltwick.3.b':A.equal(d.shield,z.shield+1);A.equal(b.shield,0);A.equal(b.health,h.health+1);}});
 const nope=cp(s);nope.units[h.id].chill=0; if(id!=='meltwick.3.a')A.throws(()=>E.apply(nope,{...c,rime:{id,...p}}));
 if(id==='meltwick.1.a'){n.units[z.id].position=xy(2,-1);const v=paid(n,step(h,xy(1,-1)));A.equal(v.units[z.id].health,z.health+1);}
 if(id==='meltwick.2.a'){const v=paid(n,step(z,xy(2,-2)));A.equal(v.units[z.id].health,z.health+1);}
 if(id==='meltwick.2.b'){const m=paid(n,step(h,xy(1,-1)));m.units[z.id].position=xy(2,-1);m.units[z.id].health--;const v=paid(m,step(z,h.position));A.equal(v.units[z.id].health,m.units[z.id].health+1);}
});
for(const id of ['glaze.1.a','glaze.2.a','glaze.2.b','whiteout.2.a','whiteout.2.b'])test(id+' real paid one-energy Thaw',()=>{const f=fx(id),{s,u,h}=f;u.chill=1;const c={type:'thaw',targetId:u.id};if(id==='glaze.2.b')h.spores=1;if(id==='whiteout.2.a')set(s,u,'depart',{hex:xy(1,-1)});
 const n=check(f,c,{targetId:h.id},(n,a,t,b)=>{A.equal(a.chill,0);if(id==='glaze.1.a'){A.equal(a.shield,1);A.equal(a.rime.mirror.id,h.id);}else A.equal(a.shield,0);if(id==='glaze.2.a')A.ok(b.warm);if(id==='glaze.2.b')A.equal(b.spores,0);if(id==='whiteout.2.a')A.ok(a.rime.shieldTile);if(id==='whiteout.2.b')A.ok(b.rime.shieldCover);});
 if(id==='whiteout.2.a'){const v=paid(n,step(h,xy(1,-1)));A.equal(v.units[h.id].shield,1);}
 if(id==='whiteout.2.b'){const m=paid(n,{type:'end'});const v=paid(m,jab(f.t,h));A.equal(v.units[h.id].health, h.health-Math.max(0,E.CH[f.t.characterId].basicAttack-1));A.equal(v.units[h.id].rime?.shieldCover,undefined);}
});
for(const id of ['icicle.1.a','icicle.3.a','hoarfang.3.a','permafrost.3.b','glaze.3.b','glaze.1.a','sleet.1.a','flurry.1.a','flurry.3.a','hail.1.a','hail.3.a','hail.3.b','whiteout.3.b'])test(id+' genuine paid signature with actual cold, anchor and recipients',()=>{
 const f=fx(id),{s,u,h,z,t,g}=f;let c,p={};
 if(id.startsWith('icicle.')){c=cast(f,'sig_icicle_pierce',t);set(s,u,'track',{id:t.id,hex:id==='icicle.3.a'?xy(1,-1):t.position});t.chill=1;if(id==='icicle.1.a'){t.root={untilOwnerTurn:4};t.shield=2;}else{g.chill=1;p.targetId=g.id;}}
 if(id==='hoarfang.3.a'){c=cast(f,'sig_hoarfang_fang',t);set(s,u,'preyStep',{id:t.id,hex:xy(1,1)});t.chill=1;}
 if(id==='permafrost.3.b'){c=cast(f,'sig_permafrost_fist',t);t.chill=1;}
 if(id.startsWith('glaze.')){c=cast(f,'sig_glaze_polish',h);h.chill=1;if(id==='glaze.3.b'){u.shield=3;h.shield=0;}else{set(s,u,'mirror',{id:z.id,hex:z.position});p.targetId=yId(f);}}
 if(id==='sleet.1.a'){c=cast(f,'sig_sleet_feather',t);set(s,u,'feather',{id:t.id,hex:xy(1,-1)});set(s,u,'oldFeather',{id:t.id,hex:xy(1,-1)});}
 if(id.startsWith('flurry.')){c=cast(f,'sig_flurry_pounce');c.path=[xy(1,1)];set(s,u,'print',{hex:id==='flurry.1.a'?u.position:xy(1,1)});if(id==='flurry.3.a'){t.position=xy(1,2);p.targetId=t.id;}}
 if(id.startsWith('hail.')){c=cast(f,'sig_hail_storm');set(s,u,'forecast',{id:t.id,hex:t.position});p.hex=xy(1,-1);}
 if(id==='whiteout.3.b'){c=cast(f,'sig_whiteout_veil');c.hex=xy(1,1);set(s,u,'veil',{hex:u.position});}
 const n=check(f,c,p,(n,a,b,v)=>{switch(id){case 'icicle.1.a':A.equal(b.chill,1);A.equal(b.shield,0);break;case 'icicle.3.a':A.equal(b.chill,1);A.equal(n.units[g.id].chill,0);break;case 'hoarfang.3.a':A.deepEqual(a.position,xy(1,1));A.equal(b.health,t.health-1);break;case 'permafrost.3.b':A.deepEqual(b.position,xy(0,-1));A.equal(b.chill,1);break;case 'glaze.3.b':A.equal(v.shield,3);A.equal(a.shield,1);break;case 'glaze.1.a':A.equal(n.units[yId(f)].shield,1);A.equal(v.shield,0);break;case 'sleet.1.a':A.equal(b.chill,0);A.equal(a.rime.chillTile.n,2);break;case 'flurry.1.a':A.equal(b.chill,1);break;case 'flurry.3.a':A.equal(b.chill,0);break;case 'hail.1.a':case 'hail.3.b':A.equal(b.chill,1);break;case 'hail.3.a':A.equal(b.chill,0);A.equal(b.health,t.health);break;case 'whiteout.3.b':A.deepEqual(a.rime.veil.hex,c.hex);break;}});
 if(id==='sleet.1.a'){const m=paid(n,{type:'end'}),r=paid(m,step(t,xy(1,-1)));A.equal(r.units[t.id].chill,2);}
});function yId(f){return f.y.id;}

for(const id of ['flurry.2.b','drift.1.a','drift.1.b','drift.2.a','drift.2.b','drift.3.a','drift.3.b','hoarfang.1.a','hoarfang.2.a'])test(id+' paid path budget, movement status, and follow-up',()=>{
 const f=fx(id),{s,u,h,z,t,g}=f;
 h.position=xy(0,2);z.position=xy(-2,2);f.y.position=xy(-3,2);g.position=xy(-1,0);const p1=xy(1,0),p2=xy(1,-1);
 if(id==='flurry.2.b'){t.position=xy(1,-1);g.position=xy(0,0);ice(s,t);let n=check(f,step(u,p1),{},(n,a)=>A.deepEqual(a.rime.soft.hex,u.position));n=paid(n,jab(u,g));A.equal(n.units[g.id].chill,0);A.deepEqual(n.units[u.id].rime.chillTile.hex,u.position);n=paid(paid(n,{type:'end'}),step(g,u.position));A.equal(n.units[g.id].chill,1);A.equal(n.units[u.id].rime?.chillTile,undefined);return;}
 if(id.startsWith('hoarfang')){h.position=p1;const k=id.endsWith('1.a')?'preyStep':'pounce';set(s,u,k,{id:t.id,hex:p2});const n=check(f,step(u,p1,p2),{},(n,a)=>A.deepEqual(a.position,p2));A.ok(!n.units[u.id].rime?.[k]);const bad=cp(s);delete bad.units[u.id].rime;A.throws(()=>E.apply(bad,{...step(u,p1,p2),rime:{id}}));return;}
 if(id==='drift.1.a'){let n=observe(f,step(u,p1,p2),n=>{A.deepEqual(n.units[u.id].rime.lane.start,p1);A.equal(n.units[u.id].runningShotTurn,s.globalTurn);});n.units[u.id].position=xy(2,-1);n.units[z.id].position=p1;n.units[h.id].position=xy(1,1);const c={...step(h,p1,p2),rimeLane:u.id},v=paid(n,c);A.equal(v.units[u.id].rime.lane,undefined);A.deepEqual(v.units[h.id].position,p2);A.throws(()=>E.apply(n,{...c,path:[p1,xy(0,1)]}));return;}
 if(id==='drift.3.a'){const n=paid(s,step(u,p1,p2));f.s=n;n.units[h.id].position=p1;const c={...cast(f,'sig_drift_skate'),path:[p1,xy(0,1)]};const m=check(f,c,{targetId:h.id},(m,a,t,h)=>{A.equal(h.shield,1);A.equal(a.shield,0);A.equal(a.rime.lane.recipient,h.id);});m.units[h.id].position=xy(1,1);m.units[z.id].position=p1;const r=paid(m,{...step(h,p1,p2),rimeLane:u.id});A.deepEqual(r.units[h.id].position,p2);return;}
 if(id==='drift.3.b'){h.position=xy(1,1);check(f,step(u,p1),{targetId:h.id,hex:xy(0,2)},(m,a,t,h)=>{A.deepEqual(h.position,xy(0,2));A.deepEqual(a.position,p1);A.ok(m.rimeSpent[u.id+':'+id]);});return;}
 const c=step(u,p1,p2),pp=id==='drift.1.b'?{hex:p1}:{},n=check(f,c,pp,(m,a)=>A.notEqual(a.runningShotTurn,s.globalTurn));
 if(id==='drift.1.b'){const m=paid(n,jab(u,t));A.deepEqual(m.units[u.id].position,p1);}
 if(id==='drift.2.a'){const m=paid(paid(n,{type:'end'}),{type:'end'});f.s=m;const r=check(f,step(u,p1),{},(r,a)=>{A.equal(a.basicMoveTurn,null);A.equal(a.extraMoveReadiedTurn,m.globalTurn);});}
 if(id==='drift.2.b'){n.units[h.id].chill=1;const m=paid(n,step(h,u.position));A.equal(m.units[h.id].chill,0);A.ok(m.units[h.id].warm);}
});
for(const id of ['rimeguard.1.a','rimeguard.2.a','rimeguard.2.b','rimeguard.3.a','rimeguard.3.b','permafrost.1.b','permafrost.2.a'])test(id+' real opponent hit, before/after interception budget',()=>{
 const f=fx(id),{s,u,h,t}=f;let v=h;if(id==='rimeguard.2.b'){h.health--;h.chill=2;}
 if(id==='rimeguard.3.b'){v=Object.values(s.units).find(x=>x.isGeneral&&x.team==='S');u.position=xy(-1,3);t.position=xy(-2,3);f.g.position=xy(-1,2);h.position=xy(1,-1);}
 let c={type:'end',rimeOrder:{actorId:u.id,choice:{id,targetId:v.id}}},n=paid(s,c);if(id==='permafrost.2.a'){// Brace earned by a real first incoming hit in previous turn, not a bonus second armor within that turn.
 set(n,n.units[u.id],'brace',{hex:u.position},2);}
 const stock=cp(n);delete stock.units[u.id].rime;const target=n.units[v.id]||n.buildings[v.id],prior=target.health,act=jab(t,v),m=paid(n,act),b=paid(stock,act),getv=x=>x.units[v.id]||x.buildings[v.id];A.ok(getv(m).health>getv(b).health);A.equal(m.units[u.id].armorUsedTurn,m.globalTurn);A.ok(m.events.some(e=>e.choice===id));seen.add(id);
 if(id==='rimeguard.3.b'){const second=paid(m,jab(f.g,u));A.equal(second.units[u.id].health,m.units[u.id].health-E.CH[f.g.characterId].basicAttack);A.ok(m.rimeSpent[u.id+':'+id]);}
 if(id==='rimeguard.3.a'){let next=paid(m,{type:'end'});f.s=next;const z=check(f,cast(f,'sig_rimeguard_shell'),{},(z,a,enemy,ally)=>{A.equal(ally.shield,2);A.equal(a.shield,0);});}
 if(id==='rimeguard.2.b'){A.equal(m.units[h.id].chill,0);A.equal(m.units[u.id].chill,1);}if(id==='permafrost.1.b')A.ok(m.units[u.id].root);if(id==='permafrost.2.a')A.equal(m.units[u.id].rime.brace,undefined);
 const inv=cp(s);delete inv.units[u.id].training;A.throws(()=>E.apply(inv,c));});
for(const id of ['permafrost.1.a','rimeguard.1.b'])test(id+' consume real armor against a legal push; block or trade voluntary moves',()=>{
 const f=fx(id),{s,u,t,h}=f;h.position=xy(2,-1);f.t.position=xy(0,0);const c={type:'end',rimeOrder:{actorId:u.id,choice:{id}}};let m=paid(s,c);if(id==='permafrost.1.a')m=paid(m,jab(t,u));const k=Object.keys(m.cardInstances).find(k=>m.cardInstances[k].owner==='N');const card=D.cards.find(v=>v.id==='cmd_push')||D.cards.find(v=>v.effect.handler==='push');m.cardInstances[k].definitionId=card.id;for(const t of ['hand','drawPile','discardPile'])m.players.N[t]=m.players.N[t].filter(x=>x!==k);m.players.N.hand.push(k);const p={type:'play',actorId:f.t.id,cardId:k,targetId:u.id};let r;try{r=paid(m,p);}catch(e){if(!String(e).includes('move'))throw e; A.fail('Must resolve paid actual block: '+e.message);}A.deepEqual(r.units[u.id].position,u.position);A.equal(r.players.N.energy,m.players.N.energy-E.cardCost(m,card,m.units[f.t.id]));seen.add(id);});
for(const id of ['sleet.3.a','sleet.3.b','whiteout.1.a','whiteout.3.a','glaze.3.a','permafrost.3.a'])test(id+' paid LOS alternative through valid anchor only',()=>{
 const f=fx(id),{s,u,h,z,t,g}=f;u.position=xy(-2,-1);const obs=xy(-2,1);t.position=obs;h.position=xy(-1,0);g.position=xy(1,-1);z.position=xy(1,0);f.y.position=xy(1,1);const visible=xy(-1,0);let c,p={};
 if(id==='sleet.3.a'){set(s,u,'oldFeather',{id:t.id,hex:visible});set(s,u,'feather',{id:t.id,hex:visible});c=cast(f,'sig_sleet_feather',t);}
 if(id==='sleet.3.b'){h.position=xy(-2,-1);u.position=visible;set(s,u,'feather',{id:t.id,hex:t.position});// Glaze has 2 range and legally borrows Sleet's sight.
 const c={...jab(h,t),rimeSight:u.id};const n=observe(f,c,n=>{A.ok(n.rimeSpent[u.id+':'+id]);A.ok(n.units[t.id].health<t.health);});const bad=cp(s);delete bad.units[u.id].rime;A.throws(()=>E.apply(bad,c));return;}
 if(id.startsWith('whiteout.')){set(s,u,'veil',{hex:id.endsWith('3.a')?xy(0,0):visible});p=id.endsWith('3.a')?{hex:visible}:{};h.position=xy(-1,2);c=cast(f,'sig_whiteout_deepfreeze',t);}
 if(id==='glaze.3.a'){set(s,u,'mirror',{id:h.id,hex:h.position});t.position=xy(0,0);z.position=obs;c=cast(f,'sig_glaze_polish',z);}
 if(id==='permafrost.3.a'){u.position=xy(0,2);h.position=xy(0,1);t.position=xy(0,0);p.targetId=h.id;set(s,u,'brace',{hex:u.position});c=cast(f,'sig_permafrost_fist',t);}
 const n=check(f,c,p,(n,a,b,hh,z)=>{if(id==='glaze.3.a')A.equal(z.shield,1);else if(id==='permafrost.3.a')A.ok(b.health<t.health);else A.ok(b.chill>0);});A.throws(()=>E.apply(s,c));});


import {spec} from './progression-rime-crew-layout.mjs';import {compileCatalog,TIERS,MILESTONES} from '../dist/progression/catalog.js';import {composeMatch} from '../dist/progression/match.js';import {CHOICE_BINDINGS as bindings} from '../dist/progression/implemented.js';
const rows=spec.map(([id,kind,faction,rarity,ownerId,stats,miles])=>({id,kind,faction,rarity,ownerId,grows:stats.map(([path,label,values])=>({path,label,values})),milestones:miles.map(([level,g],i)=>({id:id+'.'+(i+1),level,choices:['a','b'].map((side,j)=>{const k=id+'.'+(i+1)+'.'+side,bind=bindings[k];return {id:k,name:k,summary:k,requires:g[j],hook:bind?.hook||'staging.unavailable',params:bind?.params,disabled:!bind};})}))}));
const cat=compileCatalog({content:D,rows,rules:{...MILESTONES,id:'rime-matrix',costs:Object.fromEntries(TIERS.map(t=>[t,Array(14).fill(1)])),winsPerDrop:3,copiesPerDrop:2},allowedHooks:new Set(['staging.unavailable',...Object.values(bindings).map(x=>x.hook)])});
for(const r of rows.filter(x=>x.kind==='crew'))test(r.id+' eight branch builds × actual own/peer thresholds × ranked and equalized caps',()=>{
 const peer=E.CH[r.id].signatureCardIds[0],pr=rows.find(x=>x.id===peer),deck=E.completeDeck({characters:[r.id,...['flurry','sleet','drift','glaze'].filter(k=>k!==r.id)].slice(0,4),commonCards:[]});
 for(let pattern=0;pattern<8;pattern++){
 const choices=r.milestones.map((m,i)=>m.choices[(pattern>>i)&1]); for(const cap of new Set([1,5,10,15,...r.milestones.flatMap(m=>[m.level-1,m.level]),...pr.milestones.flatMap(m=>[m.level-1,m.level])])){
 for(const peerLevel of [1,15]){const items=Object.fromEntries(rows.map(x=>[x.id,{level:x.id===peer?peerLevel:15,unlockedEvolutions:x===r?choices.map(x=>x.id):[]}]));
 const ranked=composeMatch(cat,{kind:'ranked',arenaId:'a',arenaCaps:{a:cap},south:deck,north:deck,profiles:{S:{items},N:{items}},allOwned:true}).teams.S[r.id];
 const allowed=choices.filter((ch,i)=>r.milestones[i].level<=cap&&ch.requires.every(q=>Math.min(peerLevel,cap)>=q.level));
 A.deepEqual(ranked?.evolutions||[],allowed.map(x=>x.id));for(const ch of choices)for(const g of ch.requires)A.equal(g.level,pr.milestones[g.atPeerMilestoneIndex].level);
 for(const g of r.grows)A.equal(ranked?.stats?.[g.path]??g.values[0],g.values[cap-1]);
 if(peerLevel===15){const select=Object.fromEntries(allowed.map(c=>[c.id.slice(0,-2),c.id]));const snap=composeMatch(cat,{kind:'friend-equalized',equalLevel:cap,south:deck,north:deck,branchSelections:{S:{[r.id]:select}}}).teams.S[r.id];for(const c of allowed)A.ok(snap.evolutions.includes(c.id));}
 }}}
});
test('every Rime extension choice has an independently exercised public action with a board effect',()=>{A.deepEqual([...seen].sort(),Object.keys(rimeBindings).sort());});


test('deterministic chain: earned Flurry print → paid relocation → return Pounce, no branch or fabricated marker accepted',()=>{
 const f=fx('flurry.3.a'),{u,t,s,h}=f;const strike=paid(s,jab(u,t)),a=strike.units[u.id];A.deepEqual(a.rime.print.hex,u.position);
 const marched=paid(strike,step(u,xy(1,1)));f.s=marched;const play={...cast(f,'sig_flurry_pounce'),path:[u.position],rime:{id:f.id,targetId:t.id}};
 const m=paid(marched,play);A.equal(m.units[t.id].chill,strike.units[t.id].chill);A.ok(!m.units[u.id].rime?.print);
 const forged=cp(marched);delete forged.units[u.id].rime;A.throws(()=>E.apply(forged,play));
});
test('frost aid never manufactures a forecast from a declined hit or grants a premature second dose',()=>{
 const f=fx('hail.2.a');f.t.warm={untilOwnerTurn:3};A.throws(()=>E.apply(f.s,{...jab(f.u,f.t),rime:{id:f.id,hex:xy(1,-1)}}));f.t.warm=null;A.throws(()=>E.apply(f.s,{...jab(f.u,f.t),rime:{id:f.id,hex:xy(3,-1)}}));
 const k=fx('sleet.2.b');k.u.training=cp(k.u.training);k.u.training.stats={'passive.chill':2};k.u.shield=1;k.t.chill=1;const n=paid(k.s,{...jab(k.u,k.t),rime:{id:k.id,targetId:k.h.id}});A.equal(n.units[k.t.id].chill,2);A.ok(!n.units[k.t.id].frozen);
});
test('UI selectors yield paid routes, actual recipients and out-of-base-range spell origins',()=>{
 const f=fx('icicle.2.b');freeze(f);f.h.chill=1;
 A.ok(E.legalActions(f.s,{actorId:f.u.id,mode:'jab',includeCrewEvolutions:true}).some(c=>c.rime?.id===f.id&&c.rime.targetId===f.h.id&&c.targetId===f.t.id));
 f.h.chill=0;A.deepEqual(E.rimePublicChoices(f.s,jab(f.u,f.t)),[]);
 const k=fx('permafrost.3.a');k.u.position=xy(0,2);k.h.position=xy(0,1);k.t.position=xy(0,0);set(k.s,k.u,'brace',{hex:k.u.position});const c=cast(k,'sig_permafrost_fist',k.t);A.ok(E.legalActions(k.s,{actorId:k.u.id,cardId:c.cardId,includeCrewEvolutions:true}).some(a=>a.rime?.id===k.id&&a.targetId===k.t.id&&a.rime.targetId===k.h.id));
});
test('immobilization, opposing-side order, baseline, and spent once-per-match options reject atomically',()=>{
 const f=fx('hoarfang.1.a');set(f.s,f.u,'preyStep',{id:f.t.id,hex:xy(1,-1)});f.u.root={untilOwnerTurn:10};const cmd={...step(f.u,f.h.position,xy(1,-1)),rime:{id:f.id}};A.throws(()=>E.apply(f.s,cmd));
 const q=fx('icicle.3.b');q.s.rimeSpent={[q.u.id+':'+q.id]:true};q.t.chill=q.g.chill=1;const attack={...jab(q.u,q.t),rime:{id:q.id,targetId:q.g.id}};A.throws(()=>E.apply(q.s,attack),/spent/);const zero=cp(q.s);delete zero.collectionRules;A.throws(()=>E.apply(zero,attack),/unavailable/);
 const z=fx('rimeguard.1.a');A.throws(()=>E.apply(z.s,{type:'end',rimeOrder:{actorId:z.t.id,choice:{id:z.id,targetId:z.h.id}}}));const ordered=paid(z.s,{type:'end',rimeOrder:{actorId:z.u.id,choice:{id:z.id,targetId:z.h.id}}});
 A.equal(ordered.activeTeam,'N');A.throws(()=>E.apply(ordered,{type:'end',rimeOrder:{actorId:z.u.id,choice:{id:z.id,targetId:z.h.id}}}));
});
