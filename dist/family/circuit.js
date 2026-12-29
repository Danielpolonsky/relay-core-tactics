// Circuit family rules: Mirrors, Engineers and Magnets.
// Copies and Architect's node are 1-health solid tiles in state.mantle.fields,
// so ordinary movement, saves and Attack already understand them.
const PIECES=['Copy','Node']
// Clockwise on screen from east. Also the tie order for adjacent hexes.
const RING=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(([q,r])=>({q,r}))
const dist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const weakest=xs=>[...xs].sort((a,b)=>a.health-b.health||byId(a,b))[0]

// ---- Connections. Pure state queries, shared with the native circuit. ----
export const pieces=(s,team)=>s.mantle?.fields.filter(f=>PIECES.includes(f.kind)&&f.team===team)||[]
export const copyOf=(s,team)=>pieces(s,team).find(f=>f.kind==='Copy')
const where=x=>x.tiles?.[0]||x.position
const touches=(s,a,b)=>dist(where(a),where(b))===1||
 s.mantle.fields.some(f=>f.kind==='Cable'&&f.ends.includes(a.id)&&f.ends.includes(b.id))
// Everything in xs reachable from the start by adjacency or a temporary cable.
function reach(s,start,xs){
 const out=[],queue=[start]
 for(const x of queue)for(const y of xs)if(y!==start&&!out.includes(y)&&touches(s,x,y)){out.push(y);queue.push(y)}
 return out
}
const cluster=(s,u)=>reach(s,u,pieces(s,u.team))
// HQ: OR this into plateLink / the native circuit edge test.
export const conducts=(s,a,b)=>a.team===b.team&&cluster(s,a).some(p=>touches(s,p,b))
// HQ: OR this into powered(), passing the native circuit nodes.
export const powers=(s,nodes)=>nodes.some(u=>cluster(s,u).some(p=>p.kind==='Node'))

// ---- Copies ----
function piece(r,owner,kind,p){
 const id=owner.team+':'+kind.toLowerCase()+'-'+(++r.s.mantle.sequence)
 // Gone when the rival's turn ends, just before the owner starts again.
 const own=owner.team===r.s.activeTeam
 return r.place(owner,kind,[p],own?1:0,{id,end:true,hp:1,solid:true,circuit:true})
}
export function print(r,source,p,dying=false){
 const there=r.at(p)
 if(!r.free(p)&&!(dying&&there===source&&!r.E.blocked(r.s,p)&&!r.E.blocks(r.s,p)))return null
 r.drop(copyOf(r.s,source.team))
 const f=piece(r,source,'Copy',p)
 f.source=source.id
 // Spark's last copy always lasts through the following turn.
 if(dying)f.expires=r.s.globalTurn+1
 return f
}
const fixed=u=>!!(u.stasis||u.m?.cement||u.m?.bound)
function tradeCopy(r,u,f){
 const from={...u.position},to={...f.tiles[0]}
 f.tiles=[from];u.position=to
 r.arrive(u,from)
}

// ---- Targeting ----
const crewOf=(r,u)=>r.E.isCrew(u)
const sees=(r,p,n=3,from=r.a)=>r.D(from,p)<=n&&r.E.los(r.s,where(from)||from,where(p)||p)
const friends=r=>r.allies(r.a).filter(u=>sees(r,u))
const rivals=(r,n=3)=>r.enemies(r.a).filter(u=>sees(r,u,n)&&r.allowed(r.a,u,false))
const empty=(r,u=r.a)=>RING.map(d=>r.E.add(u.position,d)).filter(r.free)
const structures=(r,team)=>r.E.structures(r.s,team)
function choose(r,xs,label){
 const x=r.pick(xs,label)
 r.need(x!=null,'No legal target')
 return x
}
function aim(r,xs,label='Target'){
 const t=choose(r,xs,label)
 if(t.characterId&&t.team!==r.a.team)r.direct(r.a,t,false)
 r.focus(t.tile?t.tile.tiles[0]:t)
 return t
}
// Crew, generals, buildings and destructible tiles such as copies.
function foes(r,ok){
 const {s,a,E}=r,team=E.other(a.team)
 const units=[...r.enemies(a),...E.alive(s,team).filter(u=>u.isGeneral&&r.D(a,u)<=2),...structures(r,team)]
 const tiles=s.mantle.fields.filter(f=>f.hp&&f.team===team).map(f=>({...f.tiles[0],tile:f}))
 return [...units.filter(u=>r.allowed(a,u,false)),...tiles].filter(ok)
}
function strike(r,t,n){
 if(!t.tile)return r.strike(t,n)
 const f=t.tile
 if(!r.s.mantle.fields.includes(f))return
 if(f.ice)return r.dispatch('ice',{kind:'strike',actor:r.a,position:f.tiles[0],amount:n})
 f.hp-=n
 if(f.hp<=0)r.drop(f)
}
function repair(r,b,n){
 const gain=Math.min(n,r.E.max(b)-b.health)
 if(gain<=0)return
 b.health+=gain
 r.E.event(r.s,'repairBuilding',{unitId:b.id,amount:gain})
}
const pairs=(xs,ok)=>xs.flatMap((x,i)=>xs.slice(i+1).filter(y=>ok(x,y)).map(y=>[x,y]))
// Ice may veto movement that bypasses its walking rules.
function mayShift(r,unit,to,kind){
 const d={unit,to,kind,allowed:true}
 r.dispatch('canShift',d)
 return d.allowed
}
const linked=(r,u)=>r.E.circuit(r.s,r.a).includes(u)

