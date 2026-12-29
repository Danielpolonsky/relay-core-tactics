import * as E from '../dist/engine.js'
import content from './legacy-content.mjs'
import {stagingProgressionCatalog} from '../server/progression-catalog.mjs'
import {composeMatch} from '../dist/progression/match.js'
E.configure(content)
export {E,content}
const staged=stagingProgressionCatalog()
export const catalog=staged.legacyCatalog??staged
export const newcomers=content.characters.filter(c=>c.passive.type==='mantle')
export function deck(ids){
 const faction=E.CH[ids[0]].faction
 const preset=content.assaultPresets.find(d=>d.faction===faction)
 const characters=[...new Set([...ids,...preset.characters])].slice(0,4)
 const result=E.completeDeck({...preset,characters,generalId:content.generals.find(g=>g.faction===faction).id})
 E.validateDeck(result,{size:4})
 return result
}
export function deal(s,team,id){
 const card=Object.keys(s.cardInstances).find(k=>s.cardInstances[k].owner===team&&s.cardInstances[k].definitionId===id)
 const p=s.players[team]
 if(!p.hand.includes(card)){
  const pile=p.drawPile.includes(card)?p.drawPile:p.discardPile
  pile[pile.indexOf(card)]=p.hand.pop();p.hand.push(card)
 }
 return card
}
export function setup(id,side='S',choices=[],peers=[],rivals=['patch']){
 const own=deck([id,...peers]),enemy=deck(rivals)
 const [south,north]=side==='S'?[own,enemy]:[enemy,own]
 const profiles={[side]:{items:{}}}
 for(const choice of choices){
  const k=choice.split('.')[0]
  ;(profiles[side].items[k]??={level:15,unlockedEvolutions:[]}).unlockedEvolutions.push(choice)
 }
 const progression=composeMatch(catalog,{kind:'solo',allOwned:true,south,north,profiles})
 const s=E.createMatch({south,north,objective:'assault',firstTeam:side,progression})
 const members=t=>s.players[t].characterIds.map(id=>s.units[t+':'+id])
 const [a,v,w,x]=members(side),[t,y,z,h]=members(E.other(side))
 const p=(q,r)=>({q,r})
 ;[a,v,w,x,t,y,z,h].forEach((u,i)=>u.position=[p(0,0),p(0,1),p(-1,1),p(-1,0),p(1,0),p(1,-1),p(0,-2),p(1,1)][i])
 t.spores=2;t.shield=1;v.chill=1;v.health--
 s.players[side].energy=6
 if(id==='outrider'){a.m.route=[p(0,-1),p(0,0)];a.basicJabTurn=s.globalTurn}
 if(id==='sumac')a.m.spoils=2
 const cardId=deal(s,side,E.CH[id].signatureCardIds[0])
 E.invariants(s)
 return {s,a,v,w,x,t,y,z,h,cardId,side,p}
}
