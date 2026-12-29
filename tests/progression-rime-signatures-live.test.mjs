import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import {choices} from '../dist/progression/rime-signatures.js';
const records=JSON.parse(fs.readFileSync(new URL('./fixtures/rime-signatures-64.json',import.meta.url))).records;
const D=structuredClone(legacyFixture);E.configure(D);const H=(q,r)=>({q,r}),copy=structuredClone,rot=p=>H(p.q+p.r,-p.q||0),drot=i=>(i+1)%6;
const paid=(s,c)=>{const prev=JSON.stringify(s);const n=E.apply(s,c);A.equal(JSON.stringify(s),prev);A.deepEqual(n,E.apply(JSON.parse(prev),copy(c)));E.invariants(n);return n;};
function drawn(s,id){const p=s.players.S,k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===id);A.ok(k,id);for(const f of ['hand','drawPile','discardPile'])p[f]=p[f].filter(x=>x!==k);p.hand.push(k);return k}
import {compileStagingCatalog} from '../dist/progression/release.js';
import {composeMatch} from '../dist/progression/match.js';
const C=compileStagingCatalog({content:D,...JSON.parse(fs.readFileSync(new URL('./fixtures/rime-signatures-staging.json',import.meta.url))),acceptedChoices:Object.keys(choices)});
const effectiveLevel=r=>Math.max(choices[r.id].level,...choices[r.id].requires.map(x=>x.level));const composed=(r,S,N)=>composeMatch(C,{kind:'friend-equalized',equalLevel:effectiveLevel(r),south:S,north:N,branchSelections:{S:{[choices[r.id].card]:{[r.id.slice(0,-2)]:r.id}}}});
const hmax=u=>E.unitMaxHealth(u),jab=(a,t)=>({type:'basic',action:'jab',actorId:a,targetId:t}),step=(a,p)=>({type:'basic',action:'step',actorId:a,path:p});
function fixture(r,compose=false,life=false){const z=choices[r.id],id=r.id,raw=r.setup,owner='S:'+r.owner,ids=Object.keys(raw.units),friends=ids.filter(k=>k.startsWith('S:')).map(k=>k.slice(2)),en=['thorn','briar','quill','forager'],north=life&&id==='sig_icicle_pierce.3.b'?['flurry','rimeguard','sleet','drift']:['spark','ram','coil','volt'];
const S=E.completeDeck({characters:friends,commonCards:['fac_rime_shelter','cmd_shove',...(life?['fac_rime_frostbite','cmd_bolt','cmd_mark']:[])]}),N=E.completeDeck({characters:north,commonCards:life?['cmd_bolt','cmd_shove','cmd_mark',...(id==='sig_icicle_pierce.3.b'?['fac_rime_frostbite']:[])]:[]});const sd=z.card;
const stat=Object.fromEntries(r.definition.effect.ops.flatMap((x,i)=>Object.hasOwn(x,'amount')?[[`effect.ops.${i}.amount`,x.amount]]:[]));
const train={level:15,stats:stat,evolutions:[id],hooks:{['rimeSig.'+id]:{}}},buf={level:15,stats:{},evolutions:[],hooks:{}};
let s=E.createMatch({objective:'assault',mapId:'atrium',deploymentMode:'paid',south:S,north:N,progression:compose?composed(r,S,N):{version:1,rulesId:'rime',kind:'solo',cap:15,teams:{S:{[z.card]:train,[r.owner]:buf},N:{}}}});
const replace=x=>x==='N:sleet'?'N:'+north[1]:x==='N:glaze'?'N:'+north[0]:x,space=p=>rot(p);for(const [k,x] of Object.entries(raw.units)){let a=s.units[replace(k)];a.position=space(x.position);a.health=Math.min(x.health,hmax(a)-1);a.shield=x.shield;a.deployments=1;a.chill=x.chill||0;a.warm=x.warm?{untilOwnerTurn:3}:null;a.frozen=x.frozen?{untilOwnerTurn:3}:null;a.mark=x.mark?{sourceTeam:E.other(a.team),expiresAfterSourceTurn:4}:null;a.basicMoveTurn=x.basicMoveTurn===raw.globalTurn?s.globalTurn:null;}
const p=s.players.S;p.energy=6;const key=drawn(s,sd),fObj=raw.units[owner].rimeSigFacts||{},c=copy(r.command);c.cardId=key;c.targetId=replace(c.targetId);if(c.targetId===undefined)delete c.targetId;if(c.path)c.path=c.path.map(space);let o=c.rimeSignature;for(const k of ['unit','via'])if(o[k])o[k]=replace(o[k]);if(o.hex)o.hex=space(o.hex);if(o.dir!==undefined)o.dir=drot(o.dir);if(id==='sig_snowcap_cocoa.2.b')o.hex=H(1,1);if(id==='sig_drift_skate.1.b')c.path[1]=H(-1,-1);if(o.bottom)o.bottom=p.drawPile[1];
const orig=s.units[owner],vict=s.units['N:'+north[1]],aux=s.units['N:'+north[0]];
// Earn trusted facts through the public API, never copy the local fixture's synthetic markers.
if(fObj.frostTouch||fObj.coldBonus){const flurryReturn=id==='sig_flurry_pounce.3.a';if(flurryReturn){vict.position=c.path.at(-1);orig.mark=null;}if(id==='sig_sleet_feather.2.a'){vict.warm=null;vict.frozen=null;vict.chill=1;}
 if(id==='sig_hoarfang_fang.3.a'){vict.health=hmax(vict)-1;vict.shield=2;vict.mark=null;vict.armorUsedTurn=s.globalTurn;}
 if(!vict.chill)vict.chill=1;if(compose&&['sig_sleet_feather.2.a','sig_sleet_feather.3.a'].includes(id)){vict.health=hmax(vict);vict.shield=3;vict.chill=0;}
 if(compose&&id==='sig_hoarfang_fang.3.a'){
   // Find an honest initial victim health/shield whose ordinary paid frost strike plus this
   // effective Shatter leaves exactly 1HP. Never mutate the earned state after the Jab.
   let result=null;
   for(let hp=1;hp<=hmax(vict)&&!result;hp++)for(let sh=0;sh<=3;sh++){
    const pre=copy(s),u=pre.units[vict.id];u.health=hp;u.shield=sh;
    try{const after=paid(pre,jab(owner,vict.id));const check=E.apply(after,c);if(check.units[vict.id].position&&check.units[vict.id].health===1){result=after;break}}catch{}
   }A.ok(result,'no growth-aware quarry setup');return {s:result,c};
 }
 s=paid(s,jab(owner,vict.id));if(flurryReturn){const k=drawn(s,'cmd_shove');s=paid(s,{type:'play',actorId:owner,targetId:vict.id,cardId:k});}
 if(id==='sig_sleet_feather.2.a'){const k=drawn(s,'fac_rime_shelter');/* Warm is bestowed by the target's own Thaw; keep same caster-turn provenance via a legal friendly Shatter instead. */const ally=friends.find(k=>E.CH[k].signatureCardIds.some(v=>E.CA[v]?.effect?.ops?.some(o=>o.type==='shatter')));if(ally){const kk=drawn(s,E.CH[ally].signatureCardIds.find(v=>E.CA[v]?.effect.ops?.some(o=>o.type==='shatter')));s=paid(s,{type:'play',actorId:'S:'+ally,targetId:vict.id,cardId:kk})}}
 }if(fObj.armorAbsorb){if(compose&&id==='sig_rimeguard_shell.2.a')orig.shield=3;aux.position=space(H(1,-1));orig.mark=null;aux.shield=2;aux.health=hmax(aux);s=paid(s,jab(owner,aux.id));}
 if(fObj.thawShield){orig.chill=1;orig.shield=0;s=paid(s,{type:'thaw',targetId:owner});}
 if(fObj.longMove){const old=copy(orig.position);orig.position=space(H(-2,1));s=paid(s,step(owner,[space(H(-1,0)),old]));}
 if(fObj.fieldConsumed){s.zones.push({team:'N',sourceId:vict.id,position:c.path.at(-1),kind:'spore',amount:1,expiresAfterOwnerTurn:3})}
 if(id==='sig_rimeguard_shell.2.a'){o.unit='S:'+friends[1];}
 if(id==='sig_icicle_pierce.1.b'||id==='sig_hoarfang_fang.1.b'){/* cold survives only a shielded strike by rule; test base strike vs full Shatter. */}
 if(id==='sig_snowcap_cocoa.3.a')s.units[c.targetId].health=hmax(s.units[c.targetId])-2;
 if(id==='sig_hoarfang_fang.3.a'){/* The scenario selects initial armour so the earned followup leaves exactly one. */}
 if(life&&id==='sig_hoarfang_fang.3.b'){s.units[vict.id].health=1;s.units[vict.id].shield=0;const b=s.units['S:'+friends[1]];b.chill=1;b.warm=null;b.frozen=null;}if(life){for(const def of ['cmd_bolt','cmd_shove','cmd_mark','fac_rime_frostbite','fac_rime_shelter'])for(const team of ['N','S']){const i=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===def);if(!i)continue;const p=s.players[team];for(const zone of ['drawPile','hand','discardPile'])p[zone]=p[zone].filter(k=>k!==i);p.hand.push(i);}}
 return {s,c}}