// ---- Signatures ----
const signatures={
 loom(r){
  const t=aim(r,friends(r).filter(u=>r.D(r.a,u)===1),'Copy')
  print(r,t,choose(r,empty(r),'Place'))
 },
 glint(r){
  const {a,s}=r,f=copyOf(s,a.team)
  const swap=f&&!fixed(a)&&mayShift(r,a,f.tiles[0],'swap')?[f.tiles[0]]:[]
  const p=r.focus(choose(r,[...swap,...(r.canWalk(a)?empty(r):[])],'Move'))
  if(p===swap[0])tradeCopy(r,a,f);else r.walk(a,[p])
 },
 relay(r){
  const group=r.E.circuit(r.s,r.a).filter(u=>u!==r.a&&crewOf(r,u))
  const both=choose(r,pairs(group,()=>true),'Shield')
  r.focus(both[0])
  for(const u of both)r.shield(u)
 },
 parallax(r){
  const {a,s}=r,f=copyOf(s,a.team)
  const from=[a.position,...(f?.source===a.id?[f.tiles[0]]:[])]
  const t=aim(r,foes(r,t=>from.some(p=>sees(r,t,2,p))))
  const origin=choose(r,from.filter(p=>sees(r,t,2,p)),'From')
  if(t.tile)strike(r,t,1)
  else r.hit(a,t,1,{...r.ctx,origin:{...origin},primary:true})
 },
 crossbar(r){
  const t=aim(r,friends(r).filter(u=>r.D(r.a,u)===1),'Shield'),f=copyOf(r.s,r.a.team)
  if(f)r.drop(f)
  r.shield(t,f?2:1)
 },
 spark(r){
  const p=choose(r,r.E.cells(r.s).filter(p=>r.free(p)&&sees(r,p,2)),'Place')
  print(r,r.a,r.focus(p))
 },
 patch(r){
  const t=aim(r,friends(r).filter(u=>u.health<r.E.max(u)||linked(r,u)&&u.shield<3),'Repair')
  const shield=linked(r,t)
  r.heal(t,2)
  if(shield)r.shield(t)
 },
 architect(r){
  piece(r,r.a,'Node',r.focus(choose(r,empty(r),'Build')))
 },
 volt(r){
  const t=aim(r,friends(r).filter(u=>u.shield<3),'Shield')
  r.shield(t,linked(r,t)?2:1)
 },
 coil(r){
  const near=r.enemies(r.a,1)
  r.shield(r.a,2)
  for(const u of near)if(r.D(r.a,u)===1)r.push(r.a,u)
 },
 bastion(r){
  const hurt=u=>u.health<r.E.max(u)&&sees(r,u)
  const t=aim(r,[...friends(r),...structures(r,r.a.team)].filter(hurt),'Repair')
  if(t.isBuilding)repair(r,t,2);else r.heal(t)
 },
 solder(r){
  const {s,a,E}=r
  const units=[...E.alive(s,a.team).filter(u=>E.definition(u).faction==='robots'),
   ...structures(r,a.team).filter(b=>E.definition(b).faction==='robots'&&E.active(s,b))]
  const nodes=[...units,...pieces(s,a.team)]
  const options=pairs(nodes,(x,y)=>dist(where(x),where(y))===2&&!reach(s,x,nodes).includes(y))
  // Pieces have no character ID, so show their hex in the order list.
  const both=choose(r,options.map(([x,y])=>[x,y].map(v=>v.tiles?v.tiles[0]:v)),'Connect')
  const ends=both.map(v=>v.id||pieces(s,a.team).find(f=>f.tiles[0]===v).id)
  r.focus(both[0])
  r.place(a,'Cable',[],1,{end:true,ends})
 },
 hook(r){
  const {a}=r
  const room=t=>{
   const d=r.line(t,a),trap=r.s.family?.bramblefolk?.[r.E.other(t.team)]?.trap
   let n=0,p=t.position
   while(d&&n<2&&r.free(r.E.add(p,d))){
    p=r.E.add(p,d);n++
    if(trap?.kind==='snare'&&r.E.eq(p,trap.at))break
   }
   return n
  }
  const t=aim(r,[...rivals(r),...friends(r)].filter(u=>room(u)&&!fixed(u)),'Pull')
  const n=room(t)>1?choose(r,[2,1],'Hexes'):1
  r.push(a,t,n,r.line(t,a),true)
 },
 gantry(r){
  const t=aim(r,friends(r).filter(u=>!fixed(u)&&!r.E.carries(r.s,u)),'Lift')
  r.land(t,choose(r,empty(r),'Land'))
 },
 ram(r){
  const {a,E}=r
  r.need(r.canWalk(a),'Ram cannot move')
  const ahead=t=>{const d=r.line(a,t);return r.D(a,t)===2&&d&&r.free(E.add(a.position,d))}
  const t=aim(r,foes(r,ahead),'Charge'),to=E.add(a.position,r.line(a,t))
  r.walk(a,[to])
  if(crewOf(r,a)&&E.eq(a.position,to)&&r.D(a,t)===1)strike(r,t,2)
 },
 rook(r){
  const {a,E}=r
  r.need(r.canWalk(a),'Rook cannot move')
  const steps=empty(r)
  const t=aim(r,foes(r,t=>steps.some(p=>r.D(p,t)===1)),'Strike')
  const to=choose(r,steps.filter(p=>r.D(p,t)===1),'Step')
  r.walk(a,[to])
  if(crewOf(r,a)&&E.eq(a.position,to)&&r.D(a,t)===1)strike(r,t,1)
 },
 gyre(r){
  const team=r.a.team,xs=[...friends(r),...rivals(r)].filter(u=>!fixed(u)&&!r.E.carries(r.s,u))
  const ok=(x,y)=>r.D(x,y)===1&&(x.team===team||y.team===team)&&
   mayShift(r,x,y.position,'swap')&&mayShift(r,y,x.position,'swap')
  const [x,y]=choose(r,pairs(xs,ok),'Swap')
  r.focus(x)
  if(y.team!==team)r.direct(r.a,y,false)
  r.E.swap(r.s,x,y)
 },
 ohm(r){
  const {a}=r,all=r.enemies(a),near=Math.min(...all.map(u=>r.D(a,u)))
  const t=aim(r,rivals(r).filter(u=>r.D(a,u)===near),'Push')
  r.push(a,t)
  r.shield(a)
 }
}
export function cast(r){
 r.need(Object.hasOwn(signatures,r.a?.characterId),'Unknown Circuit signature')
 signatures[r.a.characterId](r)
}

