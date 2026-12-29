// These are independent native board oracles. Never infer a successful effect
// from a level, effective definition, event, or an engine-generated preview.
import assert from 'node:assert/strict'
import {deck,hand,hash,pos as P,replay,snapshot} from './context.mjs'

function form(ctx,row,level,{paid=false,heist=false}={}){
 const {E,catalog,base}=ctx, def=catalog.source.get(row.id).d
 const f=def.faction&&def.faction!=='neutral'?def.faction:'robots'
 let south,north
 if(heist){
  south=E.completeDeck({characters:['patch','loom','zip'],commonCards:[row.id]})
  north=E.completeDeck({characters:['patch','loom','zip']})
 }else{
  south=deck(E,f,row.kind==='crew'?row.id:null,row.kind==='spell'?row.id:null)
  north=deck(E,'robots','bastion')
 }
 const progression=snapshot(heist?{...ctx,catalog:base}:ctx,south,north,row,level)
 const s=E.createMatch({south,north,seed:2912,objective:heist?'heist':'assault',deploymentMode:paid?'paid':'classic',progression})
 assert.equal(s.familyVersion,heist?undefined:1)
 s.players.S.energy=E.C.rules.maxEnergy
 const [a,b,c,d,x,y,z,w]=['S','N'].flatMap(team=>[0,1,2,3].map(i=>s.units[team+':'+s.players[team].characterIds[i]]))
 const g=s.units['S:'+south.generalId]
 if(!paid&&!heist){
  for(const [u,q,r] of [[a,0,0],[b,0,1],[c,-2,2],[d,2,1],[x,0,-1],[y,1,-1],[z,2,-3],[w,-2,-1]]){
   assert.ok(!u.inside)
   Object.assign(u,{position:P(q,r),shield:0,health:E.unitMaxHealth(u),chill:0,spores:0})
  }
 }
 return {s,a,b,c,d,x,y,z,w,g,def}
}
const jab=(a,x)=>({type:'basic',action:'jab',actorId:a.id,targetId:x.id})
const step=(a,p)=>({type:'basic',action:'step',actorId:a.id,path:[p]})
function sample(ctx,row,path,level,trigger){
 const {E}=ctx,n=row.grows.find(g=>g.path===path).values[level-1]
 const paid=path==='maxHealth'&&row.kind==='crew'
 const {s,a,b,c,x,y,g,def}=form(ctx,row,level,{paid})
 const one=(commands,u,field,expected)=>{
  const out=replay(E,s,commands),actual=out.units[u.id][field]??0
  assert.equal(actual,expected,row.id+' '+path+' L'+level+' '+(trigger?'positive':'negative')+' '+u.id+' '+field+' got '+actual+' expected '+expected)
  return [u.id,field,actual]
 }
 if(paid){
  const u=trigger?a:b
  return one([{type:'deploy',unitId:u.id,hex:E.deploymentHexes(s,u)[0]}],u,'health',trigger?n:E.CH[u.characterId].maxHealth)
 }
 if(row.kind==='general'){
  // Keep the General on a legal home hex and bring the relevant unit to it.
  const near=E.cells(s).find(p=>E.free(s,p)&&E.dist(p,g.position)===1)
  if(path==='maxHealth'){
   if(!trigger)g.health=3
   x.position=near
   s.activeTeam='N';s.players.N.energy=6
   return one([jab(x,g)],g,'health',Math.max(0,(trigger?n:3)-E.CH[x.characterId].basicAttack))
  }
  if(path==='basicAttack')x.position=near
  else{
   const enemy=row.id==='matriarch',t=enemy?x:b
   t.position=near
   if(!enemy&&!trigger)return one([step(c,P(-2,1))],t,'shield',0)
   if(enemy){t.shield=2;t.spores=trigger?3:2}
   else t.basicMoveTurn=s.globalTurn
   return one([{type:'general',actorId:g.id,targetId:t.id}],t,'shield',enemy?2-(trigger?n:0):n)
  }
 }
 if(path==='basicAttack'){
  const who=row.kind==='general'?g:a
  if(!trigger)return one([step(c,P(-2,1))],x,'health',x.health)
  return one([jab(who,x)],x,'health',x.health-n)
 }
 const cmd={type:'play',actorId:a.id,cardId:hand(s,row.id)}
 const id=row.id,e=def.effect
 const unit=(u,field,expected)=>one([cmd],u,field,expected)
 if(path==='effect.pickupShield'){
  cmd.path=[P(-1,0)]
  // Assault always pays one shield. The trained core pickup belongs to Heist.
  const assault=unit(a,'shield',1)
  const h=form(ctx,row,level,{heist:true})
  h.a.position=P(0,1);h.a.shield=0
  const out=replay(E,h.s,[{type:'play',actorId:h.a.id,cardId:hand(h.s,id),path:trigger?[]:[E.cells(h.s).find(p=>E.dist(p,h.a.position)===1&&E.dist(p,h.s.core.position)===2&&E.free(h.s,p))]}])
  assert.equal(out.units[h.a.id].shield,trigger?n:0)
  assert.equal(out.core.mode,trigger?'carried':'ground')
  return [assault,h.a.id,'shield',out.units[h.a.id].shield]
 }
 if(path.startsWith('progression.')){
  const shield=u=>unit(u,'shield',u.shield+(trigger?n:0))
  const strip=u=>unit(u,'shield',u.shield-(trigger?n:0))
  switch(path.slice(12)){
   case 'guardOnShortMove':cmd.path=trigger?[P(-1,0)]:[P(-1,0),P(-2,1),P(-3,2)];return shield(a)
   case 'guardOnSuccessfulPush':cmd.targetId=x.id;if(!trigger)a.shield=3;return shield(a)
   case 'shieldOnAllySwap':cmd.targetId=b.id;b.shield=trigger?1:0;return shield(a)
   case 'guardOnVent':if(!trigger)y.position=P(1,-2);return shield(a)
   case 'shieldOnCleanse':cmd.targetId=b.id;b.basicJabTurn=s.globalTurn;if(trigger)b.mark={sourceTeam:'N',expiresAfterSourceTurn:9};return shield(b)
   case 'stripOnRoot':cmd.targetId=x.id;x.spores=1;x.shield=2;if(!trigger)x.root={untilOwnerTurn:7};return strip(x)
   case 'guardOnDoubleRefresh':cmd.targetId=b.id;b.basicMoveTurn=s.globalTurn;if(trigger)b.basicJabTurn=s.globalTurn;return shield(b)
   case 'guardOnActualThaw':cmd.hex=P(-1,0);a.chill=Number(trigger);return shield(a)
   case 'stripShieldOnCold':
    x.shield=2;x.chill=Number(trigger)
    if(e.target==='enemy')cmd.targetId=x.id
    if(e.target==='hex')cmd.hex=P(-1,0)
    if(trigger)cmd.coldStripTargetId=x.id
    return strip(x)
   case 'guardOnAllyCross':cmd.path=trigger?[P(0,1),P(0,2)]:[P(-1,0)];return shield(a)
   default:throw Error('Unreviewed numeric gate '+id+' '+path)
  }
 }
 // Off-card control for unconditional printed magnitudes. No trained card
 // may change a different unit's ordinary basic order.
 if(!trigger)return one([step(c,P(-2,1))],x,'health',x.health)
 if(path==='building.maxHealth'){
  if(e.count===2)cmd.hexes=[P(-1,0),P(-1,1)]
  else cmd.hex=P(-1,0)
  const buildings=Object.values(replay(E,s,[cmd]).buildings)
  assert.equal(buildings.length,e.count||1)
  for(const u of buildings){assert.equal(u.characterId,e.buildingId);assert.equal(u.health,n)}
  return [e.buildingId,'health',buildings[0].health]
 }
 const damage=(u,bonus=0)=>unit(u,'health',u.health-n-bonus)
 const heal=u=>{u.health=1;return unit(u,'health',1+n)}
 const shield=u=>unit(u,'shield',n)
 if(e.handler!=='spell'){
  cmd.targetId=x.id
  switch(id){
   case 'sig_siphon':cmd.recipientId=b.id;if(path==='effect.shieldSteal'){x.shield=3;return shield(b)}return damage(x)
   case 'sig_intercept':cmd.targetId=b.id;return shield(a)
   case 'sig_reel_in':b.position=P(0,2);cmd.targetId=b.id;return shield(b)
   case 'sig_consume_signal':x.mark={sourceTeam:'S',expiresAfterSourceTurn:9};return damage(x)
   case 'sig_backstep':cmd.path=[];return damage(x)
   case 'sig_pulse':case 'sig_primer':case 'sig_repulsor':case 'cmd_strike':case 'cmd_bolt':return damage(x)
   case 'cmd_guard':delete cmd.targetId;b.position=P(0,2);return shield(a)
   case 'cmd_mark':delete cmd.targetId;cmd.targetIds=[x.id];x.shield=3;return unit(x,'shield',3-n)
   case 'cmd_repair':cmd.targetId=b.id;b.health=1;return path==='effect.amount'?heal(b):shield(b)
   case 'cmd_cleanse':cmd.targetId=b.id;return shield(b)
   case 'cmd_jam':delete cmd.targetId;cmd.hex=x.position;x.shield=3;return unit(x,'shield',3-n)
   default:throw Error('Unreviewed handler '+id)
  }
 }
 if(e.target==='enemy')cmd.targetId=x.id
 if(e.target==='ally')cmd.targetId=b.id
 if(e.target==='hex')cmd.hex=P(-1,1)
 if(['sig_vesper_bloom','sig_mycel_grow','sig_nexus_awakening','sig_oracle_doom','fac_bloom','fac_rupture','fac_exchange'].includes(id))x.spores=1
 if(id==='sig_leech_harvest')x.spores=3
 if(id==='sig_maw_tug')x.position=P(0,-2)
 const op=e.ops[Number(path.split('.')[2])]
 switch(op.type){
  case 'hit':case 'areaHit':return damage(x,op.perConsumed||0)
  case 'shatter':x.chill=1;return damage(x,1)
  case 'splash':return damage(y)
  case 'teamShield':return shield(b)
  case 'shield':return shield(op.who==='actor'||e.target==='self'?a:b)
  case 'heal':return heal(e.target==='self'?a:b)
  case 'teamHeal':return heal(b)
  case 'spore':case 'adjacentSpores':return unit(x,'spores',n)
  case 'proliferate':return unit(x,'spores',Math.min(3,1+n))
  case 'spread':return unit(y,'spores',n)
  case 'chill':return unit(x,'chill',n)
  case 'power':return unit(b,'power',n)
  case 'zone':{
   cmd.hex=P(-1,0)
   const spore=op.zone==='spore'
   return one([cmd,{type:'end'},step(x,cmd.hex)],x,spore?'spores':'health',spore?n:x.health-n)
  }
  default:throw Error('Unreviewed operation '+id+' '+op.type)
 }
}

export function exerciseGrowth(ctx,report){
 const result={}
 for(const row of Object.values(ctx.catalog.byId)){
  if(!row.collectible||row.legacy||row.ownerId)continue
  for(const g of row.grows){
   const key=row.id+'/'+g.path
   try{
    const levels=g.values.flatMap((v,i)=>i===0||v!==g.values[i-1]?[i+1]:[])
    assert.ok(levels.length>=2,'Flat curve '+key)
    const outcomes=levels.map(level=>sample(ctx,row,g.path,level,true))
    assert.notDeepEqual(outcomes[0],outcomes.at(-1),'No causal board difference '+key)
    const negatives=[1,ctx.catalog.rules.maxLevel].map(level=>sample(ctx,row,g.path,level,false))
    assert.deepEqual(...negatives,'Leaked effect '+key)
    result[key]=hash({levels,outcomes,negatives})
   }catch(e){if(!report)throw new Error(key+' '+e.message,{cause:e});report(key,e)}
  }
 }
 return result
}
