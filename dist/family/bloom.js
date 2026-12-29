// Bloom crew: Sporecasters (Spores), Puppeteers (forced movement and strikes),
// Hosts (shelter). Persistent state is plain JSON:
//   s.mantle.fields {kind:'Spore pod',owner,team,tiles:[hex]}  one per team, no expiry
//   s.mantle.fields {kind:'Shelter',owner,who,team,tiles:[return hex],expires,solid}  one per team
//   s.family.bloom.forced {S:turn,N:turn}  last turn each team forced a strike
//   s.family.bloom.pending {team,host,options}  a passenger waiting for its return hex
const POD='Spore pod',SHELTER='Shelter',RELEASE='bloom:release'
// Tie-break order for automatic steps, shared with the family trial.
const RING=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]
const same=(a,b)=>a.q===b.q&&a.r===b.r
const hex=p=>({q:p.q,r:p.r})
const ring=p=>RING.map(([q,r])=>({q:p.q+q,r:p.r+r}))
const memory=s=>(s.family??={}).bloom??={}

const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0
const crew=(r,team)=>r.crew(team).sort(byId)
const rivals=(r,u)=>crew(r,r.E.other(u.team))
const mates=(r,u)=>crew(r,u.team).filter(v=>v!==u)
const near=(r,u)=>mates(r,u).filter(v=>r.D(u,v)===1)
const adjacentRivals=(r,u,p=u.position)=>rivals(r,u).filter(v=>r.D(v,p)===1)
const foes=(r,a)=>{const t=r.E.other(a.team);return [...r.E.alive(r.s,t),...r.E.structures(r.s,t)].sort(byId)}
const hurt=(r,u)=>r.max(u)-u.health
const weakest=xs=>xs.sort((a,b)=>a.health-b.health||byId(a,b))[0]
const nearest=(r,xs,p)=>xs.sort((a,b)=>r.D(a,p)-r.D(b,p)||byId(a,b))[0]
const mostWounded=(r,xs)=>xs.filter(u=>hurt(r,u)>0).sort((a,b)=>hurt(r,b)-hurt(r,a)||byId(a,b))[0]

// The catalog leaves out requiresLOS, so sight is checked here. Generals keep
// the engine's two-hex limit.
const sees=(r,u,n=r.r,a=r.a)=>r.D(a,u)<=(u.isGeneral?Math.min(2,n):n)&&r.E.los(r.s,a.position,u.position||u)
const toward=(r,u,p)=>ring(u.position).filter(h=>r.free(h)&&r.D(h,p)<r.D(u,p))

// One passive per crew member per turn, as in the trial.
const spent=(r,u)=>u.m?.bloomOnce===r.turn()
const spend=(r,u)=>{r.E.stat(u).bloomOnce=r.turn()}
const once=(r,u)=>!spent(r,u)&&(spend(r,u),true)
// Forced strikes, traps, retaliation and splash never chain into reactions.
// A resolving forecast can still defeat a unit normally.
const reacts=ctx=>!(ctx?.forced||ctx?.retaliation||ctx?.react===false||ctx?.trap&&!ctx.forecast)

function cure(r,u,n=1){
 const amount=Math.min(n,u.spores||0)
 if(amount){u.spores-=amount;r.E.event(r.s,'consume',{unitId:u.id,amount})}
 return amount
}

// Control
// One forced step. Root does not stop it. Shared resistance and entry rules do apply.
function shift(r,a,u,to,pull=true){
 if(!r.E.isCrew(u)||!to||!r.free(to)||r.D(u,to)!==1)return
 r.E.force(r.s,a,u,1,pull,{q:to.q-u.position.q,r:to.r-u.position.r})
}
const canCompel=(r,team)=>r.s.family?.bloom?.forced?.[team]!==r.turn()
function compel(r,team,u,victim){
 if(!victim||!canCompel(r,team))return false
 const m=memory(r.s)
 m.forced??={}
 m.forced[team]=r.turn()
 r.E.event(r.s,'forcedStrike',{team,unitId:u.id,targetId:victim.id})
 r.hit(u,victim,1,{forced:true})
 return true
}

