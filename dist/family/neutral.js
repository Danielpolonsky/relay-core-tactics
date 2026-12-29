// The 18 shared neutral crew. Installed by HQ as dist/family/neutral.js.
// Persistent keys live on unit.m, which resets on deployment:
//   nUsed   turn this unit's passive last fired (once per player turn)
//   nBoost  turn in which the next Move gains one hex (Dart, Skiff, Nib)
//   nLance  turn in which Lancet earned its charge
const dist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const weakest=xs=>[...xs].sort((a,b)=>a.health-b.health||byId(a,b))[0]
const memory=u=>u.m??={}
const moved=(r,u)=>u.basicMoveTurn===r.turn()||u.extraMoveReadiedTurn===r.turn()
function once(r,u){
 if(u.m?.nUsed===r.turn())return false
 memory(u).nUsed=r.turn()
 return true
}
const boost=(r,u)=>{memory(u).nBoost=r.turn()}
const missing=(r,u)=>r.E.max(u)-u.health
const wounded=(r,u)=>missing(r,u)>0

// Circuit stores copies and nodes as solid fields, not as crew.
const pieces=(s,team)=>(s.mantle?.fields||[]).filter(f=>f.team===team&&f.hp>0&&['Copy','Node'].includes(f.kind))

// Range

export function travel(s,u,base){
 if(!u?.position||u.isGeneral||u.isBuilding)return base
 const beside=v=>v.position&&!v.stasis&&v.health>0&&dist(u.position,v.position)===1
 const all=()=>[...Object.values(s.units),...Object.values(s.buildings||{})]
 // Sources share a single extra hex, as in the trial.
 const extra=u.m?.nBoost===s.globalTurn||
  u.characterId==='wisp'&&!all().some(v=>v.team!==u.team&&beside(v))&&
   !pieces(s,u.team==='S'?'N':'S').some(f=>dist(u.position,f.tiles[0])===1)||
  u.characterId==='outrider'&&all().some(v=>v.team===u.team&&v.isGeneral&&beside(v))
 return base+Number(extra)
}

// Passives

// Only a paid Move consumes a boost. Native afterWalk supplies the actual
// path, including an early stop on a trap. A tunnel trip has no walking steps.
function finishMove(r,u,from,steps){
 if(!r.E.isCrew(u))return
 const m=memory(u)
 delete m.nBoost
 switch(u.characterId){
 case 'lancet':
  if(steps===2&&r.D(from,u)===2&&r.line(from,u))m.nLance=r.turn()
  else delete m.nLance
  break
 case 'zip':if(once(r,u)&&steps>=2&&!r.E.familyTraining.runner(r,u,from,steps))r.shield(u);break
 case 'skiff':{
  if(!once(r,u))break
  const t=r.allies(u,1).filter(v=>!moved(r,v)).sort(byId)[0]
  if(t)boost(r,t)
  break
 }
 }
}
function afterMove(r,{unit,from,path,tunnel}){
 if(unit!==r.a)return
 if(tunnel)finishMove(r,unit,from,0)
 else if(r.c.type==='basic'&&r.c.action==='step')finishMove(r,unit,from,path.length)
}
function enter(r,{unit,from}){
 // Native infrastructure travel lands directly without an afterMove event.
 if(r.c.type==='travel'&&unit===r.a&&unit.basicMoveTurn===r.turn())finishMove(r,unit,from,0)
}
const flanked=(r,a,t)=>r.E.alive(r.s,a.team).some(v=>v!==a&&!v.stasis&&v.health>0&&r.D(v,t)===1)||
 pieces(r.s,a.team).some(f=>f.kind==='Copy'&&r.D(f.tiles[0],t)===1)
