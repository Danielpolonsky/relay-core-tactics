// Rimebound crew: Winterborn (Chill), Ridgewrights (terrain), Forecasters (marks).
// Marks live in s.family.rimebound.marks[team] = {kind,at,n,owner} and belong to
// the team, so they outlive the crew member who placed them. Ice owns all terrain.
const isCrew=(r,u)=>r.E.isCrew(u)
const spent=(r,u)=>u.m?.rimeUsed===r.turn()
const spend=(r,u)=>{(u.m??={}).rimeUsed=r.turn()}
const once=(r,u)=>!spent(r,u)&&(spend(r,u),true)
const foes=(r,team)=>[...r.E.alive(r.s,r.E.other(team)),...r.E.structures(r.s,r.E.other(team))]
const cold=(r,u)=>isCrew(r,u)?r.E.frozen(r.s,u)?2:Number(u.chill>0):0
const chillable=(r,u)=>isCrew(r,u)&&!r.E.frozen(r.s,u)&&!r.E.warmed(r.s,u)
// Family cards carry no requiresLOS flag, so check sight here. Orders reach
// three hexes, and generals keep the engine's limit of two.
const sees=(r,u,n=3)=>r.D(r.a,u)<=(u.isGeneral?Math.min(2,n):n)&&r.E.los(r.s,r.a.position,u.position||u)
const targets=(r,xs,n)=>xs.filter(u=>sees(r,u,n)&&r.allowed(r.a,u,false))
const choose=(r,xs,label)=>{
 const v=r.pick(xs,label);r.need(v,'Choose a legal target');return v
}
const aim=(r,xs,label='Target')=>{
 const u=choose(r,xs,label);r.direct(r.a,u,false);return r.focus(u)
}
const ice=(r,d)=>r.dispatch('ice',d)
const tile=(r,position)=>ice(r,{kind:'tile',position:{q:position.q,r:position.r}})
const place=(r,order,label)=>{
 const v=choose(r,ice(r,{kind:'targets',order,actor:r.a}).targets,label)
 r.focus(Array.isArray(v)?v[0]:v)
 ice(r,{kind:order,actor:r.a,...(Array.isArray(v)?{tiles:v}:{position:v})})
}

export const marks=s=>s.family?.rimebound?.marks||{}
function markable(r,p){
 if(r.E.blocked(r.s,p)||r.E.blocks(r.s,p))return false
 const t=tile(r,p)
 return !t.wall&&!t.ice
}
const markTiles=r=>r.E.cells(r.s).filter(p=>sees(r,p)&&markable(r,p))
function setMark(r,team,mark){
 if(mark&&!markable(r,mark.at))return
 const box=((r.s.family??={}).rimebound??={marks:{}}).marks
 if(mark)box[team]={kind:mark.kind,at:{q:mark.at.q,r:mark.at.r},n:mark.n,owner:mark.owner}
 else delete box[team]
 r.E.event(r.s,'rimeMark',{team,mark:mark?structuredClone(box[team]):null})
}
const newMark=(r,a,kind,at,n)=>setMark(r,a.team,{kind,at,n,owner:a.id})
function forecast(r,team){
 const f=marks(r.s)[team]
 if(!f)return
 const {E,s}=r,source=s.units[f.owner]
 delete s.family.rimebound.marks[team]
 E.event(s,'rimeResolve',{team,kind:f.kind,position:{...f.at},amount:f.n})
 if(f.kind==='strike'||f.kind==='area'){
  const reach=f.kind==='area'?1:0
  // The trap flag lifts the general range limit. The owl may be far away or gone.
  for(const u of foes(r,team).filter(u=>r.D(u,f.at)<=reach))
   r.hit(source,u,f.n,{trap:true,forecast:true,origin:{...f.at}})
 }else for(const u of r.crew(team).filter(u=>E.eq(u.position,f.at))){
  if(f.kind==='shield')r.shield(u,f.n);else r.heal(u,f.n)
 }
}