// Shelter
const cargo=(s,team)=>s.mantle.fields.find(f=>f.kind===SHELTER&&f.team===team)
// Crew on temporary ice return to the bank already reserved for them.
const bankOf=(s,u)=>hex(s.family?.ice?.banks?.find(b=>b.unitId===u.id)?.position||u.position)
function shelter(r,host,u,bank=bankOf(r.s,u)){
 if(cargo(r.s,host.team)||r.D(host,u)!==1||r.E.carries(r.s,u))return
 // The solid field reserves the return hex for as long as the passenger is away.
 r.s.mantle.fields.push({kind:SHELTER,owner:host.id,who:u.id,team:host.team,tiles:[hex(bank)],expires:r.turn()+2,solid:true})
 u.inside=host.id;u.position=null
 r.E.event(r.s,'shelter',{unitId:u.id,hostId:host.id,position:hex(bank)})
}
// The reserved hex comes first, so it is also the default.
const exits=(r,f)=>ring(r.get(f.owner).position).filter(p=>r.free(p)||same(p,f.tiles[0]))
 .sort((a,b)=>same(b,f.tiles[0])-same(a,f.tiles[0]))
function release(r,f,to,{normal=false,shield=false}={}){
 const {s,E}=r,u=r.get(f.who),host=r.get(f.owner),waiting=s.family?.bloom?.pending?.team===f.team
 // Clear the choice first. Healing and entry below dispatch more events.
 if(waiting)delete s.family.bloom.pending
 r.drop(f)
 delete u.inside
 u.position=hex(to)
 E.event(s,'release',{unitId:u.id,hostId:host.id,position:hex(to)})
 if(normal&&host.characterId==='gulper')r.heal(u,2)
 if(shield)r.shield(u)
 r.arrive(u,null)
 if(waiting)turnStart(r,f.team)
}
// Several free return hexes leave the choice open. Any other action, or the end
// of the turn, first takes the reserved hex, so waiting gains nothing.
function emerge(r,team){
 const f=cargo(r.s,team)
 if(!f)return turnStart(r,team)
 const options=exits(r,f)
 if(options.length>1)memory(r.s).pending={team,host:f.owner,options}
 else release(r,f,options[0]||f.tiles[0],{normal:true})
}
function settle(r){
 const p=r.s.family?.bloom?.pending
 if(!p||r.team!==p.team||!r.c.type||r.c.kind===RELEASE)return
 const f=cargo(r.s,p.team),bank=f.tiles[0]
 const to=p.options.some(h=>same(h,bank))?bank:p.options.find(h=>r.free(h))||bank
 release(r,f,to,{normal:true})
}
// The order carries only the native mantle index. Online and replay schemas
// reject a hex on standalone orders.
export function* actions(s,u){
 const p=s.family?.bloom?.pending
 if(p?.host===u.id&&p.team===s.activeTeam)yield {kind:RELEASE}
}
export function order(r){
 const {s,c}=r,p=s.family?.bloom?.pending
 r.need(c.kind===RELEASE&&p?.team===r.team&&p.host===c.actorId&&c.plan===undefined,'No passenger is waiting')
 const f=cargo(s,p.team),options=p.options.filter(h=>same(h,f.tiles[0])||r.free(h))
 const to=r.pick(options,'Release '+r.E.definition(r.get(f.who)).name+' to')
 release(r,f,to||f.tiles[0],{normal:true})
}

