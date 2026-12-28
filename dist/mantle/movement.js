export function canCross(s,u,occ,p){
 if(!s.mantle||occ.team===u.team||occ.isGeneral||occ.isBuilding)return false
 return u.characterId==='nightcap'&&u.training?.hooks?.['mantle.nightcap.3.b']&&u.basicJabTurn!==s.globalTurn||
  u.characterId==='outrider'&&u.training?.hooks?.['mantle.outrider.2.a']&&u.m?.route?.some(q=>q.q===p.q&&q.r===p.r)
}
export const movement={
 beforeWalk(u){
  const {E,s,c}=this
  E.need(!u.stasis&&(!u.m?.cement||u.m.cement.walk)&&!u.m?.bound)
  if(c.type==='basic'&&c.action==='step'&&u===this.a&&!this.walked){
   this.walked=true;this.paid=u
   E.need(!(u.characterId==='tick'&&E.has(u,'3b')&&u.m.latch))
   if(u.characterId==='skiff'&&E.has(u,'1a')&&this.opt('Before moving')){this.berth(u,0);this.preBerth=true}
  }
 },
 cross(u,occ,p){
  if(this.paid!==u||!canCross(this.s,u,occ,p))return false
  if(u.characterId==='nightcap')u.basicJabTurn=this.turn()
  else u.m.noBonus=this.turn()
  return true
 },
 entry(u,from,opts){
  const {s,E,at,shield,heal,hit,mark,strip,root,chill,infect,thaw,pick,turn,allies,canWalk,near,D}=this
  if(!u.position||u.isGeneral)return
  if(from&&!E.eq(from,u.position)){
   const m=E.stat(u)
   m.moved=turn();delete m.hidden
   m.distance=(m.distanceTurn===turn()?m.distance:0)+D(from,u);m.distanceTurn=turn()
   if(this.card&&!this.following)this.moves.set(u,this.moves.get(u)||from)
   const round=this.field(u,'Slow round')
   if(round?.moving){
    round.tiles=round.tiles.map(p=>({q:p.q+u.position.q-from.q,r:p.r+u.position.r-from.r}))
    round.origin={...u.position}
   }
  }
  const tile=u.position,fields=E.fields(s,tile).sort((x,y)=>(y.kind==='Pack')-(x.kind==='Pack')||(x.team!==s.activeTeam)-(y.team!==s.activeTeam)||(this.get(x.owner)?.m?.seq||0)-(this.get(y.owner)?.m?.seq||0))
  const basic=this.paid===u
  for(const f of fields){
   if(!u.position||!E.eq(u.position,tile)||!s.mantle.fields.includes(f))break
   const a=this.get(f.owner),enemy=u.team!==f.team
   switch(f.kind){
   case 'Pack':
    if(enemy&&f.protected&&!f.trap||!enemy&&u===a&&!f.self)break
    this.drop(f)
    if(enemy){if(f.trap)hit(a,u)}
    else if(u===a)shield(u)
    else if(f.ready)this.ready(u,'step')
    else{shield(u,f.heal||f.protected?1:2);if(f.heal)heal(u)}
    break
   case 'Trail trap':if(enemy){this.drop(f);hit(a,u)}break
   case 'Spill':if(enemy&&opts.voluntary){this.drop(f);this.stopped.add(u.id)}break
   case 'Snare':
    if(f.armed>turn())break
    if(enemy){
     this.drop(f)
     if(f.mark)mark(u,a)
     else if(f.stop){if(basic)this.stopped.add(u.id)}
     else if(u.shield)strip(u);else hit(a,u)
    }else if(u===a&&f.self&&this.opt('Collect snare',a)){this.drop(f);shield(a)}
    break
   case 'Bait':
    if(!enemy&&!f.ally)break
    this.drop(f);this.stopped.add(u.id)
    if(!enemy)heal(u)
    else if(f.hurt)hit(a,u)
    else{
     heal(u,f.strong?2:1)
     if(f.mark)mark(u,a)
     else{root(u);if(f.strong)u.m.noJab=u.root?.untilOwnerTurn}
    }
    break
   case 'Deadfall':
    if(basic&&(enemy||!f.allies))this.stopped.add(u.id)
    if(enemy&&f.harm)hit(a,u)
    break
   case 'Double':
    this.drop(f)
    if(enemy&&f.mark)mark(u,a)
    break
   case 'Hole':
    if(turn()<f.armed)break
    if(enemy){
     this.drop(f)
     if(!f.safe&&(!f.forced||!opts.voluntary))hit(a,u,f.forced?2:1)
     chill(u,f.double?2:1,a)
     if(!f.double)this.stopped.add(u.id)
    }else if(f.exit&&canWalk(u)&&a.position){
     const p=pick(this.beside(a),'Exit',true,u)
     if(p){this.drop(f);this.land(u,p);this.stopped.add(u.id)}
    }
    break
   case 'Beacon':{
    if(enemy){if(f.enemy){this.drop(f);chill(u,1,a)}break}
    if(!from)break
    const candidates=allies(u,2)
    this.drop(f)
    if(f.self){shield(u);break}
    for(let i=0;i<(f.pair?2:1)&&candidates.length;i++){
     const t=pick(candidates,'Light',false,u)
     candidates.splice(candidates.indexOf(t),1)
     if(f.thaw)thaw(t);else shield(t,f.pair?1:2)
    }
    break
   }
   }
  }
 },
 afterWalk(u,start,path){
  if(!u.position||u.isGeneral||!path.length){if(this.paid===u)this.paid=null;return}
  const {E,s,D,at,heal,hit,infect,shield,turn,root,mark,pick,allies,enemies,strip,canWalk}=this
  const basic=this.paid===u
  if(basic)this.paid=null
  for(const f of E.fields(s,u.position)){
   if(f.kind!=='Nectar')continue
   this.drop(f)
   const enemy=u.team!==f.team
   if(!f.harm)heal(u,!enemy&&f.sweet?2:1)
   if(enemy){infect(u,f.sweet?1:2);if(f.harm)hit(this.get(f.owner),u);if(f.extra)this.step(u)}
   else if(f.extra)shield(u)
  }
  if(!E.isCrew(u))return
  this.follow(u,path.at(-2)||start,false)
  this.ending(u)
  if(!basic||!E.isCrew(u))return
  const m=E.stat(u),k=u.characterId,has=x=>E.has(u,x),n=path.length
  m.basicSteps=n;m.basicTurn=turn()
  if(k==='tappet'&&!m.wheel&&(D(u,start)>=2||has('1b')&&D(u,start)===1&&allies(u,1).length))m.wheel=turn()+(has('3a')?2:0)
  if(k==='vector')this.wings(u,start,n)
  if(k==='teasel'&&!this.used(u)&&n>=2){
   let p=start
   if(has('2a')&&n===E.speed(u))p=pick([start,...path.slice(0,-1)],'Snare')
   this.snare(u,p);this.spend(u)
  }
  if(k==='juniper'&&m.rations&&!this.used(u)){
   const patients=allies(u,has('2a')&&u.basicJabTurn!==turn()?2:1).filter(v=>v.health<E.max(v))
   if(has('2b')&&u.health<E.max(u))patients.push(u)
   if(patients.length){
    const t=pick(patients,'Ration');this.spend(u);m.rations--
    if(has('1a')&&t.mark&&this.opt('Remove Mark'))t.mark=null
    else if(has('1b')&&!t.shield&&this.opt('Shield'))shield(t)
    else heal(t)
    if(has('3a')&&m.rations&&t!==u&&D(t,u)===1){
     const v=pick(patients.filter(v=>v!==t&&v!==u&&D(v,u)===1),'Second ration',true)
     if(v){m.rations--;heal(v)}
    }
   }
  }
  if(k==='yarrow'&&!this.used(u)){
   const shift=has('2a')&&u.basicJabTurn!==turn()&&this.opt('Shift double')
   const p=pick(shift?this.beside(start):[start],'Double',!shift)
   if(p){
    if(shift)this.noAttack(u)
    this.spend(u);this.place(u,'Double',[p],2,{end:!has('1a'),mark:has('1a'),enemyWall:has('1b'),hp:has('1b')?1:0})
   }
  }
  if(k==='outrider'&&m.route)for(const p of path){
   const i=m.route.findIndex(q=>E.eq(p,q))
   if(i>=0)m.route.length=i+1
   else if(m.route.length<5)m.route.push({...p})
  }
  if(k==='sprat'&&has('2b'))this.huddle(u)
  if(k==='skiff'&&!this.preBerth)this.berth(u,n)
  if(k==='lancet'&&n===2&&(this.line(start,u)&&D(start,u)===2||has('1a'))){m.lancet=turn();m.bent=!this.line(start,u)}
  this.guide(u,false)
  const h=this.foe(u,'hickory')
  if(h&&s.activeTeam!==h.team){
   const reach=E.has(h,'3a')&&!h.shield?2:1,extra=E.has(h,'3b')&&!h.m.twice&&this.used(h)&&h.m.first!==u.id
   if(D(h,start)<=reach&&D(h,u)>reach&&(!this.used(h)||extra)){
    if(extra)h.m.twice=true
    this.spend(h);h.m.first=u.id
    if(E.has(h,'1a'))strip(u)
    else if(E.has(h,'1b'))mark(u,h)
    else if(!E.has(h,'2a')||!this.step(h,p=>D(p,u)<D(h,u)))hit(h,u)
   }
  }
  if(m.burr&&E.isCrew(u)){
   const a=this.get(m.burr.owner),f=m.burr;delete m.burr
   const t=E.has(a,'2a')&&pick(allies(u,1),'Transfer burr',true,a)
   if(t)t.m.burr=f
   else if(E.has(a,'3a')&&this.step(a))return
   else if(f.strip)strip(u,2);else if(!f.slow)hit(a,u)
  }
 },
 snare(u,p){
  const h=k=>this.E.has(u,k)
  this.place(u,'Snare',[p],h('2b')?4:2,{end:true,stop:h('1b'),mark:h('1a'),self:h('3a'),armed:this.turn()+Number(h('2b'))})
 },
 wings(u,start,n){
  if(this.used(u))return
  const {E,D,enemies,pick,strip,infect,shield,turn}=this
  const origins=enemies(u).filter(v=>v.spores&&D(start,v)===1)
  const valid=v=>enemies(u,1).filter(t=>t!==v||E.has(u,'2a')&&n===3)
  const from=pick(origins.filter(t=>valid(t).length),'Source')
  if(!from)return
  const t=pick(valid(from),'Wings')
  this.spend(u)
  if(E.has(u,'1a'))strip(t)
  else if(E.has(u,'1b')&&from!==t&&t.spores<3&&this.opt('Transfer')){
   const count=pick([1,2].filter(v=>v<=from.spores&&t.spores+v<=3),'Spores');from.spores-=count;infect(t,count)
  }else infect(t)
  if(E.has(u,'2b')&&this.opt('Cleanse')){this.cleanse(u);this.noAttack(u)}
  if(E.has(u,'3b')&&this.opt('Shield')){shield(u);u.m.slow=turn()+2}
 },
 guide(u,card){
  const {E,D,s,allies,enemies,turn,pick,push}=this,a=this.unit(u.team,'aurora')
  if(!a||a===u||this.used(a)||E.has(a,'1b')!==card||D(a,u)!==(E.has(a,'1a')?1:2))return
  this.spend(a)
  let v=u
  if(E.has(a,'3a')){
   const others=allies(u),d=Math.min(...others.map(t=>D(t,u)))
   v=pick(others.filter(t=>D(t,u)===d),'Guide',true,a)||u
  }
  if(E.has(a,'3b')){const t=pick(enemies(u,1),'Push',true,a);if(t){push(a,t,1,this.line(u,t));return}}
  for(const t of E.has(a,'2b')&&!this.moved(a)?[v,a]:[v])t.m.guide={mark:E.has(a,'2a'),until:turn()+2}
 },
 berth(u,n){
  if(this.used(u))return
  const {E,s,allies,pick,turn,shield,chill,thaw}=this,h=k=>E.has(u,k)
  const t=pick(allies(u,n===1&&h('2a')?2:1).filter(v=>v.chill||h('3a')&&E.frozen(s,v)||h('2b')&&v.health<E.max(v)),'Berth',true,u)
  if(!t)return
  this.spend(u)
  if(h('2b')&&t.health<E.max(t)&&(!E.cold(s,t)||this.opt('Shield')))shield(t)
  else if(E.frozen(s,t)){thaw(t);this.noAttack(u)}
  else if(t.chill){t.chill--;if(h('1b'))chill(u)}
  if(h('3b')&&this.opt('Guard')){t.m.pushGuard=true;this.noAttack(u)}
 },
 follow(u,prev,forced){
  const {E,turn,shield,pick,canWalk,infect}=this
  const a=this.foe(u,'tick')
  if(a?.m.latch?.who===u.id&&E.has(a,'2b')===forced){
   delete a.m.latch
   if(!canWalk(a))return
   if(E.has(a,'1a')&&this.opt('Stay',a)){shield(a);return}
   const p=E.has(a,'2a')&&pick(this.beside(u),'Follow',true,a)
   if(p||this.free(prev)){
    if(p)a.shield=0
    this.land(a,p||prev)
    if(E.has(a,'1b')&&a.health>1&&this.opt('Pay health',a)){this.spendHealth(a);infect(u)}
   }
  }
  const v=this.foe(u,'pitcher')
  if(v&&!this.used(v)&&E.has(v,'1b')===forced&&(forced||v.team!==this.s.activeTeam)){
   const holder=this.get(v.m.holder)||v
   if(!holder.position||this.D(holder,u)>(E.has(v,'2a')?2:1)||E.has(v,'2a')&&v.m.lastMove)return
   this.spend(v)
   if(E.has(v,'1a'))this.strip(u);else infect(u)
   if(E.has(v,'3b')&&!v.m.once.root){v.m.once.root=true;this.root(u);this.root(v)}
  }
 },
 forced(t,old,d){
  if(!this.E.isCrew(t))return
  this.follow(t,{q:t.position.q-d.q,r:t.position.r-d.r},true);this.ending(t)
 },
 ending(t){
  if(!this.E.isCrew(t))return
  for(const f of this.s.mantle.fields)if(f.chill&&f.team!==t.team&&
    (f.kind==='Ridge'&&this.D(t,f.tiles[0])===1||f.kind==='Fog'&&f.ends.some(id=>this.D(t,this.get(id))===1))){
   this.drop(f);this.chill(t,1,this.get(f.owner))
  }
 },
 collision(a,t,p){
  const {E,s,at,D,turn,hit,mark,root,shield}=this,v=this.unit(a.team,'tamarack'),u=at(p)
  if(!v||this.used(v)||t.team===a.team||!u&&!E.offBoard(s,p)||D(v,t)>(E.has(v,'2b')&&!this.moved(v)?4:3))return
  this.spend(v)
  if(E.has(v,'3a')&&!v.m.blockRoot&&this.opt('Root',v)){v.m.blockRoot=true;root(t)}
  else if(u?.isBuilding&&E.has(v,'1a')||E.isCrew(u)&&u.team===t.team&&E.has(v,'2a'))hit(v,u)
  else if(E.isCrew(u)&&u.team===a.team&&E.has(v,'3b'))shield(u)
  else if(E.has(v,'1b'))mark(t,v)
  else hit(v,t)
 },
 resist(a,t,kind){
  const {s,E,D,turn,hit,shield,chill}=this
  this.protectedPush=false
  if(t.stasis&&!t.stasis.displace||t.m?.cement||t.m?.bound)return true
  if(t.team===a.team||t.team===s.activeTeam)return false
  const push=kind==='push'
  if(push&&t.m?.pushGuard){delete t.m.pushGuard;return true}
  if(push&&t.characterId==='tusk'&&E.has(t,'3a')&&!t.m.once.push&&!this.used(t)){t.m.once.push=true;this.spend(t);return true}
  if(push&&!E.atTurn(t,'brace',s)&&(t.characterId==='caisson'&&E.has(t,'2a')&&t.shield||
    t.characterId==='hickory'&&E.has(t,'2b')&&!t.m.lastMove||t.characterId==='cairn'&&E.has(t,'2a')&&this.ridge(t))){
   t.m.brace=turn();if(t.characterId==='cairn')t.m.skipMove=turn()+1;return true
  }
  const v=this.unit(t.team,'solder')
  if(v&&!this.used(v)&&(t===v?!E.has(v,'1a'):E.has(v,'1a')&&D(v,t)===1)&&(kind!=='swap'||E.has(v,'3a'))&&(kind!=='pull'||!E.has(v,'1b'))){
   const nodes=[...E.alive(s,v.team),...E.structures(s,v.team).filter(b=>E.active(s,b))]
   if(nodes.filter(u=>D(u,v)===1).length>=(E.has(v,'1b')?1:2)){
    this.spend(v)
    if(E.has(v,'2a')&&D(a,v)===1&&E.isCrew(a))hit(v,a)
    if(E.has(v,'2b'))shield(v)
    if(E.has(v,'3b'))v.m.freeStep=true
    return true
   }
  }
  const w=this.unit(t.team,'breakwater')
  if(w&&(!this.used(w)||w.m.second===turn())&&(E.has(w,'1a')?t!==w&&D(t,w)<=2:D(t,w)<=1)&&!(kind==='swap'&&E.has(w,'3a'))){
   if(this.used(w))delete w.m.second
   this.spend(w)
   if(E.has(w,'3b')&&w.health>1&&this.opt('Chill',w)){this.spendHealth(w);chill(a,1,w)}
   if(E.has(w,'1b')){this.push(w,a,1,this.line(a,w),true);return false}
   this.protectedPush=E.has(w,'3a')
   return true
  }
  return false
 },
 ridge(u){return this.s.mantle.fields.find(f=>f.kind==='Ridge'&&f.team===u.team&&this.D(f.tiles[0],u)===1)}
}
