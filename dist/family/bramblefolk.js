// Bramblefolk family rules: Trappers, Burrowers and Quartermasters.
// state.family.bramblefolk[team] = {acorns, trap, tunnel, tripTurn}, plain JSON.
//   trap   {kind:'snare'|'bait'|'pack', at:{q,r}, owner} or null. One per side.
//   tunnel [{q,r},{q,r}] or null. A passage does not block its two hexes.
const MAX_ACORNS=3,RANGE=3
const SPEND='Spend Acorn'
// Clockwise on screen from east. Also the tie order for adjacent hexes.
const RING=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]].map(([q,r])=>({q,r}))
const add=(a,b)=>({q:a.q+b.q,r:a.r+b.r})
const eq=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r
const dist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const weakest=xs=>[...xs].sort((a,b)=>a.health-b.health||byId(a,b))[0]
const back=u=>({q:0,r:u.team==='S'?1:-1})

// ---- State. The read-only view never writes, so previews and the HUD can use it. ----
const EMPTY=Object.freeze({acorns:0,trap:null,tunnel:null,tripTurn:0})
export const view=(s,team)=>s.family?.bramblefolk?.[team]||EMPTY
function store(s,team){
 const all=(s.family??={}).bramblefolk??={}
 return all[team]??={...EMPTY}
}
const gain=(r,team,n=1)=>{const b=store(r.s,team);b.acorns=Math.min(MAX_ACORNS,b.acorns+n)}
const pay=(r,team,n)=>{const b=store(r.s,team);r.need(b.acorns>=n,'Not enough Acorns');b.acorns-=n}
const setTrap=(r,u,kind,p)=>{store(r.s,u.team).trap={kind,at:{...p},owner:u.id}}
const setTunnel=(r,u,a,b)=>{store(r.s,u.team).tunnel=[{...a},{...b}]}
const ring=(r,p)=>RING.map(d=>add(p,d)).filter(r.free)
const nearest=(r,p,goal)=>ring(r,p).sort((a,b)=>dist(a,goal)-dist(b,goal))[0]

// A trap is spent by the first crew it affects, including pushes, swaps and landings.
function spring(r,u){
 for(const team of ['S','N']){
  if(!r.E.isCrew(u))return
  const trap=view(r.s,team).trap
  if(!trap||!eq(trap.at,u.position)||(trap.kind==='pack')!==(team===u.team))continue
  store(r.s,team).trap=null
  if(trap.kind==='pack')r.shield(u,2)
  if(trap.kind==='snare')r.stopped.add(u.id)
  if(trap.kind==='bait')r.hit(r.get(trap.owner),u,1,{trap:true})
 }
}

// ---- Extra basic actions ----
const moved=(r,u)=>[u.basicMoveTurn,u.extraMoveReadiedTurn].includes(r.s.globalTurn)
const attacked=(r,u)=>[u.basicJabTurn,u.extraJabReadiedTurn,u.m?.jab].includes(r.s.globalTurn)
const holdsAttack=(r,u)=>u.m?.brambleAttack?.turn===r.s.globalTurn
function grantAttack(r,u){
 const ready=u.basicJabTurn===r.s.globalTurn
 r.E.stat(u).brambleAttack={turn:r.s.globalTurn,ready}
 if(ready)u.basicJabTurn=null
}
// HQ: add to basic Attack range.
export const extraRange=(s,u)=>Number(u.m?.brambleRange===s.globalTurn)

