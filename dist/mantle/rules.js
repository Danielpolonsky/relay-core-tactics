import {canCross as legacyCross} from './movement.js'
import * as Family from '../family/runtime.js'
export const canCross=(s,...args)=>s.familyVersion!==1&&legacyCross(s,...args)
// A command carries only the indices of choices in the legal tree. Rebuild
// that tree from the authoritative state on every apply, including replays.
// Enumeration stops at a decision and explores each continuation separately.
import {castCircuit} from './circuit.js'
import {castBloom} from './bloom.js'
import {castGrove} from './grove.js'
import {castRime} from './rime.js'
import {reactions} from './reactions.js'
import {movement} from './movement.js'
import {turns} from './turns.js'

const probing=new WeakSet(),labels=new WeakMap()
export const orderLabel=c=>labels.get(c)
class Fork{constructor(n){this.n=n}}
export function probe(command,apply,add){
 probing.add(command)
 try{return apply()}
 catch(e){
  if(!(e instanceof Fork))throw e
  for(let i=0;i<e.n;i++)add({...command,mantle:[...(command.mantle||[]),i]})
 }finally{probing.delete(command)}
}
export const isCrew=u=>!!u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral&&!u.stasis
export const has=(u,k)=>!!u?.training?.hooks?.['mantle.'+(u.characterId||u.definitionId)+'.'+k[0]+'.'+k[1]]
export const pos=x=>x?.position||x
export const need=(yes,msg='Unavailable crew order')=>{if(!yes)throw Error(msg)}
export const stat=u=>u.m??={}
export const atTurn=(u,key,s)=>u?.m?.[key]===s.globalTurn
export const fields=(s,p)=>s.mantle?.fields.filter(f=>f.tiles.some(x=>x.q===p.q&&x.r===p.r))||[]
export const blocks=(s,p,u)=>Family.blocks(s,p,u)||fields(s,p).some(f=>f.solid&&!(f.pass&&u?.team===f.team)||f.enemyWall&&u&&u.team!==f.team)
export const onMap=(s,p)=>fields(s,p).find(f=>f.hp)
export const linked=(s,a,b)=>s.mantle?.fields.some(f=>f.kind==='Cable'&&f.ends.includes(a.id)&&f.ends.includes(b.id))
export const extraRange=(s,u)=>s.familyVersion===1?Family.extraRange(s,u):u.characterId==='cairn'&&has(u,'3b')&&u.position&&s.mantle?.fields.some(f=>f.kind==='Ridge'&&f.team===u.team&&f.tiles.some(p=>Math.max(Math.abs(p.r-u.position.r),Math.abs(p.q-u.position.q),Math.abs(p.q+p.r-u.position.q-u.position.r))===1))?1:0
export function travel(s,u,base){
 if(s.familyVersion===1)return Family.travel(s,u,base)
 if(!s.mantle)return base
 const m=u.m||{}
 return Math.min(m.slow===s.globalTurn?1:3,Math.max(1,base+Number(m.speed===s.globalTurn)-Number(!!m.burr?.slow)))
}
export function init(s,E){
 if(!Object.values(s.units).some(u=>E.definition(u).passive?.type==='mantle'))return
 s.mantle={fields:[],sequence:0}
 const r=begin(s,{},E)
 for(const u of E.alive(s))r.deploy(u)
}
const contexts=new WeakMap()
export const current=s=>contexts.get(s)
export function begin(s,c,E){
 need(c.mantle===undefined||s.mantle&&Array.isArray(c.mantle)&&c.mantle.length>0&&c.mantle.length<=16&&c.mantle.every(Number.isSafeInteger))
 if(!s.mantle)return
 const r=s.familyVersion===1?new FamilyRules(s,c,E):new Rules(s,c,E)
 contexts.set(s,r)
 return r
}
class Rules{
 constructor(s,c,E){
  this.need=need;this.s=s;this.c=c;this.E=E;this.input=c.mantle||[];this.i=0;this.notes=[];this.team=s.activeTeam
  this.a=s.units[c.actorId];this.card=c.type==='play'&&s.cardInstances[c.cardId]
  this.sig=this.card&&E.card(this.card)?.effect.handler==='mantle'
  this.moves=new Map();this.grants=[];this.stopped=new Set()
  this.D=(a,b)=>Number.isFinite(pos(a)?.q)&&Number.isFinite(pos(b)?.q)?E.dist(pos(a),pos(b)):Infinity
  this.free=p=>E.free(s,p)&&!(s.core.mode==='ground'&&E.eq(p,s.core.position))
  this.near=p=>E.dirs.map(d=>E.add(pos(p),d))
  this.crew=t=>E.alive(s,t).filter(isCrew).sort((a,b)=>(a.team!==s.activeTeam)-(b.team!==s.activeTeam)||(a.m?.seq||0)-(b.m?.seq||0))
  this.allies=(a,d=99)=>this.crew(a.team).filter(u=>u!==a&&this.D(u,a)<=d)
  this.enemies=(a,d=99)=>this.crew(E.other(a.team)).filter(u=>this.D(u,a)<=d)
  this.pick=(xs,label,optional=false,owner=this.a)=>this.select(xs,label,optional,owner)
  this.opt=(label,u)=>this.select([true],label,true,u||this.a)
  this.shield=(u,n=1)=>E.shield(s,u,n)
  this.heal=(u,n=1)=>E.heal(s,u,n)
  this.mark=(u,a)=>{if(isCrew(u))E.mark(s,u,a.team)}
  this.root=u=>{if(isCrew(u))E.root(s,u)}
  this.thaw=u=>E.thaw(s,u)
  this.strip=(u,n=1)=>{const amount=Math.min(n,u.shield);u.shield-=amount;return amount}
  this.infect=(u,n=1)=>{if(isCrew(u))E.infect(s,u,n)}
  this.chill=(u,n=1,a=this.a)=>{if(isCrew(u))this.from(a,()=>E.chill(s,u,n))}
  this.hit=(a,u,n=1,ctx={})=>{if(u?.position&&n>0)this.from(a,()=>E.hit(s,a,u,n,!!ctx.primary,ctx))}
  this.foe=(a,id)=>this.unit(E.other(a.team),id)
  this.turn=()=>s.globalTurn
  this.at=p=>E.at(s,p)
  this.adj=(p,t)=>this.crew(t).filter(u=>this.D(u,p)===1)
  this.ready=(u,k)=>E.ready(s,u,k)
  this.moved=u=>atTurn(u,'moved',s)
  this.used=u=>atTurn(u,'used',s)
  this.spend=u=>stat(u).used=s.globalTurn
  this.line=(p,q)=>E.dirs.find(d=>{const n=this.D(p,q);return n&&pos(p).q+d.q*n===pos(q).q&&pos(p).r+d.r*n===pos(q).r})
  this.dir=(d,n)=>E.dirs[(E.dirs.indexOf(d)+6+n)%6]
  this.walk=(u,path,cross=false)=>E.move(s,u,path,path.length,cross)
  this.canWalk=u=>isCrew(u)&&!E.rooted(s,u)&&!E.frozen(s,u)&&!u.m?.cement&&!u.m?.bound&&!E.carries(s,u)
  this.push=(a,t,n=1,d=this.line(a,t),pull=false)=>isCrew(t)&&d&&a.position?Math.max(0,E.force(s,a,t,n,pull,d)):0
  this.beside=(u,fn=()=>true)=>this.near(u).filter(p=>this.free(p)&&fn(p))
  this.home=p=>['S','N'].some(t=>E.side(t,s).respawnRows.includes(p.r))
  this.max=E.max
  this.get=id=>s.units[id]
  this.field=(a,kind)=>s.mantle.fields.find(f=>f.owner===a.id&&f.kind===kind)
  this.pay=n=>{need(this.player.energy>=n);this.player.energy-=n}
 }
 get player(){return this.s.players[this.team]}
 unit(team,id){const u=this.get(team+':'+id);return isCrew(u)?u:null}
 from(a,run){const old=this.source;this.source=a;try{return run()}finally{this.source=old}}
 select(xs,label,optional,owner){
  if(optional)xs=[null,...xs]
  if(!xs.length)return null
  let i=0
  if(xs.length>1){
   if(owner&&owner.team!==this.team||!this.c.type){
    // Opposing reactions use only the owner's standing instructions.
    const plan=owner?.m?.plan
    if(plan){const index=xs.findIndex(x=>x&&(x.id===plan||x.q!==undefined&&this.E.key(x)===plan||x===plan))
     if(index>=0)i=index;else if(plan==='first'&&optional)i=1}
   }else if(this.i<this.input.length){
    i=this.input[this.i++];need(i>=0&&i<xs.length)
   }else if(probing.has(this.c))throw new Fork(xs.length)
   else need(optional||!this.sig,'Choose a legal target')
  }
  const val=xs[i]
  if(val!=null&&label){
   const text=x=>x===true?'':x?.characterId?this.E.definition(x).name:x?.q!==undefined?'('+x.q+', '+x.r+')':Array.isArray(x)?x.map(text).join(' → '):String(x)
   this.notes.push((label+' '+text(val)).trim())
  }
  return val
 }
 focus(p){if(!this.focusHex&&p)this.focusHex={...pos(p)};return p}
 finish(){
  need(this.i===this.input.length,'Unexpected crew choice')
  if(this.sig){
   const hex=this.focusHex||this.origin
   if(probing.has(this.c))this.c.hex=hex
   else need(this.E.eq(this.c.hex,hex),'Choose the indicated hex')
  }
  if(this.notes.length)labels.set(this.c,this.notes.join(' · '))
 }
 deploy(u){
  if(u.isGeneral)return
  const old=u.m||{}
  u.spores??=0;u.chill??=0;u.m={seq:++this.s.mantle.sequence,once:old.once||{}}
  if(u.characterId==='juniper')u.m.rations=2
  if(u.characterId==='sumac')u.m.spoils=old.keep||0
  if(u.characterId==='puffball'&&u.deployments>1&&has(u,'3b'))this.shield(u,2)
 }
 drop(f){if(f)this.s.mantle.fields=this.s.mantle.fields.filter(x=>x!==f)}
 place(a,kind,tiles,turns=2,extra={}){
  this.drop(this.field(a,kind))
  const f={kind,owner:a.id,team:a.team,tiles:tiles.map(p=>({...pos(p)})),expires:this.turn()+turns,...extra}
  this.s.mantle.fields.push(f);return f
 }
 step(u,filter=()=>true,optional=true,label='Step',owner=u){
  if(!this.canWalk(u))return false
  const p=this.pick(this.beside(u,filter),label,optional,owner)
  if(p)this.walk(u,[p])
  return !!p
 }
 land(u,p){
  const old=u.position
  need(this.free(p)&&!u.stasis&&!u.m?.cement)
  u.position={...p};this.arrive(u,old)
 }
 arrive(u,old){
  const {s,E}=this
  E.enter(s,u,old)
  if(u.position){E.rimeEnter(s,u,old);E.pickup(s,u)}
  E.check(s);E.event(s,'move',{unitId:u.id})
 }
 cleanse(u){u.mark=null;u.spores=0;u.root=null;if(this.E.cold(this.s,u))this.thaw(u)}
 noMove(u){need(u.basicMoveTurn!==this.turn());u.basicMoveTurn=this.turn()}
 noAttack(u){need(u.basicJabTurn!==this.turn());u.basicJabTurn=this.turn()}
 spendHealth(u,n=1){need(u.health>n);u.health-=n;stat(u).hurt=this.turn()}
 cast(def,ctx){
  const {s,c,a,card,E}=this
  this.origin={...a.position};this.ctx=ctx
  const options=card.training?.evolutions||[]
  // Declare optional card changes first. Invalid combinations and unaffordable
  // costs are rejected before committing any of the cloned state.
  this.mods=options.filter(id=>has(card,id.split('.').slice(-2).join(''))&&this.opt(id)).map(id=>id.split('.').slice(-2).join(''))
  this.b=k=>this.mods.includes(k)
  this.r=def.effect.range+Number(!!this.extended)
  this.cost=def.energy
  this.visible=(p,n=this.r,from=a)=>this.D(from,p)<=n&&(!def.effect.requiresLOS||E.los(s,pos(from),pos(p)))
  this.target=(xs=this.enemies(a),fn=()=>true,label='Target')=>{
   const t=this.pick(xs.filter(t=>this.visible(t)&&this.allowed(a,t,false)&&fn(t)),label)
   need(t);this.direct(a,t,false);return this.focus(t)
  }
  this.tile=(fn=this.free,label='Hex')=>{
   const p=this.pick(E.cells(s).filter(p=>this.visible(p)&&fn(p)),label);need(p);return this.focus(p)
  }
  this.direction=(test=()=>true)=>{
   const p=this.pick(this.near(a).filter(p=>!E.blocked(s,p)&&test(p)),'Aim');need(p);this.focus(p);return this.line(a,p)
  }
  this.order=(xs,max,label,required=false)=>{
   const out=[]
   while(xs.length&&out.length<max){
    const t=this.pick(xs,label,!!out.length||!required)
    if(!t)break
    out.push(t);xs=xs.filter(u=>u!==t)
   }
   return out
  }
  this.strike=(t,n)=>this.hit(a,t,n,{...ctx,primary:true})
  if(s.familyVersion===1)Family.cast(this)
  else ({robots:castCircuit,aliens:castBloom,squirrels:castGrove,frost:castRime}[def.faction])(this)
  need(this.player.energy>=this.cost&&this.cost>=1,'Not enough energy')
  return this.cost
 }
}
Object.assign(Rules.prototype,reactions,movement,turns)
class FamilyRules extends Rules {
 attackField(a,p){
  const f=onMap(this.s,p)
  need(f&&(!['Copy','Node'].includes(f.kind)||f.team!==a.team))
  const range=this.E.jabRange(a)+extraRange(this.s,a)
  if(!f.ice)return super.attackField(a,p,range)
  need(this.D(a,p)<=range&&this.E.los(this.s,a.position,p))
  stat(a).jab=this.turn()
  this.dispatch('ice',{kind:'strike',actor:a,position:p,amount:this.E.jabPower(a)})
 }
}
Object.assign(FamilyRules.prototype,Family.familyRules)
export const familyPower=Family.powers
export function plateLink(s,a,b,dist){
 if(s.familyVersion===1&&Family.conducts(s,a,b))return true
 return s.mantle?.fields.some(f=>f.circuit&&f.team===a.team&&dist(a.position,f.tiles[0])===1&&dist(b.position,f.tiles[0])===1)
}
export function* actions(s,id,planning=false){
 for(const a of Object.values(s.units)){
  if(!isCrew(a)||a.team!==s.activeTeam||id&&id!==a.id||a.m?.command===s.globalTurn)continue
  const base={type:'mantleOrder',actorId:a.id}
  if(planning&&a.m)for(const plan of ['first','decline',...Object.values(s.units).filter(isCrew).map(t=>t.id)])yield {...base,kind:'Plan',plan}
  if(s.familyVersion===1){yield* Family.actions(s,a);continue}
  if(a.m?.cement?.release)yield {...base,kind:'Cement'}
  if(a.characterId==='cleaver'&&has(a,'3b'))yield {...base,kind:'Burr'}
  for(const f of s.mantle.fields)if(f.owner===a.id&&(f.pull||f.take||f.shift))yield {...base,kind:f.kind}
 }
}