for(const r of records)test('ordinary paid '+r.id,()=>{const {s,c}=fixture(r);const before=copy(s),n=paid(s,c),price=E.cardCost(s,E.matchCardDefinition(s,c.cardId),s.units[c.actorId]);A.equal(n.players.S.energy,s.players.S.energy-price);A.ok(n.players.S.discardPile.includes(c.cardId));A.equal(n.players.S.hand.includes(c.cardId),false);A.ok(n.events.some(v=>v.type==='rimeSignature'&&v.choice===r.id));const expected=r.localOnlyReserved.map(v=>v.kind==='buildingGuard'?'hpGuard':v.kind);A.deepEqual(n.rimeSigTickets?.map(x=>x.kind)||[],expected);
 // Check board consequences independently of dispatch/telemetry. A direct choice must change an actual unit, card draw order, or create its paid reserve.
 A.ok(expected.length||JSON.stringify(n.units)!==JSON.stringify(before.units)||JSON.stringify(n.players.S.drawPile)!==JSON.stringify(before.players.S.drawPile),'no gameplay result');const naked=copy(s);delete naked.cardInstances[c.cardId].training;A.throws(()=>E.apply(naked,c));const poor=copy(s);poor.players.S.energy=0;A.throws(()=>E.apply(poor,c));const locked=copy(s);locked.cardInstances[c.cardId].training.level=choices[r.id].level-1;A.throws(()=>E.apply(locked,c));if(choices[r.id].requires.length){const weak=copy(s);weak.units[c.actorId].training.level=choices[r.id].requires[0].level-1;A.throws(()=>E.apply(weak,c))}A.throws(()=>E.apply(n,c));const actions=E.legalActions(s,{cardId:c.cardId,actorId:c.actorId,withStates:true});const found=actions.find(x=>x.action.rimeSignature?.id===r.id);A.ok(found,'choice not discoverable');A.deepEqual(found.state,E.apply(s,found.action,{record:false}));A.deepEqual(s,before);});


