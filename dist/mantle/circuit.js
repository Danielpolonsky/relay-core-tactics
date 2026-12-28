export function castCircuit(r){
 const {a,b,s,E,near,at,free,D,allies,enemies,pick,opt,hit,shield,mark,root,strip,push,walk,canWalk,visible,target,tile,direction,line,dir,turn}=r
 const {need,isCrew,stat,has,add,eq,other}=E
 const friends=()=>allies(a),away=(u,v)=>p=>D(p,v)>D(u,v)
 switch(a.characterId){
 case 'tappet':{
  need(canWalk(a))
  const d=direction(free),p=add(a.position,d),path=[p]
  if(!b('1a')){
   const ends=(b('3a')?near(p):[add(p,d)]).filter(free)
   const end=pick(ends,'Continue',true);if(end)path.push(end)
  }
  walk(a,path)
  if(!isCrew(a)||!eq(a.position,path.at(-1)))break
  const heading=path.length===1?d:line(p,path[1]),next=add(a.position,heading),t=at(next)
  if(isCrew(t)&&(t.team===a.team)===b('2a')){
   const moved=push(a,t,b('1a')?2:1,heading)
   if(!moved&&b('2b'))hit(a,t)
   if(moved&&b('2a'))shield(t)
   if(moved&&canWalk(a)){
    if(b('1b')&&free(path.length===1?r.origin:p))walk(a,[path.length===1?r.origin:p])
    if(b('3b')&&free(next)&&D(a,next)===1)walk(a,[next])
   }
  }
  break
 }
 case 'gantry':{
  if(b('1a')){r.r=3;root(a)}
  if(b('3a'))r.cost++
  const t=target(friends(),u=>!E.carries(s,u)&&!E.frozen(s,u)&&(!E.rooted(s,u)||b('3a'))&&!u.m?.cement&&(!b('1b')||D(a,u)===1))
  if(b('2a')){need(canWalk(a));const p=pick(r.beside(t),'Land');need(p);r.land(a,p);break}
  const p=pick(E.cells(s).filter(p=>D(a,p)===(b('1b')?2:1)&&visible(p,2)&&(free(p)||b('2b')&&at(p)!==t&&isCrew(at(p))&&at(p).team===a.team&&canWalk(at(p)))),'Land')
  need(p)
  if(b('3b')){r.noCradle=true;t.mark=null}
  if(at(p))E.swap(s,t,at(p));else r.land(t,p)
  break
 }
 case 'fresnel':case 'longcoil':{
  const slow=a.characterId==='longcoil',d=direction()
  let heading=d,p=a.position,tiles=[]
  for(let i=0;i<4;i++){
   if(i===2&&!slow&&b('3b'))heading=line(p,pick([dir(d,1),dir(d,-1)].map(v=>add(p,v)),'Bend'))
   p=add(p,heading)
   if(E.blocked(s,p)||!E.los(s,tiles.at(-1)||a.position,p))break
   tiles.push(p)
  }
  const foes=tiles.map(at).filter(u=>isCrew(u)&&u.team!==a.team)
  if(slow){
   if(b('1b'))tiles=[pick(tiles,'Only')]
   const f=r.place(a,'Slow round',tiles,2,{moving:b('1a'),origin:r.origin,all:b('2a'),power:b('2b')?2:3,delay:b('3b')})
   if(b('2b'))mark(f.tiles.map(at).find(u=>isCrew(u)&&u.team!==a.team),a)
   if(b('3a')){r.cost++;f.power=1;r.fire(f)}
   break
  }
  need(foes.length)
  const t=b('1a')?foes[0]:foes.at(-1),v=tiles.map(at).filter(u=>isCrew(u)&&u.team===a.team).at(-1)
  if(b('2b')){need(v);shield(v)}
  if(b('2a'))for(const u of foes)mark(u,a)
  for(const u of new Set(b('1b')?[foes[0],t]:[t])){
   const n=(b('1b')?1:2)-Number(b('2a')||b('2b'))+(b('3a')?(D(a,u)===4?1:D(a,u)<=2?-1:0):0)
   r.strike(u,n)
  }
  if(b('1a'))push(a,t,1,d)
  break
 }
 case 'solder':{
  if(b('1b'))r.step(a)
  if(b('1b')||b('2a'))r.r=2
  const nodes=[...friends(),...E.structures(s,a.team).filter(v=>E.active(s,v))]
  const t=target(nodes),v=b('2a')?target(nodes,u=>u!==t,'Link'):a
  const f=r.place(a,'Cable',[],b('3a')?4:2,{ends:[v.id,t.id],guard:b('2b'),pull:b('3b')})
  if(b('1a')){need(isCrew(t));r.noAttack(t);shield(t)}
  if(b('3a')){E.mark(s,t,other(a.team));E.mark(s,v,other(a.team))}
  if(b('3b')&&isCrew(t)&&line(t,a)&&opt('Disconnect')){r.drop(f);push(a,t,1,line(t,a),true)}
  break
 }
 case 'ohm':{
  const ts=enemies(a,1),powered=E.powered(s,a),charged=a.m?.hurt>=turn()-1
  r.r=1;const chosen=b('1a')?target(ts):null
  let healed=false
  for(const t of chosen?[chosen]:ts){
   if(!b('1b'))hit(a,t,chosen?2:1,{defer:true})
   if(!powered&&b('2a')&&!b('1b'))mark(t,a)
   if(isCrew(t)&&(charged||chosen||b('1b'))){
    if(b('3a')){root(t);root(a)}
    else if(!push(a,t)&&!healed&&b('3b')){r.heal(a);healed=true}
   }
  }
  if(b('2b')&&powered)shield(pick(allies(a,1),'Shield'))
  for(const run of r.retaliate||[])run()
  break
 }
 case 'caisson':{
  const p=tile(p=>free(p)&&!r.home(p))
  r.place(a,'Plate',[p],2,{hp:b('1a')?1:3,solid:true,opaque:b('1a'),pass:b('2a'),circuit:b('2b'),explode:b('3a'),return:b('3b')})
  if(b('1b')){const t=pick(r.adj(p,other(a.team)),'Push');if(t)push(a,t,1,line(p,t))}
  break
 }
 case 'parallax':{
  const nodes=[...friends(),...(b('1b')?E.structures(s,a.team).filter(v=>E.active(s,v)):[])]
  const witnesses=t=>nodes.filter(u=>visible(t,3,u))
  const t=pick(enemies(a,3).filter(u=>r.allowed(a,u,false)&&witnesses(u).length>=(b('3a')?2:1)&&(b('3a')||visible(u))),'Target')
  need(t);r.direct(a,t,false);r.focus(t)
  const v=pick(witnesses(t),'Witness')
  let n=b('2b')?2:(b('1a')?D(a,v)===1:D(a,v)>=3)?3:2
  if(b('2b'))strip(t,3)
  r.strike(t,n-Number(b('2a')))
  if(b('2a'))push(a,t,1,line(v,t))
  if(b('3b')&&canWalk(a)&&canWalk(v)&&opt('Swap'))E.swap(s,a,v)
  break
 }
 case 'gyre':{
  if(b('1a'))r.cost--
  const p=tile(p=>!E.blocked(s,p)&&(!b('2a')||eq(a.position,p)||b('3a')))
  if(b('3a')){const v=at(p);need(v!==a&&v?.team===a.team&&canWalk(v)&&canWalk(a));E.swap(s,a,v)}
  if(b('2a')){need(eq(a.position,p));root(a)}
  let ring=near(p)
  const sign=pick(['Clockwise','Counterclockwise'],'Rotate')==='Clockwise'?-1:1
  if(b('1a')){const k=ring.indexOf(pick(ring,'Start'));ring=[...ring,...ring].slice(k,k+3)}
  const stay=b('2b')?pick(ring.map(at).filter(u=>isCrew(u)&&u.team===a.team),'Hold'):null
  let moving=ring.map((from,i)=>({from,u:at(from),to:ring[(i+ring.length+sign*(b('2a')?2:1))%ring.length]}))
    .filter(({u})=>isCrew(u)&&u!==stay&&(!b('1b')||u.team!==a.team)&&!E.rooted(s,u)&&!E.carries(s,u)&&!u.m?.cement)
  const terrain=moving.filter(({to})=>E.blocked(s,to))
  while(true){
   const next=moving.filter(({to})=>free(to)||moving.some(x=>eq(x.from,to)))
   if(next.length===moving.length)break
   moving=next
  }
  for(const {u,to} of moving)u.position={...to}
  for(const {u,from} of moving)if(u.position)r.arrive(u,from)
  if(b('3b'))for(const {u} of terrain)if(u.team!==a.team)hit(a,u)
  break
 }
 case 'crossbar':{
  const t=target(friends()),v=b('2a')?target(friends(),u=>u!==t,'Second exit'):null
  if(b('1a')){need(t.shield);strip(t)}
  r.place(a,'Forward',[],0,{end:true,ends:[t.id,...v?[v.id]:[]],bonus:b('1a'),tag:b('1b'),source:b('2b'),support:b('3a'),step:b('3b')})
  break
 }
 default:need(false)
 }
}
