// Deterministic family Assault fixtures. No dispatch or selection metadata
// serves as a probe. The commands use only the native choice tree.
import assert from 'node:assert/strict'
const hex=(q,r)=>({q,r})
export function signatureBoard({E,content,catalog,composeMatch},row,choice=null,level=15,marked=false){
 const id=row.ownerId
 const deck=(first,faction)=>E.completeDeck({characters:[first,...content.characters.filter(u=>
   u.active&&u.faction===faction&&u.id!==first).map(u=>u.id)].slice(0,4)})
 const south=deck(id,row.access==='neutral'?'robots':row.access),north=deck('patch','robots')
 const ids=choice?[choice].flat().map(e=>e.id):[]
 const items={[id]:{level:15,unlockedEvolutions:[]},[row.id]:{level,unlockedEvolutions:ids}}
 const progression=composeMatch(catalog,{kind:'solo',south,north,profiles:{S:{items}},allOwned:true})
 let s=E.createMatch({south,north,seed:2912,objective:'assault',deploymentMode:'classic',mapId:'atrium',progression})
 if(id==='grafter'&&s.family.bloom?.pending){
  const release=E.legalActions(s,{mode:'mantleOrder',actorId:'S:grafter'}).find(cmd=>cmd.kind==='bloom:release')
  assert(release)
  s=E.apply(s,release)
 }
 const p=s.players.S
 const members=t=>s.players[t].characterIds.map(key=>s.units[t+':'+key])
 const [a,b,c,d]=members('S'),[x,y,z,w]=members('N')
 a.position=hex(0,0)
 b.position=hex(-1,0)
 c.position=hex(-1,1)
 d.position=hex(0,1)
 x.position=hex(1,-1)
 y.position=hex(2,-1)
 z.position=hex(0,-2)
 w.position=hex(-1,-1)
 if(['lancet','hook','cleaver','nightcap'].includes(id))z.position=hex(0,-3)
 if(['solder','grafter','bramble'].includes(id))d.position=hex(0,2)
 if(['outrider','molt'].includes(id))c.position=hex(-2,1)
 if(id==='lancet')b.position=hex(1,-2)
 if(['hickory','permafrost'].includes(id))w.position=hex(1,0)
 if(id==='tallow'){
  a.position=hex(-3,0)
  b.position=hex(-2,-1)
  x.position=hex(-3,1)
 }
 for(const v of [a,b,c,d,x,y,z,w]){
  v.health=v.team==='S'?Math.max(2,E.unitMaxHealth(v)-2):E.unitMaxHealth(v)-1
  v.shield=0
  v.spores=v.team==='S'?1:0
  v.chill=0
  v.mark=null
 }
 if(id==='prism'||id==='tick')x.spores=1
 if(marked)a.mark={sourceTeam:'N',expiresAfterSourceTurn:s.players.N.turnsStarted+1}
 p.energy=content.rules.maxEnergy
 const cardId=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId===row.id)
 assert(cardId)
 if(!p.hand.includes(cardId)){
  const i=p.drawPile.indexOf(cardId)
  assert(i>=0)
  ;[p.hand[0],p.drawPile[i]]=[cardId,p.hand[0]]
 }
 assert.equal(s.familyVersion,1)
 assert.deepEqual(s.cardInstances[cardId].training.evolutions,ids)
 return {s,cardId,actorId:a.id}
}

// The central opening puts Patch north-east of the caster. Pulls and charges
// reach Loom instead. A second neighbor, Spark, remains after the push.
const opponent={
 glint:'coil',rook:'coil',molt:'coil',hook:'loom',ram:'loom',cleaver:'loom',lancet:'loom',
 flurry:'loom',hoarfang:'loom',hickory:'spark',permafrost:'spark'
}
const usualAlly={robots:'coil',neutral:'coil',aliens:'leech',squirrels:'bramble',frost:'flurry'}
// These exceptions reflect printed movement, ties, and team composition.
const ally={
 glint:'loom',patch:'loom',coil:'loom',ram:'patch',rook:'loom',gulper:'mycel',leech:'mycel',
 bramble:'hazel',pip:'tuck',flurry:'sleet',lancet:'patch',zip:'loom'
}
// The most wounded and the least shielded need not be the same unit.
const leastShield={relay:'patch',crossbar:'loom',volt:'loom',barnacle:'mycel',lichen:'mycel',
 kingnut:'hazel',glaze:'rimeguard',hush:'rimeguard',thorn:'patch',sentinel:'loom'}
const mostWounded={bastion:'loom',hazel:'tuck',willow:'loom',tusk:'loom'}
export const printedShield={coil:2,ohm:1,barnacle:1,bramble:2,oak:1,rimeguard:2,carapace:2}
const printedHealth={puffball:-1,tusk:-1,thorn:-1,leech:1}

function expected(row,s,{target,action}){
 const id=row.ownerId
 const other=ally[id]||usualAlly[row.access]
 const unitId={self:'S:'+id,adjacentEnemy:'N:'+(opponent[id]||'patch'),
  adjacentLowShieldAlly:'S:'+(leastShield[id]||other),adjacentWoundedAlly:'S:'+(mostWounded[id]||other)}[target]
 const u=s.units[unitId]
 const result=(field,control,active)=>({probes:[{pool:'units',id:unitId,field}],control:[control],active:[active],start:[u[field]??null]})
 switch(action){
 case 'shield':{
  const shield=target==='self'?printedShield[id]||0:0
  return result('shield',shield,shield+1)
 }
 case 'heal':{
  const health=u.health+(target==='self'?printedHealth[id]||0:Number(['mycel','snowcap'].includes(id)))
  return result('health',health,health+1)
 }
 case 'cleanse':return result('spores',1,0)
 case 'mark':return result('mark',null,{sourceTeam:'S',expiresAfterSourceTurn:s.players.S.turnsStarted+1})
 case 'spore':{
  const n=id==='puffball'?2:id==='tick'?1:0
  return result('spores',n,n+1)
 }
 case 'chill':{
  const n=Number(['flurry','hail','rimeguard'].includes(id))
  return result('chill',n,n+1)
 }
 default:throw Error('Unknown signature effect '+action)
 }
}
export function printedCommand(E,{s,actorId,cardId}){
 const plays=E.legalActions(s,{mode:'printed',actorId,cardId})
 // Pick a retreat/leap that ends in contact with both teams.
 const dest={'S:molt':hex(0,-2),'S:flurry':hex(0,-1)}[actorId]
 const play=dest?plays.find(c=>E.eq(c.hex,dest)):plays[0]
 assert(play,'Missing printed signature play for '+actorId)
 return play
}
export function signatureCases(ctx){
 const rows=Object.values(ctx.catalog.byId).filter(row=>row.ownerId&&!row.legacy)
 assert.equal(rows.length,90)
 return rows.flatMap(row=>{
  const board=signatureBoard(ctx,row)
  const {s}=board
  const play=printedCommand(ctx.E,board)
  const walker=s.units['S:'+s.players.S.characterIds[3]]
  const step={type:'basic',action:'step',actorId:walker.id,path:[walker.position.r===2?hex(1,1):hex(0,2)]}
  return row.milestones.flatMap(m=>m.choices.map(choice=>{
   const {probes,control,active,start}=expected(row,s,choice.params)
   return {id:choice.id,create:enabled=>signatureBoard(ctx,row,enabled?choice:null).s,
    positive:{commands:[play],probes,control,active},
    negative:{commands:[step],probes,control:start,active:start}}
  }))
 })
}
