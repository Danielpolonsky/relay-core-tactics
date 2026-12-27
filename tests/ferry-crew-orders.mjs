// Legal, repeatable General Assault sequences for exercising every crew member.
// Both sides use real equalized decks, opening energy, card draws and turn costs.
import assert from 'node:assert/strict'
import * as E from '../dist/engine.js'
import content from '../dist/content.json' with {type:'json'}
import {composeMatch} from '../dist/progression/match.js'
import {releaseProgressionCatalog} from '../server/progression-catalog.mjs'
E.configure(content)
const catalog=releaseProgressionCatalog()
const origin={q:0,r:0}
const deck=(faction,group)=>{
 const ids=content.characters.filter(c=>c.faction===faction).map(c=>c.id)
 const characters=Array.from({length:4},(_,i)=>ids[(group*4+i)%ids.length])
 const preset=content.assaultPresets.find(p=>p.faction===faction)
 const d=E.completeDeck({...preset,characters,generalId:content.generals.find(g=>g.faction===faction).id})
 E.validateDeck(d,{size:4})
 return d
}
export const kind=a=>a.action||a.type
export const subject=a=>a.actorId||a.unitId
export function exercise(index){
 assert(Number.isInteger(index)&&index>=0&&index<8)
 // This draw lets Oak reach an enemy for a basic attack as well as play a card.
 const group=Math.floor(index/2),seed=index===5?1256:1201+index
 const [south,north]=(index%2?['squirrels','frost']:['robots','aliens']).map(f=>deck(f,group))
 const progression=composeMatch(catalog,{kind:'friend-equalized',south,north,equalLevel:3})
 const initial=E.createMatch({south,north,seed,progression,mapId:'atrium',firstTeam:'S',objective:'assault',deploymentMode:'paid'})
 const seen=new Set()
 let s=initial
 const tag=a=>subject(a)+'/'+kind(a)
 const goals=Object.values(initial.units).flatMap(u=>(u.isGeneral?['general']:['deploy','step','jab','play']).map(k=>u.id+'/'+k))
 let last=0
 while(s.phase==='actions'&&s.history.length<145&&s.history.length-last<22){
  // Aim for distinct interactions, not strength. Bring the two lines together.
  const late=s.globalTurn>12
  const approach=late?E.units(s).filter(u=>u.position&&!u.isGeneral&&u.team!==s.activeTeam&&!seen.has(u.id+'/jab')):[]
  const value=a=>{
   const u=s.units[subject(a)],fresh=!seen.has(tag(a))
   switch(kind(a)){
    case 'deploy':return (fresh?200:20)-E.dist(origin,a.hex)
    case 'step':{
     if(u.isGeneral)return !seen.has(u.id+'/general')&&E.dist(a.path.at(-1),origin)<E.dist(u.position,origin)?25:0
     const to=a.path.at(-1)
     const enemy=E.units(s).filter(e=>e.position&&e.team!==u.team)
     const d=p=>Math.min(...enemy.map(e=>E.dist(e.position,p)))+E.dist(p,origin)*.4
     const gain=d(u.position)-d(to)
     if(fresh)return 120+gain
     if(!seen.has(u.id+'/jab')&&gain>0)return 40+gain
     for(const other of approach){
      if(E.dist(to,other.position)===1&&E.dist(u.position,other.position)>1)return 35
     }
     return 0
    }
    case 'jab':return fresh?105+(s.units[a.targetId]?.health||0):0
    case 'play':return fresh&&u&&!u.isGeneral?80+(s.cardInstances[a.cardId].definitionId.startsWith('sig_')?10:0):0
    case 'general':return fresh?50:0
    default:return 0
   }
  }
  let best={type:'end'},score=0
  const needCard=goals.some(g=>g.startsWith(s.activeTeam+':')&&g.endsWith('/play')&&!seen.has(g))
  const legal=needCard?()=>E.legalActions(s):()=>['deploy','step','jab','general'].flatMap(mode=>E.legalActions(s,{mode}))
  for(const a of s.players[s.activeTeam].energy?legal():[]){
   const v=value(a)
   if(v>score){score=v;best=a}
  }
  s=E.apply(s,best)
  E.invariants(s)
  if(goals.includes(tag(best))&&!seen.has(tag(best)))last=s.history.length
  seen.add(tag(best))
  if(goals.every(g=>seen.has(g)))break
 }
 const commands=s.history.slice(0,last)
 const state=commands.reduce((prev,a)=>E.apply(prev,a),initial)
 return {initial,state,commands,missing:goals.filter(g=>!seen.has(g))}
}

// An advancing attacker meets a reserve on its home row. Run both contact
// outcomes for each defender without setting HP, energy or any board position.
export function reactions(index){
 assert(Number.isInteger(index)&&index>=0&&index<15)
 const faction=['robots','aliens','squirrels','frost'][index%4]
 const group=Math.floor(index/4),north=deck(faction,group)
 const south=deck(faction==='aliens'?'robots':'aliens',3)
 const progression=composeMatch(catalog,{kind:'friend-equalized',south,north,equalLevel:3})
 const initial=E.createMatch({south,north,progression,mapId:'causeway',seed:3112+index,firstTeam:'S',objective:'assault',deploymentMode:'paid'})
 let state=initial
 const cases=[],end={type:'end'}
 function apply(a){
  assert.equal(state.phase,'actions','turn cap in match '+index)
  state=E.apply(state,a)
  E.invariants(state)
 }
 const attacker=faction==='aliens'?'S:sentinel':'S:stalker'
 const general=E.general(initial,'N').id
 const ids=north.characters.slice(0,content.characters.filter(u=>u.faction===faction).length-group*4).map(id=>'N:'+id)
 for(const id of [...ids,general]){
  const target=()=>state.units[id],from=()=>state.units[attacker].position
  let hit=false
  while(state.phase==='actions'&&(target().position||!target().deployments&&!target().isGeneral)){
   if(state.activeTeam==='N'){
    if(!target().position&&from()){
     const best=E.legalActions(state,{mode:'deploy',actorId:id}).sort((a,b)=>E.dist(a.hex,from())-E.dist(b.hex,from()))[0]
     if(best)apply(best)
    }
    apply(end)
    continue
   }
   if(!from()){
    const best=E.legalActions(state,{mode:'deploy',actorId:attacker}).sort((a,b)=>a.hex.r-b.hex.r)[0]
    if(best)apply(best)
    apply(end)
    continue
   }
   const jab=E.legalActions(state,{mode:'jab',actorId:attacker}).find(a=>a.targetId===id)
   if(jab){
    const hp=target().health
    apply(jab)
    const ko=state.events.some(e=>e.type==='ko'&&e.unitId===id)
    if(ko||!hit&&target().health<hp){
     cases.push({id,order:state.history.length,clip:ko?'die':'hit'})
     hit=true
    }
   }else{
    const goal=target().position||state.units[general].position
    const distance=p=>E.shortestDistance(state,p,[goal])
    const best=E.legalActions(state,{mode:'step',actorId:attacker})
     .sort((a,b)=>distance(a.path.at(-1))-distance(b.path.at(-1)))[0]
    if(best&&distance(best.path.at(-1))<distance(from()))apply(best)
   }
   if(state.phase==='actions')apply(end)
  }
  assert.deepEqual(cases.filter(x=>x.id===id).map(x=>x.clip),['hit','die'],id)
 }
 assert.equal(state.resultReason,'generalDefeated')
 assert.equal(state.winner,'S')
 return {initial,state,commands:state.history,cases}
}
