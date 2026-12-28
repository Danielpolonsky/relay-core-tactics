export function castRime(r){
 const {a,b,s,E,near,at,free,D,allies,enemies,pick,opt,hit,shield,heal,mark,root,strip,push,walk,canWalk,visible,target,tile,line,turn,dir,direction,chill,thaw}=r
 const {need,isCrew,stat,has,add,eq,other}=E
 const out=p=>free(p)&&!r.home(p)
 switch(a.characterId){
 case 'tusk':{
  const t=target(b('2a')?allies(a):enemies(a)),d=line(a,t),p=t.position
  if(b('3b')){need(!b('2a')&&!a.m.once[t.id]);a.m.once[t.id]=true;chill(t);break}
  const heading=b('1a')?line(t,pick([dir(d,1),dir(d,-1)].map(v=>add(p,v)),'Push')):d
  if(b('3a'))r.cost++
  const moved=push(a,t,b('3a')?2:1,heading)
  if(moved&&b('1b')&&canWalk(a)&&free(p))walk(a,[p])
  if(!moved&&!b('1a')&&!b('2a')&&!r.protectedPush){
   if(b('2b'))hit(a,t);else chill(t)
  }
  break
 }
 case 'sprat':{
  need(canWalk(a))
  if(b('2b')){r.cost++;need(r.step(a,()=>true,false))}
  if(b('1a')&&!b('3a'))r.r=2
  const t=target(b('3a')?enemies(a).filter(u=>u.chill):allies(a),canWalk)
  const from=t.position
  if(b('2a'))r.noAttack(a)
  E.swap(s,a,t)
  if(!isCrew(t)||eq(from,t.position)||b('3a'))break
  if(b('3b'))shield(t)
  else if(b('2a'))thaw(t)
  else if(!b('1a')&&t.chill){t.chill--;if(b('1b'))chill(a)}
  break
 }
 case 'skiff':{
  if(b('1b')){r.r=2;need(r.step(a,()=>true,false))}
  const t=target(b('3a')?enemies(a).filter(u=>E.cold(s,u)):allies(a),u=>!E.rooted(s,u)&&!E.carries(s,u)&&!u.m?.cement)
  const start=t.position
  for(let i=0;i<(b('1a')?2:1);i++){
   const count=p=>r.adj(p,other(t.team)).length
   const p=pick(r.beside(t,p=>(D(a,p)<D(a,t)||!b('3a')&&count(p)<count(t))&&(!b('2b')||!count(p))),'Tow',i>0)
   if(!i)need(p)
   if(!p)break
   r.land(t,p)
   if(!isCrew(t)||E.rooted(s,t)||r.stopped.has(t.id))break
  }
  if(b('2a')&&D(a,start)===1&&canWalk(a)&&free(start))walk(a,[start])
  if(!b('1a')&&!b('3a'))thaw(t)
  if(b('2b'))shield(t)
  if(b('3b')){r.cost++;r.ready(t,'step')}
  break
 }
 case 'auger':{
  if(b('1b'))r.cost--
  if(b('3a'))r.r=2
  const p=tile(out),tiles=[p]
  if(b('3a'))tiles.push(tile(q=>out(q)&&!eq(q,p),'Second hole'))
  r.place(a,'Hole',tiles,b('3b')?4:2,{double:b('1a'),safe:b('1b'),forced:b('2a'),exit:b('2b'),armed:turn()+(b('3b')?2:0)})
  break
 }
 case 'sextant':{
  if(b('3a'))r.r=2
  r.place(a,'Warning',[tile(p=>!r.home(p)&&!E.blocked(s,p))],b('1a')?1:2,{end:b('1a'),splash:b('1b'),cold:b('2a'),shift:b('2b'),push:b('3a'),thaw:b('3b')})
  break
 }
 case 'tallow':{
  const t=target(b('3a')?enemies(a):[a,...allies(a)],u=>u.chill>0&&!E.frozen(s,u),'From')
  if(b('1a'))r.r=3
  const v=target(b('2b')?allies(a):enemies(a),u=>u!==t&&!E.warmed(s,u)&&!E.frozen(s,u)&&(!b('1b')||u.chill),'To')
  const n=pick([1,2].filter(n=>n<=t.chill&&(n===1||!b('1a')&&!b('2a'))),'Chill')
  t.chill-=n
  if(b('2a'))thaw(t)
  if(b('1b'))strip(v)
  chill(v,n)
  if(b('3b')){r.cost++;push(a,v)}
  break
 }
 case 'lancet':{
  const path=pick(E.paths(s,a,2,b('3a')).filter(ps=>D(a,ps.at(-1))===ps.length&&line(a,ps.at(-1))&&(!b('2b')||ps.length===2)),'Charge')
  need(path);r.focus(path.at(-1))
  const d=line(a,path.at(-1)),clean=has(a,'3b')&&path.length===2&&opt('Clean Line')
  walk(a,path,b('3a'))
  if(!isCrew(a)||!eq(path.at(-1),a.position))break
  if(clean)a.m.lancet=turn()
  const t=b('1a')?pick(enemies(a,1),'Hit'):at(add(a.position,d))
  if(isCrew(t)&&t.team!==a.team){
   if(b('2b'))strip(t)
   if(b('1b'))chill(t)
   else if(!clean)r.strike(t,!b('3a')&&E.cold(s,t)?2:1)
   if(b('3b')&&isCrew(t)){hit(a,a);push(a,t)}
  }
  if(b('2a')&&canWalk(a)){const p=path.length===2?path[0]:r.origin;if(free(p))walk(a,[p])}
  break
 }
 case 'brume':{
  const choices=b('3a')?enemies(a):[a,...allies(a)]
  const t=target(choices,u=>!E.carries(s,u)),ends=[t.id]
  if(b('1a'))ends.push(target(choices,u=>u!==t&&D(u,t)===1&&!E.carries(s,u),'Second').id)
  if(b('1b')){r.cost++;need(r.step(t,()=>true,false))}
  r.place(a,'Fog',[],2,{ends,enemy:b('3a'),chill:b('2a'),survive:b('2b'),shield:b('3b')})
  break
 }
 case 'cairn':{
  let p
  if(b('1a')){p=tile(p=>D(p,a)===1&&out(p))}
  else{
   const path=pick(E.paths(s,a,2).filter(ps=>[a.position,...ps.slice(0,-1)].some(q=>!r.home(q))),'Walk')
   need(path);r.focus(path.at(-1))
   const left=[r.origin,...path.slice(0,walk(a,path)-1)].filter(out)
   if(b('3a')){r.cost++;p=pick(E.cells(s).filter(q=>out(q)&&D(q,a)===2),'Ridge')}
   else p=pick(left,'Ridge')
  }
  if(p)r.place(a,'Ridge',[p],2,{solid:!b('2b'),opaque:b('2b'),pass:b('1b'),chill:b('2a'),take:b('3b')})
  break
 }
 case 'toll':{
  if(b('2b')){r.r=2;r.cost--}
  const t=target(enemies(a),u=>!E.frozen(s,u))
  r.place(a,'Terms',[],1,{end:true,who:t.id,move:b('1a')?0:b('1b')?2:1,jab:b('1b')?0:b('1a')?2:1,card:b('2a'),shield:b('3a'),push:b('3b')})
  break
 }
 case 'aurora':{
  r.place(a,'Beacon',[tile(out)],2,{end:true,self:b('1a'),pair:b('1b'),shift:b('2a'),thaw:b('2b'),enemy:b('3a'),unused:b('3b')})
  break
 }
 case 'hush':{
  if(b('1a'))r.cost--
  const t=target(allies(a),u=>u.basicJabTurn!==turn()&&!E.carries(s,u)&&u.m?.lastStill!==turn()-2&&!u.m?.passenger)
  stat(t).lastStill=turn()
  const f=r.place(a,'Stillness',[t.position],2,{who:t.id,both:b('2a'),step:b('1b'),thaw:b('2b'),shield:b('3b')})
  t.stasis={owner:a.id,displace:b('1a')}
  if(b('2a'))a.stasis={owner:a.id}
  if(b('3a')){t.inside=a.id;t.position=null}
  break
 }
 case 'breakwater':{
  const ridges=s.mantle.fields.filter(f=>f.kind==='Ridge'&&f.team===a.team&&visible(f.tiles[0]))
  const p=pick([a.position,...ridges.map(f=>f.tiles[0])],'Center')
  r.focus(p)
  const own=eq(p,a.position)
  if(!own)r.drop(ridges.find(f=>eq(f.tiles[0],p)))
  if(b('3b')){need(own);r.cost--}
  if(b('1b'))thaw(pick(r.adj(p,a.team),'Thaw'))
  const candidates=enemies(a).filter(u=>D(u,p)===(b('2b')?2:1)&&line(p,u))
  const victims=r.order(candidates,b('1a')||b('3b')?1:b('1b')?2:3,'Move',own)
  need(!own||victims.length)
  const vacated=[]
  for(const t of victims){
   if(!isCrew(t))continue
   const q=t.position,d=b('2b')?line(t,p):line(p,t)
   if(push(a,t,b('1a')?2:1,d,b('2b')))vacated.push(q)
   else if(!r.protectedPush){if(b('2a'))chill(t);else hit(a,t)}
  }
  if(b('3a')){const q=pick(vacated.filter(out),'Ridge');if(q)r.place(a,'Ridge',[q],2,{solid:true})}
  break
 }
 default:need(false)
 }
}
