// Shared terrain for the family rules. Ridges are native mantle fields, so the
// board, sight and Attack rules already know them. Breaches, shelves and banks
// live in state.family.ice as plain JSON. Everything here is deterministic.
const same=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r
const key=p=>p.q+','+p.r
const copy=p=>({q:p.q,r:p.r})
const gap=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r))
const need=(ok,message)=>{if(!ok)throw Error(message)}
const data=s=>s.familyVersion===1?s.family?.ice:undefined
const own=s=>(s.family??={}).ice??={breaches:[],shelves:[],banks:[],major:{}}
const shelfAt=(s,p)=>data(s)?.shelves.find(x=>x.tiles.some(t=>same(t,p)))
const bankAt=(s,p)=>data(s)?.banks.find(x=>same(x.position,p))
const ridges=s=>s.familyVersion===1?s.mantle?.fields.filter(f=>f.kind==='Ridge'&&f.ice)||[]:[]
const ridgeAt=(s,p)=>ridges(s).find(f=>same(f.tiles[0],p))
const solid=(s,p)=>!!s.mantle?.fields.some(f=>f.solid&&f.tiles.some(t=>same(t,p)))

export const ice=(s,p)=>!!shelfAt(s,p)
export const opened=(s,p)=>!!data(s)?.breaches.some(x=>same(x.position,p))
// Caches keyed by map must include this. Empty for every older match.
export const sightKey=s=>data(s)?.breaches.map(x=>key(x.position)).sort().join(';')||''
// Distance caches also change while a shelf is up.
export const boardKey=s=>{const t=data(s);return t?sightKey(s)+'|'+t.shelves.flatMap(x=>x.tiles.map(key)).sort().join(';'):''}
export function view(s){
 const show=x=>({...x,cracked:x.expires===s.globalTurn,left:x.expires-s.globalTurn}),t=data(s)
 return {ridges:ridges(s).map(show),shelves:(t?.shelves||[]).map(show),breaches:t?.breaches||[],banks:t?.banks||[]}
}

// Without a unit this is a placement check. With one it is an ordinary walk.
export function blocks(s,p,u){
 if(ice(s,p))return !u?.position||!!u.isGeneral||!!u.isBuilding||!!u.stasis
 const bank=bankAt(s,p)
 return !!bank&&bank.unitId!==u?.id
}
// Native route checks repeat blocks() without a unit on the final hex. Crew may
// finish on ice or on their own bank, so the engine skips that repeat for them.
export const rest=(s,p,u)=>!!u&&(ice(s,p)||bankAt(s,p)?.unitId===u.id)
// True when this walk step onto ice has no safe return, or jumps between shelves.
export function denies(s,u,from,p,E){
 const shelf=shelfAt(s,p)
 if(!shelf)return false
 const start=shelfAt(s,from)
 return start?start!==shelf:!landing(s,u,shelf,[from],E)
}

const near=(E,p)=>E.dirs.map(d=>E.add(p,d))
const land=(s,E)=>E.cells(s).filter(p=>!ice(s,p))
const home=(s,E,p)=>['S','N'].some(t=>E.side(t,s).respawnRows.includes(p.r))
const ordered=(xs,team)=>team==='N'?[...xs].reverse():xs // the boards mirror by rotation
// Standalone path enumeration (including a JSON replay) can run without a
// command context. Bind a read-only query to a shallow copy in that case.
function protectedSite(s,p,E,r){
 if(s.core?.mode==='ground'&&same(s.core.position,p)||s.zones?.some(z=>same(z.position,p))||E.fields(s,p).length)return true
 const rules=r||E.current?.(s)||E.begin?.({...s},{},E)
 return !!rules?.dispatch('iceProtect',{position:copy(p),cancel:false}).cancel
}
function mainland(s,E,except){
 const tiles=land(s,E)
 const open=new Set(tiles.filter(p=>!E.blocked(s,p)&&!solid(s,p)).map(key))
 const busy=new Set(open),anchors=tiles.filter(q=>home(s,E,q))
 for(const u of E.alive(s))if(u.id!==except){busy.delete(key(u.position));anchors.push(u.position)}
 for(const b of E.structures(s))busy.delete(key(b.position))
 for(const b of data(s)?.banks||[])if(b.unitId!==except){busy.delete(key(b.position));anchors.push(b.position)}
 for(const f of s.mantle.fields)if(f.who)anchors.push(...f.tiles)
 return {open,busy,anchors}
}
function cuts(graph,p,E){
 const exits=near(E,p).filter(q=>graph.has(key(q)))
 if(exits.length<2)return false
 const reached=new Set([key(exits[0])]),queue=[exits[0]]
 for(const q of queue)for(const n of near(E,q)){
  const k=key(n)
  if(!same(n,p)&&graph.has(k)&&!reached.has(k)){reached.add(k);queue.push(n)}
 }
 return exits.some(q=>!reached.has(key(q)))
}
// Losing p must not split the board or take the last exit of a unit, bank or home.
function safeRemoval({open,busy,anchors},p,E){
 if(!busy.has(key(p))||cuts(busy,p,E)||cuts(open,p,E))return false
 return anchors.every(q=>gap(q,p)!==1||near(E,q).some(n=>!same(n,p)&&busy.has(key(n))))
}
// Prefer the vacated hex, then shoreline in the walker's own orientation.
function landing(s,u,shelf,preferred,E){
 const fits=p=>{
  const bank=bankAt(s,p),unit=E.at(s,p)
  return shelf.tiles.some(t=>gap(t,p)===1)&&!ice(s,p)&&!E.blocked(s,p)&&!solid(s,p)&&!home(s,E,p)&&
   (!bank||bank.unitId===u.id)&&(!unit||unit.id===u.id)&&!protectedSite(s,p,E)
 }
 const p=preferred.find(p=>p&&fits(p))
 if(p)return p
 const graph=mainland(s,E,u.id)
 return ordered(land(s,E),u.team).find(p=>fits(p)&&safeRemoval(graph,p,E))
}
// Only recovery for a displaced or missing reservation may use inland land.
// Never disturb another walker's guaranteed return, even on the same thaw.
function refuge(s,u,E){
 const free=ordered(land(s,E),u.team).filter(p=>E.free(s,p)&&!protectedSite(s,p,E))
 free.sort((a,b)=>gap(a,u.position)-gap(b,u.position))
 return free.find(p=>!home(s,E,p))||free[0]
}