// ---- Passives ----
function once(r,u){
 const m=r.E.stat(u)
 if(m.circuitPassive===r.s.globalTurn)return false
 m.circuitPassive=r.s.globalTurn
 return true
}
// Forecasts use the trap flag for range. They trigger defeat effects but
// have no physical attacker for a survivor to pull or face.
const reacts=ctx=>!(ctx?.forced||ctx?.trap&&!ctx.forecast||ctx?.retaliation||ctx?.react===false)
// Native circuit() keys the visited set by ID. Probe the old position
// without moving the live unit or temporarily changing board occupancy.
const poweredAt=(r,u,position)=>r.E.powered(r.s,{...u,position})
const deployed={
 parallax(r,u){
  const p=r.E.add(u.position,{q:0,r:u.team==='S'?1:-1})
  if(r.free(p)&&once(r,u))print(r,u,p)
 },
 coil(r,u){
  const powered=r.E.powered(r.s,u),t=weakest(r.allies(u,1))
  if(!t&&!powered||!once(r,u))return
  if(t)r.shield(t)
  if(powered)r.shield(u)
 },
 gantry(r,u){
  for(const t of r.allies(u,1).sort(byId)){
   const to=r.E.add(u.position,r.line(t,u))
   if(fixed(t)||r.E.carries(r.s,t)||!r.free(to))continue
   if(once(r,u))r.land(t,to)
   return
  }
 },
 gyre(r,u){
  const {E,s}=r,ring=RING.map(d=>E.add(u.position,d))
  let moves=ring.map((from,i)=>({unit:r.at(from),from,to:ring[(i+1)%6]}))
   .filter(({unit,to})=>crewOf(r,unit)&&!fixed(unit)&&!E.carries(s,unit)&&mayShift(r,unit,to,'rotate'))
  // Drop blocked chains until every remaining destination is vacant or vacating.
  for(let n=-1;n!==moves.length;){
   n=moves.length
   moves=moves.filter(({to})=>r.free(to)||moves.some(m=>E.eq(m.from,to)))
  }
  if(!moves.length||!once(r,u))return
  for(const {unit,to} of moves)unit.position={...to}
  for(const {unit,from} of moves)if(unit.position)r.arrive(unit,from)
 }
}
const moved={
 glint(r,u){
  const f=copyOf(r.s,u.team)
  if(f?.source===u.id&&r.D(u,f.tiles[0])===1&&!fixed(u)&&mayShift(r,u,f.tiles[0],'swap')&&once(r,u))tradeCopy(r,u,f)
 },
 relay(r,u,from){if(r.free(from)&&once(r,u))print(r,u,from)},
 solder(r,u,from){
  if(!r.E.powered(r.s,u)||poweredAt(r,u,from))return
  const missing=b=>r.E.max(b)-b.health
  const b=r.E.circuit(r.s,u).filter(b=>b.isBuilding&&missing(b)>0).sort((x,y)=>missing(y)-missing(x)||byId(x,y))[0]
  if(b&&once(r,u))repair(r,b,1)
 }
}
const survived={
 crossbar(r,u,source){
  if(copyOf(r.s,u.team))return
  const p=empty(r,u).sort((x,y)=>r.D(x,source)-r.D(y,source))[0]
  if(p&&once(r,u))print(r,u,p)
 },
 ohm(r,u,source){
  const d=r.line(source,u)
  if(!crewOf(r,source)||r.D(u,source)!==2||!d||!r.free(r.E.add(source.position,d)))return
  if(once(r,u))r.push(u,source,1,d,true)
 }
}
const attacked={
 hook(r,u,t){
  const d=crewOf(r,t)&&r.line(t,u)
  if(d&&r.free(r.E.add(t.position,d)))r.push(u,t,1,d,true)
 },
 ram(r,u,t){
  const d=crewOf(r,t)&&r.line(u,t)
  // Even a blocked push must report its collision to Permafrost.
  if(d)r.push(u,t,1,d)
 },
 rook(r,u,t,p){
  if(r.c.circuit?.id?.startsWith('rook.'))return
  // canWalk is false under Root, so a rooted Rook attacks and stays put.
  if(t.position||t.health!==0||t.isBuilding||t.isGeneral||r.D(u,p)!==1||!r.free(p)||!r.canWalk(u))return
  r.walk(u,[p])
 }
}
export function onEvent(r,event,d){
 if(!r.s.mantle)return
 switch(event){
 case 'deploy':if(crewOf(r,d.unit))deployed[d.unit.characterId]?.(r,d.unit);break
 case 'endTurn':
  for(const f of r.s.mantle.fields)if((PIECES.includes(f.kind)||f.kind==='Cable')&&f.expires<=r.turn())r.drop(f)
  break
 case 'startTurn':
  for(const u of r.crew(d.team))if(u.characterId==='bastion'&&r.E.powered(r.s,u)&&once(r,u))r.shield(u)
  break
 case 'afterMove':
  // Only the paid basic Move. Dash, signatures and forced movement do not count.
  if(r.a===d.unit&&r.c.type==='basic'&&r.c.action==='step'&&crewOf(r,d.unit)&&d.from)
   moved[d.unit.characterId]?.(r,d.unit,d.from)
  break
 case 'afterHit':
  if(crewOf(r,d.target)&&d.source?.position&&d.source.team!==d.target.team&&reacts(d.ctx)&&!d.ctx?.forecast&&(d.wound||d.absorbed))
   survived[d.target.characterId]?.(r,d.target,d.source)
  break
 case 'afterAttack':
  if(crewOf(r,d.actor)&&d.target&&d.actor.team!==d.target.team&&reacts(d.ctx)&&
    Object.hasOwn(attacked,d.actor.characterId)&&once(r,d.actor))
   attacked[d.actor.characterId](r,d.actor,d.target,d.position)
  break
 case 'ko':if(d.target.characterId==='spark'&&reacts(d.ctx))print(r,d.target,d.position,true);break
 }
}