function beforeHit(r,d){
 const {source:a,target:t,ctx}=d
 if(!ctx?.basic||!d.primary||!r.E.isCrew(a)||a.team===t.team)return
 let bonus
 switch(a.characterId){
 case 'scrapper':bonus=flanked(r,a,t);break
 case 'maw':bonus=r.E.isCrew(t)&&t.health<=2;break
 case 'lancet':bonus=a.m?.nLance===r.turn();break
 case 'longcoil':bonus=r.E.isCrew(t)&&r.D(a,t)===2&&!moved(r,a);break
 default:return
 }
 if(once(r,a)&&bonus)d.amount+=a.characterId==='scrapper'?r.E.familyTraining.flank(r,d):1
}
// Forced strikes, traps and splash damage do not trigger reactions.
const reacts=ctx=>!(ctx?.forced||ctx?.trap||ctx?.retaliation||ctx?.react===false)
function afterHit(r,{source:a,target:t,wound,ctx}){
 if(t.characterId==='carapace'&&r.E.isCrew(t)&&wound>0&&t.health===1&&
    a&&a.team!==t.team&&reacts(ctx)&&once(r,t))r.heal(t)
}
function ko(r,{target:t,position,ctx}){
 // Forecasts use the engine's trap flag for range but still resolve defeat.
 if(t.characterId==='thorn'&&(reacts(ctx)||ctx?.forecast)&&once(r,t))
  for(const v of r.adj(position,t.team).sort(byId))r.heal(v)
}
// Attack resolution follows the defender's reactions, including KO removal.
// Keep the original attack direction if a reaction displaced Drift.
function recoil(r,a,origin,position){
 if(!once(r,a)||!r.canWalk(a))return
 const d=r.line(position,origin)
 if(!d)return
 const to=r.E.add(a.position,d)
 if(r.free(to))r.walk(a,[to])
}
function afterAttack(r,{actor:a,target:t,position,ctx}){
 if(!r.E.isCrew(a)||!t||a.team===t.team||!reacts(ctx))return
 if(a.characterId==='drift')recoil(r,a,ctx?.origin||a.position,position)
 if(a.characterId==='flint'&&once(r,a)&&!t.position&&t.health<=0&&!t.isBuilding&&!t.isGeneral){
  const v=weakest(r.adj(position,t.team))
  if(v)r.hit(a,v,1,{react:false})
 }
}
// Copy and Node are attacked via the field path, which skips afterAttack.
// Remember the target before it disappears. Striking terrain is separate.
function beforeAction(r,{actor:a}){
 const {c}=r
 if(c.type==='basic'&&c.action==='jab'&&c.hex&&a.characterId==='drift'&&
    pieces(r.s,r.E.other(a.team)).some(f=>r.E.eq(f.tiles[0],c.hex)))r.neutralPiece=c.hex
}
function afterAction(r,{actor:a}){
 if(r.neutralPiece&&r.E.isCrew(a))recoil(r,a,a.position,r.neutralPiece)
}
function deploy(r,{unit:u}){
 if(!r.E.isCrew(u)||!['sentinel','dart'].includes(u.characterId))return
 const t=weakest(r.allies(u,1))
 if(!t)return
 if(u.characterId==='sentinel')r.shield(t)
 else boost(r,t)
}
function startTurn(r,{team}){
 for(const u of r.crew(team).filter(u=>u.characterId==='snowcap')){
  const t=r.allies(u,1).filter(v=>wounded(r,v)).sort((a,b)=>missing(r,b)-missing(r,a)||byId(a,b))[0]
  if(t)r.heal(t)
 }
}
const passives={enter,afterMove,beforeHit,afterHit,ko,afterAttack,beforeAction,afterAction,deploy,startTurn}
export function onEvent(r,event,d){
 if(Object.hasOwn(passives,event))passives[event](r,d)
}

// Signatures

