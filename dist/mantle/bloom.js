export function castBloom(r){
 const {a,b,s,E,near,at,free,D,allies,enemies,pick,opt,hit,shield,heal,root,strip,push,walk,canWalk,visible,target,tile,line,turn,infect}=r
 const {need,isCrew,stat,has,add,eq,other}=E
 switch(a.characterId){
 case 'tick':{
  if(b('2a')){r.r=2;r.cost++}
  const t=target(enemies(a),u=>u.spores>0||b('3a'))
  if(!t.spores)infect(t)
  else{
   t.spores=b('3b')?0:t.spores-1
   if(b('1b'))strip(t)
   if(!b('1a'))r.strike(t,1)
   if(!b('1b'))shield(a,b('1a')?2:1)
   if(b('3b')&&a.position){const v=pick(allies(a,1),'Cleanse');if(v)r.cleanse(v)}
  }
  if(b('2b')&&r.step(a))delete stat(a).latch
  break
 }
 case 'puffball':{
  need(a.health>=2)
  if(b('2a'))r.cost++
  if(b('2b')){r.noAttack(a);r.step(a)}
  if(!a.position)break
  if(!b('1a'))r.spendHealth(a)
  const xs=enemies(a,b('3a')?2:1),max=b('1b')?1:b('3a')?2:3
  const affected=xs.length>max?r.order(xs,max,'Infect',true):xs
  for(const u of affected){
   infect(u,b('1a')?1:2)
   if(b('2a'))strip(u)
   if(b('1b'))push(a,u)
  }
  if(b('3b')){r.noMove(a);shield(a,Math.min(2,affected.length))}
  break
 }
 case 'barnacle':{
  if(b('2a')){r.r=2;r.cost++}
  const t=target(allies(a))
  if(b('3b')){r.cleanse(t);r.cost++}
  if(b('2b'))r.noAttack(a)
  const cement={owner:a.id,until:turn()+2,release:b('3a')}
  stat(a).cement={...cement}
  stat(t).cement={...cement,walk:b('1a'),thorn:b('2b')}
  if(!b('1b'))shield(a)
  if(!b('1a'))shield(t,b('1b')?2:1)
  break
 }
 case 'pitcher':{
  if(b('2a'))r.r=4
  if(b('2b'))r.r=1
  const p=tile(),tiles=[p]
  if(b('3a')){r.cost++;tiles.push(tile(q=>free(q)&&!eq(p,q),'Second nectar'))}
  r.place(a,'Nectar',tiles,b('2b')?4:2,{end:!b('2a'),harm:b('1a'),sweet:b('1b'),extra:b('3b')})
  break
 }
 case 'cuckoo':{
  const t=target()
  if(b('2b'))r.cost++
  const recipient=b('2a')?pick(allies(a,2),'Recipient'):a
  need(recipient)
  if(!b('1a'))infect(t)
  r.place(a,'Egg',[],2,{end:true,who:t.id,recipient:recipient.id,amount:(b('1a')?3:b('1b')?1:2)+Number(b('3a')),spores:b('1b'),root:b('2b'),only:b('3a')?pick(['heal','shield'],'Block'):null,pass:b('3b')})
  break
 }
 case 'vector':{
  need(canWalk(a))
  if(b('3a'))r.r=4
  if(b('3b'))r.cost++
  const p=tile(p=>free(p)&&D(a,p)>=2&&line(a,p)),d=line(a,p),passed=[]
  for(let q=add(a.position,d);!eq(q,p);q=add(q,d))if(isCrew(at(q)))passed.push(at(q))
  const foes=passed.filter(t=>t.team!==a.team)
  if(b('2a')){const u=pick(passed.filter(t=>t.team===a.team),'Shield');need(u);shield(u)}
  for(const t of b('3a')?foes.slice(-1):foes.slice(0,b('2a')?1:2)){
   if(!b('1a'))hit(a,t,b('1b')&&t.spores?2:1)
   if(!b('1b'))infect(t,b('1a')?2:1)
  }
  if(isCrew(a)){
   r.land(a,p)
   if(b('2b')&&a.position){const v=pick(enemies(a,1),'Push');if(v){push(a,v);hit(a,a)}}
   if(has(a,'3a')&&isCrew(a))r.wings(a,r.origin,D(p,r.origin))
   if(b('3b')&&canWalk(a)&&free(r.origin))r.land(a,r.origin)
  }
  break
 }
 case 'lichen':{
  if(b('2a'))r.r=1
  if(b('2b')){r.r=4;r.noMove(a)}
  const t=target(allies(a))
  if(b('2a'))r.cleanse(t)
  if(b('3a')){if(!b('2b'))r.noMove(a);r.step(t)}
  if(b('3b'))r.noAttack(a)
  if(!b('1b'))shield(t,b('1a')?3:2)
  r.place(a,'Shared skin',[],2,{who:t.id,left:b('1a')?0:b('1b')?2:1,infect:b('3b')})
  break
 }
 case 'cordyx':{
  if(b('2a')){r.r=4;r.cost++}
  if(b('2b')){r.r=1;r.cost--}
  const t=target(enemies(a),u=>u.spores>=2&&canWalk(u))
  if(b('3a'))strip(t,2)
  t.spores=b('1a')?1:0
  const visited=[t.position]
  for(let i=0;i<(b('1b')?0:b('1a')?1:2)&&canWalk(t);i++){
   const p=pick(r.beside(t,p=>!visited.some(q=>eq(p,q))),'Force',true)
   if(!p)break
   visited.push(p);r.land(t,p)
   if(r.stopped.has(t.id))break
  }
  if(isCrew(t)&&!b('3a')){
   const victims=r.order(allies(t,1),b('1b')?2:1,'Strike',true)
   for(const v of victims)if(isCrew(t))hit(t,v,1,{forced:true})
  }
  if(b('3b')){root(t);root(a)}
  break
 }
 case 'gulper':{
  need(!a.m.passenger)
  if(b('2a')){r.r=2;r.noAttack(a)}
  const t=target(allies(a),u=>!E.carries(s,u)&&!u.m?.passenger)
  const f=r.place(a,'Passenger',[],b('1b')?0:2,{end:b('1b'),who:t.id,range:b('2b')&&a.basicMoveTurn!==turn()?2:1,clean:b('1a'),push:b('3b')})
  a.m.passenger=t.id;t.inside=a.id;t.position=null
  if(b('3a')){shield(a,2);a.m.bound=true}
  break
 }
 case 'nightcap':{
  if(b('2b'))r.cost--
  const t=target(enemies(a),u=>u.spores>0,'From'),v=target(enemies(a),u=>u!==t&&u.spores<3&&D(u,t)<=(b('2a')?3:b('2b')?1:2),'To')
  const n=pick([1,2].filter(n=>n<=t.spores&&n<=3-v.spores),'Spores')
  t.spores-=n;infect(v,n)
  if(v.spores===3){
   if(b('1a'))r.place(a,'Bloom',[],2,{who:v.id,spread:!b('2a')})
   else{
    r.burst(a,v,b('1b')?1:3,!b('2a'))
    if(b('1b')&&isCrew(a))heal(pick(allies(a,3),'Heal'),2)
   }
  }else if(b('3a'))infect(t)
  if(b('3b')&&canWalk(a)){r.noAttack(a);r.step(a)}
  break
 }
 default:need(false)
 }
}