for(const r of records)test('composed threshold '+r.id,()=>{const {s,c}=fixture(r,true),old=copy(s),t=s.cardInstances[c.cardId].training;A.equal(t.level,effectiveLevel(r));A.ok(t.evolutions.includes(r.id));const n=paid(s,c);A.ok(n.events.some(v=>v.type==='rimeSignature'&&v.choice===r.id));const actions=E.legalActions(s,{cardId:c.cardId,actorId:c.actorId,withStates:true});A.ok(actions.some(x=>x.action.rimeSignature?.id===r.id),'unavailable at threshold');A.deepEqual(old,s);});

// The approved private-preview exception may expose ONLY its legal active owner's first
// two draw cards. Hidden cards remain indistinguishable to the other player before/after cast.
import {playerView} from '../server/rooms.mjs';
function room(s){return {id:'private-rime-test',revision:1,phase:'active',objective:'assault',mapId:'atrium',players:{S:{name:'S'},N:{name:'N'}},state:s};}
test('Whiteout draw preview is seat-scoped, legal, and only two cards',()=>{const r=records.find(x=>x.id==='sig_whiteout_deepfreeze.2.b'),{s,c}=fixture(r,true),top=s.players.S.drawPile.slice(0,2),actual=s.players.S.drawPile.slice();
 const mine=playerView(room(s),'S').state,enemy=playerView(room(s),'N').state;
 A.deepEqual(mine.players.S.drawPile.slice(0,2),top);A.ok(top.every(id=>mine.cardInstances[id]?.owner==='S'));A.ok(actual.slice(2).every(id=>!mine.cardInstances[id]));A.ok(actual.every(id=>!enemy.cardInstances[id]));A.ok(s.players.N.drawPile.every(id=>!mine.cardInstances[id]));
 const mixed=copy(s);[mixed.players.S.drawPile[0],mixed.players.S.drawPile[1]]=[mixed.players.S.drawPile[1],mixed.players.S.drawPile[0]];A.deepEqual(playerView(room(mixed),'N'),playerView(room(s),'N'));
 const hidden=copy(s);hidden.players.S.energy=0;A.ok(playerView(room(hidden),'S').state.players.S.drawPile.every(id=>id.includes('hidden-draw')));
 const locked=copy(s);locked.cardInstances[c.cardId].training.level=choices[r.id].level-1;A.ok(playerView(room(locked),'S').state.players.S.drawPile.every(id=>id.includes('hidden-draw')));
 const n=paid(s,c);const after=playerView(room(n),'N').state;A.ok(n.players.S.drawPile.every(id=>!after.cardInstances[id]));A.ok(!JSON.stringify(after.events).includes(c.rimeSignature.bottom));A.ok(!after.rimeSigTickets?.some(x=>JSON.stringify(x).includes(c.rimeSignature.bottom)));
});