// Signatures
export function cast(r){
 const {a,s,E,need,pick}=r
 const enemies=fn=>r.target(rivals(r,a).filter(u=>sees(r,u)),fn)
 const anyone=()=>r.target(foes(r,a).filter(u=>sees(r,u)))
 const friend=(fn,label='Ally')=>r.target(mates(r,a).filter(u=>sees(r,u)),fn,label)
 const place=(xs,label='Hex')=>{const p=pick(xs,label);need(p,'No legal hex');return p}
 const other=(xs,label)=>{const u=pick(xs.filter(u=>r.allowed(a,u,false)),label);need(u,'No second target');r.direct(a,u,false);return u}
 // Drain needs the health lost by this hit alone, before any later recovery.
 const wound=t=>{r.bloomWound=0;r.hit(a,t,1,{...r.ctx,primary:true,bloomDrain:true});return r.bloomWound}
 const free=ring(a.position).filter(r.free)

 switch(a.characterId){
 case 'brood':{
  const p=r.tile(p=>r.free(p)&&sees(r,p))
  r.drop(s.mantle.fields.find(f=>f.kind===POD&&f.team===a.team))
  s.mantle.fields.push({kind:POD,owner:a.id,team:a.team,tiles:[hex(p)]})
  break
 }
 case 'oracle':
  r.infect(enemies())
  draw(r)
  break
 case 'vesper':{
  const t=anyone()
  wound(t)
  r.infect(t,2)
  break
 }
 case 'puffball':{
  const victims=adjacentRivals(r,a)
  need(victims.length,'No enemy crew beside Puffball')
  for(const u of victims)r.infect(u,2)
  r.loss(a,1)
  break
 }
 case 'prism':{
  const from=r.target(rivals(r,a).filter(u=>sees(r,u)),u=>u.spores>0,'From')
  const to=other(rivals(r,a).filter(u=>u!==from&&(u.spores||0)<3&&sees(r,u)),'To')
  const n=pick([1,2].filter(n=>n<=from.spores&&n<=3-(to.spores||0)),'Spores')
  cure(r,from,n);r.infect(to,n)
  break
 }
 case 'tick':{
  const t=anyone(),infected=t.spores>0
  wound(t)
  // Defeat clears the Spore too, and still pays for the shield.
  if(t.position?cure(r,t):infected)r.shield(a)
  break
 }
 case 'cordyx':{
  need(canCompel(r,a.team),'Only one forced strike each turn')
  const t=enemies(u=>near(r,u).length>0)
  compel(r,a.team,t,pick(near(r,t),'Strike'))
  break
 }
 case 'cuckoo':{
  const t=enemies(u=>ring(u.position).some(r.free))
  shift(r,a,t,place(ring(t.position).filter(r.free),'Step'),false)
  break
 }
 case 'eclipse':{
  const lures=u=>mates(r,u).filter(v=>toward(r,u,v.position).length)
  const t=enemies(u=>lures(u).length>0),v=pick(lures(t),'Toward')
  shift(r,a,t,place(toward(r,t,v.position),'Step'))
  break
 }
 case 'nightcap':{
  // Both must have somewhere to go, and not the same hex.
  const routes=(t,v)=>toward(r,t,v.position).flatMap(p=>toward(r,v,t.position).filter(q=>!same(p,q)).map(q=>[p,q]))
  const partners=t=>rivals(r,a).filter(v=>v.id>t.id&&sees(r,v)&&routes(t,v).length)
  const t=enemies(t=>partners(t).some(v=>r.allowed(a,v,false))),v=other(partners(t),'And')
  const [p,q]=pick(routes(t,v),'Steps')
  shift(r,a,t,p);shift(r,a,v,q)
  break
 }
 case 'nexus':{
  const away=u=>{const d=r.line(a,u),p=d&&E.add(u.position,d);return p&&r.free(p)?p:null}
  const t=enemies(u=>near(r,u).length?canCompel(r,a.team):!!away(u)),victims=near(r,t)
  if(victims.length)compel(r,a.team,t,pick(victims,'Strike'))
  else shift(r,a,t,away(t),false)
  break
 }
 case 'molt':{
  need(r.canWalk(a),'Molt cannot retreat')
  const retreats=u=>free.filter(p=>r.D(p,u)>r.D(a,u))
  const t=enemies(u=>toward(r,u,a.position).length>0&&retreats(u).length>0)
  const pull=place(toward(r,t,a.position),'Lure'),to=place(retreats(t),'Retreat')
  shift(r,a,t,pull)
  if(r.canWalk(a)&&r.free(to))r.land(a,to)
  break
 }
 case 'gulper':{
  need(!cargo(s,a.team),'A passenger is already sheltered')
  const t=friend(u=>r.D(a,u)===1&&!E.carries(s,u))
  shelter(r,a,t,place([bankOf(s,t),...free],'Return'))
  break
 }
 case 'grafter':case 'lichen':{
  const graft=a.characterId==='grafter',f=cargo(s,a.team),host=f&&r.get(f.owner)
  const spots=f&&(host===a||sees(r,host))?exits(r,f):[]
  const pull=u=>{const d=r.line(u,a),p=d&&E.add(u.position,d);return p&&r.free(p)?p:null}
  const able=u=>graft?!!pull(u):r.D(a,u)<=2
  const modes=[spots.length&&'Release',mates(r,a).some(u=>sees(r,u)&&able(u))&&(graft?'Pull':'Shield')].filter(Boolean)
  const mode=pick(modes,'')
  need(mode,'No passenger or ally in reach')
  if(mode==='Release')release(r,f,r.focus(place(spots,'Release to')),{shield:!graft})
  else{
   const t=friend(able,mode)
   if(graft)shift(r,a,t,pull(t));else r.shield(t)
  }
  break
 }
 case 'mycel':{
  const patients=mates(r,a).filter(u=>r.D(a,u)<=2&&hurt(r,u)>0)
  need(patients.length,'No wounded ally within two hexes')
  for(const u of patients)r.heal(u)
  break
 }
 case 'barnacle':{
  const t=friend(),beside=r.D(a,t)===1
  r.shield(t,2)
  if(beside)r.shield(a)
  break
 }
 case 'leech':r.heal(a,wound(anyone()));break
 default:need(false,'Unknown Bloom crew')
 }
}

