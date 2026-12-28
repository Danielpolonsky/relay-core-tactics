export function castGrove(r){
 const {a,b,s,E,near,at,free,D,allies,enemies,pick,opt,hit,shield,heal,mark,root,strip,push,walk,canWalk,visible,target,tile,line,turn,dir,direction}=r
 const {need,isCrew,stat,has,add,eq,other}=E
 const out=p=>free(p)&&!r.home(p)
 switch(a.characterId){
 case 'cleaver':{
  if(b('3b')){r.r=4;r.cost++}
  const t=target(),burred=t.m?.burr?.owner===a.id
  const n=burred&&!b('2a')&&!b('3b')?2:1,d=line(t,a)
  if(b('1b')){
   need(canWalk(a))
   for(let i=0;i<n&&canWalk(a);i++)if(!r.step(a,p=>D(p,t)<D(a,t),false))break
   break
  }
  let distance=0
  if(b('1a')){
   const p=pick(r.beside(t,p=>D(p,a)<D(t,a)),'Pull');need(p);distance=push(a,t,1,line(t,p),true)
  }else if(d){
   const blocker=at(add(t.position,d));distance=push(a,t,n,d,true)
   if(b('2b')&&!distance&&blocker)mark(t,a)
  }
  if(burred&&!b('2a'))delete t.m.burr
  if(b('3a')&&distance===2)r.step(a,p=>eq(p,add(a.position,d)))
  break
 }
 case 'teasel':{
  if(b('1b'))r.r=1
  const t=target(b('2b')?allies(a):enemies(a))
  if(!b('1a')&&!b('2b')&&!b('3a'))r.strike(t,b('1b')?2:1)
  if(!isCrew(t)||!isCrew(a))break
  if(b('2a')){r.step(a,p=>D(p,t)>D(a,t),false);break}
  const ps=r.beside(t,p=>(b('1a')||D(a,p)>=D(a,t))&&(!b('1b')||eq(p,add(t.position,line(a,t)))))
  if(ps.length){const p=pick(ps,'Push');push(a,t,b('3a')?2:1,line(t,p))}
  else if(b('3b')){r.cost++;root(t)}
  break
 }
 case 'filbert':{
  if(b('3b'))r.cost++
  r.place(a,'Bait',[tile(out)],b('3b')?4:2,{hurt:b('1a'),strong:b('1b'),ally:b('2a'),mark:b('2b'),shift:b('3a')})
  break
 }
 case 'juniper':{
  if(b('1a'))r.r=3
  else stat(a).speed=turn()
  r.place(a,'Pack',[tile()],2,{end:true,heal:b('1b'),protected:b('2a'),ready:b('2b'),self:b('3a'),trap:b('3b')})
  break
 }
 case 'bracken':{
  const hidden=r.hidden
  if(b('2a'))r.r=3
  const t=target(),hp=t.health
  if(b('2b')){need(D(a,t)===1);strip(t)}
  else{
   const path=pick(E.paths(s,a,r.r).filter(ps=>D(ps.at(-1),t)===1),'Approach')
   need(path);walk(a,path)
  }
  if(!isCrew(a)||D(a,t)!==1)break
  r.strike(t,(hidden?3:2)-Number(b('1a')||b('1b'))-Number(b('2a')))
  if(!isCrew(a))break
  if(b('1a'))root(t)
  if(b('1b'))push(a,t)
  if(b('3a')&&t.health<hp&&isCrew(t)&&r.step(a,p=>D(p,t)>D(a,t)))r.cost++
  if(b('3b')&&!t.position&&!a.m.coverUsed){a.m.coverUsed=true;a.m.hidden=turn()+2}
  break
 }
 case 'sumac':{
  const bank=a.m.spoils||0
  if(b('3b')){need(!b('1a')&&!b('1b')&&!b('2a')&&!b('2b'));const t=target(enemies(a),u=>u.shield);strip(t);shield(a);break}
  const reserved=Number(b('1a')||b('1b'))+Number(b('2a')||b('2b'))+2*Number(b('3a'))
  need(reserved<=bank)
  const n=pick([0,1,2].filter(n=>n+reserved<=bank),'Extra damage')
  if(b('1b'))r.r++
  if(b('2b'))r.cost--
  const t=target(),others=allies(t,1)
  const v=b('2a')?pick(others,'Split'):null;need(!b('2a')||v)
  a.m.spoils=bank-reserved-n
  r.strike(t,1+n)
  if(v)hit(a,v)
  if(b('3a'))for(const u of others)mark(u,a)
  if(b('1a'))push(a,t)
  break
 }
 case 'hickory':{
  if(b('2b'))r.r=1
  if(b('3b')){r.strike(target(),1);break}
  r.place(a,'Deadfall',[tile(out)],b('2b')?4:2,{end:true,harm:b('1a'),allies:b('1b'),shift:b('2a'),take:b('3a')})
  break
 }
 case 'yarrow':{
  const t=target(allies(a),canWalk),f=r.field(a,'Double'),use=f&&D(t,f.tiles[0])<=4&&!b('1b')
  const v=b('1a')?a:t,start={...v.position}
  if(use){need(canWalk(v));r.drop(f);r.land(v,f.tiles[0])}
  else{
   need(canWalk(a)&&!b('1a'))
   if(b('3b')&&D(a,t)===1)r.cost--
   E.swap(s,a,t);if(b('1b'))shield(t)
  }
  if(b('2a')){r.noAttack(t);shield(t)}
  if(b('2b')){r.noMove(t);mark(pick(enemies(v,1),'Mark'),a)}
  if(b('3a')){need(use);r.cost++;r.place(a,'Double',[start],2,{...f,tiles:[start]})}
  break
 }
 case 'tamarack':{
  if(b('2b'))r.cost--
  let d=direction(),p=a.position,turned=false,t
  for(let i=0;i<(b('2b')?2:3);i++){
   if(i&&b('2a')&&!turned){
    const q=pick([dir(d,1),dir(d,-1)].map(v=>add(p,v)),'Bend',true)
    if(q){d=line(p,q);turned=true}
   }
   const next=add(p,d);if(E.blocked(s,next)||E.blocks(s,next))break
   p=next;t=at(p)
   if(t&&(!b('1b')||t.team!==a.team||t.isGeneral||t.isBuilding))break
  }
  if(t&&t.team!==a.team&&!t.isGeneral){
   r.strike(t,3-Number(b('1a')||b('1b'))-Number(b('2a')))
   if(b('3b'))hit(a,pick(r.adj(p,t.team).filter(u=>u!==t),'Splash'))
   else push(a,t,b('1a')?2:1,d)
  }else if(!t&&b('3a')&&free(p))r.place(a,'Acorn',[p],2,{solid:true})
  break
 }
 case 'outrider':{
  const route=a.m.route||[],index=route.findIndex(p=>eq(p,a.position))
  need(index>0&&a.basicJabTurn===turn()&&canWalk(a))
  const path=[]
  for(const p of route.slice(0,index).reverse()){
   const u=at(p);if(u&&(u.team!==a.team||u.isBuilding)||E.blocks(s,p))break
   path.push(p)
  }
  while(path.length&&at(path.at(-1)))path.pop()
  need(path.length)
  if(b('1a'))path.splice(path.indexOf(pick(path.filter(free),'Stop'))+1)
  if(b('1b')){need(route.length>=3);shield(a)}
  const v=b('2a')?pick(allies(a,1).filter(canWalk),'Bring'):null
  if(b('2a')){need(v);r.cost++}
  if(b('3a')){r.cost++;for(const t of r.order(enemies(a,1),2,'Mark',true))mark(t,a)}
  walk(a,path,true)
  if(b('2b'))r.place(a,'Trail trap',[r.origin])
  if(isCrew(a)&&eq(a.position,route[0])){
   if(!b('1a')&&!b('1b'))shield(a)
   if(b('3b')&&!a.m.rideUsed){r.cost++;a.m.rideUsed=true;r.ready(a,'jab')}
  }
  if(isCrew(a)&&v){const p=pick(r.beside(a),'Land');need(p);r.land(v,p)}
  delete a.m.route
  break
 }
 default:need(false)
 }
}
