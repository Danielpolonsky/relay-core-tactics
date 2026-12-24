// Structure evolution rules, v1. All writes are to the cloned match passed by apply(), never the catalog.
// Hooks belong to the construction card's resolved match snapshot. Actual HP, LOS, energy,
// movement, readiness, damage, status caps, KO and replay belong to the host engine.
const defs={
 relay_pylon:['build_relay_pylon','Medic line|Give the pulse to the most wounded eligible connected crew first.','Clean signal|Spend the pulse cleansing one connected crew’s Mark instead of shielding.','Convoy|Prefer the carrier among equally low-shielded connected crew.','Delayed guard|Bank the printed shield as one damage ward on its recipient, until your next turn.','Last link|If the circuit has no eligible patient, shield one friendly crew exactly two hexes away in clear sight.','Return current|Once per turn an adjacent connected crew can spend one existing shield to prevent one damage to this pylon.'],
 charge_generator:['build_charge_generator','Induction|Trade this generator’s network output for power to one nearest active non-generator device within two hexes and sight.','Field service|At turn start donate one hull, never the last, to repair an adjacent damaged device.','Emergency cell|When destroyed by an enemy, its nearest active adjacent device keeps emergency power until the end of your next turn.','Insulation|At turn start an adjacent marked, wounded crew can lose Mark instead of drawing one point of hull for a shield. If unmarked, donate that hull to shield it.','Fuse link|Once per turn this generator can spend one hull to intercept one damage to an adjacent friendly device. Never spend its last hull.','Ground bus|Once per turn spend one shield from an adjacent crew to absorb one incoming damage to the generator.'],
 arc_turret:['build_arc_turret','Sighting post|Borrow sight from a crew beside the turret, trading one shot damage when direct sight is blocked. Range stays three.','Tracer|Against unmarked crew, spend one damage of the shot to Mark the survivor.','Shield tap|Against crew with at least two shields, divert one shot damage to strip two shields before impact. No overflow damage.','Arc fork|When two enemies stand together, divert one point of the paid shot into a neighboring visible enemy crew in turret range.','Guard lane|If it did not fire, spend one remaining energy at turn end to reserve its shot against the first enemy crew entering a visible straight lane within three.','Rescue line|Divert one point of shot damage to transfer one existing shield from a friendly crew beside the target to a wounded crew beside the donor.'],
 phase_gate:['build_phase_gate','Signal wash|Exchange the arrival shield for clearing the traveler’s Mark, if marked.','Dock locker|Leave the gate’s arrival shield on the traveler’s vacated starting hex for another friendly crew instead.','Arrival guard|Give the printed gate shield to an eligible friendly guard beside the exit instead of the traveler.','Return fare|When the arriving crew is wounded, convert the printed gate shield into healing instead.','Relief route|Once per turn, a fully shielded traveler with no other shield recipient can spend the unused gate shield to remove one Spore from an adjacent ally.','Shield courier|After a legal trip, a shielded traveler can pass one existing shield to a wounded guard beside the exit instead of gaining the gate shield.'],
 siege_cannon:['sig_architect_siege','Survey shot|An axial shot against a building gains one damage, but nonaxial shots lose one, minimum one.','Indirect sight|For one less damage, use the sightline of an adjacent Architect when direct sight is blocked.','Counterbattery|When an enemy building fired on its previous turn, a direct shot can divert one damage to strip one shield from a crew adjacent to it.','Armor scraper|Against a shielded crew, divert one shot damage to strip one shield and give that charge to one wounded crew adjacent to the cannon. No distant or full-health recipient.','Salvage footing|When an enemy destroys the cannon, leave one single-use shield pickup on its vacated hex for an allied crew.','Held salvo|If it did not fire, spend one remaining energy at turn end to intercept one enemy gun firing along a visible axial lane within three.'],
 spore_organ:['build_spore_organ','Seeding row|Trade the radial pulse for sight along the six straight lanes, reaching up to three for crew only.','Spore seed|When there are no visible targets, lay one Spore seed on a neighboring free cell instead. First enemy crew entering it is infected.','Clean harvest|Spare a normally eligible enemy pulse target to remove one Spore from an adjacent friendly crew.','Scent breaker|Spare a different normally eligible enemy target to erase one adjacent ally’s Mark.','Held breath|If there are no targets, hold one Spore dose until the first enemy crew enters normal range and sight before your next turn. With Spore Seed, convert an unclaimed seed to a held dose instead of placing another. Never both.','Transplant|When two targets are saturated and another has capacity, move one existing Spore between them instead of the ordinary pulse.'],
 mycel_root:['build_mycel_root','Triage buds|Among equally wounded patients, prioritize the one with least shield.','Delayed sap|Store the printed heal for its patient’s next surviving health loss before your next turn, instead of healing now.','Bark ward|If the chosen patient is at half health or less, trade the printed heal for protection against its next hit instead. Above half, use the ordinary or delayed heal.','Graft repair|If no crew needs healing, repair one wounded adjacent friendly living building instead, never this root.','Trailing root|If its assigned patient leaves range, transfer the remaining bank once to a neighboring eligible crew. If no banked talent is equipped, bank one point of the printed heal instead of healing that point now.','Last seed|If destroyed by an enemy, leave the remaining banked heal once on its cell. If no bank already exists, reserve one point of the printed heal each pulse for that seed.'],
 living_husk:['sig_grafter_husk','Graft bed|Spend one hull, never the last, to intercept one damage to an adjacent friendly living building, once per turn.','Sap bed|When it withers naturally, leave a single-use one-health pickup on the vacated cell for friendly crew.','Trip vine|Linger one extra active turn, but wither immediately if an enemy crew steps adjacent.','Husk screen|Once per turn spend one hull, never the last, to prevent one ranged damage to an adjacent marked friendly crew.','Transplant|If an adjacent friendly living building is destroyed by an enemy, sacrifice this Husk to restore one health to a wounded friendly crew beside it.','Spore burst|If an enemy destroys this Husk early, infect one adjacent surviving enemy crew instead of leaving a healing pickup.'],
 tunnel_entrance:['build_tunnel_entrance','Quiet arrival|After paid travel, remove the traveler’s Mark if an allied crew guards the exit.','Dropped pack|Leave one of the traveler’s shields on its vacated starting hex as a one-use friendly pickup.','Rear guard|On arrival hand one existing traveler shield to a friendly crew guarding the entry.','Gatekeeper|On arrival a wounded traveler may receive one existing shield from a crew guarding the exit.','Clean passage|On arrival a traveler with a shield can spend one to clear one Spore from a crew guarding the exit, instead of transferring that shield.','Retire pair|On enemy destruction, if just one partner remains, retire it to shield one wounded crew beside it. Never create an entrance.'],
 acorn_cache:['build_acorn_cache','Curated stash|Among equally wounded neighbors, prioritize the one with least shield for the printed heal.','Unmarked route|A wounded, marked neighbor loses Mark instead of taking the printed heal.','Travel light|Sacrifice the cache’s printed movement bonus for the first crew starting a basic move beside it each turn; if it actually moves, give it one shield.','Trail ticket|At turn start reserve its movement extension for the least-shielded adjacent crew. Only that crew gets the +1 this turn even if it later starts elsewhere; cap three.','Breadcrumbs|If no adjacent crew needs its normal heal, set aside that heal for the first wounded friendly crew entering adjacency before next turn.','Return lunch|Prioritize a wounded crew that started its last basic Move beside the cache during your previous turn, even if now out of range.'],
 decoy_drey:['sig_waykeeper_decoy','Tripwire|Trade one trap damage to Root the surviving triggering crew; still consumes the decoy.','False colors|Mark the triggering crew instead of dealing trap damage. The decoy is still consumed.','Narrow trail|Restrict the trap to the three neighboring hexes facing the enemy home side, adding one damage to a damaging trigger.','Warning post|The first unshielded friendly crew entering adjacency can take one shield instead, using up the trap.','Extraction decoy|If a friendly core carrier steps beside it, retire the decoy to give that carrier one shield instead of damaging an enemy.','Guide peg|If destroyed by an enemy before triggering, leave a guide cell. The next paid friendly tunnel trip, by the end of your second subsequent turn, may end there if free and exactly two from its exit.']
};
const suffix=['1.a','1.b','2.a','2.b','3.a','3.b'];
export const structureDeltas=Object.freeze(Object.fromEntries(Object.entries(defs).flatMap(([kind,[card,...entries]])=>entries.map((v,i)=>{const [name,summary]=v.split('|');const id=card+'.'+suffix[i];return [id,Object.freeze({id,hook:'bespoke.'+id,name,summary,constructionId:kind})]}))));
export function hasStructureChoice(b,i){const def=defs[b?.characterId],id=def&&def[0]+'.'+suffix[i];return !!(id&&b.training?.hooks&&Object.hasOwn(b.training.hooks,'bespoke.'+id));}
const has=hasStructureChoice;
const teamEq=(a,b)=>a.team===b.team;
const crew=u=>u?.position&&u.health>0&&!u.isGeneral&&!u.isBuilding;
const living=b=>['organ','husk','root'].includes(b?.kind);
const idOrder=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const sorted=(list,by=()=>0)=>[...list].sort((a,b)=>by(a,b)||idOrder(a,b));
const distance=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
const near=(a,b,n=1)=>!!(a?.position&&b?.position)&&distance(a.position,b.position)<=n;
const axial=(a,b)=>a.q===b.q||a.r===b.r||a.q+a.r===b.q+b.r;
const same=(a,b)=>!!(a&&b&&a.q===b.q&&a.r===b.r);
const dirs=[{q:1,r:0},{q:1,r:-1},{q:0,r:-1},{q:-1,r:0},{q:-1,r:1},{q:0,r:1}];
const allies=(s,b)=>sorted(Object.values(s.units||{}).filter(u=>crew(u)&&teamEq(u,b)));
const foes=(s,b)=>sorted([...Object.values(s.units||{}),...Object.values(s.buildings||{})].filter(u=>u?.position&&u.health>0&&!teamEq(b,u)));
const buildings=(s,b)=>sorted(Object.values(s.buildings||{}).filter(u=>u?.position&&u.health>0&&teamEq(u,b)));
const active=(s,b)=>b?.position&&b.health>0&&s.players[b.team].turnsStarted>=b.readyAtOwnerTurn;
const stamp=(s,b)=>s.players[b.team].turnsStarted;
const deficit=(c,u)=>c.max(u)-u.health;
const pickHurt=(c,us,shieldTie=false)=>sorted(us.filter(u=>deficit(c,u)>0),(a,b)=>deficit(c,b)-deficit(c,a)||(shieldTie?a.shield-b.shield:0))[0];
const once=(s,b,k)=>b[k]!==s.globalTurn;
const note=(c,b,id,who)=>c.log?.('structureEvolution',{unitId:b.id,choiceId:defs[b.characterId][0]+'.'+suffix[id],targetId:who?.id});
const sy=(s,b,who,n,c)=>c.shield(who,n); // never printed crew sharing
const moveShield=(c,donor,tgt)=>{if(!crew(donor)||!crew(tgt)||donor.id===tgt.id||donor.shield<1||tgt.shield>=3)return false;donor.shield--;c.shield(tgt,1);return true};
const field=(s,b,pos,action,amount)=>{if(!pos||amount<1)return;const fs=s.structureFields??=[]; // one unclaimed field per producer/type; no stockpiling
 s.structureFields=fs.filter(f=>!(f.source===b.id&&f.action===action)&&s.players[f.team].turnsStarted<=f.until);
 s.structureFields.push({source:b.id,team:b.team,pos:{q:pos.q,r:pos.r},action,amount,until:stamp(s,b)+(action==='guide'?2:1)});};
