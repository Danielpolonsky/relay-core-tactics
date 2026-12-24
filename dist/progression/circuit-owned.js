import {enumerationWork} from '../search-enumeration.js';
// Signature-only Circuit sidegrades. All cast choices consume their normal card/energy in engine.apply.
const six=['1a','1b','2a','2b','3a','3b'];
export const owned=Object.fromEntries(['sig_brace','sig_link_line','sig_tag','sig_scatterburst','sig_ricochet','sig_slipstream','sig_grapple','sig_lunge','sig_relay_orders','sig_bastion_battery',].map(x=>[x,six]));

owned.sig_volt_capacitor=['1b','2a','2b','3a','3b'];
const crew=u=>!!u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral,live=u=>!!u?.position&&u.health>0;
const own=(a,u)=>crew(u)&&u.team===a.team,other=(a,u)=>crew(u)&&u.team!==a.team,near=(h,a,b)=>live(a)&&live(b)&&h.dist(a.position,b.position)===1;
const stamp=u=>u.id+'@'+(u.deployments||0),need=(v,m)=>{if(!v)throw Error('Circuit signature: '+m);},same=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r,add=(a,d)=>({q:a.q+d.q,r:a.r+d.r});
const room=u=>crew(u)?Math.max(0,3-u.shield-Number(!!u.pressureDressing)):0,all=s=>[...Object.values(s.units),...Object.values(s.buildings||{})].filter(live),wound=(h,u)=>crew(u)&&u.health<h.max(u);
const enabled=(s,u,k)=>Object.values(s.cardInstances||{}).some(c=>c.owner===u.team&&c.definitionId===k&&Object.keys(c.training?.hooks||{}).some(x=>x.startsWith('circuitFinal.'+k+'.')));
const memo=(u,k,data)=>((u.cfo??={})[k]=data),get=(s,u,k,prev=0)=>{const x=u.cfo?.[k];return x?.turn>=s.globalTurn-prev?x:null;};
const pk=(s,slot,b)=>{(s.circuitParcels??=[]).push({...b,slot});},drop=(s,b)=>{s.circuitParcels=s.circuitParcels.filter(v=>v!==b);if(!s.circuitParcels.length)delete s.circuitParcels;};
const parcel=(s,a,slot,b,expiry='next')=>{need(!(s.circuitParcels||[]).some(x=>x.slot===slot&&x.on===b.on&&(!b.hex||same(b.hex,x.hex))),'outstanding allocation');pk(s,slot,{team:a.team,expiry,...b});};
const source=(s,b)=>Object.values(s.units).find(v=>crew(v)&&stamp(v)===b.source);
const unitStamp=(s,b)=>Object.values(s.units).find(v=>crew(v)&&stamp(v)===b);
const sight=(s,a,p,expiry='turn')=>{need(crew(a)&&!(s.circuitParcels||[]).some(v=>v.slot==='sight'&&v.on===stamp(a)),'one outstanding sight anchor');pk(s,'sight',{team:a.team,expiry,on:stamp(a),hex:{...p}});};
export function shared(s,a,v,n){if(n>0&&crew(v)&&['coil','loom','relay'].includes(a.characterId)&&enabled(s,a,{coil:'sig_brace',loom:'sig_link_line',relay:'sig_relay_orders'}[a.characterId]))memo(a,'share',{turn:s.globalTurn,recipient:stamp(v)});}
export function hitReceipt(s,a,t,delta,retaliation,origin){
 if(retaliation&&a.characterId==='spark')for(const b of [...s.circuitParcels||[]])if(b.slot==='tagSpot'&&b.source===stamp(a))drop(s,b);
 if(delta>0&&crew(t)&&a.team!==t.team&&t.characterId==='spark'&&enabled(s,t,'sig_tag'))memo(t,'attacker',{turn:s.globalTurn,ref:stamp(a)});
 const id={fuse:'sig_scatterburst',glint:'sig_ricochet',hook:'sig_grapple'}[a.characterId];if(retaliation&&delta>0&&id&&crew(a)&&a.team!==t.team&&enabled(s,a,id))memo(a,'counter',{turn:s.globalTurn,ref:stamp(t),hex:{...origin}});
}
export function armorReceipt(s,u,n){if(n>0&&u.characterId==='bastion'&&enabled(s,u,'sig_bastion_battery'))memo(u,'armor',{turn:s.globalTurn});}
export function departure(s,u,origin){if(crew(u)&&!same(u.position,origin)&&Object.values(s.cardInstances||{}).some(c=>c.owner===u.team&&c.definitionId==='sig_slipstream'&&c.training?.hooks?.['circuitFinal.sig_slipstream.1a']))memo(u,'departure',{turn:s.globalTurn,hex:{...origin}});}
export function runnerReceipt(s,u,n){if(n>0&&u.characterId==='zip'&&enabled(s,u,'sig_slipstream'))memo(u,'runner',{turn:s.globalTurn,n});}
export function startReceipt(s,u,n){if(n>0&&room(u)===0&&u.characterId==='volt'&&enabled(s,u,'sig_volt_capacitor'))memo(u,'cap',{turn:s.globalTurn});}
export function knockoutReceipt(s,a,t,p,ctx){if(ctx.basic&&a.characterId==='rook'&&t.team!==a.team&&!t.isBuilding&&!t.isGeneral&&enabled(s,a,'sig_lunge'))memo(a,'rally',{turn:s.globalTurn,hex:{...p}});}
export function loss(s,target,h){for(const b of [...s.circuitParcels||[]])if(b.slot==='tagSpot'&&b.watch===stamp(target)){const v=unitStamp(s,b.on);drop(s,b);if(crew(v)&&v.team===b.team)h.gift(v,1);}delete target.cfo;}
export function entry(s,u,h){
 for(const b of [...s.circuitParcels||[]]){
  if(!crew(u)||!u.position)break;
  if(b.slot==='tripMark'&&u.team!==b.team&&same(b.hex,u.position)){drop(s,b);h.mark(u,b.team);}
  if(b.slot==='pushEntry'&&u.team!==b.team&&h.dist(b.hex,u.position)===1){const a=source(s,b);drop(s,b);if(a&&same(a.position,b.hex))h.force(a,u,1,false);}
  if(b.slot==='bounceHit'&&u.team!==b.team&&same(b.hex,u.position)){const a=source(s,b);drop(s,b);if(a)h.attack(a,u,b.n,false);}
  if(b.slot==='blast'&&h.dist(u.position,b.hex)<=1){if(b.ignoreAlly&&u.team===b.team&&!b.ignored){b.ignored=true;continue;}const a=source(s,b);drop(s,b);if(a)blast(s,a,b.hex,b,h);}
 }
}
export function afterHit(s,src,u,lost,h,impact=lost){
 if(src.team===u.team||!crew(u)||!impact)return;
 for(const b of [...s.circuitParcels||[]]){if(b.on!==stamp(u))continue;
  if(b.slot==='healHit'&&lost>0){drop(s,b);h.heal(u,b.n);}
  if(b.slot==='retreatHit'){drop(s,b);if(!h.rooted(u)&&!h.frozen(u)&&h.routes(u,1,false).some(ps=>same(ps[0],b.hex)))h.move(u,[b.hex],1);}
 }
}
export function guard(s,src,t,n,h,piercing=0){
 if(src.team===t.team||!n)return n;
 for(const b of [...s.circuitParcels||[]])if(n>0&&(b.slot==='linkedShield'&&b.on===stamp(t)||b.slot==='linkedPair'&&b.pair.includes(stamp(t)))){
  const donor=unitStamp(s,b.slot==='linkedShield'?b.donor:b.pair.find(x=>x!==stamp(t)));
  if(!donor||!donor.shield||b.slot==='linkedPair'&&(!t.shield||n<=piercing)||!room(t)&&b.slot==='linkedShield')continue;
  drop(s,b);donor.shield--;if(b.slot==='linkedShield')h.gift(t,1);else n=Math.max(0,n-1);
 }return n;
}
export function basicDone(s,u,path,h){
 for(const b of [...s.circuitParcels||[]]){if(b.on!==stamp(u))continue;
 if(b.slot==='readyMove'){drop(s,b);if(h.canReady(u))h.ready(u);}
 if(b.slot==='crossMove'&&path.slice(0,-1).some(p=>h.at(p)?.team===u.team)){drop(s,b);}
 if(b.slot==='rallyRoute'&&same(path.at(-1),b.hex))drop(s,b);
 } }