// ---- Targeting ----
const sees=(r,p,n=RANGE,from=r.a.position)=>dist(from,p)<=n&&r.E.los(r.s,from,p)
const friends=(r,n=RANGE)=>r.allies(r.a).filter(u=>sees(r,u.position,n))
const rivals=(r,n=RANGE)=>r.enemies(r.a).filter(u=>sees(r,u.position,n)&&r.allowed(r.a,u,false))
const spots=r=>r.E.cells(r.s).filter(p=>r.free(p)&&sees(r,p))
// Enemy crew, buildings and a general within two hexes of the actor.
function foes(r,ok=t=>sees(r,t.position)){
 const {s,a,E}=r,team=E.other(a.team)
 return [...r.enemies(a),...E.alive(s,team).filter(u=>u.isGeneral&&r.D(a,u)<=2),...E.structures(s,team)]
  .filter(t=>ok(t)&&r.allowed(a,t,false))
}
function choose(r,xs,label){
 const x=r.pick(xs,label)
 r.need(x!=null,'No legal target')
 return x
}
function aim(r,xs,label='Target'){
 const t=choose(r,xs,label)
 if(t.team!==r.a.team)r.direct(r.a,t,false)
 return r.focus(t)
}
const spot=(r,xs,label)=>r.focus(choose(r,xs,label))
const fixed=u=>!!(u.stasis||u.m?.cement||u.m?.bound)
// Ice may veto movement that bypasses its walking rules.
function mayShift(r,unit,to){
 const d={unit,to,kind:'swap',allowed:true}
 r.dispatch('canShift',d)
 return d.allowed
}
const canSwap=(r,a,b)=>!fixed(a)&&!fixed(b)&&!r.E.carries(r.s,a)&&!r.E.carries(r.s,b)&&
 mayShift(r,a,b.position)&&mayShift(r,b,a.position)
// Open hexes in a straight line, ending on a snare that would stop the target.
function slide(r,t,d,n){
 const trap=view(r.s,r.E.other(t.team)).trap
 let p=t.position,count=0
 while(d&&count<n&&r.free(add(p,d))){
  p=add(p,d);count++
  if(trap?.kind==='snare'&&eq(trap.at,p))break
 }
 return count
}
// Offers every shortest route, plus longer ones that avoid something on the ground.
function routes(r,n){
 const marks=[],scan=x=>{
  if(!x||typeof x!=='object')return
  if(Number.isInteger(x.q)&&Number.isInteger(x.r))marks.push(x)
  else Object.values(x).forEach(scan)
 }
 scan(r.s.family)
 const all=r.E.paths(r.s,r.a,n,true).map(path=>({path,clear:!path.some(p=>marks.some(m=>eq(m,p)))}))
 return all.filter(({path,clear})=>{
  const same=all.filter(x=>eq(x.path.at(-1),path.at(-1)))
  const short=Math.min(...same.map(x=>x.path.length))
  return path.length===short||clear&&!same.some(x=>x.clear&&x.path.length<path.length)
 }).map(x=>x.path)
}