const healHull=(c,b,n)=>{if(!b?.isBuilding||n<1)return;const a=Math.min(n,c.max(b)-b.health);if(a>0){b.health+=a;c.log?.('repairBuilding',{unitId:b.id,amount:a});}};
const getTarget=(s,id)=>s.units?.[id]||s.buildings?.[id];
const bank=(s,b,u,kind,n)=>{if(crew(u)&&n>0)b.evoBank={kind,target:u.id,amount:n,until:stamp(s,b)+1,transferred:false};};
const validBank=(s,b)=>b.evoBank&&stamp(s,b)<b.evoBank.until;
export function structurePulse(s,b,c){
 if(!active(s,b)||!Object.keys(b.training?.hooks||{}).some(k=>k.startsWith('bespoke.'+defs[b.characterId]?.[0]+'.')))return false;
 // This function replaces exactly one printed pulse. Resolution order is fixed and replayable.
 const us=allies(s,b),bs=buildings(s,b),friends=us.filter(u=>near(u,b)),stampNow=stamp(s,b);
 if(b.evoPulseAt===stampNow)return true;
 if(!['pylon','generator','organ','root','cache'].includes(b.kind))return false;
 b.evoPulseAt=stampNow;
 if(b.kind==='pylon'){
  if(!c.powered(b))return true;
  const linked=c.circuit(b).filter(crew),unshielded=linked.filter(u=>u.shield<3);
  const marked=linked.filter(u=>u.mark);if(has(b,1)&&marked.length){const u=sorted(marked)[0];u.mark=null;note(c,b,1,u);return true;}
  let u=sorted(unshielded,(a,z)=>(has(b,0)?deficit(c,z)-deficit(c,a):0)||a.shield-z.shield||(has(b,2)?Number(c.carrier(z))-Number(c.carrier(a)):0))[0];
  if(!u&&has(b,4)){u=us.find(v=>!linked.some(l=>l.id===v.id)&&distance(v.position,b.position)===2&&v.shield<3&&c.los(b.position,v.position));if(u)note(c,b,4,u);}
  if(u){let n=c.amount(b,'shield',1);if(has(b,3)){bank(s,b,u,'guard',n);note(c,b,3,u);}else sy(s,b,u,n,c);}return true;
 }
 if(b.kind==='generator'){
  let target;if(has(b,3)&&(target=pickHurt(c,friends.filter(u=>u.mark||u.shield<3)))){if(target.mark){target.mark=null;}else if(b.health>1){b.health--;c.shield(target,1);}note(c,b,3,target);}
  if(has(b,1)&&b.health>1&&(target=pickHurt(c,bs.filter(x=>x.id!==b.id&&near(x,b)&&active(s,x))))){b.health--;healHull(c,target,1);note(c,b,1,target);}return true;
 }
 if(b.kind==='organ'){
  const es=foes(s,b).filter(u=>{const d=distance(b.position,u.position);return c.los(b.position,u.position)&&(has(b,0)?axial(b.position,u.position)&&d<=(crew(u)?3:2):d<=2);}),dose=c.amount(b,'spores',1);
  delete b.evoBreath;
  if(!es.length){const oldSeed=has(b,4)&&has(b,1)&&(s.structureFields||[]).find(f=>f.source===b.id&&f.action==='spore'&&f.until>=stampNow);if(oldSeed){s.structureFields.splice(s.structureFields.indexOf(oldSeed),1);b.evoBreath=stampNow;return true;}if(has(b,1)){const cell=dirs.map(d=>({q:b.position.q+d.q,r:b.position.r+d.r})).find(p=>c.free(p));if(cell){field(s,b,cell,'spore',1);return true;}}if(has(b,4))b.evoBreath=stampNow;return true;}
  const full=es.filter(u=>u.spores>=3),open=es.filter(u=>(u.spores||0)<3);
  if(has(b,5)&&full.length>=2&&open.length){full[0].spores--;c.infect(open[0],1);note(c,b,5,open[0]);return true;}
  const spared=new Set();for(const [i,eligible,reduce] of [[2,u=>u.spores>0,u=>u.spores--],[3,u=>!!u.mark,u=>u.mark=null]]){
   const ally=has(b,i)&&friends.find(eligible),foe=open.find(e=>!spared.has(e.id));if(ally&&foe){reduce(ally);spared.add(foe.id);note(c,b,i,ally);}
  }
  for(const e of es)if(!spared.has(e.id))c.infect(e,dose);return true;
 }
 const isRoot=b.kind==='root',reach=isRoot?2:1;
 let patient=pickHurt(c,us.filter(u=>near(u,b,reach)),has(b,0)),n=c.amount(b,'heal',isRoot?2:1);
 delete b.evoBank;
 if(!isRoot){if(has(b,3)){b.evoTicket={id:sorted(friends,(a,z)=>a.shield-z.shield)[0]?.id??null,at:stampNow};}
  const previous=has(b,5)&&getTarget(s,b.evoHiker?.id);if(crew(previous)&&b.evoHiker?.at===stampNow-1&&deficit(c,previous)>0)patient=previous;
  if(patient){if(has(b,1)&&patient.mark){patient.mark=null;note(c,b,1,patient);}else c.heal(patient,n);}
  else if(has(b,4))b.evoCrumbs={at:stampNow,n};return true;
 }
 if(!patient){const h=has(b,3)&&pickHurt(c,bs.filter(v=>v.id!==b.id&&living(v)&&near(v,b)));if(h)healHull(c,h,n);return true;}
 const guard=has(b,2)&&patient.health*2<=c.max(patient);if(guard||has(b,1)){bank(s,b,patient,guard?'guard':'heal',n);return true;}
 if(has(b,4)||has(b,5)){bank(s,b,patient,'heal',1);n--;}
 if(n>0)c.heal(patient,n);return true;
}
// Host passes connected circuit nodes and its basic result; never recursively calls powered().
export function structurePower(s,u,nodes,base,c){
 if(!u?.position||u.isBuilding&&!active(s,u))return false;
 let on=base;
 if(base&&nodes.some(v=>v.kind==='generator'&&has(v,0)))on=nodes.some(v=>v.isGeneral||v.characterId==='volt'||(v.kind==='generator'&&!has(v,0)));
 if(on||!u.isBuilding)return !!on;
 if((u.evoPowerUntil??-1)>=s.players[u.team].turnsStarted)return true;
 return buildings(s,u).some(b=>{if(b.kind!=='generator'||!active(s,b)||!has(b,0))return false;
 const d=sorted(buildings(s,b).filter(v=>v.kind!=='generator'&&active(s,v)&&near(v,b,2)&&c.los(b.position,v.position)),(a,z)=>distance(a.position,b.position)-distance(z.position,b.position))[0];return d?.id===u.id;});
}
// Call after armor, immediately before shields (nonrecursive damage prevention); optional guard is consumed once.
export function structureGuard(s,src,t,n,c){
 if(n<=0||!src||src.team===t.team)return n;let amt=n;
 for(const b of buildings(s,t).filter(b=>active(s,b))){if(amt<=0)break;
  if(validBank(s,b)&&b.evoBank.kind==='guard'&&b.evoBank.target===t.id&&near(t,b,b.kind==='pylon'?Infinity:2)){amt=Math.max(0,amt-b.evoBank.amount);delete b.evoBank;continue;}
  const owner=b.id===t.id,donate=owner&&((b.kind==='pylon'&&has(b,5))||(b.kind==='generator'&&has(b,5)));
  if(donate&&once(s,b,'evoPaidGuard')){const u=allies(s,b).find(u=>u.shield>0&&near(u,b)&&(b.kind!=='pylon'||c.circuit(b).some(v=>v.id===u.id)));if(u){b.evoPaidGuard=s.globalTurn;u.shield--;amt--;}}
  else if(!owner&&near(t,b)&&b.health>1&&once(s,b,'evoHullGuard')&&((b.kind==='generator'&&has(b,4)&&t.isBuilding)||(b.kind==='husk'&&(has(b,0)&&t.isBuilding&&living(t)||has(b,3)&&crew(t)&&!!t.mark&&src.position&&!near(src,t))))){b.evoHullGuard=s.globalTurn;b.health--;amt--;}
 }return amt;
}
export function structureAfterHealthLoss(s,u,c){
 if(!crew(u))return;
 for(const b of buildings(s,u)){if(validBank(s,b)&&b.evoBank.kind==='heal'&&b.evoBank.target===u.id&&near(u,b,2)){const n=b.evoBank.amount;delete b.evoBank;c.heal(u,n);}}
}
// An already-paid single shot may divide its damage, never multiply activations. Validate before mutation.
export function structureSight(s,b,t,c){
 if(!t?.position||!b?.position)return false;if(c.los(b.position,t.position))return true;
 const sight= b.kind==='turret'&&has(b,0)||b.kind==='cannon'&&has(b,1);
 return !!sight&&allies(s,b).some(u=>near(b,u)&&(b.kind!=='cannon'||u.characterId==='architect')&&c.los(u.position,t.position));
}
export function structureShot(s,b,t,printed,c){
 if(!active(s,b)||!t?.position||t.health<=0||t.team===b.team||t.isGeneral||!near(t,b,3)||!structureSight(s,b,t,c)||!c.powered(b)||!['cannon','turret'].includes(b.kind))return false;
 let damage=Math.max(1,printed-(c.los(b.position,t.position)?0:1));
 const turret=b.kind==='turret',enemies=foes(s,b),companions=allies(s,b),line=axial(b.position,t.position);
 if(!turret&&has(b,0))damage=t.isBuilding&&line?damage+1:!line?Math.max(1,damage-1):damage;
 // All shield / split / Mark conversions reserve their own point and cannot reduce primary damage below 1.
 const take=()=>damage>1&&(damage--,true);
 let markAfter=false,second=null;
 if(turret&&has(b,1)&&crew(t)&&!t.mark&&take())markAfter=true;
 if(turret&&has(b,2)&&crew(t)&&t.shield>=2&&take())t.shield-=2;
 if(!turret&&has(b,3)&&crew(t)&&t.shield>0){const dst=pickHurt(c,companions.filter(u=>near(u,b)&&u.shield<3));if(dst&&take()){t.shield--;c.shield(dst,1);}}
 if(!turret&&has(b,2)&&t.isBuilding&&t.fireUsedTurn===s.globalTurn-1){
  const u=enemies.find(u=>crew(u)&&u.shield>0&&near(u,t));if(u&&take())u.shield--;
 }
 if(turret&&has(b,3)){const v=enemies.find(v=>crew(v)&&v.id!==t.id&&near(v,t)&&near(v,b,3)&&c.los(b.position,v.position));if(v&&take())second=v;}
 if(turret&&has(b,5)){for(const donor of companions.filter(u=>u.shield>0&&near(u,t))){
  const dst=pickHurt(c,companions.filter(v=>v.id!==donor.id&&near(v,donor)&&v.shield<3));if(dst&&damage>1&&moveShield(c,donor,dst)){damage--;break;}}}
 c.hit(b,t,damage);if(crew(t)&&markAfter)c.mark(t,b.team);if(crew(second)&&b.health>0)c.hit(b,second,1);return true;
}
export function structureReserve(s,b,c){
 if(!active(s,b)||b.team!==s.activeTeam||!c.powered(b)||b.fireUsedTurn===s.globalTurn||s.players[b.team].energy<1)return false;
 if(!(b.kind==='turret'&&has(b,4)||b.kind==='cannon'&&has(b,5)))return false;
 const now=s.globalTurn;s.players[b.team].energy--;b.fireUsedTurn=now;b.evoReserve=now+1;return true;
}
function intercept(s,b,t,c){if(!active(s,b)||b.evoReserve!==s.globalTurn||!c.powered(b)||!t?.position||t.isGeneral||!near(b,t,3)||!axial(b.position,t.position)||!c.los(b.position,t.position))return false;
 delete b.evoReserve;return structureShot(s,b,t,c.amount(b,'damage',b.kind==='turret'?2:3),c);}