// Match banks to the crew actually on ice. This also covers KOs, swaps and any
// effect that assigns a position directly, so no occupant is ever left without a return.
function settle(r,unit,from){
 const {s,E}=r,t=data(s)
 if(!t||!t.shelves.length&&!t.banks.length)return
 const on=id=>{const u=s.units[id];return u?.position&&u.health>0&&ice(s,u.position)?u:null}
 const held=new Set()
 t.banks=t.banks.filter(({unitId,position:p})=>{
  const u=on(unitId)
  if(!u||!p||held.has(unitId)||ice(s,p)||E.blocked(s,p)||E.at(s,p)||protectedSite(s,p,E,r))return false
  // Resolve conflicting reservations from scratch, independent of their order.
  if(t.banks.some(b=>b.unitId!==unitId&&on(b.unitId)&&same(b.position,p)))return false
  held.add(unitId)
  return true
 })
 for(const u of E.alive(s)){
  const shelf=on(u.id)&&shelfAt(s,u.position)
  if(!shelf||held.has(u.id))continue
  const p=landing(s,u,shelf,[unit===u?from:null],E)||refuge(s,u,E)
  need(p,'No land left for a crew return')
  t.banks.push({unitId:u.id,position:copy(p)})
 }
}

const active=(s,team)=>ridges(s).some(f=>f.team===team)||data(s)?.shelves.some(x=>x.team===team)
function reach(r,a,p){
 const d=gap(a.position,p)
 return !d||d<=2&&r.E.los(r.s,a.position,p)
}
// An intact obstacle hides its own center. Ask for sight as if it were already open.
function sees(r,a,p){
 const {s,E}=r,t=data(s)
 return gap(a.position,p)<=2&&E.los({...s,family:{...s.family,ice:{...t,breaches:[...(t?.breaches||[]),{position:p}]}}},a.position,p)
}
const edge=(s,E,p)=>s.objective==='assault'&&gap(p,{q:0,r:0})<=4&&E.offBoard(s,p)
function edges(s,E){
 const out=[]
 for(let y=-4;y<=4;y++)for(let q=-4;q<=4;q++)if(edge(s,E,{q,r:y}))out.push({q,r:y})
 return out
}
function targets(r,order,a){
 const {s,E}=r,t=data(s),team=a.team
 if(order==='shatter')return ridges(s).map(f=>copy(f.tiles[0])).sort((a,b)=>a.r-b.r||a.q-b.q)
 need(['raise','breach','shelf'].includes(order),'Unknown terrain order')
 if(!E.isCrew(a)||t?.major[team]===s.globalTurn)return []
 if(order==='breach')return t?.breaches.some(x=>x.team===team)?[]:
  land(s,E).filter(p=>E.blocked(s,p)&&!home(s,E,p)&&!E.at(s,p)&&!bankAt(s,p)&&!protectedSite(s,p,E,r)&&sees(r,a,p))
 if(active(s,team))return []
 if(order==='shelf'){
  const cut=edges(s,E).filter(p=>!protectedSite(s,p,E,r)),shore=p=>near(E,p).some(q=>!E.offBoard(s,q)&&!ice(s,q)&&!E.blocked(s,q)&&!solid(s,q)&&reach(r,a,q))
  return cut.flatMap((p,i)=>cut.slice(i+1).filter(q=>gap(p,q)===1&&(shore(p)||shore(q))).map(q=>[p,q]))
 }
 const graph=mainland(s,E)
 return land(s,E).filter(p=>gap(a.position,p)<=2&&!E.blocked(s,p)&&!opened(s,p)&&!home(s,E,p)&&
  near(E,p).every(q=>!E.offBoard(s,q)&&!ice(s,q))&&E.free(s,p)&&
  reach(r,a,p)&&!protectedSite(s,p,E,r)&&safeRemoval(graph,p,E))
}