// ---- Signatures ----
const lay=kind=>r=>setTrap(r,r.a,kind,spot(r,spots(r),kind[0].toUpperCase()+kind.slice(1)))
const signatures={
 teasel:lay('snare'),
 juniper:lay('pack'),
 filbert(r){
  const trap=view(r.s,r.a.team).trap
  const near=trap?ring(r,trap.at):[],fresh=spots(r)
  const mode=choose(r,[...near.length?['Move trap']:[],...fresh.length?['Fresh bait']:[]],'')
  if(mode==='Move trap')store(r.s,r.a.team).trap={...trap,at:{...spot(r,near,'Move trap')}}
  else setTrap(r,r.a,'bait',spot(r,fresh,'Bait'))
 },
 hickory(r){
  const t=aim(r,rivals(r,1).filter(t=>!fixed(t)&&slide(r,t,r.line(r.a,t),1)),'Push')
  r.push(r.a,t)
 },
 bramble(r){
  r.shield(r.a,2)
  const p=add(r.a.position,back(r.a))
  if(r.free(p))setTrap(r,r.a,'snare',p)
 },
 cleaver(r){
  const reach=t=>slide(r,t,r.line(t,r.a),2)
  const t=aim(r,rivals(r).filter(t=>!fixed(t)&&reach(t)),'Pull')
  const n=choose(r,reach(t)>1?[2,1]:[1],reach(t)>1?'Hexes':'')
  r.push(r.a,t,n,r.line(t,r.a),true)
 },
 bracken(r){
  const {a,s,E}=r,trap=view(s,a.team).trap
  if(trap?.kind!=='bait'){lay('bait')(r);return}
  store(s,a.team).trap=null
  r.focus(trap.at)
  for(const t of r.adj(trap.at,E.other(a.team)))r.hit(a,t,1)
 },
 burrow(r){
  const xs=spots(r)
  const first=spot(r,xs.filter((p,i)=>xs.slice(i+1).some(q=>dist(p,q)<=3)),'Tunnel')
  const last=choose(r,xs.slice(xs.indexOf(first)+1).filter(q=>dist(first,q)<=3),'Exit')
  setTunnel(r,r.a,first,last)
 },
 waykeeper(r){
  const {a,s}=r,tunnel=view(s,a.team).tunnel
  if(tunnel){
   const free=spots(r).filter(p=>!tunnel.some(q=>eq(p,q)))
   const old=choose(r,free.length?tunnel:[],'Move exit')
   setTunnel(r,a,tunnel.find(p=>p!==old),spot(r,free,'To'))
   return
  }
  const ends=r.E.cells(s).filter(p=>r.free(p)&&r.allies(a).some(u=>r.D(u,p)===1))
  const first=choose(r,ring(r,a.position).filter(p=>ends.some(q=>!eq(p,q))),'Tunnel')
  setTunnel(r,a,first,spot(r,ends.filter(p=>!eq(p,first)),'Exit'))
 },
 pip(r){
  const path=choose(r,routes(r,3),'Move')
  r.focus(path.at(-1))
  r.walk(r.a,path,true)
 },
 maple(r){
  const {a,s,E}=r
  E.swap(s,a,aim(r,friends(r,2).filter(u=>canSwap(r,a,u)),'Swap'))
 },
 scout(r){
  const {a,s}=r,from=[a.position,...(view(s,a.team).tunnel||[])]
  r.strike(aim(r,foes(r,t=>from.some(p=>sees(r,t.position,2,p)))),1)
 },
 tuck(r){
  const {a,s}=r
  r.need(r.canWalk(a),'Tuck cannot move')
  const step=ring(r,a.position)
  const far=(view(s,a.team).tunnel||[]).filter(p=>r.free(p)&&r.D(a,p)<=3&&r.D(a,p)>1)
  const p=spot(r,[...step,...far],'Move')
  if(step.includes(p))r.walk(a,[p]);else r.land(a,p)
 },
 hazel(r){
  const {a,s}=r
  const t=aim(r,friends(r).filter(u=>u.health<r.E.max(u)),'Heal')
  const n=choose(r,view(s,a.team).acorns?[0,1]:[0],view(s,a.team).acorns?'Acorns':'')
  pay(r,a.team,n)
  r.heal(t,2+n)
 },
 kingnut(r){
  const {a,s}=r,t=aim(r,friends(r),'Ally')
  const ask=view(s,a.team).acorns>0&&!holdsAttack(r,t)
  const n=choose(r,ask?[0,1]:[0],ask?'Acorns':'')
  r.shield(t)
  if(n){pay(r,a.team,1);grantAttack(r,t)}
 },
 sumac(r){
  const {a,s}=r,t=aim(r,foes(r)),bank=view(s,a.team).acorns
  const n=choose(r,[0,1,2].filter(n=>n<=bank),bank?'Acorns':'')
  pay(r,a.team,n)
  r.strike(t,1+n)
 },
 oak(r){r.shield(r.a);gain(r,r.a.team)},
 nib(r){
  const t=aim(r,friends(r),'Ally')
  // Shared with Dart and Skiff in neutral.js, which adds the hex and clears it
  // after the next paid Move. Extra movement never stacks.
  r.E.stat(t).nBoost=r.s.globalTurn
  if(!moved(r,t))gain(r,r.a.team)
 }
}
export function cast(r){
 const run=signatures[r.a?.characterId]
 r.need(run,'Unknown Bramblefolk signature')
 run(r)
}

