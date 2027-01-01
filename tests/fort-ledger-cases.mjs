// Native family-proof fixtures. Each arm plays the same paid construction
// from the same board, with one trained option toggled at its actual level.
import assert from 'node:assert/strict'
import {deck,hand,pos,snapshot} from '../tools/family-proof/context.mjs'

export function fortBoard(ctx,row,level,choice){
 const {E}=ctx
 const south=deck(E,row.faction,null,row.id),north=deck(E,'robots')
 const progression=snapshot(ctx,south,north,row,level,choice)
 const s=E.createMatch({south,north,progression,seed:2912,objective:'assault',deploymentMode:'classic'})
 const [a,b,c,d,x,y,z,w]=['S','N'].flatMap(team=>s.players[team].characterIds.map(id=>s.units[team+':'+id]))
 // Exactly one injured ally and one enemy beside the builder. Neither is
 // next to the construction hex, so this distinguishes the two origins.
 for(const [u,q,r] of [[a,0,0],[b,0,1],[c,-2,2],[d,2,1],[x,1,-1],[y,2,-1],[z,2,-3],[w,-2,-1]]){
  Object.assign(u,{position:pos(q,r),shield:0,health:E.unitMaxHealth(u)-1,spores:u.team==='S'?1:0,chill:0,mark:null})
 }
 const p=s.players.S
 p.energy=E.C.rules.maxEnergy
 const cardId=hand(s,row.id)
 const guard=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner==='S'&&s.cardInstances[k].definitionId==='cmd_guard')
 if(!p.hand.includes(guard)){
  const i=p.drawPile.indexOf(guard),j=p.hand.findIndex(k=>k!==cardId)
  assert.ok(i>=0&&j>=0)
  ;[p.hand[j],p.drawPile[i]]=[guard,p.hand[j]]
 }
 const play={type:'play',actorId:a.id,cardId,hex:pos(-1,0)}
 const other={type:'play',actorId:d.id,cardId:guard}
 return {s,a,b,x,play,other}
}

export function fortCases(ctx){
 const cards=Object.values(ctx.catalog.byId).filter(row=>row.fort)
 assert.equal(cards.length,12)
 return cards.flatMap(row=>{
  const {s,a,b,x,play,other}=fortBoard(ctx,row,1)
  return row.milestones.flatMap(m=>m.choices.map(choice=>{
   const {target,action}=choice.params
   const unit={self:a,adjacentWoundedAlly:b,adjacentLowShieldAlly:b,adjacentEnemy:x}[target]
   const field={shield:'shield',heal:'health',cleanse:'spores',mark:'mark',chill:'chill',spore:'spores'}[action]
   const probes=[{pool:'units',id:unit.id,field}]
   const before=unit[field],after=action==='mark'?{sourceTeam:'S',expiresAfterSourceTurn:s.players.S.turnsStarted+1}:
    action==='cleanse'?0:before+1
   return {id:choice.id,create:enabled=>fortBoard(ctx,row,m.level,enabled?choice:null).s,
    positive:{commands:[play],probes,control:[before],active:[after]},
    negative:{commands:[other],probes,control:[before],active:[before]}}
  }))
 })
}