function deployed(r,u){
 // Starting crew are set up before the first command and do not deploy.
 if(!r.c.type||!isCrew(r,u))return
 if(u.characterId==='hail'&&once(r,u))for(const t of r.adj(u,r.E.other(u.team)))r.chill(t,1,u)
 if(u.characterId==='whiteout'&&once(r,u))
  newMark(r,u,'strike',{q:u.position.q,r:u.position.r+(u.team==='S'?-1:1)},1)
 if(u.characterId==='aurora'&&once(r,u)){
  // Prefer the weakest neighbor. Otherwise use the first open neighboring hex.
  const ally=r.adj(u,u.team).sort((a,b)=>a.health-b.health||(a.id<b.id?-1:1)).find(v=>markable(r,v.position))
  // The trial checks east first and then clockwise. Native directions run in reverse.
  const ring=r.near(u)
  const at=ally?.position||[ring[0],...ring.slice(1).reverse()].find(p=>markable(r,p))
  if(at)newMark(r,u,'shield',at,2)
 }
}
function attacking(r,d){
 const {source:a,target:t}=d
 if(!d.primary||!d.ctx?.basic||!isCrew(r,a)||a.team===t.team)return
 if(!['icicle','hoarfang','auger'].includes(a.characterId)||!once(r,a))return
 if(a.characterId==='icicle'&&cold(r,t))d.amount+=r.E.familyTraining.coldHit(r,d)
 if(a.characterId==='hoarfang'&&cold(r,t)===2){r.thaw(t);d.amount+=2}
 if(a.characterId==='auger'){
  const v=r.line(a,t)
  if(v&&tile(r,r.E.add(t.position,v)).wall)d.amount++
 }
}
function struck(r,{source:a,target:t,wound,absorbed,ctx,primary}){
 // Native hit() still has to thaw an already Frozen survivor. Applying the
 // third Chill here would immediately undo the new Freeze.
 if(primary&&ctx?.basic&&a?.characterId==='sleet')r.rimeWound=wound
 if(t.characterId==='glaze'&&isCrew(r,t)&&isCrew(r,a)&&a.team!==t.team&&wound+absorbed>0&&
  !ctx?.trap&&!ctx?.forced&&!ctx?.retaliation&&ctx?.react!==false&&r.D(a,t)===1&&once(r,t))r.chill(a,1,t)
}
function attacked(r,{actor:a,target:t,position}){
 if(!isCrew(r,a)||a.team===t.team)return
 if(a.characterId==='sleet'&&once(r,a)&&r.rimeWound>0&&isCrew(r,t)&&!r.E.familyTraining.frost(r,a,t))r.chill(t,1,a)
 if(a.characterId==='toll'&&once(r,a)&&t.health>0&&t.position)newMark(r,a,'strike',position,1)
}
function moved(r,u,from){
 // Only a unit's own Move counts, not orders, pushes or thaw returns.
 if(r.c.type!=='basic'||r.c.action!=='step'||r.a!==u||!isCrew(r,u)||!from)return
 if(u.characterId==='tallow'&&once(r,u)&&tile(r,from).ice&&!tile(r,u.position).ice)r.heal(u)
 if(u.characterId==='brume'&&once(r,u)){
  const f=marks(r.s)[u.team]
  if(f&&r.D(u,f.at)===1)setMark(r,u.team,{...f,at:from})
 }
}
export function onEvent(r,event,d){
 switch(event){
 case 'deploy':
  // Classic respawns arrive inside endTurn, before the new owner's startTurn.
  // Resolve the previous forecast before a respawn can place the next one.
  if(r.c.type==='end'&&['aurora','whiteout'].includes(d.unit.characterId))
   (r.rimeRespawns??=[]).push(d.unit)
  else deployed(r,d.unit)
  break
 case 'beforeHit':attacking(r,d);break
 case 'afterAttack':attacked(r,d);break
 case 'afterHit':struck(r,d);break
 case 'afterMove':moved(r,d.unit,d.from);break
 case 'collision':{
  const u=d.target
  if(u.characterId==='permafrost'&&isCrew(r,u)&&d.actor.team!==u.team&&!spent(r,u)&&tile(r,d.position).wall){
   spend(r,u);r.shield(u)
  }
  break
 }
 case 'startTurn':
  forecast(r,d.team)
  for(const u of r.rimeRespawns||[])deployed(r,u)
  for(const u of r.crew(d.team))
   if(u.characterId==='rimeguard'&&once(r,u)&&r.near(u).some(p=>tile(r,p).wall))r.shield(u)
  break
 case 'endTurn':
  for(const u of r.crew(d.team))
   if(u.characterId==='hush'&&u.m?.jab!==r.turn()&&u.basicJabTurn!==r.turn()&&!marks(r.s)[d.team]&&once(r,u))newMark(r,u,'shield',u.position,1)
  break
 case 'iceProtect':
  if(Object.values(marks(r.s)).some(f=>r.E.eq(f.at,d.position)))d.cancel=true
 }
}