function build(r,d){
 const {s,E}=r,a=d.actor,team=a.team,expires=s.globalTurn+2
 const legal=targets(r,d.kind,a)
 if(d.kind==='shelf'){
  const pair=legal.find(x=>Array.isArray(d.tiles)&&d.tiles.length===2&&x.every(p=>d.tiles.some(t=>t&&same(t,p))))
  need(pair,'Choose an open pair of edge hexes')
  d.tiles=pair.map(copy)
  own(s).shelves.push({team,owner:a.id,tiles:pair.map(copy),expires})
  E.event(s,'iceShelf',{actorId:a.id,team,tiles:pair.map(copy)})
 }else{
  const p=d.position&&legal.find(x=>same(x,d.position))
  need(p,d.kind==='breach'?'Choose a starting obstacle in reach':'Choose an open interior hex in reach')
  d.position=copy(p)
  if(d.kind==='breach')own(s).breaches.push({team,position:copy(p)})
  else s.mantle.fields.push({kind:'Ridge',ice:true,owner:a.id,team,tiles:[copy(p)],hp:2,maxHp:2,expires,end:true,solid:true,opaque:true})
  E.event(s,d.kind==='breach'?'iceBreach':'iceRaise',{actorId:a.id,team,position:copy(p)})
 }
 own(s).major[team]=s.globalTurn
}
function strike(r,d){
 const {s,E}=r,f=d.position&&ridgeAt(s,d.position)
 need(f,'Choose a ridge')
 const n=d.kind==='shatter'?f.hp:d.amount
 need(Number.isInteger(n)&&n>0,'Invalid ridge damage')
 f.hp=Math.max(0,f.hp-n)
 d.hp=f.hp;d.destroyed=!f.hp
 if(d.destroyed)r.drop(f)
 E.event(s,d.destroyed?'iceShatter':'iceHit',{actorId:d.actor.id,position:copy(d.position),hp:f.hp})
}
function command(r,d){
 const {s,E}=r
 if(d.kind==='tile'){
  const p=d.position
  d.ice=ice(s,p);d.ridge=!!ridgeAt(s,p);d.breached=opened(s,p)
  d.obstacle=!E.offBoard(s,p)&&E.blocked(s,p);d.wall=d.ridge||d.obstacle
  return
 }
 need(d.actor?.position,'Terrain needs an actor on the board')
 if(d.kind==='targets')d.targets=targets(r,d.order,d.actor)
 else if(['strike','shatter'].includes(d.kind))strike(r,d)
 else{need(['raise','breach','shelf'].includes(d.kind),'Unknown terrain order');build(r,d)}
}

function expire(r,team){
 const {s,E}=r,t=data(s),due=x=>x.team===team&&x.expires<=s.globalTurn
 for(const f of ridges(s).filter(due)){
  r.drop(f)
  E.event(s,'iceExpire',{team,terrain:'ridge',tiles:f.tiles.map(copy)})
 }
 if(!t)return
 settle(r)
 for(const shelf of t.shelves.filter(due)){
  for(const p of shelf.tiles){
   const u=E.at(s,p)
   if(!u)continue
   const bank=t.banks.find(b=>b.unitId===u.id)
   need(bank,'Missing ice return')
   const to=bank.position
   // Not a Move. Banks prevent collisions, so no reactions are dispatched.
   u.position=copy(to)
   t.banks=t.banks.filter(b=>b!==bank)
   E.event(s,'iceReturn',{unitId:u.id,from:copy(p),position:copy(to)})
  }
  t.shelves=t.shelves.filter(x=>x!==shelf)
  E.event(s,'iceExpire',{team,terrain:'shelf',tiles:shelf.tiles.map(copy)})
 }
}

export function onEvent(r,event,d){
 const {s,E}=r
 if(s.familyVersion!==1)return
 switch(event){
 case 'ice':command(r,d);break
 case 'enter':settle(r,d.unit,d.from);break
 case 'afterMove':case 'forced':case 'removed':case 'afterCast':case 'afterAction':settle(r);break
 case 'startTurn':
  settle(r)
  for(const x of [...ridges(s),...(data(s)?.shelves||[])])if(x.team===d.team&&x.expires===s.globalTurn)
   E.event(s,'iceCrack',{team:x.team,tiles:x.tiles.map(copy)})
  break
 case 'endTurn':expire(r,d.team);break
 }
}