export function cast(r){
 const {a,s,E,D,need}=r
 const sees=t=>E.los(s,a.position,t.position)
 const enemy=E.other(a.team)
 const foe=(range,fn=()=>true)=>{
  const tiles=pieces(s,enemy).map(field=>({...field.tiles[0],position:field.tiles[0],field,team:enemy}))
  return r.target([...E.alive(s,enemy),...E.structures(s,enemy),...tiles],
   t=>D(a,t)<=(t.isGeneral?Math.min(range,2):range)&&sees(t)&&fn(t))
 }
 const strike=(t,n)=>{
  if(!t.field)return r.strike(t,n)
  t.field.hp-=n
  if(t.field.hp<=0)r.drop(t.field)
 }
 const mayShift=(unit,to,kind)=>r.dispatch('canShift',{unit,to,kind,allowed:true}).allowed
 const ally=(range,fn=()=>true)=>r.target(r.allies(a),t=>D(a,t)<=range&&sees(t)&&fn(t),'Ally')
 const mobile=()=>need(r.canWalk(a),'This crew member cannot move')
 const travelTo=(paths,label='Move')=>{
  const path=r.pick(paths,label)
  need(path,'No open route')
  r.focus(path.at(-1));r.walk(a,path)
 }
 switch(a.characterId){
 case 'fresnel':strike(foe(2,t=>D(a,t)===2),2);break
 case 'flint':strike(foe(2),1);break
 case 'scrapper':{
  const t=foe(1)
  strike(t,1+Number(flanked(r,a,t)))
  break
 }
 case 'maw':strike(foe(3,t=>E.isCrew(t)&&wounded(r,t)),2);break
 case 'lancet':{
  mobile()
  const lane=t=>{
   const d=D(a,t)===3&&r.line(a,t)
   return d&&[E.add(a.position,d),E.add(E.add(a.position,d),d)]
  }
  // The general keeps its two-hex protection from the starting position.
  const t=foe(3,t=>!t.isGeneral&&lane(t)&&lane(t).every(r.free)),path=lane(t)
  r.walk(a,path)
  if(E.isCrew(a)&&E.eq(a.position,path[1])&&t.position)strike(t,1)
  break
 }
 case 'longcoil':{
  // Allies do not shield enemies. The nearest enemy in each direction does.
  const first=t=>{
   const d=r.line(a,t)
   if(!d)return false
   let p=a.position
   for(let n=1;n<D(a,t);n++){
    p=E.add(p,d)
    if(r.at(p)?.team===enemy||pieces(s,enemy).some(f=>E.eq(f.tiles[0],p)))return false
   }
   return true
  }
  strike(foe(3,first),2)
  break
 }
 case 'willow':r.heal(ally(1,t=>wounded(r,t)),2);break
 case 'tusk':{
  need(a.health>1,'Tusk must survive')
  const t=ally(3,t=>wounded(r,t))
  r.spendHealth(a);r.heal(t,2)
  break
 }
 case 'carapace':need(a.shield<3,'Shield is full');r.shield(a,2);break
 case 'snowcap':{
  const near=r.allies(a,1)
  need(near.some(t=>wounded(r,t)),'No wounded crew nearby')
  for(const t of near)r.heal(t)
  break
 }
 case 'thorn':{
  need(a.health+a.shield>1,'Thorn must survive')
  const near=r.allies(a,1).sort(byId),pairs=[]
  near.forEach((x,i)=>{for(const y of near.slice(i+1))if(x.shield<3||y.shield<3)pairs.push([x,y])})
  const pair=r.pick(pairs,'Shield')
  need(pair,'Needs two neighboring crew allies')
  r.focus(pair[0])
  r.hit(a,a,1,{react:false})
  for(const t of pair)r.shield(t)
  break
 }
 case 'sentinel':{
  // Root permits swaps, as with the shared Swap order.
  const t=ally(3,v=>mayShift(a,v.position,'swap')&&mayShift(v,a.position,'swap')),from={...a.position}
  E.swap(s,a,t)
  need(!E.eq(a.position,from),'Swap is blocked')
  r.shield(t)
  break
 }
 case 'zip':{
  mobile()
  const paths=E.paths(s,a,2)
  // Keep every shortest route, since the middle hex can hold a trap.
  travelTo(paths.filter(p=>p.length===D(a,p.at(-1))||!paths.some(q=>q.length<p.length&&E.eq(q.at(-1),p.at(-1)))))
  break
 }
 case 'dart':boost(r,ally(3,t=>!moved(r,t)&&t.m?.nBoost!==r.turn()));break
 case 'wisp':{
  mobile()
  const behind=t=>E.add(t.position,r.line(a,t))
  const t=ally(1,t=>r.free(behind(t)))
  r.walk(a,[{...t.position},behind(t)],true)
  break
 }
 case 'drift':case 'skiff':{
  mobile()
  const from={...a.position},t=ally(1,v=>mayShift(v,from,'pull'))
  const to=r.pick(r.beside(a),'Step')
  need(to,'No open hex')
  r.walk(a,[to])
  // The ally is carried, so its own Root does not stop it.
  need(E.isCrew(t)&&r.free(from),'The starting hex is blocked')
  r.land(t,from)
  break
 }
 case 'outrider':{
  mobile()
  const g=E.alive(s,a.team).find(u=>u.isGeneral)
  need(g,'No general to return to')
  travelTo(E.paths(s,a,3).filter(p=>p.every((x,i)=>D(x,g)<D(i?p[i-1]:a,g))),'Retreat')
  break
 }
 default:need(false,'Unknown neutral crew')
 }
}