function releaseRoute(s,id,{depth=4,limit=180}={}){
 const queue=[{s,route:[]}],seen=new Set();let count=0;
 const released=n=>n.events.some(e=>e.type==='rimeSignatureReleased'&&e.choice===id);
 while(queue.length&&count++<limit){const p=queue.shift(),n=p.s;if(p.route.length>=depth)continue;const x=n.rimeSigTickets?.find(x=>x.id===id);if(!x)continue;const k=x.kind,w=n.units[x.subject],owner=n.units[x.owner],tiles=[x.tile,w?.position,owner.position].filter(Boolean),units=Object.values(n.units).filter(u=>u.position&&!u.isGeneral&&u.team===n.activeTeam),out=[];
 const allow=a=>{if(a.type==='end')return true;if(a.type==='thaw')return a.targetId===x.subject;if(a.type==='basic'&&a.action==='step')return a.actorId===x.subject||a.actorId===x.receiver||tiles.some(p=>a.path.some(z=>Math.max(Math.abs(p.q-z.q),Math.abs(p.r-z.r),Math.abs(p.q+p.r-z.q-z.r))<=1))&&(!x.turn||x.turn===n.globalTurn);if(a.type==='basic'&&a.action==='jab')return a.actorId===x.subject||a.targetId===x.subject||k==='afterJab'||k==='sight';if(a.type==='play')return a.targetId===x.subject||a.targetId===x.receiver||a.targetIds?.includes(x.subject);return false;};
 const collect=(opts)=>out.push(...E.legalActions(n,{...opts,withStates:true}).filter(v=>allow(v.action)));
 if(k!=='enemyEndStorm')for(const u of units){
  collect({actorId:u.id,mode:'step'});if(['hpGuard','guardPush','onHurtHeal','afterJab','motionCold','sight','uponFreeze'].includes(k))collect({actorId:u.id,mode:'jab'});if(k==='thawPass')collect({actorId:u.id,mode:'thaw'});
  if(['hpGuard','guardPush','guardChill','onHurtHeal','uponFreeze','motionCold','thawPass'].includes(k))for(const cid of n.players[u.team].hand){const def=n.cardInstances[cid].definitionId;if(['cmd_bolt','cmd_shove','fac_rime_frostbite','fac_rime_shelter'].includes(def))collect({actorId:u.id,cardId:cid});}
 }
 out.push({action:{type:'end'},state:E.apply(n,{type:'end'},{record:false})});
 for(const o of out)if(released(o.state)){
 const base=copy(n);base.rimeSigTickets=base.rimeSigTickets.filter(t=>t.id!==id);
 try{const ordinary=E.apply(base,o.action,{record:false});if(JSON.stringify([ordinary.units,ordinary.players,ordinary.core,ordinary.winner])===JSON.stringify([o.state.units,o.state.players,o.state.core,o.state.winner]))continue;}catch{} // Valid paid crossing/sight is itself a changed outcome.
 return [...p.route,o.action];
 }
 out.sort((a,b)=>{const rank=z=>z.action.type==='end'?0:1;return rank(a)-rank(b)});
 for(const o of out){const z=o.state;if(!z.rimeSigTickets?.some(x=>x.id===id)||z.phase!=='actions')continue;const token=JSON.stringify([z.activeTeam,z.globalTurn,z.players.S.energy,z.players.N.energy,Object.values(z.units).map(u=>[u.position,u.health,u.shield,u.chill,u.mark,u.basicMoveTurn,u.basicJabTurn]),z.rimeSigTickets]);if(seen.has(token))continue;seen.add(token);queue.push({s:z,route:[...p.route,o.action]});}
 }return null;
}
for(const r of records.filter(r=>r.localOnlyReserved.length))test('owned downstream '+r.id,()=>{
 const {s,c}=fixture(r,false,true),n=paid(s,c),x=n.rimeSigTickets.find(x=>x.id===r.id);A.ok(x);
 let stale=n;for(let j=0;j<6&&stale.rimeSigTickets?.some(x=>x.id===r.id);j++)stale=paid(stale,{type:'end'});A.ok(!stale.rimeSigTickets?.some(x=>x.id===r.id),'reservation not cleared');
 const route=releaseRoute(n,r.id);A.ok(route,'no positive legal route for '+x.kind);let a=n;for(const cmd of route)a=paid(a,cmd);A.ok(a.events.some(e=>e.type==='rimeSignatureReleased'&&e.choice===r.id));A.ok(!a.rimeSigTickets?.some(x=>x.id===r.id),'charge survives release');
});

test('Narrow Storm distinguishes a directionless Chill ring from the six damage rays',async()=>{
 const ui=await import('../dist/progression/battle-ui.js');
 const {s,c}=fixture(records.find(r=>r.id==='sig_hail_storm.2.a'));
 const orders=ui.battleOrders(E,s,{cardId:c.cardId,actorId:c.actorId}).filter(o=>o.rimeSignature?.id==='sig_hail_storm.2.a');
 A.equal(orders.length,7);
 const labels=new Set();
 for(const order of orders){
  const rows=ui.orderTargets(s,order,D).rows;
  const ring=order.rimeSignature.shape==='ring';
  A.equal(rows.find(x=>x.label==='Shape')?.text,ring?'Chill ring':'Damage ray');
  A.equal(rows.some(x=>x.label==='Direction'),!ring);
  labels.add(JSON.stringify(rows));
  paid(s,order);
 }
 A.equal(labels.size,7);
});
