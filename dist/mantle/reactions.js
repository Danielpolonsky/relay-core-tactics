export const reactions={
 allowed(a,t,basic){
  const {D,E,s,turn}=this
  if(!t?.position||t.stasis)return false
  if(t.team===a.team)return true
  const d=D(a,t),mist=this.unit(t.team,'brume')
  if(t.m?.hidden&&d>1||t.m?.unseen&&d>t.m.unseen.range)return false
  if(mist&&!(mist.m.off>=turn())&&(E.has(mist,'1b')?mist.m.protect===t.id&&D(mist,t)===1:t===mist)){
   if(!basic&&!a.isGeneral&&d>(E.has(mist,'3b')&&!mist.shield?1:2)||basic&&E.has(mist,'1a')&&!this.moved(mist)&&d>=2)return false
  }
  return !s.mantle.fields.some(f=>f.kind==='Fog'&&d>1&&f.ends.includes(f.enemy?a.id:t.id))
 },
 direct(a,t,basic){
  const {E,infect}=this
  E.need(this.allowed(a,t,basic),'Protected target')
  if(t.team===a.team)return
  if(t.m?.unseen){
   t.m.unseen.targeted=true
   const v=this.get(t.m.unseen.owner)
   if(E.has(v,'2b')&&E.isCrew(a)){infect(a);delete t.m.unseen}
  }
  if(t.m?.hidden&&E.has(t,'3b')&&!t.m.escape&&this.opt('Escape',t)){delete t.m.hidden;t.m.evade=true}
 },
 before(a,def){
  const {s,c,E,turn}=this
  E.need(!a.stasis&&!E.atTurn(a,'finished',s))
  if(!E.isCrew(a))return
  const m=E.stat(a)
  this.origin={...a.position}
  this.hidden=!!m.hidden
  if(c.action==='jab')E.need(!a.root||!(m.noJab>=s.players[a.team].turnsStarted))
  if(c.action==='step')E.need(m.skipMove!==turn())
  if(this.card||c.action==='jab'||c.action==='step')delete m.hidden
  if(this.card)m.card=turn()
  if(c.action==='jab'&&a.characterId==='gulper'&&E.has(a,'1b')){
   const t=this.get(c.targetId)
   if(E.isCrew(t)&&t.team!==a.team&&!E.alive(s,t.team).some(v=>this.D(t,v)===1)&&this.step(a,p=>this.D(p,t)<this.D(a,t)))this.stalk=true
  }
  if(a.characterId==='brume'&&this.card&&E.has(a,'3a')&&this.opt('Extend range')){m.off=turn();this.extended=true}
 },
 alternate(a,t,def,reach,ctx){
  const {s,E,c,D,allies,pick,turn}=this
  if(c.action==='jab'&&!this.used(a)&&D(a,t)<=reach&&(a.characterId==='parallax'||a.characterId==='fresnel'&&E.has(a,'3a'))){
   const xs=allies(a,a.characterId==='parallax'&&E.has(a,'1a')?2:1).filter(v=>E.los(s,v.position,t.position))
   const witness=pick(xs,'Spotter',E.los(s,a.position,t.position))
   if(witness){
    this.spend(a);this.spotter=witness
    if(a.characterId==='parallax'&&E.has(a,'1b')){ctx.retaliation=true;this.noMove(a)}
    return true
   }
  }
  if(!this.card)return false
  if(this.extended&&D(a,t)<=reach+1&&E.los(s,a.position,t.position))return true
  const f=s.mantle.fields.find(f=>f.kind==='Forward'&&f.team===a.team&&f.owner!==a.id)
  if(!f||!E.isCrew(t)||c.targetIds||f.support!==(a.team===t.team))return false
  const e=def.effect
  if(!f.support&&!['damage','pulse','primer','consume_signal','ricochet','grapple','lunge','backstep'].includes(e.handler)&&!(e.target==='enemy'&&e.ops?.some(o=>o.type==='hit')))return false
  const exit=pick(f.ends.map(this.get).filter(v=>v!==a&&E.isCrew(v)&&D(v,t)<=(f.ends.length>1?2:reach)&&E.los(s,v.position,t.position)),'Exit',true)
  if(!exit)return false
  this.forward={f,exit,t}
  this.drop(f);return true
 },
 after(a,def){
  const {s,c,E,turn,allies,mark,shield,strip,pick,root,D,hit}=this
  if(this.forward){
   const {f,exit,t}=this.forward
   if(f.tag){mark(t,exit);mark(exit,t)}
   if(f.step&&t.position)this.step(exit,p=>D(p,t)>D(exit,t))
  }
  if(this.card){
   this.following=true
   for(const [u,from] of this.moves)if(E.isCrew(u)){
    const g=this.unit(u.team,'gantry')
    if(g&&g!==u&&!this.noCradle&&!this.used(g)&&(g.team===s.activeTeam||E.has(g,'3a'))&&D(u,g)<=(E.has(g,'2b')&&g.basicMoveTurn!==turn()?2:1)){
     this.spend(g)
     if(E.has(g,'2a')&&u.shield===3)g.mark=null
     if(E.has(g,'1a')&&this.opt('Heal',g))this.heal(u)
     else if(E.has(g,'1b')&&this.opt('Keep shield',g))shield(g)
     else if(E.has(g,'3b')&&this.opt('Power',g))u.power=(u.power||0)+1
     else shield(u)
    }
    this.guide(u,true)
   }
   const gy=this.unit(s.activeTeam,'gyre')
   if(gy&&!this.used(gy)){
    const radius=E.has(gy,'1a')?2:1
    const xs=[...this.moves].filter(([u,p])=>E.isCrew(u)&&u!==gy&&(u.team!==gy.team||E.has(gy,'2a'))&&(D(gy,u)===radius)!==(D(gy,p)===radius)).map(([u])=>u)
    const v=pick(xs,'Centrifuge',false,gy)
    if(v){
     this.spend(gy)
     if(v.team===gy.team)shield(v)
     else if(E.has(gy,'2b')&&this.opt('Root')){root(gy);root(v)}
     else if(E.has(gy,'1b'))strip(v);else mark(v,gy)
     if(E.has(gy,'3a')&&gy.basicMoveTurn!==turn())this.step(gy)
     if(E.has(gy,'3b'))gy.m.pierce=v.id
    }
   }
   const cb=this.unit(s.activeTeam,'crossbar')
   if(cb&&!this.used(cb)&&(E.has(cb,'1b')||E.powered(s,cb))){
    const nodes=E.circuit(s,cb).filter(E.isCrew)
    const src=pick([...new Set(this.grants)].filter(t=>nodes.includes(t)&&t.shield),'Transfer from',true,cb)
    if(src){
     this.spend(cb)
     const marks=E.has(cb,'2a')&&nodes.filter(t=>t.mark)
     if(marks?.length&&this.opt('Move Mark')){
      const from=pick(marks,'From'),to=pick(nodes.filter(t=>!t.mark),'To');E.need(to);to.mark=from.mark;from.mark=null
     }else{
      const v=pick(this.crew(cb.team).filter(t=>t!==src&&t.shield<3&&(E.has(cb,'1b')?t===cb:nodes.includes(t)||E.has(cb,'1a')&&D(t,cb)<=2)),'Recipient')
      E.need(v)
      const n=E.has(cb,'2b')&&src.shield>1&&v.shield<2&&this.opt('Transfer two')?2:1
      if(n===2)this.noAttack(cb)
      strip(src,n)
      if(E.has(cb,'3a')&&this.opt('Hold'))cb.m.hold={who:v.id,n}
      else{shield(v,n);if(E.has(cb,'3b'))this.step(v)}
     }
    }
   }
  }
  if(c.action==='jab'||this.card&&this.dealt){
   for(const f of s.mantle.fields)if(f.kind==='Fog'&&!f.enemy&&f.ends.includes(a.id)){
    if(f.survive){f.survive=false;a.m.skipMove=turn()+2}else this.drop(f)
   }
  }
  for(const f of s.mantle.fields)if(f.kind==='Terms'&&f.who===a.id&&E.isCrew(a)){
   const k=c.action==='step'?'move':c.action==='jab'?'jab':this.card&&f.card?this.pick(['move','jab'].filter(k=>f[k]),'Penalty'):null
   if(!k||!f[k])continue
   const v=this.get(f.owner),n=f[k];f[k]=0;f.triggered=true
   if(k==='move')this.chill(a,n,v);else hit(v,a,n)
   if(f.push){f.push=false;this.push(v,a)}
  }
 },
 jab(a,t,n,ctx){
  const {E,s,D,turn,allies,shield,strip,mark,chill,heal,infect,push,pick,opt}=this
  const k=a.characterId,h=x=>E.has(a,x),crew=E.isCrew(t),p=t.position,dist=D(a,t),shieldBefore=t.shield,hp=t.health,infected=!!t.spores
  const m=E.stat(a),first=m.jab!==turn()
  m.jab=turn()
  let skip=false,shove=false,recoil=false,focus=false,fly=false
  const pierce=n=>ctx.pierce=Math.max(ctx.pierce||0,n)
  if(m.breath&&crew){
   const f=m.breath;delete m.breath
   if(f.pierce)pierce(1)
   if(f.cold)chill(t);else n++
  }
  if(k==='tappet'&&m.wheel){
   delete m.wheel
   if(crew&&(!h('1a')||t.health<=4)||h('1a')&&t.isBuilding){
    fly=true
    if(h('2a')&&opt('Shield'))shield(a)
    else if(h('2b')&&crew&&opt('Push'))shove=true
    else n++
   }
  }
  if(k==='fresnel'&&crew&&(dist===2||dist===1&&h('1a'))){
   focus=true
   const double=h('2b')&&a.basicMoveTurn!==turn()&&opt('Strip two')
   if(double)this.noMove(a)
   const lost=strip(t,double?2:1)
   if(lost&&h('2a')&&m.stole!==turn()){m.stole=turn();shield(a,lost)}
   if(lost&&h('3b'))t.m.denyShield=turn()+2
  }
  if(k==='parallax'&&this.spotter&&crew){
   if(h('3b')&&this.spotter.basicJabTurn===turn()&&opt('Ready spotter')){this.ready(this.spotter,'jab');return}
   if(h('2a')&&opt('Mark')){mark(t,a);skip=true}
   if(h('3a')&&!E.los(s,a.position,t.position))n++
  }
  if(k==='gyre'&&m.pierce===t.id){pierce(3);delete m.pierce}
  if(k==='longcoil'&&!this.used(a)&&(dist===2||dist===1&&h('3a'))){recoil=true;if(dist===1)n--}
  if(k==='cuckoo'&&crew){
   if(h('2b')&&t.shield&&opt('Rob')){n=Math.min(n,t.shield);strip(t,2);ctx.noHealth=true}
   if(h('3b')&&!t.shield&&infected&&opt('Push')){skip=true;shove=true}
  }
  if(k==='gulper'&&crew){
   if(first&&infected&&!this.stalk&&(h('1a')?this.adj(t,a.team).some(u=>u!==a):!E.alive(s,t.team).some(u=>D(u,t)===1)))n++
   if(h('3b')&&opt('Push')){shove=true;n--}
  }
  if(k==='sumac'&&h('1a')&&crew&&t.shield&&opt('Take Spoil'))ctx.noHealth=true
  if(k==='outrider'&&m.route&&m.noBonus!==turn()&&!this.used(a)&&D(a,m.route[0])>=(h('1b')?3:2)&&crew){
   this.spend(a);if(h('1b'))strip(t);n++
  }
  if(k==='auger'&&crew&&(t.chill||h('1a')&&E.frozen(s,t))&&opt('Cold Bore')){
   const two=h('3b')&&t.chill>=2&&opt('Bore two')
   if(E.frozen(s,t))this.thaw(t)
   else if(!h('2b')||a.basicMoveTurn===turn())t.chill-=two?2:1
   if(h('1b')&&opt('Strip')){strip(t);skip=true}
   else if(h('2a')&&opt('Push'))shove=true
   else if(h('3a')&&opt('Heal'))heal(a)
   else pierce(two?2:1)
  }
  if(k==='lancet'&&first&&crew&&m.lancet===turn()){
   if(m.bent)n--
   if(h('3a')&&opt('Guard'))m.returnCold=turn()+1
   else if(h('2b')&&opt('Pierce'))pierce(1)
   else shove=opt('Push')
  }
  if(!skip&&n>0)E.hit(s,a,t,n,true,ctx)
  const damaged=hp>t.health||shieldBefore>t.shield,alive=E.isCrew(t)
  if(!a.position)return
  if(shove&&alive){
   const d=this.line(a,p)
   if(k==='lancet'&&h('2a')&&d&&this.free(E.add(a.position,this.dir(d,3)))&&opt('Opposite'))this.land(t,E.add(a.position,this.dir(d,3)))
   else if(push(a,t)&&k==='lancet'&&h('1b')&&this.free(p)&&this.canWalk(a)&&opt('Advance'))this.walk(a,[p])
  }
  if(fly&&h('3b'))this.step(a,q=>D(q,p)>dist&&this.line(p,q))
  if(focus&&h('1b')&&!shieldBefore)mark(t,a)
  if(k==='parallax'&&this.spotter&&h('2b'))this.step(a,q=>D(q,this.spotter)<D(a,this.spotter))
  if(recoil){
   this.spend(a)
   const d=this.line(p,a)
   if(h('2a')&&crew&&opt('Push'))push(a,t)
   else if(h('2b')&&opt('Save recoil'))m.speed=turn()+2
   else{
    const v=h('3b')&&pick(allies(a,1),'Pass recoil',true)||a
    if(!this.step(v,q=>d?[d,...h('1a')?[this.dir(d,1),this.dir(d,-1)]:[]].some(x=>E.eq(q,E.add(v.position,x))):D(q,p)>dist)&&h('1b')&&opt('Shield'))shield(a)
   }
  }
  if(!crew)return
  if(k==='tick'&&first&&alive&&infected&&t.health<hp)m.latch={who:t.id,expires:turn()+(h('3b')?4:2)}
  if(k==='cuckoo'&&shieldBefore>t.shield&&!this.used(a)){
   this.spend(a)
   if(h('1b'))infect(t)
   else shield(h('1a')&&pick(allies(a,1),'Give shield',true)||a)
   if(h('3a')&&a.health>1){const v=pick(this.enemies(a,1).filter(v=>v!==t&&v.shield),'Pay health',true);if(v){this.spendHealth(a);strip(v)}}
   if(h('2a')&&this.step(a))m.finished=turn()
  }
  if(k==='gulper'&&infected){
   if(!alive&&h('2a')){shield(a,2);m.finished=turn()}
   if(!alive&&h('2b'))infect(pick(this.enemies(a,2),'Infect'))
   if(alive&&h('3a')&&t.spores&&opt('Eat')){t.spores--;heal(a)}
  }
  if(k==='cleaver'&&damaged&&alive){
   const prev=this.crew().find(u=>u.m?.burr?.owner===a.id)
   if(!prev||!h('2b')){
    if(prev)delete prev.m.burr
    t.m.burr={owner:a.id,expires:turn()+(h('2b')?4:2),strip:h('1a'),slow:h('1b')}
   }
  }
  if(k==='sumac'){
   if(shieldBefore>t.shield&&(!t.shield||ctx.noHealth)&&!this.used(a)){
    this.spend(a)
    const v=h('2a')&&pick(allies(a,1),'Share',true)
    if(v)shield(v)
    else if(h('1b')&&opt('Shield'))shield(a)
    else m.spoils=Math.min(2,(m.spoils||0)+1)
   }
   if(h('3b')&&m.spoils&&this.step(a))m.spoils--
  }
  if(k==='sextant'&&damaged&&!this.used(a)&&(m.bearing===turn()||dist===(h('1a')?1:2))&&!!this.line(a,p)!==h('1b')){
   this.spend(a)
   const effect=u=>{if(h('2a'))strip(u);else if(h('2b'))mark(u,a);else chill(u)}
   if(alive)effect(t)
   if(h('3a')&&!this.moved(a)){const v=pick(this.adj(p,t.team),'Second');if(v)effect(v)}
  }
 },
 defend(a,t,n,ctx){
  const {E,s,D,turn,chill}=this
  if(!n||!E.isCrew(t))return n
  for(const f of E.fields(s,t.position))if(f.kind==='Deadfall'&&!f.harm&&(!f.allies||f.team!==t.team)&&f.used!==turn()){
   f.used=turn();n=Math.max(1,n-1)
  }
  if(a.team===t.team)return n
  for(const f of s.mantle.fields){
   if(f.kind==='Cable'&&f.guard&&f.ends[1]===t.id){this.drop(f);n--}
   if(f.kind==='Double'&&E.has(this.get(f.owner),'3b')&&t.team===f.team&&D(t,f.tiles[0])===1){this.drop(f);n--}
  }
  const v=this.unit(t.team,'cairn')
  if(v&&a.position&&t.team!==s.activeTeam&&!this.used(v)&&(v===t?!E.has(v,'1a'):E.has(v,'1a'))&&
    (E.has(v,'3a')?v.health<=3:this.ridge(t))&&(E.has(v,'1b')?D(a,t)===1:D(a,t)>=2)&&!E.has(v,'3b')){
   this.spend(v)
   if(E.has(v,'2b'))chill(a,1,v);else n--
  }
  return Math.max(0,n)
 },
 health(a,t,n,ctx){
  const {E,s,D,turn,mark,hit}=this
  if(ctx.noHealth)return 0
  if(!E.isCrew(t))return n
  const link=s.mantle.fields.find(f=>f.kind==='Shared skin'&&f.who===t.id&&f.left&&E.isCrew(this.get(f.owner)))
  if(link){link.left--;n--;this.loss(this.get(link.owner),1)}
  const o=this.unit(t.team,'ohm')
  if(n&&o&&t!==o&&s.activeTeam!==t.team&&a.team!==t.team&&!this.used(o)&&
    (E.has(o,'1b')?!t.shield:E.powered(s,o))&&(D(t,o)===1||E.has(o,'1a')&&D(t,o)<=2&&E.circuit(s,o).includes(t))){
   const count=E.has(o,'3a')&&o.health>2&&n>1?2:1
   if(o.health>count){
    this.spend(o);this.loss(o,count);n-=count
    if(E.has(o,'2a'))o.m.recover=true
    if(E.has(o,'2b')&&D(o,a)<=2)mark(a,o)
    if(E.has(o,'3b'))o.m.rescue=t.id
   }
  }
  if(n>=t.health&&t.characterId==='puffball'&&E.has(t,'3a')&&!t.m.once.saved){t.m.once.saved=true;n=t.health-1}
  return n
 },
 loss(u,n){
  if(u.health>n){this.spendHealth(u,n);return}
  // Shared Skin can be lethal. This is direct health loss, not a hit.
  this.E.loss(this.s,u)
 },
 damaged(a,t,wound,absorbed,ctx,infected){
  const {E,s,D,turn,shield,heal,infect,chill,hit,allies,pick}=this
  if(!wound&&!absorbed)return
  if(this.card&&this.a===a)this.dealt=true
  if(a.characterId==='nightcap')a.m.damage=turn()
  if(t.isBuilding||t.isGeneral)return
  const m=E.stat(t)
  if(wound){
   m.hurt=turn()
   if(!E.has(t,'1b'))delete m.hidden
   if(m.breath?.shield){delete m.breath;shield(t)}
  }
  if(m.hidden&&E.has(t,'2b')&&!t.shield)delete m.hidden
  const l=this.unit(a.team,'lichen')
  if(wound&&infected&&a.team!==t.team&&l&&E.isCrew(a)&&
    (l.team===s.activeTeam)!==E.has(l,'3b')&&D(l,a)<=(E.has(l,'3a')?(l.basicMoveTurn===turn()?1:5):3)&&(!this.used(l)||l.m.saved)){
   if(this.used(l))delete l.m.saved
   this.spend(l)
   if(E.has(l,'1a')&&this.opt('Shield Lichen',l))shield(l)
   else{
    const full=E.has(l,'1b')&&t.spores===3
    const patients=(full?[a]:[a,...allies(a,3)]).filter(v=>v.health<E.max(v))
    const choose=patients.length&&E.has(l,'2b')&&t.spores&&this.opt('Spend Spore',l)
    if(choose)t.spores--
    const v=pick(choose?patients:this.worst(patients),'Heal',false,l)
    if(v)heal(v,full?2:1)
    else if(E.has(l,'2a'))l.m.saved=turn()+2
   }
  }
  if(!E.isCrew(t)||a.team===t.team)return
  for(const f of s.mantle.fields)if(f.kind==='Shared skin'&&f.who===t.id&&f.infect){infect(a);f.infect=false}
  if(m.cement?.thorn&&D(a,t)===1&&E.isCrew(a)){m.cement.thorn=false;hit(t,a)}
  if(m.returnCold===turn()&&D(a,t)===1){delete m.returnCold;chill(a,1,t)}
  const o=this.unit(t.team,'ohm')
  if(o?.m.rescue===t.id){delete o.m.rescue;this.step(t)}
  if(m.evade){delete m.evade;m.escape=true;this.step(t,()=>true,false)}
  if(t.characterId==='yarrow'&&E.has(t,'3a')&&!m.decoyUsed&&this.field(t,'Double')&&this.canWalk(t)&&this.opt('Switch',t)){
   const f=this.field(t,'Double'),p=t.position
   m.decoyUsed=true;this.drop(f);this.land(t,f.tiles[0]);f.tiles=[p];s.mantle.fields.push(f)
  }
  if(t.characterId==='filbert'&&s.activeTeam!==t.team&&a.position&&(E.has(t,'1a')?D(a,t)===1:D(a,t)>=2)&&(!this.used(t)||E.has(t,'3a')&&!m.twice)){
   if(this.used(t))m.twice=true
   this.spend(t)
   const partner=E.has(t,'2a')&&pick(allies(t,1).filter(this.canWalk),'Swap',true,t)
   if(partner&&this.canWalk(t))E.swap(s,t,partner)
   else if(E.has(t,'1b')&&this.opt('Mark',t))this.mark(a,t)
   else if(E.has(t,'2b')&&t.shield&&this.canWalk(t)&&this.opt('Long step',t)){
    const route=pick(E.paths(s,t,2).filter(p=>p.length===2),'Step',false,t)
    if(route){this.strip(t);this.walk(t,route)}
   }else if(!this.step(t)&&E.has(t,'3b')&&m.guarded!==turn()-2){m.guarded=turn();shield(t)}
  }
 },
 gain(t,n,kind){
  const {s,E,turn,shield,infect,pick,allies}=this
  if(kind==='shield'&&t.m?.denyShield>turn())return 0
  const f=s.mantle.fields.find(f=>f.kind==='Egg'&&f.who===t.id&&(!f.only||f.only===kind))
  if(!f)return n
  this.drop(f)
  const take=Math.min(n,f.amount),owner=this.get(f.owner)
  if(E.isCrew(owner))shield(this.get(f.recipient),take)
  if(f.spores)infect(t,2)
  if(f.pass){const v=pick(allies(t,1),'Pass egg',false,owner);if(v)s.mantle.fields.push({...f,who:v.id,pass:false,amount:1})}
  return n-take
 },
 beforeMark(t,team){
  if(!t.position||team===t.team)return false
  if(t.m?.guide?.mark){delete t.m.guide;return true}
  const v=this.unit(t.team,'tallow')
  if(v&&v!==t&&this.D(t,v)===1&&this.E.has(v,'3b')&&!this.used(v)){this.spend(v);this.E.mark(this.s,v,team);return true}
  return false
 },
 beforeSpore(t){
  const v=this.unit(t.team,'tusk')
  if(v===t&&t.m.spore===this.turn()){delete t.m.spore;return true}
  return false
 },
 beforeChill(t,n){
  const {s,E,turn,D,mark,chill,shield,hit,allies,pick}=this
  if(t.m?.guide&&!t.m.guide.mark){delete t.m.guide;n--}
  if(!n||t.team===s.activeTeam||this.redirecting)return n
  const a=this.source||this.a
  const v=this.unit(t.team,'tusk')
  if(v&&!this.used(v)&&v.m.rest!==turn()&&(v===t||E.has(v,'1b')&&D(v,t)===1)&&(E.has(v,'1a')?!v.shield:v.health>=3)){
   this.spend(v)
   if(E.has(v,'2a')&&a)mark(a,v)
   else if(E.has(v,'3b')){n=Math.max(0,n-2);v.m.rest=turn()+2}
   else n--
  }
  const w=this.unit(t.team,'breakwater')
  if(n&&w&&!this.used(w)&&E.has(w,'2b')&&D(w,t)<=1&&this.opt('Block Chill',w)){this.spend(w);n--}
  const u=this.unit(t.team,'tallow')
  if(n&&u&&u!==t&&!this.used(u)&&D(u,t)<=(E.has(u,'1a')?2:1)&&(!E.has(u,'1a')||!u.chill)){
   this.spend(u)
   const count=E.has(u,'2b')?n:1;n-=count
   const dest=E.has(u,'2a')&&pick(allies(u,1).filter(x=>x!==t),'Redirect',true,u)||u
   if(E.has(u,'3a'))hit(u,u)
   else{
    this.redirecting=true;chill(dest,count,a);this.redirecting=false
    if(E.has(u,'1b')&&E.frozen(s,u))shield(u)
   }
  }
  return n
 },
 thawed(t){
  const {s,E,c,D,turn,shield,mark,push,pick,allies}=this,v=this.foe(t,'toll')
  if(!v||this.used(v)||v.team===s.activeTeam||(E.has(v,'2b')?!this.card:c.type!=='thaw')||(E.has(v,'1a')?v.m.lastToll===turn()-2:D(t,v)>3))return
  this.spend(v);v.m.lastToll=turn()
  const u=E.has(v,'2a')&&pick(allies(v,2),'Step',true,v)
  if(u&&this.step(u,p=>D(p,v)<D(u,v),false))return
  if(E.has(v,'3a')&&this.step(v))return
  if(E.has(v,'3b')&&D(t,v)===1)push(v,t)
  else if(E.has(v,'1b'))mark(t,v)
  else shield(v)
 },
 ko(u,p){
  const {s,E,turn,pick,heal,infect,push}=this,m=u.m||{}
  for(const f of s.mantle.fields){
   if(f.owner===u.id&&['Stillness','Passenger'].includes(f.kind))this.release(f,p)
   if(f.ends?.includes(u.id)||f.who===u.id||f.owner===u.id&&['Warning','Slow round','Forward','Shared skin'].includes(f.kind))this.drop(f)
  }
  for(const a of this.crew())if(a.m?.latch?.who===u.id)delete a.m.latch
  const foes=this.adj(p,E.other(u.team)),friends=this.adj(p,u.team)
  if(u.characterId==='puffball'&&!m.once.saved){
   let xs=foes,n=1
   if(E.has(u,'1a')){xs=[pick(this.crew(E.other(u.team)).filter(t=>this.D(t,p)<=2),'Infect',false,u)];n=2}
   if(E.has(u,'1b')){heal(pick(friends,'Heal',false,u));xs=[pick(foes,'Infect',false,u)]}
   if(E.has(u,'2a'))this.place(u,'Spill',[p],1,{end:true})
   if(E.has(u,'2b')){
    const t=pick(foes,'Push',false,u)
    if(t){E.force(s,{...u,position:p},t,1,false,this.line(p,t));xs=xs.filter(v=>v!==t)}
   }
   for(const t of xs)infect(t,n)
  }
  if(u.characterId==='teasel'&&E.has(u,'3b'))this.snare(u,p)
  if(u.characterId==='juniper'&&E.has(u,'3b')&&m.rations)heal(pick(friends,'Ration',false,u))
  u.m={once:m.once||{},keep:u.characterId==='sumac'&&E.has(u,'3a')&&m.spoils?1:0}
  delete u.stasis
 }
}