export function canCross(s,u){return (s.circuitParcels||[]).some(x=>x.on===stamp(u)&&['crossMove','rallyRoute'].includes(x.slot));}
export function checkCross(s,u,path,h){const b=(s.circuitParcels||[]).find(x=>x.on===stamp(u)&&['crossMove','rallyRoute'].includes(x.slot));return !!b&&path.slice(0,-1).filter(p=>h.at(p)).length===1&&path.slice(0,-1).some(p=>own(u,h.at(p)))&&(b.slot!=='rallyRoute'||same(path.at(-1),b.hex));}
export function travel(s,u,h){const b=(s.circuitParcels||[]).find(x=>x.slot==='readyMove'&&x.on===stamp(u));if(b){drop(s,b);if(b.travel&&h.canReady(u))h.ready(u);}}
export function extraRoute(s,u,path,h){return (s.circuitParcels||[]).some(x=>x.slot==='rallyRoute'&&x.on===stamp(u))&&(!path||checkCross(s,u,path,h))?1:0;}
function blast(s,a,p,pack,h,skipCenter=false,dir=null,spare=null){
 const ts=all(s).filter(u=>h.dist(p,u.position)<=1).sort((x,y)=>h.dist(p,x.position)-h.dist(p,y.position)||x.id.localeCompare(y.id,'en'));const dirs=h.dirs,idx=dir&&dirs.findIndex(d=>same(d,dir)),foot=idx!=null&&idx>=0?[dirs[(idx+5)%6],dirs[idx],dirs[(idx+1)%6]].map(d=>add(p,d)):null;
 for(const u of ts){const n=h.dist(p,u.position);if(!live(u)||!n&&skipCenter||n&&foot&&!foot.some(x=>same(x,u.position)))continue;if(!n&&u===spare)h.gift(u,Math.min(1,pack.center));else h.attack(a,u,n?pack.rim:pack.center,true);}
}
export function resolve(s,a,ci,e,c,h){
 const id=ci.definitionId,o=c.circuitVariant,k=o.k,t=h.byId(c.targetId),v=h.byId(o.peer),b=h.byId(o.via),xs=all(s);
 const shield=(u,n)=>h.shield(u,n),hit=(u,n,p=true)=>{if(n>0&&live(u))h.attack(a,u,n,p);},legal=(u,range,enemy=false)=>live(u)&&(enemy?u.team!==a.team&&(!u.isGeneral||h.dist(a.position,u.position)<=2):u.team===a.team&&!u.isBuilding)&&h.dist(a.position,u.position)<=range&&h.los(a.position,u.position);
 const claimTargets=(enemy,n)=>{const ts=(c.targetIds||[]).map(x=>h.byId(x));need(ts.length&&ts.length<=n&&new Set(ts).size===ts.length&&ts.every(x=>legal(x,e.range,enemy)),'eligible distinct targets');return ts;};
 const heal=(u,n)=>{need(wound(h,u)&&n>0,'patient not wounded');h.heal(u,n);};
 const ground=(slot,p,data)=>{need(p&&h.free(p)&&h.los(a.position,p)&&!(s.circuitParcels||[]).some(b=>same(b.hex,p)&&b.slot!=='sight'),'need visible unoccupied marker hex');parcel(s,a,slot,{source:stamp(a),hex:{...p},...data});};
 switch(id){
 case 'sig_brace':{
  const foes=xs.filter(u=>other(a,u)&&near(h,a,u));let push=foes;
  if(k==='1a'||k==='1b'){need(foes.includes(v),'select neighboring enemy');push=foes.filter(x=>x!==v);}
  if(k==='2a'){const r=get(s,a,'share');need(r&&unitStamp(s,r.recipient)===b&&own(a,b)&&foes.includes(v)&&o.hex&&h.free(o.hex)&&h.dist(v.position,o.hex)===1&&h.dist(b.position,o.hex)===1&&h.dist(a.position,o.hex)===1,'valid share-recipient flank required');push=[];}
  if(k==='2b'){need(own(a,v)&&v!==a&&near(h,a,v)&&room(v)&&e.amount>1,'eligible adjacent ally');shield(v,e.amount-1);}
  else shield(a,e.amount);
  if(k==='2a')need(h.forceDir(a,v,o.hex)>0,'flank push denied');
  if(k==='3a'){need(foes.length>0,'must trade a real radial push');parcel(s,a,'pushEntry',{source:stamp(a),on:stamp(a),hex:{...a.position}});push=[];}
  if(k==='3b'){need(foes.includes(v)&&!h.open(add(v.position,{q:v.position.q-a.position.q,r:v.position.r-a.position.r}))&&o.hex&&h.dist(a.position,o.hex)===1&&h.dist(v.position,o.hex)===1&&h.free(o.hex),'choose legal flank recoil off blocked push');for(const f of foes.filter(x=>x!==v))if(near(h,a,f))h.force(a,f,1,false);h.move(a,[o.hex],1);push=[];}
  if(k==='1b')h.mark(v,a.team);for(const u of push)if(near(h,a,u))h.force(a,u,1,false);
  break;}
 case 'sig_link_line':{
  let ts=(c.targetIds||[]).map(x=>h.byId(x));need(ts.length&&ts.length<=e.maxTargets&&new Set(ts).size===ts.length&&ts.every(x=>own(a,x))&&legal(ts[0],e.range),'choose distinct crew recipients');
  if(k==='1a'){need(ts.length===2&&ts[0].shield&&h.dist(ts[0].position,ts[1].position)<=e.range&&h.los(ts[0].position,ts[1].position),'second recipient needs armored visible relay');}
  else need(ts.every(x=>legal(x,e.range)),'all recipients in range');
  if(k==='1b')need(ts.includes(v)&&v.mark&&v.shield,'choose an armored marked recipient');
  if(k==='2a'){const rec=get(s,a,'share');need(rec&&unitStamp(s,rec.recipient)===b&&v!==b&&ts.includes(v)&&v.shield&&wound(h,v)&&o.from&&((o.from===v.id&&v.shield&&room(b))||(o.from===b.id&&b.shield&&room(v))),'actual share recipient and armored wounded target required');}
  if(k==='2b')need(ts.length===1&&wound(h,ts[0]),'one wounded recipient');
  if(k==='3a'||k==='3b')need(ts.length===2&&v===ts[0]&&b===ts[1]&&v.shield&&b.shield,'choose two recipients with shields');
  for(const u of ts){const armored=u.shield>0;if(k==='1b'&&u===v)u.mark=null;else shield(u,e.shieldEach);if(armored&&wound(h,u)&&!(k==='2a'&&u===v))h.heal(u,1);}
  if(k==='2a'){const d=o.from===v.id?v:b,r=d===v?b:v;need(d.shield&&room(r),'transfer requires post-cast capacity');d.shield--;h.gift(r,1);}
  if(k==='2b')h.heal(ts[0],1);
  if(k==='3a')parcel(s,a,'linkedShield',{on:stamp(v),donor:stamp(b)});
  if(k==='3b')parcel(s,a,'linkedPair',{pair:[stamp(v),stamp(b)]},'turn');
  break;}
 case 'sig_tag':{
  const ts=claimTargets(true,2);need(ts.every(x=>!x.isGeneral||h.dist(a.position,x.position)<=2),'legal tag');
  if(k==='1a'){need(ts.length===1&&own(a,v)&&v!==a&&near(h,a,v),'one legal allied spotter');h.mark(ts[0],a.team);sight(s,v,ts[0].position);}
  if(k==='1b'){need(ts.length===1&&o.hex&&h.dist(a.position,o.hex)<=e.range,'choose one target and one vacant mark cell');h.mark(ts[0],a.team);ground('tripMark',o.hex,{});}
  if(k==='2a'||k==='2b'){need(ts.length===1&&own(a,v)&&near(h,a,v)&&v.mark,'one legal enemy and adjacent marked crew');if(k==='2a')need(get(s,a,'attacker',1)?.ref===stamp(ts[0]),'must select last attacker');h.mark(ts[0],a.team);v.mark=null;}
  if(k==='3a'){need(ts.length===1&&own(a,v)&&v!==a&&near(h,a,v)&&room(v),'select one spotter and target');h.mark(ts[0],a.team);parcel(s,a,'tagSpot',{source:stamp(a),watch:stamp(ts[0]),on:stamp(v)});}
  if(k==='3b'){need(ts.length===2&&ts[0].mark&&!ts[1].mark,'move existing mark to unmarked enemy');ts[1].mark=ts[0].mark;ts[0].mark=null;}
  break;}
 case 'sig_scatterburst':{
  const p=c.hex,pack={center:e.centerDamage,rim:e.neighborDamage};need(p&&h.exists(p)&&h.dist(a.position,p)<=e.range&&h.los(a.position,p),'visible blast hex required');
  if(k==='1a'){need(o.dir&&h.dirs.some(d=>same(d,o.dir)),'choose arc direction');blast(s,a,p,pack,h,false,o.dir);}
  if(k==='1b'){need(xs.some(u=>h.dist(p,u.position)===1)&&h.at(p)?.team===a.team,'rescue shot needs allied center and ring');blast(s,a,p,pack,h,true);}
  if(k==='2a'){const r=get(s,a,'counter',1);need(r&&same(p,r.hex),'use actual recent counterfire coordinate');parcel(s,a,'blast',{source:stamp(a),hex:{...p},...pack,ignoreAlly:false});delete a.cfo.counter;}
  if(k==='2b'){const ctr=h.at(p);need(own(a,ctr)&&room(ctr),'allied center with shield room');blast(s,a,p,pack,h,false,null,ctr);}
  if(k==='3a'||k==='3b'){need(k==='3b'||typeof o.ignoreAlly==='boolean','choose first entry policy');ground('blast',p,{...pack,ignoreAlly:k==='3a'&&o.ignoreAlly});}
  if(k==='1a'||k==='1b'||k==='2b')h.echo(a);break;}
 case 'sig_ricochet':{
  need(legal(t,e.range,true),'legal primary');const q={...t.position};
  const second=xs.filter(u=>u!==t&&u.team!==a.team&&!u.isGeneral&&h.dist(q,u.position)<=e.secondaryRange&&h.los(q,u.position));
  if(k==='1a')need(own(a,b)&&near(h,b,t)&&other(a,v)&&v!==t&&near(h,b,v)&&h.los(b.position,v.position)&&h.dist(q,v.position)===2,'legal allied bank to a new enemy');
  if(k==='1b')need(second.length&&t.shield>e.damage,'secondary opportunity and remaining shield');
  if(k==='2a'){const rec=get(s,a,'counter',1);need(rec&&rec.ref===stamp(t)&&live(v)&&v.team!==a.team&&!v.isGeneral&&v!==t&&h.dist(q,v.position)<=e.secondaryRange&&h.los(q,v.position),'actual retaliation anchor and legal second');}
  if(k==='2b')need(second.length&&o.hex&&h.dist(q,o.hex)===1,'reserve funded second hit');
  if(k==='3a')need(second.length,'reflector needs funded bounce');
  if(k==='3b')need(second.length&&own(a,b)&&own(a,v)&&v!==b&&near(h,v,b),'choose guard donor and neighboring patient');
  hit(t,e.damage);
  if(k==='1a'||k==='2a')hit(v,k==='2a'&&v.isBuilding?Math.max(1,e.secondaryDamage-1):e.secondaryDamage,false);
  if(k==='1b'){need(live(t)&&t.shield>0,'surviving shield must remain after hit');t.shield--;}
  if(k==='2b')ground('bounceHit',o.hex,{n:e.secondaryDamage});
  if(k==='3a')sight(s,a,q);
  if(k==='3b')parcel(s,a,'prevent',{on:stamp(v),n:1});
  h.echo(a);break;}
 case 'sig_slipstream':{
  const path=c.path||[],origin={...a.position},cross=path.slice(0,-1).map(p=>h.at(p)).find(u=>own(a,u)),max=e.maxSteps;
  if(k==='1a'){const occupied=path.slice(0,-1).map(p=>h.at(p)).filter(Boolean),departure=cross&&get(s,cross,'departure');need(path.length===max+1&&occupied.length===1&&cross&&departure&&same(path.at(-1),departure.hex)&&h.dist(cross.position,path.at(-1))===1&&h.free(path.at(-1))&&!h.carrier(a),'only one extra final step to a crossed ally’s actual previous free cell');h.move(a,path,max+1,true);if(cross.cfo)delete cross.cfo.departure;}
  if(k==='1b'||k==='2a'||k==='3a'||k==='3b'){
   need(path.length&&path.length<max&&h.routes(a,max,true).some(q=>q.length===path.length+1&&path.every((p,i)=>same(p,q[i]))&&(k!=='3b'||same(q.at(-1),o.hex))),'must surrender a real legal final step');
   if(k==='1b')need(cross&&room(cross),'first crossed crew must have shield room');
   if(k==='2a')need(cross&&get(s,a,'runner')&&a.shield>0&&room(cross),'actual earlier Move shield required');
   if(k==='3a')need(cross&&cross===v&&a.shield&&o.hex&&h.dist(v.position,o.hex)===1&&!h.carrier(v),'link crossed crew and exchange last travel step with one previously owned shield');
   if(k==='3b')need(o.hex&&!h.carrier(a),'select reserved retreat end cell');
   h.move(a,path,max,true);
   if(k==='1b')h.gift(cross,1);
   if(k==='2a'){need(crew(a)&&a.shield>0&&room(cross),'actual shield must remain');a.shield--;h.gift(cross,1);delete a.cfo.runner;}
   if(k==='3a'){need(crew(a)&&a.shield>0&&h.free(origin),'eligible, empty departure');h.move(v,[o.hex],1);a.shield--;ground('shieldCell',origin,{n:1});}
   if(k==='3b'&&crew(a))parcel(s,a,'retreatHit',{on:stamp(a),hex:{...o.hex}});
  }
  if(k==='2b'){need(own(a,v)&&v!==a&&path.length<max&&!h.carrier(a)&&!h.carrier(v),'select willing final crew');if(path.length)h.move(a,path,max-1,true);need(crew(a)&&near(h,a,v),'final swap must be one legal allocated step');const p={...v.position};h.swap(a,v);need(same(p,a.position),'swap denied');}
  break;}
 case 'sig_grapple':{
  need(crew(t)&&t!==a&&h.dist(a.position,t.position)<=e.range&&h.los(a.position,t.position),'legal crew in sight');
  const axis=(p,q)=>{const n=h.dist(p,q);return h.dirs.find(d=>p.q+n*d.q===q.q&&p.r+n*d.r===q.r);},delta=axis(a.position,t.position),n=e.pull;
  if(k==='3a'){
   need(other(a,t)&&h.carrier(t)&&own(a,b)&&near(h,a,b)&&get(s,a,'counter',1)?.ref===stamp(t)&&axis(b.position,t.position)&&h.los(b.position,t.position),'carrier tether and aligned friendly anchor required');
   need(h.forceFrom(a,t,b,n)>0,'alternate pull blocked');
  }else{
   need(delta&&(k==='1a'?own(a,t):other(a,t)),'legal aligned target');
   if(k==='3b'){h.root(t);break;}
   const origin={...t.position};
   if(k==='1b')need(n>1&&h.open({q:origin.q-2*delta.q,r:origin.r-2*delta.r}),'real final pull step required');
   if(k==='2a'){need(get(s,a,'counter',1)?.ref===stamp(t)&&own(a,v)&&room(v)&&axis(a.position,v.position)===delta&&h.dist(a.position,v.position)<h.dist(a.position,t.position),'requires counter victim and friendly blocker on pull line');}
   if(k==='2b')need(t.shield&&room(a),'existing shield and caster capacity required');
   const m=h.force(a,t,k==='1b'?n-1:n,true);need(m>0,'pull denied');
   if(k==='1b'){need(crew(t),'pulled foe must survive');sight(s,a,t.position);}
   if(k==='2a'){need(m===n&&crew(t),'must fund full-pull hit');h.gift(v,Math.min(1,e.fullPullDamage));delete a.cfo.counter;}
   if(k==='2b'){need(m===n&&crew(t)&&t.shield,'full pull and actual shield required');t.shield--;h.gift(a,1);}
  }break;}
 case 'sig_lunge':{
  const path=c.path||[],origin={...a.position},max=e.maxSteps||1;
  need(live(t)&&t.team!==a.team&&path.length<=max,'legal enemy attack');if(path.length)h.move(a,path,max);
  need(crew(a)&&legal(t,e.attackRange,true),'target outside legal post-Lunge range');
  if(k==='1a'){need(path.length===1&&!t.isBuilding&&!t.isGeneral&&h.dist(a.position,t.position)===1,'must step into flank instead of attack');break;}
  if(k==='1b')need(e.damage>1&&room(a),'soften real hit for one shield');
  if(k==='2a'){const r=get(s,a,'rally');need(r&&h.free(r.hex)&&h.routes(a,h.moveRange(a)+1,true).some(ps=>same(ps.at(-1),r.hex)&&ps.slice(0,-1).filter(p=>h.at(p)).length===1),'actual clear rally hex required');parcel(s,a,'rallyRoute',{on:stamp(a),hex:{...r.hex}},'turn');delete a.cfo.rally;}
  if(k==='2b'){need(t.isBuilding&&b?.isBuilding&&b.team===a.team&&['cannon','turret'].includes(b.kind)&&h.active(b)&&h.powered(b)&&e.damage>1,'active friendly firing structure and enemy structure required');}
  if(k==='3a')need(own(a,v)&&v!==a&&near(h,a,v)&&!h.carrier(v)&&!t.isBuilding&&!t.isGeneral,'eligible adjacent rally recipient');
  if(k==='3b')need(path.length<max&&other(a,t)&&own(a,v)&&v!==a&&near(h,v,t)&&o.hex&&h.dist(v.position,o.hex)===1&&h.free(o.hex),'one unspent flank step for eligible teammate');
  const q={...t.position};hit(t,e.damage-(k==='1b'||k==='2b'?1:0));
  if(k==='1b')h.gift(a,1);
  if(k==='2b')parcel(s,a,'gunSight',{on:stamp(b),hex:q},'turn');
  if(k==='3a'){need(!live(t)&&h.free(q),'marker requires cleared target hex');parcel(s,a,'rallyRoute',{on:stamp(v),hex:q},'turn');}
  if(k==='3b'&&crew(a))h.move(v,[o.hex],1);
  h.echo(a);break;}
 case 'sig_volt_capacitor':{
  const n=e.ops[0].amount;need(legal(t,e.range)&&crew(t),'legal crew recipient');
  if(k==='1b'){need(room(t)>0,'recipient must have capacity');parcel(s,a,'preShield',{on:stamp(t),n});}
  if(k==='2a'){need(get(s,a,'cap')&&n>room(t)&&own(a,v)&&v.mark&&h.circuit(a).includes(v),'actual capped charge, overflow and marked connected ally required');shield(t,n);v.mark=null;delete a.cfo.cap;}
  if(k==='2b'){need(room(t)===0&&t.mark,'full marked recipient required');t.mark=null;}
  if(k==='3a'){const cell=a.cx?.cell&&a.cx.cell.until>=s.globalTurn,starter=get(s,a,'cap')&&!s.cfoSpent?.[a.id+':cap'];need((cell||starter)&&room(t)===0&&own(a,v)&&v!==t&&room(v)&&h.circuit(a).includes(v),'stored charge or one real start-cap fallback plus eligible connected recipient');h.gift(v,1);if(cell)delete a.cx.cell;else (s.cfoSpent??={})[a.id+':cap']=true;}
  if(k==='3b'){need(own(a,v)&&v!==t&&near(h,t,v)&&h.circuit(t).includes(v)&&room(t)&&room(v),'connected adjacent pair with capacity');const before=t.shield;shield(t,n);need(t.shield>before,'actual new shield');t.shield--;h.gift(v,1);}
  break;}
 case 'sig_relay_orders':{
  const n=e.ops[0].amount,used=t?.basicMoveTurn===s.globalTurn;need(legal(t,e.range)&&crew(t),'eligible crew recipient');
  if(k==='1a'||k==='3a'){need(!used&&t.extraMoveReadiedTurn!==s.globalTurn,'must reserve one unused ordinary refresh');parcel(s,a,'readyMove',{on:stamp(t),travel:k==='3a'},'turn');shield(t,n);}
  if(k==='1b'||k==='2a'){need(h.canReady(t)&&(k==='1b'?t.mark:t.spores&&get(s,a,'share')?.recipient===stamp(t)),'actual fresh order and matching harmful status needed');if(k==='1b')t.mark=null;else t.spores--;h.ready(t);}
  if(k==='2b'){need(own(a,v)&&v!==t&&near(h,t,v)&&v.basicMoveTurn!==s.globalTurn&&h.canReady(t),'transfer one existing unused move to spent recipient');v.basicMoveTurn=s.globalTurn;h.ready(t);shield(t,n);}
  if(k==='3b'){need(!h.carrier(t)&&h.moveRange(t)>1&&t.extraMoveReadiedTurn!==s.globalTurn,'ordinary route must support one cross');parcel(s,a,'crossMove',{on:stamp(t)},'turn');if(h.canReady(t))h.ready(t);}
  break;}
 case 'sig_bastion_battery':{
  const n=e.ops[0].amount,missing=h.max(a)-a.health;
  if(k==='1a'){need(n>missing&&room(a),'otherwise wasted heal point and shield capacity required');h.heal(a,n-1);h.gift(a,1);}
  if(k==='1b'){need(missing>0,'must defer actual missing health');parcel(s,a,'healHit',{on:stamp(a),n});}
  if(k==='2a'){need(get(s,a,'armor',1)&&v?.isBuilding&&v.team===a.team&&near(h,a,v)&&v.health<h.max(v),'actual armor prevention and adjacent damaged structure');const count=Math.min(n,2,h.max(v)-v.health);v.health+=count;h.event('heal',{unitId:v.id,amount:count});if(n>count)h.heal(a,n-count);}
  if(k==='2b'){need(missing>0&&(a.mark||a.spores),'trade existing missing health for cleanse');a.mark=null;if(a.spores)a.spores--;}
  if(k==='3a'){const anchored=a.cx?.anchor?.until>=s.globalTurn,starter=get(s,a,'armor',1)&&!s.cfoSpent?.[a.id+':anchor'];need(own(a,v)&&v!==a&&near(h,a,v)&&wound(h,v)&&(anchored||starter),'anchored Bastion can repair adjacent patient');if(!anchored){(s.cfoSpent??={})[a.id+':anchor']=true;(a.cx??={}).anchor={until:s.globalTurn};}h.heal(v,n);}
  if(k==='3b'){need(missing&&a.shield&&own(a,v)&&v!==a&&near(h,a,v)&&wound(h,v)&&room(v),'actual healing, existing shield, wounded adjacent recipient');h.heal(a,n);a.shield--;h.gift(v,1);}
  break;}


 default:throw Error('Signature handler not installed '+id);
 }
}
export function options(s,a,ci,e,c,h){enumerationWork('generate');
 const id=ci.definitionId,res=[],allU=all(s),fr=allU.filter(u=>(enumerationWork('scan'),own(a,u))),fo=allU.filter(u=>(enumerationWork('scan'),other(a,u))),t=h.byId(c.targetId),ts=(c.targetIds||[]).map(x=>(enumerationWork('scan'),h.byId(x))),hex=c.hex;
 for(const k of owned[id]||[]){enumerationWork('scan');if(!ci.training?.hooks?.['circuitFinal.'+id+'.'+k])continue;const add=o=>res.push({k,...o}),one=()=>add({}),ps=(us)=>us.forEach(u=>(enumerationWork('scan'),add({peer:u.id}))),cells=(p)=>p?h.dirs.map(d=>((enumerationWork('scan'),{q:p.q+d.q,r:p.r+d.r}))).filter(x=>(enumerationWork('scan'),h.free(x))):[];
 if(id==='sig_brace'){if(['1a','1b'].includes(k))ps(fo.filter(u=>(enumerationWork('scan'),near(h,a,u))));if(k==='2a'){for(const v of fo.filter(u=>(enumerationWork('scan'),near(h,a,u)))){enumerationWork('scan');for(const b of fr.filter(u=>(enumerationWork('scan'),u!==a))){enumerationWork('scan');for(const hex of cells(v.position).filter(p=>(enumerationWork('scan'),h.dist(a.position,p)===1&&h.dist(b.position,p)===1))){enumerationWork('scan');add({peer:v.id,via:b.id,hex});}}}}if(k==='2b')ps(fr.filter(u=>(enumerationWork('scan'),u!==a&&near(h,a,u))));if(k==='3a')one();if(k==='3b')for(const v of fo.filter(u=>(enumerationWork('scan'),near(h,a,u)))){enumerationWork('scan');for(const hex of cells(a.position).filter(p=>(enumerationWork('scan'),h.dist(v.position,p)===1))){enumerationWork('scan');add({peer:v.id,hex});}}}
 if(id==='sig_link_line'&&ts.length){if(k==='1a'||k==='2b')one();if(k==='1b')ps(ts);if(k==='2a'){for(const v of ts){enumerationWork('scan');for(const b of fr.filter(u=>(enumerationWork('scan'),u!==v))){enumerationWork('scan');for(const from of [v.id,b.id]){enumerationWork('scan');add({peer:v.id,via:b.id,from});}}}}if(['3a','3b'].includes(k)&&ts.length===2)add({peer:ts[0].id,via:ts[1].id});}
 if(id==='sig_tag'&&ts.length){if(['1a','2a','2b','3a'].includes(k))ps(fr.filter(u=>(enumerationWork('scan'),u!==a&&near(h,a,u))));if(k==='1b')for(const hex of h.cells.filter(p=>(enumerationWork('scan'),h.dist(a.position,p)<=e.range&&h.free(p)))){enumerationWork('scan');add({hex});}if(k==='3b')one();}
 if(id==='sig_scatterburst'&&hex){if(k==='1a')for(const dir of h.dirs){enumerationWork('scan');add({dir});}else if(k==='3a')for(const ignoreAlly of [false,true]){enumerationWork('scan');add({ignoreAlly});}else one();}
 if(id==='sig_slipstream'){const path=c.path||[],last=path.at(-1)||a.position,first=path.slice(0,-1).map(p=>(enumerationWork('scan'),h.at(p))).find(u=>(enumerationWork('scan'),own(a,u)));if(k==='1a'&&path.length===e.maxSteps+1||['1b','2a'].includes(k))one();if(k==='2b')ps(fr.filter(u=>(enumerationWork('scan'),u!==a&&h.dist(last,u.position)===1)));if(k==='3a'&&first)for(const hex of cells(first.position)){enumerationWork('scan');add({peer:first.id,hex});}if(k==='3b')for(const hex of cells(last)){enumerationWork('scan');add({hex});}}
 if(id==='sig_grapple'&&t){if(k==='2a')ps(fr.filter(u=>(enumerationWork('scan'),u!==a)));else if(k==='3a'){for(const b of fr.filter(u=>(enumerationWork('scan'),u!==a&&near(h,a,u)))){enumerationWork('scan');add({via:b.id});}}else one();}
 if(id==='sig_lunge'&&t){if(['1a','1b','2a'].includes(k))one();if(k==='2b')for(const b of allU.filter(u=>(enumerationWork('scan'),u.isBuilding&&u.team===a.team))){enumerationWork('scan');add({via:b.id});}if(k==='3a')ps(fr.filter(u=>(enumerationWork('scan'),u!==a)));if(k==='3b')for(const v of fr.filter(u=>(enumerationWork('scan'),u!==a&&near(h,t,u)))){enumerationWork('scan');for(const hex of cells(v.position)){enumerationWork('scan');add({peer:v.id,hex});}}}
 if(id==='sig_volt_capacitor'&&t){if(['1b','2b'].includes(k))one();else ps(fr.filter(u=>(enumerationWork('scan'),u!==t||k==='2a')));}
 if(id==='sig_relay_orders'&&t){if(k==='2b')ps(fr.filter(u=>(enumerationWork('scan'),u!==t&&near(h,t,u))));else one();}
 if(id==='sig_bastion_battery'){if(k==='2a')ps(allU.filter(u=>(enumerationWork('scan'),u.isBuilding&&u.team===a.team&&near(h,u,a))));else if(['3a','3b'].includes(k))ps(fr.filter(u=>(enumerationWork('scan'),u!==a&&near(h,a,u))));else one();}
 if(id==='sig_ricochet'&&t){if(k==='1a')for(const b of fr.filter(u=>(enumerationWork('scan'),near(h,t,u)))){enumerationWork('scan');for(const v of fo.filter(u=>(enumerationWork('scan'),near(h,b,u)&&u!==t))){enumerationWork('scan');add({peer:v.id,via:b.id});}}if(k==='2a')ps(allU.filter(u=>(enumerationWork('scan'),u.team!==a.team&&u!==t&&near(h,t,u))));if(k==='2b')for(const hex of cells(t.position)){enumerationWork('scan');add({hex});}if(k==='3b')for(const b of fr){enumerationWork('scan');for(const v of fr.filter(u=>(enumerationWork('scan'),u!==b&&near(h,b,u)))){enumerationWork('scan');add({peer:v.id,via:b.id});}}if(k==='1b'||k==='3a')one();}
 }return res;
}