// The engine keeps its draw private. This repeats drawOne exactly, including the
// stored seed, and steps aside if HQ adds the port.
function draw(r){
 const {s,E,team}=r
 if(E.draw)return E.draw(s,team)
 const p=s.players[team]
 if(!p.drawPile.length){
  const xs=p.discardPile.splice(0)
  for(let i=xs.length-1;i>0;i--){
   let x=s.rngByTeam[team]|0
   x^=x<<13;x^=x>>>17;x^=x<<5
   s.rngByTeam[team]=x>>>0
   const j=Math.floor((x>>>0)/4294967296*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]
  }
  p.drawPile=xs
 }
 if(p.drawPile.length){p.hand.push(p.drawPile.shift());E.event(s,'draw',{team})}
}

// Passives
function deployed(r,u){
 if(!r.E.isCrew(u)||!['oracle','eclipse','grafter','lichen'].includes(u.characterId)||!once(r,u))return
 switch(u.characterId){
 case 'oracle':{
  const t=nearest(r,rivals(r,u).filter(v=>sees(r,v,2,u)&&r.allowed(u,v,false)),u)
  if(t)r.infect(t)
  break
 }
 case 'eclipse':{
  const t=adjacentRivals(r,u).find(v=>near(r,v).length)
  if(t)compel(r,u.team,t,weakest(near(r,t)))
  break
 }
 case 'grafter':{const t=weakest(near(r,u));if(t)shelter(r,u,t);break}
 case 'lichen':{const t=mostWounded(r,near(r,u).filter(v=>v.health<=2));if(t)shelter(r,u,t)}
 }
}
function turnStart(r,team){
 for(const u of crew(r,team)){
  if(u.characterId==='mycel'&&once(r,u)){
   const t=mostWounded(r,near(r,u))
   if(!r.E.familyTraining.mycel(r,u)&&t)r.heal(t)
  }
  if(u.characterId==='tick'&&once(r,u)){
   const t=adjacentRivals(r,u).find(v=>v.spores)
   if(t){cure(r,t);r.shield(u)}
  }
 }
}
function survived(r,a,u){
 if(!a?.position||a.team===u.team||spent(r,u))return
 if(u.characterId==='nightcap'&&r.E.isCrew(a)&&compel(r,u.team,a,weakest(near(r,a))))spend(r,u)
 if(u.characterId==='barnacle'){
  const t=weakest(near(r,u))
  if(t&&t.health<u.health){spend(r,u);r.shield(t)}
 }
}
function attacked(r,a,t){
 if(!r.E.isCrew(a)||!['vesper','nexus','leech'].includes(a.characterId)||!once(r,a))return
 const alive=r.E.isCrew(t)
 if(a.characterId==='vesper'&&alive&&!r.E.familyTraining.infect(r,a,t))r.infect(t)
 if(a.characterId==='nexus'&&alive&&t.health===1)compel(r,a.team,t,weakest(near(r,t)))
 if(a.characterId==='leech'&&r.bloomWound>0){
  const f=cargo(r.s,a.team),u=f?.owner===a.id&&r.get(f.who)
  // Native healing skips anyone off the board.
  if(u)u.health=Math.min(r.max(u),u.health+1);else if(!r.E.familyTraining.leech(r,a,t))r.heal(a)
 }
}
// Runs after the unit has left the board, so its hex is open.
function fell(r,u,p){
 if(u.characterId==='puffball')for(const v of adjacentRivals(r,u,p))r.infect(v)
 if(u.characterId==='molt'){
  const t=nearest(r,rivals(r,u),p)
  if(t&&r.D(t,p)<=2)shift(r,{...u,position:p},t,toward(r,t,p)[0])
 }
}