// ---- Passives. Each works once per turn, spent only when it does something. ----
function once(r,u){
 const m=r.E.stat(u)
 if(m.bramblePassive===r.s.globalTurn)return false
 m.bramblePassive=r.s.globalTurn
 return true
}
const unused=(r,u)=>u.m?.bramblePassive!==r.s.globalTurn
// Spending is the default. The owner can decline in the order list, or by standing plan off turn.
const spends=(r,u)=>view(r.s,u.team).acorns>0&&r.pick([SPEND,'decline'],'Acorn ·',false,u)===SPEND
const deployed={
 filbert(r,u){
  const p=ring(r,u.position)[0]
  if(p&&once(r,u))setTrap(r,u,'bait',p)
 },
 bramble(r,u){
  const g=r.E.alive(r.s,r.E.other(u.team)).find(x=>x.isGeneral)
  const p=g&&nearest(r,u.position,g.position)
  if(p&&once(r,u))setTrap(r,u,'snare',p)
 },
 waykeeper(r,u){
  const far=r.allies(u).sort((a,b)=>r.D(u,b)-r.D(u,a)||byId(a,b))[0]
  if(!far)return
  for(const start of ring(r,u.position)){
   const exit=ring(r,far.position).find(p=>!eq(p,start))
   if(exit){if(once(r,u))setTunnel(r,u,start,exit);return}
  }
 },
 maple(r,u){
  const t=weakest(r.allies(u,1))
  if(t&&canSwap(r,u,t)&&once(r,u))r.E.swap(r.s,u,t)
 },
 kingnut(r,u){
  const t=weakest(r.allies(u,1))
  if(!t||!once(r,u))return
  r.shield(t)
  if(!holdsAttack(r,t)&&spends(r,u)){pay(r,u.team,1);grantAttack(r,t)}
 },
 juniper(r,u){if(once(r,u))gain(r,u.team)}
}
const traveled={
 hickory(r,u,from,steps){if(steps>=2&&r.free(from)&&once(r,u))setTrap(r,u,'snare',from)},
 burrow(r,u,from,steps){
  if(steps<2||!r.free(from))return
  let p=add(u.position,back(u))
  while(!r.E.offBoard(r.s,p)&&(eq(p,from)||!r.free(p)))p=add(p,back(u))
  if(r.free(p)&&once(r,u))setTunnel(r,u,from,p)
 },
 pip(r,u,from){if(r.D(u,from)>=2&&once(r,u)&&!r.E.familyTraining.runner(r,u,from,r.D(u,from)))r.shield(u)},
 scout(r,u,from,steps,tunnel){if((tunnel||steps>=3)&&once(r,u))r.E.stat(u).brambleRange=r.s.globalTurn},
 nib(r,u){
  const t=weakest(r.allies(u,1))
  if(t&&t.shield<3&&unused(r,u)&&spends(r,u)&&once(r,u)){pay(r,u.team,1);r.shield(t)}
 }
}
const struck={
 cleaver(r,u,{target:t}){
  const d=r.E.isCrew(t)&&!fixed(t)&&r.line(t,u)
  if(d&&r.free(add(t.position,d))&&once(r,u))r.push(u,t,1,d,true)
 },
 // Runs after the target has left the board, so its hex can be the exit.
 // Native tunnels refuse rooted crew, so a rooted Tuck attacks and stays put.
 tuck(r,u,{ko}){
  const tunnel=view(r.s,u.team).tunnel
  if(!ko||!tunnel||!r.canWalk(u))return
  const i=tunnel.findIndex((p,i)=>r.D(u,p)===1&&r.free(tunnel[1-i]))
  if(i>=0&&once(r,u))r.land(u,tunnel[1-i])
 },
 sumac(r,u,{broke}){if(broke&&once(r,u))gain(r,u.team)}
}
// What the current basic Attack did, held until it has fully resolved.
const strikes=new WeakMap()
const ownAttack=(r,d)=>d.ctx?.basic&&d.source===r.a&&d.source.team!==d.target.team
function finishAttack(r,u){
 if(!r.E.isCrew(u))return
 const m=r.E.stat(u),extra=m.brambleAttack
 delete m.brambleRange
 if(extra?.turn===r.s.globalTurn&&!extra.ready){extra.ready=true;u.basicJabTurn=null}
 else delete m.brambleAttack
 const hit=strikes.get(r)
 strikes.delete(r)
 if(hit)struck[u.characterId]?.(r,u,hit)
}
function finishMove(r,u,from,steps,tunnel){
 if(!r.E.isCrew(u))return
 traveled[u.characterId]?.(r,u,from,steps,tunnel)
}
export function onEvent(r,event,d){
 switch(event){
 case 'deploy':
  // Landing comes before the ability. Maple must not swap away from a trap.
  if(deployed[d.unit.characterId]){
   spring(r,d.unit)
   if(r.E.isCrew(d.unit))deployed[d.unit.characterId](r,d.unit)
  }
  break
 case 'enter':spring(r,d.unit);break
 case 'startTurn':
  for(const u of r.crew(d.team)){
   if(u.characterId!=='hazel')continue
   const missing=t=>r.E.max(t)-t.health
   const t=r.allies(u,1).filter(missing).sort((a,b)=>missing(b)-missing(a)||byId(a,b))[0]
   if(t&&unused(r,u)&&spends(r,u)&&once(r,u)){pay(r,u.team,1);r.heal(t)}
  }
  break
 case 'endTurn':
  for(const u of r.crew(d.team))if(u.characterId==='oak'&&!moved(r,u)&&!attacked(r,u)&&once(r,u))gain(r,u.team)
  break
 case 'afterMove':
  // Only a paid basic Move. Dash, signatures and forced movement do not count.
  if(r.a===d.unit&&r.c.type==='basic'&&r.c.action==='step'&&d.from)finishMove(r,d.unit,d.from,d.path.length,false)
  break
 case 'afterHit':{
  const {source,target,ctx}=d
  if(ownAttack(r,d))strikes.set(r,{target,broke:d.absorbed>0&&target.shield===0,ko:false})
  if(target.characterId!=='bracken'||!r.E.isCrew(target)||!r.E.isCrew(source)||source.team===target.team)break
  if(ctx?.trap||ctx?.forced||ctx?.retaliation||ctx?.react===false||view(r.s,target.team).trap)break
  const p=nearest(r,target.position,source.position)
  if(p&&once(r,target))setTrap(r,target,'bait',p)
  break
 }
 case 'ko':
  if(ownAttack(r,d)&&strikes.has(r)&&!d.target.isGeneral&&!d.target.isBuilding)strikes.get(r).ko=true
  break
 case 'afterAction':
  if(r.c.type==='basic'&&r.c.action==='jab')finishAttack(r,d.actor)
  break
 case 'iceProtect':
  for(const team of ['S','N']){
   const {trap,tunnel}=view(r.s,team)
   if([trap?.at,...(tunnel||[])].some(p=>eq(p,d.position)))d.cancel=true
  }
 }
}