const signatures={
 flurry(r,a){
  r.need(r.canWalk(a),'Flurry cannot leap')
  const p=r.focus(choose(r,r.E.cells(r.s).filter(p=>r.D(p,a)<=2&&r.free(p)),'Leap'))
  r.land(a,p)
  if(isCrew(r,a))for(const t of r.adj(a,r.E.other(a.team)))r.chill(t,1,a)
 },
 icicle(r,a){
  const t=aim(r,targets(r,foes(r,a.team))),n=cold(r,t)
  if(n)r.thaw(t)
  r.strike(t,2+n)
 },
 sleet(r,a){r.chill(aim(r,targets(r,r.enemies(a)).filter(t=>chillable(r,t))),2,a)},
 hail(r,a){
  const xs=targets(r,r.enemies(a),2)
  r.need(xs.length,'No visible enemy crew')
  for(const t of xs){r.hit(a,t,1,r.ctx);r.chill(t,1,a)}
 },
 hoarfang(r,a){
  r.need(r.canWalk(a),'Hoarfang cannot leap')
  const chilled=targets(r,r.enemies(a)).filter(t=>cold(r,t))
  // Generals must already be within two hexes when the order is given.
  const prey=foes(r,a.team).filter(t=>r.allowed(a,t,false)&&(!t.isGeneral||r.D(a,t)<=2))
  const p=r.focus(choose(r,r.E.cells(r.s).filter(p=>r.free(p)&&(r.D(p,a)===1||chilled.some(t=>r.D(t,p)===1))&&
   prey.some(t=>r.D(t,p)===1)),'Leap'))
  const t=choose(r,prey.filter(t=>r.D(t,p)===1),'Hit')
  r.direct(a,t,false)
  r.land(a,p)
  if(isCrew(r,a))r.strike(t,1)
 },
 glaze(r,a){
  const t=aim(r,targets(r,r.allies(a)).filter(t=>t.shield<3||t.chill>0),'Ally')
  r.shield(t,2)
  if(t.chill>0)t.chill--
 },
 cairn(r){place(r,'raise','Ridge')},
 breakwater(r){place(r,'breach','Obstacle')},
 tallow(r){place(r,'shelf','Ice shelf')},
 rimeguard(r,a){
  r.shield(a,2)
  for(const t of r.adj(a,r.E.other(a.team)))r.chill(t,1,a)
 },
 permafrost(r,a){
  const behind=t=>r.E.add(t.position,r.line(a,t))
  const t=aim(r,targets(r,r.enemies(a),1).filter(t=>r.E.free(r.s,behind(t))||tile(r,behind(t)).wall))
  if(tile(r,behind(t)).wall)r.strike(t,1)
  // A blocked push still reports the collision, which braces a rival Permafrost.
  if(isCrew(r,t))r.push(a,t)
 },
 auger(r,a){
  const ridges=ice(r,{kind:'targets',order:'shatter',actor:a}).targets
  if(!ridges.length){r.strike(aim(r,targets(r,foes(r,a.team),1)),1);return}
  const p=r.focus(choose(r,ridges,'Ridge'))
  ice(r,{kind:'shatter',actor:a,position:p})
  for(const t of r.adj(p,r.E.other(a.team)))r.hit(a,t,1,r.ctx)
 },
 sextant(r,a){newMark(r,a,'strike',r.focus(choose(r,markTiles(r),'Mark')),2)},
 aurora(r,a){newMark(r,a,'heal',r.focus(choose(r,markTiles(r).filter(p=>r.free(p)),'Mark')),2)},
 whiteout(r,a){newMark(r,a,'area',r.focus(choose(r,markTiles(r),'Mark')),1)},
 toll(r,a){
  const f=marks(r.s)[a.team]
  if(!f)return newMark(r,a,'strike',r.focus(choose(r,markTiles(r),'Mark')),1)
  const steps=r.near(f.at).filter(p=>markable(r,p))
  setMark(r,a.team,{...f,at:r.focus(choose(r,steps,'Move mark'))})
 },
 hush(r,a){
  const rival=r.E.other(a.team),f=marks(r.s)[rival]
  const v=choose(r,[...(f?['Cancel forecast']:[]),...targets(r,r.allies(a)).filter(t=>t.shield<3)],'Hush')
  if(v==='Cancel forecast'){r.focus(f.at);setMark(r,rival,null)}
  else{r.direct(a,v,false);r.focus(v);r.shield(v)}
 },
 brume(r,a){
  const at=marks(r.s)[a.team]?.at
  const routes=t=>!r.canWalk(t)?[]:r.E.paths(r.s,t,at?2:1).filter(path=>
   !at||path.every((p,i)=>r.D(p,at)<r.D(i?path[i-1]:t,at)))
  const t=aim(r,targets(r,r.allies(a)).filter(t=>routes(t).length),'Ally')
  r.walk(t,choose(r,routes(t),'Move'))
 }
}
export function cast(r){
 r.need(Object.hasOwn(signatures,r.a.characterId),'Unknown Rimebound signature')
 signatures[r.a.characterId](r,r.a)
}
