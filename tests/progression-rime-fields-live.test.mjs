import legacyFixture from './legacy-content.mjs';
import test from 'node:test';import A from 'node:assert/strict';import fs from 'node:fs';import * as E from '../dist/engine.js';import {fieldBindings} from '../dist/progression/rime-fields.js';import {compileStagingCatalog} from '../dist/progression/release.js';import {composeMatch} from '../dist/progression/match.js';import {CHOICE_BINDINGS} from '../dist/progression/implemented.js';
const D=structuredClone(legacyFixture);E.configure(D);
const stag=JSON.parse(fs.readFileSync(new URL('./fixtures/rime-fields-staging.json',import.meta.url)));
const ids=Object.keys(fieldBindings);
const C=compileStagingCatalog({content:D,...stag,acceptedChoices:ids});
const copy=structuredClone,H=(q,r)=>({q:q+r,r:-q||0}),eq=(p,q)=>p?.q===q?.q&&p?.r===q?.r,max=E.unitMaxHealth;
function draw(s,id,t='S'){const p=s.players[t],k=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===t&&s.cardInstances[k].definitionId===id);A.ok(k,id);for(const f of ['hand','drawPile','discardPile'])p[f]=p[f].filter(x=>x!==k);p.hand.push(k);return k}
const paid=(s,c)=>{const old=JSON.stringify(s),n=E.apply(s,c);A.equal(JSON.stringify(s),old);A.deepEqual(n,E.apply(JSON.parse(old),copy(c)));E.invariants(n);return n};
const lay=(u,q,r)=>{u.position=H(q,r);u.health=max(u);u.shield=0;u.deployments=1;u.chill=0;u.frozen=null;u.warm=null;u.power=0;};
function fx(id,level=fieldBindings[id].params.level){
 const [card,tier,branch]=id.split('.'),n=tier+'.'+branch,df=E.CA[card],S=E.completeDeck({characters:id==='sig_drift_froststep.2.b'?['drift','rimeguard','flurry','sleet']:['rimeguard','drift','flurry','sleet'],commonCards:[card,'fac_rime_frostbite','cmd_mark','cmd_shove']}),N=E.completeDeck({characters:['sig_snowcap_blanket.3.b','sig_glaze_compress.2.b'].includes(id)?['rimeguard','drift','flurry','sleet']:['ram','coil','volt','spark'],commonCards:['cmd_shove','cmd_mark','cmd_bolt',...(['sig_snowcap_blanket.3.b','sig_glaze_compress.2.b'].includes(id)?['fac_rime_frostbite']:[])]});
 const p=composeMatch(C,{kind:'friend-equalized',equalLevel:level,south:S,north:N,branchSelections:{S:{[card]:{[card+'.'+tier]:id}}}});
 let s=E.createMatch({objective:'assault',mapId:'atrium',deploymentMode:'paid',south:S,north:N,progression:p});
 const [a,b,z,o]=S.characters.map(x=>s.units['S:'+x]),[t,u,v,w]=N.characters.map(x=>s.units['N:'+x]),m={sourceTeam:'N',expiresAfterSourceTurn:3};
 lay(a,0,0);lay(b,-1,1);lay(z,-1,0);lay(o,-2,1);lay(t,1,0);lay(u,1,-1);lay(v,2,-1);lay(w,-2,2);
 s.players.S.energy=6;s.players.N.energy=6;for(const k of N.commonCards.filter(x=>['cmd_mark','cmd_shove','cmd_bolt','fac_rime_frostbite'].includes(x)))draw(s,k,'N');
 const c={type:'play',actorId:a.id,cardId:draw(s,card),rimeField:{id}},q=c.rimeField,part=x=>q.unit=x.id,via=x=>q.via=x.id,other=x=>q.other=x.id,hex=(q0,r)=>q.hex=H(q0,r),dir=d=>q.dir=(d+1)%6,allyTarget=x=>c.targetId=x.id;
 const cold=x=>{x.chill=1;x.warm=null;x.frozen=null},warm=x=>{x.chill=0;x.warm={untilOwnerTurn:3}},freeze=x=>{x.chill=0;x.frozen={untilOwnerTurn:3}};
 if(df.effect.target==='enemy')c.targetId=t.id;if(df.effect.target==='ally')allyTarget(b);
 // These are explicit board arrangements, not injected Rime flags/coupons; all alternative orders are executed by E.apply.
 let reserve=[],verify=()=>{};
 const want=(k)=>reserve.push(k);
 const state=(s,x)=>s.units[x.id];
 const vfy=(x,k,vv)=>verify=n=>A.deepEqual(state(n,x)[k],vv,id+' '+x.id+'.'+k);
 const dmg=(i=0)=>E.matchCardDefinition(s,c.cardId).effect.ops[i]?.amount||0;
 switch(card){
 case 'sig_flurry_snowball':
  if(n==='1.a'){part(u);vfy(u,'chill',dmg(1));}
  if(n==='1.b'){warm(t);t.shield=3;vfy(t,'shield',Math.max(0,3-dmg()-1));}
  if(n==='2.a'||n==='3.a')want('depart');
  if(n==='2.b'){cold(t);part(u);vfy(u,'chill',1)}
  if(n==='3.b'){hex(2,0);want('cold');}
  break;
 case 'sig_sleet_read':
  if(n==='1.b'){hex(2,0);want('mark');}
  if(n==='2.a'){dir(0);want('mark');}
  if(n==='2.b'){part(b);b.health--;b.mark=m;verify=n=>{A.deepEqual(state(n,t).mark,m);A.equal(state(n,b).mark,null)};}
  if(n==='3.a'){part(u);t.mark=m;verify=n=>{A.deepEqual(state(n,u).mark,m);A.equal(state(n,t).mark,null)};}
  if(n==='3.b'){part(u);verify=n=>{A.ok(state(n,t).mark);A.equal(state(n,u).chill,dmg(1))};}
  break;
 case 'sig_rimeguard_shelter':
  if(n==='1.b'){b.mark=m;q.status='mark';cold(b);vfy(b,'mark',null);}
  if(n==='2.a'){warm(b);want('hitguard')}
  if(n==='3.a'){part(z);want('hitguard')}
  if(n==='3.b'){freeze(b);want('paidShield')}
  break;
 case 'sig_icicle_cut':
  cold(t);t.shield=2;
  if(n==='1.a')verify=n=>A.ok(state(n,t).mark);
  if(n==='1.b'){part(b);vfy(t,'chill',0)}
  if(n==='2.a')vfy(t,'shield',Math.max(0,1-dmg()));
  if(n==='2.b'){lay(b,0,1);b.health--;b.mark=m;part(b);vfy(b,'mark',null);}
  if(n==='3.a'){cold(u);part(u);vfy(u,'health',u.health-1);}
  if(n==='3.b')want('stillHit');
  break;
 case 'sig_snowcap_blanket':
  if(n==='1.b'){dir(3);vfy(z,'shield',dmg());}
  if(n==='2.a'||n==='3.b'){part(t);via(b);cold(b);if(n==='2.a')vfy(b,'chill',0);else want('antiChill')}
  if(n==='2.b'){part(b);hex(0,1);want('shield')}
  if(n==='3.a'){part(b);want('mobileShield')}
  break;
 case 'sig_drift_froststep':
  c.hex=H(0,1);cold(a);
  if(n==='1.a')want('thaw');
  if(n==='1.b'){cold(b);part(b);vfy(b,'chill',0)}
  if(n==='2.a'){part(b);q.origin=H(0,1);c.hex={q:2,r:1};verify=n=>{A.ok(state(n,a).warm);A.deepEqual(state(n,a).position,{q:2,r:1});};}
  if(n==='2.b')want('cross');
  if(n==='3.a'){lay(z,1,2);hex(1,1);want('warm')}
  if(n==='3.b'){part(b);want('hitguard')}
  break;
 case 'sig_hail_hailstone':
  if(n==='1.a'){lay(v,2,0);t.shield=3;vfy(t,'shield',Math.max(0,3-dmg()-1))}
  if(n==='1.b')want('antiPush');
  if(n==='2.a'){lay(u,1,-2);lay(v,2,-2);dir(1);vfy(t,'position',H(2,-1))}
  if(n==='2.b'){lay(b,0,1);part(b);lay(v,2,-2);vfy(t,'position',H(2,-1));}
  if(n==='3.a')want('cold');
  if(n==='3.b'){// earn the public antecedent from a separately paid ordinary Rime spell
    const k=draw(s,'fac_rime_frostbite');A.ok(s.cardInstances[k].training.evolutions.includes('fac_rime_frostbite.1.a'));
    s=paid(s,{type:'play',actorId:a.id,cardId:k,rimeField:{id:'fac_rime_frostbite.1.a',hex:H(2,0)}});s.players.S.energy=6;verify=n=>{A.deepEqual(state(n,t).position,H(2,0));A.ok(state(n,t).mark);A.equal(state(n,t).chill,E.matchCardDefinition(s,k).effect.ops[0].amount)};
  }
  break;
 case 'sig_permafrost_avalanche':
  if(n==='1.a'||n==='1.b'){dir(0);vfy(t,'chill',1)}
  if(n==='2.a'){part(t);vfy(t,'position',H(2,0))}
  if(n==='2.b'){part(t);want('depart')}
  if(n==='3.a'){part(t);want('depart')}
  if(n==='3.b'){part(t);via(b);want('antiPush')}
  break;
 case 'sig_glaze_compress':
  cold(b);b.health-=1;
  if(n==='1.b'){part(z);cold(z);verify=n=>{A.equal(state(n,b).health,max(b));A.ok(state(n,z).warm)}}
  if(n==='2.a')want('hurtHeal');
  if(n==='2.b')want('thawBefore');
  if(n==='3.a'){part(z);z.health--;vfy(z,'health',max(z));}
  if(n==='3.b'){part(z);q.reverse=false;b.shield=1;vfy(z,'shield',1);}
  break;
 case 'sig_whiteout_veil':
  c.hex=H(0,1);
  if(n==='1.b'){part(b);b.mark=m;vfy(b,'mark',null)}
  if(n==='2.a'){hex(1,1);want('cold')}
  if(n==='2.b'){part(b);b.mark=m;vfy(a,'mark',m)}
  if(n==='3.a'){part(b);vfy(b,'shield',1);}
  if(n==='3.b'){part(b);want('cross')}
  break;
 case 'sig_hoarfang_howl':
  if(n==='1.a'){part(b);vfy(b,'power',1);}
  if(n==='1.b'){part(t);via(v);other(b);lay(b,1,1);lay(v,2,1);vfy(v,'chill',1)}
  if(n==='2.a'){part(b);want('powerJab')}
  if(n==='2.b'){part(b);via(z);b.power=1;vfy(z,'power',1)}
  if(n==='3.a'){part(b);b.power=1;via(z);other(w);cold(z);lay(w,-2,0);vfy(w,'chill',1)}
  if(n==='3.b')want('nearCold');
  break;
 case 'sig_meltwick_glow':
  if(n==='1.a'){cold(b);vfy(b,'chill',0);}
  if(n==='1.b'){part(b);via(o);q.status='mark';o.mark=m;vfy(o,'mark',null)}
  if(n==='2.b'){part(b);b.mark=m;vfy(b,'mark',null)}
  if(n==='3.a'){part(b);want('statusShield')}
  if(n==='3.b'){part(o);o.shield=3;want('antiMark')}
  break;
 case 'fac_rime_frostbite':
  if(n==='1.a'){delete c.targetId;hex(0,1);want('cold')}
  if(n==='1.b'){a.position={q:3,r:-1};o.position={q:1,r:0};t.position={q:3,r:0};warm(t);q.dir=0;want('sight')}
  if(n==='2.a'){warm(t);verify=n=>A.ok(state(n,t).mark)}
  if(n==='2.b')want('paidCold');
  if(n==='3.a')want('depart');
  if(n==='3.b'){part(b);cold(b);vfy(b,'chill',0)}
  break;
 case 'fac_rime_flashfreeze':
  if(n==='1.b'){verify=n=>{A.ok(state(n,t).mark);A.equal(state(n,t).chill,1)}}
  if(n==='2.a')want('moveCold');
  if(n==='2.b'){hex(2,0);want('cold')}
  if(n==='3.a'){warm(t);verify=n=>A.ok(state(n,t).mark)}
  if(n==='3.b'){part(u);warm(u);via(b);other(z);b.mark=m;vfy(z,'mark',m)}
  break;
 case 'fac_rime_icebolt':
  t.shield=2;
  if(n==='1.b'||n==='2.a')vfy(t,'shield',Math.max(0,1-dmg()+(n==='2.a'?1:0)));
  if(n==='2.b'){hex(2,0);want('hurt')}
  if(n==='3.a'){hex(2,0);want('cold')}
  if(n==='3.b'){part(b);cold(t);vfy(t,'chill',0)}
  break;
 case 'fac_rime_shatter':
  cold(t);
  if(n==='1.a')vfy(t,'chill',1);
  if(n==='1.b'){freeze(t);vfy(t,'chill',1)}
  if(n==='2.a'){part(u);vfy(u,'health',u.health-1)}
  if(n==='2.b'){warm(t);t.shield=2;vfy(t,'shield',1)}
  if(n==='3.a'){hex(2,0);want('cold')}
  if(n==='3.b'){freeze(t);lay(b,0,1);cold(b);b.health--;part(b);vfy(b,'chill',0)}
  break;
 case 'fac_rime_snowdrift':
  if(n==='1.a'||n==='2.b'){dir(0);vfy(t,'chill',n==='1.a'?1:0)}
  if(n==='1.b'){part(t);via(u);vfy(u,'chill',2)}
  if(n==='2.a'||n==='3.a'||n==='3.b'){hex(0,1);if(n==='3.a')dir(0);want(n==='2.a'?'cold':n==='3.a'?'push':'either')}
  break;
 case 'fac_rime_shelter':
  cold(b);
  if(n==='1.b'){b.mark=m;vfy(b,'mark',null)}
  if(n==='2.a'){hex(0,1);want('shield')}
  if(n==='2.b')want('paidShield');
  if(n==='3.a'){part(z);want('leaveShield')}
  if(n==='3.b'){part(z);b.shield=1;q.reverse=false;vfy(z,'shield',1)}
  break;
 case 'fac_rime_slide':
  c.path=[H(0,1)];
  if(n==='1.a'){part(b);hex(-1,2);vfy(b,'position',H(-1,2))}
  if(n==='1.b'){hex(1,1);want('retreat')}
  if(n==='2.a'){part(b);vfy(b,'shield',1)}
  if(n==='2.b'){part(b);b.mark=m;vfy(b,'mark',null)}
  if(n==='3.a')want('stepBonus');
  if(n==='3.b'){c.path=[b.position,H(-1,2)];want('nextCross')}
  break;
 case 'fac_rime_whiteout':
  if(n==='1.b'){dir(1);lay(u,2,-1);lay(v,3,-2);vfy(u,'chill',1)}
  if(n==='2.a'){part(u);cold(u);vfy(v,'chill',1)}
  if(n==='2.b'){lay(z,2,1);cold(z);hex(2,0);want('dechill')}
  if(n==='3.a'){part(u);hex(2,0);want('cold')}
  if(n==='3.b'){part(v);q.lane=[H(1,-1),H(2,-1)];verify=n=>A.ok(state(n,v).mark)}
  break;
 default:throw Error(card)
 }
 return {s,c,verify,reserve};
}
for(const id of ids)test(id+' legal action, ordinary payment, branch/cap and actual result',()=>{
 const {s,c,verify,reserve}=fx(id),before=copy(s),def=E.matchCardDefinition(s,c.cardId),cost=E.cardCost(s,def,s.units[c.actorId]);
 const n=paid(s,c);A.equal(n.players.S.energy,s.players.S.energy-cost);A.ok(!n.players.S.hand.includes(c.cardId)&&n.players.S.discardPile.includes(c.cardId));A.ok(n.events.some(e=>e.type==='rimeFieldCast'&&e.choice===id));
 A.deepEqual(n.rimeFields?.filter(x=>x.id===id).map(x=>x.kind)||[],reserve);verify(n);
 A.ok(reserve.length||JSON.stringify(n.units)!==JSON.stringify(s.units),'no effect');
 const rejected=mut=>{const z=copy(s);mut(z);const old=JSON.stringify(z);A.throws(()=>E.apply(z,c));A.equal(old,JSON.stringify(z));};rejected(z=>{z.players.S.energy=0});rejected(z=>{z.cardInstances[c.cardId].training.level=fieldBindings[id].params.level-1});rejected(z=>{z.collectionRules.cap=fieldBindings[id].params.level-1});rejected(z=>{z.cardInstances[c.cardId].training.evolutions=[]});A.throws(()=>E.apply(s,{...c,rimeField:{...c.rimeField,inject:true}}));A.throws(()=>E.apply(n,c));
 const acts=E.legalActions(s,{cardId:c.cardId,actorId:c.actorId,withStates:true});A.deepEqual(s,before);const match=acts.find(({action:x})=>x.rimeField?.id===id);A.ok(match,'branch not discoverable');A.deepEqual(E.apply(s,match.action,{record:false}),match.state);
});