export function beforeGunFire(s,gun,c){
 for(const b of sorted(Object.values(s.buildings||{}).filter(v=>v.team!==gun.team&&v.kind==='cannon'&&has(v,5)))){if(!s.buildings[gun.id])break;intercept(s,b,gun,c);}
}
export function structureTravel(s,b,exit,u,origin,printed,c){
 if(!crew(u)||!active(s,b)||!active(s,exit)||b.id===exit.id||u.team!==b.team||exit.team!==b.team||b.kind!==exit.kind||!['gate','tunnel'].includes(b.kind)||c.carrier(u))return false;
 if(!Object.keys(b.training?.hooks||{}).some(k=>k.startsWith('bespoke.'+defs[b.characterId]?.[0]+'.')))return false;
 const alliesNow=allies(s,b).filter(v=>v.id!==u.id),guard=alliesNow.filter(v=>near(v,exit)),rear=alliesNow.filter(v=>near(v,b));
 if(b.kind==='gate'){
  if(!c.powered(b)||!c.powered(exit))return false;
  if(has(b,0)&&u.mark){u.mark=null;return true;}
  if(has(b,5)&&u.shield>0){const dst=pickHurt(c,guard.filter(v=>v.shield<3));if(dst&&moveShield(c,u,dst))return true;}
  if(has(b,3)&&deficit(c,u)>0){c.heal(u,printed);return true;}
  const eligible=has(b,2)&&guard.find(v=>v.shield<3);if(eligible){c.shield(eligible,printed);return true;}
  const tainted=has(b,4)&&u.shield===3&&once(s,b,'evoRelief')&&guard.find(v=>v.spores>0);
  if(tainted){tainted.spores--;b.evoRelief=s.globalTurn;return true;}
  if(has(b,1))field(s,b,origin,'shield',printed);
  else c.shield(u,printed);return true;
 }
 if(has(b,0)&&guard.length&&u.mark)u.mark=null;
 let transferred=false;
 if(has(b,4)&&u.shield>0){const dst=guard.find(v=>v.spores>0);if(dst){u.shield--;dst.spores--;transferred=true;}}
 if(!transferred&&has(b,2)&&u.shield>0){const dst=rear.find(v=>v.shield<3);transferred=!!dst&&moveShield(c,u,dst);}
 if(!transferred&&has(b,3)&&u.shield<3&&deficit(c,u)>0){const donor=guard.find(v=>v.shield>0);transferred=!!donor&&moveShield(c,donor,u);}
 if(!transferred&&has(b,1)&&u.shield>0){u.shield--;field(s,b,origin,'shield',1);}
 // Squirrels with printed Safe Passage retain their separate printed benefit; ordinary tunnels award no shield.
 if(printed>0)c.shield(u,printed);return true;
}
export function structureGuide(s,b,exit,hex,consume=false){
 if(!b||b.kind!=='tunnel'||!exit||exit.kind!=='tunnel'||b.team!==exit.team||!hex||distance(exit.position,hex)!==2)return false;
 const i=(s.structureFields||[]).findIndex(f=>f.action==='guide'&&f.team===b.team&&f.until>=stamp(s,b)&&same(f.pos,hex));
 if(i<0)return false;if(consume)s.structureFields.splice(i,1);return true;
}
export function structureMoveBonus(s,u,c){
 if(!crew(u)||c.carrier(u))return 0;
 const cs=buildings(s,u).filter(b=>b.kind==='cache'&&active(s,b));
 return cs.some(b=>(has(b,3)?b.evoTicket?.at===stamp(s,b)&&b.evoTicket.id===u.id:near(b,u))&&!(has(b,2)&&near(b,u)&&u.shield<3&&once(s,b,'evoTravelLight')))?1:0;
}
export function afterBasicStep(s,u,origin,c){
 if(!crew(u)||c.carrier(u))return;
 for(const b of buildings(s,u).filter(b=>b.kind==='cache'&&active(s,b)&&distance(b.position,origin)===1)){
  if(has(b,5))b.evoHiker={id:u.id,at:stamp(s,b)};
  if(has(b,2)&&once(s,b,'evoTravelLight')&&u.shield<3){b.evoTravelLight=s.globalTurn;c.shield(u,1);}
 }
}
// Called after state position changes but before ordinary enterZones traps; no refund or free movement here.
export function structureEnter(s,u,c){
 if(!crew(u))return;
 if(s.structureFields){s.structureFields=s.structureFields.filter(f=>s.players[f.team].turnsStarted<=f.until);
  for(const f of [...s.structureFields]){if(!same(f.pos,u.position)||f.action==='guide'||(f.team===u.team)===(f.action==='spore'))continue;
   if(f.action==='heal'&&deficit(c,u)<=0||f.action==='shield'&&u.shield>=3||f.action==='spore'&&u.spores>=3)continue;
   s.structureFields.splice(s.structureFields.indexOf(f),1);if(f.action==='heal')c.heal(u,f.amount);else if(f.action==='shield')c.shield(u,f.amount);else c.infect(u,f.amount);}
 }
 for(const b of buildings(s,u).filter(v=>active(s,v))){
  if(b.kind==='root'&&has(b,4)&&validBank(s,b)&&!b.evoBank.transferred&&b.evoBank.target===u.id&&!near(u,b,2)){
   const v=allies(s,b).find(x=>x.id!==u.id&&near(x,b,2)&&near(x,u)&&deficit(c,x)>0);if(v){b.evoBank.target=v.id;b.evoBank.transferred=true;}
  }
  if(b.kind==='cache'&&has(b,4)&&b.evoCrumbs?.at===stamp(s,b)&&near(b,u)&&deficit(c,u)>0){const n=b.evoCrumbs.n;delete b.evoCrumbs;c.heal(u,n);}
  if(b.kind==='decoy'&&near(u,b)&&((has(b,4)&&c.carrier(u)&&u.shield<3)||(has(b,3)&&u.shield===0))){c.remove(b,'disarm');c.shield(u,1);}
 }
 for(const b of sorted(Object.values(s.buildings||{}).filter(v=>v.team!==u.team&&active(s,v)))){
  if(!crew(u))break;
  if(b.kind==='turret'&&has(b,4))intercept(s,b,u,c);
  if(b.kind==='organ'&&has(b,4)&&b.evoBreath===stamp(s,b)&&near(b,u,2)&&c.los(b.position,u.position)&&u.spores<3){delete b.evoBreath;c.infect(u,1);}
  if(b.kind==='husk'&&has(b,2)&&near(b,u))c.remove(b,'wither');
 }
}
export function structureDecoy(s,b,u,c){
 if(!active(s,b)||!crew(u)||teamEq(u,b)||!near(b,u)||b.kind!=='decoy'||!Object.keys(b.training?.hooks||{}).some(k=>k.startsWith('bespoke.'+defs.decoy_drey[0]+'.')))return false;
 // Half-plane includes the forward row plus a single lateral hex (axial coordinate orientation).
 const dr=u.position.r-b.position.r,dq=u.position.q-b.position.q;
 if(has(b,2)&&!(b.team==='S'?(dr<0||dr===0&&dq>0):(dr>0||dr===0&&dq<0)))return true;
 let n=c.amount(b,'damage',2)+(has(b,2)?1:0);if(has(b,1)){c.mark(u,b.team);}else{
 if(has(b,0)&&n>1){n--;c.hit(b,u,n,{trap:true});if(crew(u))c.root(u);}else c.hit(b,u,n,{trap:true});}
 c.remove(b,'trigger');return true;
}
export function structureRemoved(s,b,why,c){
 if(!b?.position)return;
 // Host calls once just before deletion; recursion into retirements cannot create more retirements.
 const enemy=why==='enemy',expired=why==='wither',pos=b.position,us=allies(s,b);
 if(enemy&&b.kind==='generator'&&has(b,2)){const v=sorted(buildings(s,b).filter(v=>v.id!==b.id&&active(s,v)&&near(b,v)&&v.kind!=='generator'))[0];if(v)v.evoPowerUntil=stamp(s,b)+1;}
 if(enemy&&b.kind==='cannon'&&has(b,4))field(s,b,pos,'shield',1);
 if(enemy&&b.kind==='root'&&has(b,5)&&validBank(s,b)){field(s,b,pos,'heal',b.evoBank.amount);delete b.evoBank;}
 if(b.kind==='husk'){
  if(expired&&has(b,1))field(s,b,pos,'heal',1);
  else if(enemy&&has(b,5)){const v=foes(s,b).find(v=>crew(v)&&near(b,v)&&v.spores<3);if(v)c.infect(v,1);}
 }
 if(enemy&&living(b)){for(const h of buildings(s,b).filter(v=>v.id!==b.id&&v.kind==='husk'&&active(s,v)&&near(v,b)&&has(v,4))){const dst=pickHurt(c,allies(s,h).filter(v=>near(h,v)));if(dst){c.remove(h,'sacrifice');c.heal(dst,1);}}}
 if(enemy&&b.kind==='tunnel'&&has(b,5)){const others=buildings(s,b).filter(x=>x.id!==b.id&&x.kind==='tunnel'&&active(s,x));if(others.length===1){const v=pickHurt(c,us.filter(u=>near(u,others[0])&&u.shield<3));if(v){c.remove(others[0],'retire');c.shield(v,1);}}}
 if(enemy&&b.kind==='decoy'&&has(b,5))field(s,b,pos,'guide',1);
}