// ---- Passage. Replaces the crew's basic Move, one trip per side each turn. ----
// The exit is a native choice, because saved and online orders carry no hex.
const TRAVEL='bramblefolk:travel'
const exits=(s,a)=>{
 const tunnel=view(s,a.team).tunnel||[]
 return tunnel.filter((p,i)=>dist(a.position,tunnel[1-i])===1)
}
export function* actions(s,a){
 if(view(s,a.team).tripTurn===s.globalTurn||a.basicMoveTurn===s.globalTurn||s.players[a.team].energy<1)return
 if(exits(s,a).length)yield {kind:TRAVEL}
}
export function order(r){
 const {a,s,c}=r
 r.need(c.kind===TRAVEL&&Object.keys(c).every(k=>['type','actorId','kind','mantle'].includes(k)),'Unknown crew command')
 r.need(view(s,a.team).tripTurn!==s.globalTurn,'This tunnel was already used this turn')
 r.need(r.canWalk(a),'This crew cannot use a tunnel')
 const to=choose(r,exits(s,a).filter(r.free),'Tunnel to')
 r.pay(1)
 r.noMove(a)
 store(s,a.team).tripTurn=s.globalTurn
 const from={...a.position}
 r.E.stat(a).moved=s.globalTurn
 r.land(a,to)
 // Other modules treat this as the crew's paid Move. Ours needs the tunnel flag.
 r.dispatch('afterMove',{unit:a,from,path:[{...to}],tunnel:true})
 finishMove(r,a,from,0,true)
}
