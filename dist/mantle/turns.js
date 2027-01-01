// Global turns alternate. End-of-next-owner-turn fields expire at +2,
// next rival turn effects at +1. Use deployment order for simultaneous triggers.
export const turns={
 worst(xs){
  const missing=t=>this.max(t)-t.health,n=Math.max(0,...xs.map(missing))
  return xs.filter(t=>n>0&&missing(t)===n)
 },
 release(f,ko){
  const {s,E,heal,shield,pick,thaw,turn,free,D}=this,a=this.get(f.owner),v=this.get(f.who)
  this.drop(f)
  if(!v)return
  const still=f.kind==='Stillness'
  if(still){delete a.stasis;delete v.stasis}
  else{delete a.m.passenger;delete a.m.bound}
  if(v.inside){
   delete v.inside
   const origin=still?f.tiles[0]:ko||a.position
   const spaces=E.cells(s).filter(p=>E.free(s,p)),d=Math.max(still||ko?0:f.range,Math.min(...spaces.map(p=>D(p,origin))))
   const p=pick(spaces.filter(p=>D(p,origin)<=d),'Return',false,a)
   E.need(p);v.position={...p};this.arrive(v,null)
  }
  if(!E.isCrew(v)||ko)return
  if(still){
   if(f.step){v.basicJabTurn=turn();this.step(v)}
   if(f.thaw){v.basicMoveTurn=turn();thaw(v)}
   if(f.shield){shield(v);a.basicMoveTurn=turn()}
  }else{
   if(f.clean)this.cleanse(v);else heal(v,f.end?1:2)
   if(f.push){const t=pick(this.enemies(v,1),'Push',false,a);if(t)this.push(a,t,1,this.line(v,t));v.basicJabTurn=turn()}
  }
 },
 burst(a,v,n,spread){
  if(!this.E.isCrew(v)||v.spores!==3)return
  const p=v.position;v.spores=0
  this.hit(a,v,n)
  if(spread)for(const u of this.adj(p,v.team))this.infect(u)
 },
 fire(f){
  const {E,at,hit}=this
  this.drop(f)
  const a=this.get(f.owner)
  if(!E.isCrew(a))return
  for(const t of f.tiles.map(at))if(E.isCrew(t)&&t.team!==a.team){hit(a,t,f.power);if(!f.all)break}
 },
 warning(f){
  const {E,s,at,turn,hit,pick,chill,push,thaw}=this,a=this.get(f.owner)
  this.drop(f)
  if(!E.isCrew(a))return
  let p=f.tiles[0]
  if(f.shift&&s.players[a.team].energy){
   const q=pick(this.near(p).filter(q=>!E.blocked(s,q)),'Shift',true,a)
   if(q){p=q;s.players[a.team].energy--}
  }
  if(f.thaw&&!at(p))thaw(pick(this.crew(a.team).filter(t=>this.D(t,p)<=2),'Thaw',false,a))
  for(const t of f.splash?this.adj(p,E.other(a.team)):[at(p)])if(E.isCrew(t)&&t.team!==a.team){
   if(!f.cold)hit(a,t,(f.splash?1:2)-Number(f.end))
   chill(t,f.cold?2:1,a)
   if(f.push)push(a,t)
  }
 },
 expire(f){
  const {s,E,turn,root,shield,hit,at,pick,free,D}=this,a=this.get(f.owner),u=this.get(f.who)
  if(!s.mantle.fields.includes(f))return
  if(f.kind==='Slow round'&&f.delay&&this.opt('Delay',a)){f.delay=false;f.expires+=2;return}
  this.drop(f)
  switch(f.kind){
  case 'Slow round':this.fire(f);break
  case 'Warning':this.warning(f);break
  case 'Bloom':this.burst(a,u,4,f.spread);break
  case 'Passenger':case 'Stillness':this.release(f);break
  case 'Egg':if(f.root)root(u);break
  case 'Beacon':if(f.unused)shield(a);break
  case 'Terms':if(f.shield&&!f.triggered){shield(a);shield(u)}break
  case 'Fog':if(f.shield&&!f.enemy)for(const id of f.ends)shield(this.get(id));break
  case 'Plate':if(f.return&&this.canWalk(a)&&D(a,f.tiles[0])<=2&&free(f.tiles[0])&&this.opt('Return',a))this.land(a,f.tiles[0]);break
  }
 },
 early(){
  const {s,turn}=this
  for(const f of s.mantle.fields)if(!f.end&&f.expires<=turn()&&['Stillness','Warning'].includes(f.kind))this.expire(f)
  for(const v of this.crew()){
   if(v.m.cement?.until<=turn())delete v.m.cement
   if(v.m.guide?.until<=turn())delete v.m.guide
  }
 },
 start(){
  const {s,E,turn,shield,heal,mark,allies,enemies,pick,opt,strip,step}=this
  for(const f of s.mantle.fields)if(!f.end&&f.expires<=turn())this.expire(f)
  for(const u of this.crew()){
   const m=u.m,h=k=>E.has(u,k)
   if(u.team!==s.activeTeam){
    if(m.hold){shield(this.get(m.hold.who),m.hold.n);delete m.hold}
    continue
   }
   if(m.skipMove===turn())u.basicMoveTurn=turn()
   if(m.recover){shield(u);delete m.recover}
   if(m.freeStep){delete m.freeStep;this.step(u)}
   if(m.latch?.expires<=turn()){delete m.latch;if(h('3a'))this.step(u)}
   if(m.unseen){
    const owner=this.get(m.unseen.owner)
    if(!m.unseen.targeted&&E.has(owner,'2a'))this.step(owner)
    delete m.unseen
   }
   if(m.hidden&&h('3a')){
    const v=pick(enemies(u,2),'Reveal',true,u)
    if(v){delete m.hidden;mark(v,u)}
   }
   if(u.characterId==='caisson'&&h('3b')&&u.shield&&opt('Spend shield',u)){strip(u);m.speed=turn()}
   if(u.characterId==='cordyx'&&!h('3a'))this.strings(u)
   if(u.characterId==='sumac'&&h('2b')&&m.spoils===2){
    const t=pick(enemies(u,2),'Mark',true,u)
    if(t){m.spoils--;mark(t,u)}
   }
   if(u.characterId==='yarrow'&&h('2b')&&this.field(u,'Double')&&opt('Recall',u)){this.drop(this.field(u,'Double'));shield(u)}
   if(u.characterId==='outrider'){
    if(m.route&&h('2b')&&opt('Fold trail',u)){delete m.route;shield(u);continue}
    if(!m.route){
     const p=h('1a')&&pick(this.beside(u),'Trailhead',true,u)
     if(p)m.noBonus=turn()
     m.route=[{...p||u.position}];m.routeEnd=turn()+2
    }
    if(h('3a')){
     const v=pick(allies(u).filter(t=>m.route.some(q=>E.eq(t.position,q))),'Share route',true,u)
     if(v){m.noBonus=turn();v.m.speed=turn()}
    }
   }
   if(u.characterId==='brume'&&h('1b'))m.protect=pick(allies(u,1),'Protect',false,u)?.id||null
  }
  for(const f of s.mantle.fields)if(f.team===s.activeTeam&&f.kind==='Deadfall'&&f.shift){
   f.shift=false;const p=pick(this.beside(f.tiles[0]),'Shift',true,this.get(f.owner));if(p)f.tiles=[p]
  }
 },
 end(){
  const {s,E,turn,shield,heal,hit,mark,infect,chill,pick,opt,allies,enemies,strip}=this
  for(const u of this.crew(s.activeTeam)){
   if(!E.isCrew(u))continue
   const m=u.m,k=u.characterId,h=x=>E.has(u,x),moved=this.moved(u),attacked=m.jab===turn(),stepped=u.basicMoveTurn===turn(),foes=enemies(u,1)
   if(m.wheel<=turn())delete m.wheel
   if(m.breath&&m.breath.until<=turn())delete m.breath
   if(m.saved<=turn())delete m.saved
   if(m.hidden<=turn())delete m.hidden
   delete m.pierce
   if(k==='caisson'&&(!moved||h('1b')&&m.basicTurn===turn()&&m.distance===1)){
    const enemy=h('2b')&&pick(enemies(u,2),'Mark',true,u)
    if(enemy)mark(enemy,u)
    else shield(h('1a')&&pick(allies(u,1),'Share',true,u)||u,h('3a')&&!attacked?2:1)
   }
   if(k==='barnacle'&&m.skipFeed!==turn()&&(!moved||h('3a')&&!attacked)){
    const patients=this.worst(allies(u,h('1b')?1:2))
    const self=h('1a')&&u.health<E.max(u)&&opt('Heal self',u)
    const v=self?u:pick(patients,'Patient',false,u)
    if(v){
     const t=pick(enemies(u,h('1b')?2:1).filter(t=>t.spores),'Feed',false,u)
     if(t){
      t.spores--
      if(self)m.skipMove=turn()+2
      if(h('2a')&&opt('Cleanse',u))this.cleanse(v)
      else if(h('2b')&&foes.length>=2&&opt('Shield',u))shield(v)
      else{
       heal(v)
       if(h('3b')&&t.spores){const w=pick(allies(u,2).filter(x=>x!==v&&x.health<E.max(x)),'Second patient',true,u);if(w){t.spores--;heal(w);m.skipFeed=turn()+2}}
      }
     }
    }
   }
   if(k==='pitcher'){
    if(h('2b'))m.holder=pick(allies(u,2),'Rim',true,u)?.id||null
    if(h('3a')&&!m.once.ate){const t=pick(foes.filter(t=>t.spores===3),'Consume',true,u);if(t){t.spores=0;heal(u,2);m.once.ate=true}}
   }
   if(k==='cordyx'&&h('3a'))this.strings(u)
   if(k==='nightcap'&&(m.damage!==turn()||h('3a')&&!m.once.veil&&opt('Veil',u))){
    if(m.damage===turn())m.once.veil=true
    const v=h('1b')&&pick(allies(u,1),'Shelter',true,u)||u
    v.m.unseen={owner:u.id,range:h('1a')&&!stepped?1:2}
   }
   if(k==='bracken'&&!attacked&&m.card!==turn()&&(!moved||h('1a')&&m.distance===1&&m.basicTurn===turn())&&(!h('1b')||!foes.length)){
    m.hidden=turn()+2
    if(h('2a')&&u.shield){strip(u,3);heal(u)}
    if(h('2b'))shield(u)
   }
   if(k==='outrider'&&m.routeEnd<=turn()){
    if(h('3b')&&!m.extended&&opt('Keep trail',u)){m.extended=true;m.routeEnd+=2}
    else delete m.route
   }
   if(k==='tusk'&&h('2b')&&!stepped)m.spore=turn()+1
   if(k==='sprat'&&!h('2b'))this.huddle(u)
   if(k==='sextant'&&h('3b')&&!attacked)m.bearing=turn()+2
   if(k==='brume'){
    if(h('2a')){const t=pick(foes,'Chill',true,u);if(t){chill(t,1,u);m.off=turn()+1}}
    if(h('2b')&&!moved&&this.step(u))m.off=turn()+1
   }
   if(k==='hush'&&!attacked&&(!h('1a')||!stepped)){
    const t=h('2a')&&pick(allies(u,1),'Share breath',true,u)||u
    if(h('1b'))t.m.speed=turn()+2
    else t.m.breath={until:turn()+(h('3b')?4:2),pierce:h('1a'),cold:h('2b'),shield:h('3a')}
    if(h('3b'))m.skipMove=turn()+2
   }
   if(k==='breakwater'&&h('2a')&&!stepped)m.second=turn()+1
   m.lastMove=stepped
  }
  for(const u of this.crew())if(u.m.burr?.expires<=turn())delete u.m.burr
  for(const f of s.mantle.fields)if(f.end&&f.expires<=turn())this.expire(f)
 },
 strings(u){
  const {E,turn,allies,enemies,pick,shield,hit,push,infect}=this,h=k=>E.has(u,k)
  const t=pick(enemies(u,h('3a')?2:h('1a')?1:3).filter(v=>v.spores>=(h('1a')?2:3)&&allies(v,1).length),'Host',false,u)
  if(!t)return
  if(h('3b')&&this.opt('Shield',u)){shield(u,2);return}
  const v=pick(allies(t,1),'Victim',false,u)
  if(h('2a')&&this.opt('Push',u))push(t,v)
  else if(h('2b')&&this.opt('Spore',u))infect(v)
  else hit(t,v,1,{forced:true})
  if(h('1b')){hit(u,t);t.spores=Math.max(0,t.spores-2)}
 },
 huddle(u){
  const {E,s,turn,allies,enemies,shield,pick}=this,h=k=>E.has(u,k)
  const xs=allies(u,1)
  if(h('3b'))xs.push(...E.alive(s,u.team).filter(v=>v.isGeneral&&this.D(u,v)===1))
  if(h('1b')?enemies(u,1).length!==1:xs.length!==(h('1a')?2:1))return
  if(u.shield){if(!h('3a'))return;u.m.skipMove=turn()+2}
  shield(h('2a')&&pick(xs.filter(E.isCrew),'Share',true,u)||u)
 },
 attackField(a,p,range=this.E.jabRange(a)){
  const {E,s,D,turn,hit}=this,f=E.onMap(s,p)
  E.need(f&&D(a,p)<=range&&E.los(s,a.position,p)&&!(f.kind==='Double'&&f.team===a.team))
  f.hp-=E.jabPower(a);E.stat(a).jab=turn()
  if(f.hp<=0){this.drop(f);if(f.explode)for(const t of this.adj(p))hit(this.get(f.owner),t)}
 },
 orderAction(){
  const {a,s,E,c,turn,pick,shield,mark}=this
  E.need(E.isCrew(a)&&a.team===s.activeTeam&&!E.frozen(s,a)&&a.m.command!==turn())
  a.m.command=turn()
  const m=a.m,k=a.characterId,f=s.mantle.fields.find(f=>f.owner===a.id&&f.kind===c.kind)
  if(c.kind==='Plan'){
   const options=['first','decline',...this.crew().map(v=>v.id),...this.beside(a).map(E.key)]
   E.need(options.includes(c.plan));m.plan=c.plan;this.notes.push('Reaction '+c.plan);return
  }
  if(c.kind==='Burr'&&k==='cleaver'&&E.has(a,'3b')&&!m.removed){
   const t=this.crew().find(v=>v.m.burr?.owner===a.id);E.need(t);delete t.m.burr;mark(t,a);m.removed=true
  }else if(c.kind==='Cement'&&m.cement?.release&&a.shield){a.shield=0;delete m.cement}
  else if(c.kind==='Cable'&&f?.pull){const v=this.get(f.ends[1]);E.need(E.isCrew(v)&&this.line(v,a));this.drop(f);this.push(a,v,1,this.line(v,a),true)}
  else if(c.kind==='Deadfall'&&f?.take&&this.D(a,f.tiles[0])===1){this.drop(f);shield(a)}
  else if(c.kind==='Ridge'&&f?.take){const t=pick(this.adj(f.tiles[0],a.team).filter(v=>v!==a),'Shield');E.need(t);this.drop(f);shield(t)}
  else if(f?.shift&&['Bait','Beacon'].includes(f.kind)){
   if(f.kind==='Beacon')E.need(f.expires===turn())
   const p=pick(E.cells(s).filter(p=>this.free(p)&&!this.home(p)&&this.D(p,f.tiles[0])<=(f.kind==='Bait'?1:2)&&!E.eq(p,f.tiles[0])),'Shift')
   E.need(p);this.pay(1);f.tiles=[p];f.shift=false
  }else E.need(false)
  this.notes.unshift(c.kind)
 }
}