// The fields are not merely present in state: exercise their triggers through ordinary future
// legal actions, and verify untouched input/replay + no extra trigger after a charge expires.
const released=(s,id)=>s.events.some(e=>e.type==='rimeFieldReleased'&&e.choice===id);
const same=(a,b)=>eq(a,b);
function d(a,b){return Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))}
const basic=(s,x,mode)=>E.legalActions(s,{actorId:x.id,mode,withStates:true});
function future(s,id,{depth=3,limit=60}={}){
 const q=[{s,cmd:[]}],seen=new Set();let i=0;
 while(q.length&&i++<limit){const p=q.shift(),n=p.s;if(p.cmd.length>=depth)continue;const x=n.rimeFields?.find(x=>x.id===id);if(!x)continue;
 const units=Object.values(n.units).filter(u=>u.position&&!u.isGeneral&&u.team===n.activeTeam),w=n.units[x.who],source=n.units[x.source],k=x.kind;
 const possiblyRelevant=action=>{
  if(action.type==='end')return true;
  if(action.type==='basic'&&action.action==='step'){
    if(['depart','paidShield','paidCold','moveCold','stepBonus','cross','nextCross','leaveShield','retreat','sight','stillHit'].includes(k)&&action.actorId===x.who)return true;
    if(x.tile&&action.path.some(z=>eq(z,x.tile)||(k==='nearCold'&&d(z,x.tile)<=1)))return true;
    if(['mobileShield'].includes(k)&&action.path.some(z=>d(z,w.position)===1))return true;
    if(['hitguard','hurtHeal','retreat','antiPush','antiMark','antiChill','thawBefore','statusShield','sight','powerJab'].includes(k)&&w?.position&&action.path.some(z=>d(z,w.position)<=2))return true;
    return false;
  }
  if(action.type==='basic'&&action.action==='jab')return action.actorId===x.who||action.targetId===x.who||k==='statusShield';
  if(action.type==='play')return action.targetId===x.who||action.targetIds?.includes(x.who)||k==='statusShield';
  return false;
 };
 const out=[];
 for(const u of units){
  if(k==='stillHit')break;
  if(u.team===x.team&&['paidCold','moveCold'].includes(k))continue;
  out.push(...basic(n,u,'step').filter(a=>possiblyRelevant(a.action)));
  if(['hitguard','hurtHeal','retreat','powerJab','sight','antiPush','statusShield'].includes(k))out.push(...basic(n,u,'jab').filter(a=>possiblyRelevant(a.action)));
  if(['hitguard','hurtHeal','retreat','antiPush','antiMark','antiChill','thawBefore','statusShield'].includes(k))for(const k of n.players[u.team].hand){
   const v=n.cardInstances[k];if(!['cmd_mark','cmd_shove','cmd_bolt','fac_rime_frostbite'].includes(v.definitionId))continue;
   for(const a of E.legalActions(n,{actorId:u.id,cardId:k,withStates:true}))if(!a.action.rimeField&&possiblyRelevant(a.action))out.push(a);
  }
 }
 out.push({state:E.apply(n,{type:'end'},{record:false}),action:{type:'end'}});
 // Prefer useful results, then legal turn handoff/arming over unrelated motion.
 for(const {state:v,action} of out){if(released(v,id)){const base=copy(n);base.rimeFields=base.rimeFields.filter(y=>y.id!==id);try{const ordinary=E.apply(base,action,{record:false});if(JSON.stringify([ordinary.units,ordinary.players,ordinary.core,ordinary.winner])===JSON.stringify([v.units,v.players,v.core,v.winner]))continue;}catch{}return [...p.cmd,action];}}
 out.sort((l,r)=>{const rank=z=>z.state.events.some(e=>e.type==='rimeFieldArmed'&&e.choice===id)?0:z.action.type==='end'?1:2;return rank(l)-rank(r)});
 for(const {state:v,action} of out){if(v.phase!=='actions'||!v.rimeFields?.some(y=>y.id===id))continue;const token=JSON.stringify([v.activeTeam,v.globalTurn,v.players.S.energy,v.players.N.energy,Object.values(v.units).map(u=>[u.position,u.health,u.shield,u.chill,u.mark,u.basicMoveTurn,u.basicJabTurn]),v.rimeFields]);if(seen.has(token))continue;seen.add(token);q.push({s:v,cmd:[...p.cmd,action]})}
 }return null;
}
const tickets=ids.filter(id=>fx(id).reserve.length);
for(const id of tickets)test(id+' reserved packet cancels/expires or releases via one actual legal trigger',()=>{
 const {s,c}=fx(id),n=paid(s,c);const k=n.rimeFields.find(x=>x.id===id).kind;
 let stale=n;for(let i=0;i<4&&stale.rimeFields?.some(x=>x.id===id);i++)stale=paid(stale,{type:'end'});
 A.ok(!stale.rimeFields?.some(x=>x.id===id),'reserve survives expiry'); 
 const route=future(n,id,{depth:k==='nextCross'?4:3,limit:100});
 A.ok(route,'no positive route in this fixture for '+k);
 let cur=n;for(const a of route)cur=paid(cur,a);A.ok(released(cur,id));A.ok(!cur.rimeFields?.some(x=>x.id===id),'charge retained after release');
});