export function onEvent(r,event,d){
 if(event!=='startTurn')settle(r)
 switch(event){
 case 'startTurn':emerge(r,d.team);break
 case 'deploy':deployed(r,d.unit);break
 case 'enter':{
  const {unit:u}=d
  if(!r.E.isCrew(u))break
  const f=r.s.mantle.fields.find(f=>f.kind===POD&&f.team!==u.team&&same(f.tiles[0],u.position))
  if(f){r.drop(f);r.infect(u,2)}
  break
 }
 case 'beforeHit':{
  const {source:a,target:t}=d
  if(d.primary&&d.ctx?.basic&&a?.characterId==='prism'&&a.team!==t.team&&once(r,a)&&cure(r,t))d.amount++
  break
 }
 case 'afterHit':{
  const {source:a,target:t,wound,absorbed,ctx,primary}=d
  if(primary&&(ctx?.basic||ctx?.bloomDrain))r.bloomWound=wound
  if(primary&&ctx?.basic&&wound>0&&a.team!==t.team&&
    (a.characterId==='maw'||a.characterId==='leech'&&cargo(r.s,a.team)?.owner!==a.id))
   r.E.familyTraining.blood(r,a,t,wound)
  if(r.E.isCrew(t)&&(wound||absorbed)&&reacts(ctx)&&!ctx?.forecast)survived(r,a,t)
  break
 }
 case 'afterJab':if(d.source.team!==d.target.team)attacked(r,d.source,d.target);break
 case 'ko':{
  const {target:u,ctx}=d,f=cargo(r.s,u.team)
  if(f?.owner===u.id)release(r,f,f.tiles[0])
  if(reacts(ctx)&&!u.isGeneral&&['puffball','molt'].includes(u.characterId)&&once(r,u))u.m.bloomFell=true
  break
 }
 case 'removed':if(d.unit.m?.bloomFell){delete d.unit.m.bloomFell;fell(r,d.unit,d.position)}break
 }
}
