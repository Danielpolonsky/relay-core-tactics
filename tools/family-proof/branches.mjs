import assert from 'node:assert/strict'
import {hash,deck} from './context.mjs'

// Reject fixtures that only label the enabled arm, equip a lookalike, or
// exercise a legacy match. The official verifier then applies the commands
// and checks the authored positive AND negative board values in both arms.
function checkedFixture(ctx,fixture,{row,m,e}){
 const {E,catalog}=ctx
 const recorded=[]
 let initial
 function create(enabled){
  const s=fixture.create(enabled)
  assert.equal(s.familyVersion,1)
  assert.equal(s.objective,'assault')
  assert.equal(s.collectionRules?.rulesId,catalog.rules.id)
  assert.equal(E.compatibleContent(s),true)
  // Maple can give Hazel a shield on opening deployment, a full turn
  // before either arm of this fixture. Use the same unshielded bystander
  // in both mid-turn setups. Never clear the actor's use history.
  if(row.id==='maple'&&e.replaces&&e.params.after==='move')s.units['S:hazel'].shield=0
  const instance=row.kind==='crew'?s.units['S:'+row.id]:
   Object.values(s.cardInstances).find(ci=>ci.owner==='S'&&ci.definitionId===row.id)
  const tr=instance?.training
  assert.ok(tr&&tr.level>=m.level,'Missing eligible training for '+e.id)
  assert.equal(tr.evolutions.includes(e.id),enabled)
  const hook=tr.hooks[e.hook]
  if(Array.isArray(hook))assert.deepEqual(hook.find(p=>p.id===e.id),enabled?{id:e.id,...e.params}:undefined)
  else assert.deepEqual(hook,enabled?(e.params??true):undefined)
  for(const g of row.grows)assert.equal(tr.stats[g.path]??g.values[0],g.values[tr.level-1])
  for(const req of e.requires||[]){
   const peer=s.units['S:'+req.id]??Object.values(s.cardInstances).find(ci=>ci.owner==='S'&&ci.definitionId===req.id)
   assert.ok(peer?.training?.level>=req.level,'Unmet training prerequisite '+e.id)
  }
  // Compare the complete initial boards independently of the probes.
  // Only this option and its already expired use on deployment may differ.
  const board=structuredClone(s)
  const item=board.units[instance.id]??Object.values(board.cardInstances).find(ci=>ci.owner==='S'&&ci.definitionId===row.id)
  item.training.evolutions=item.training.evolutions.filter(id=>id!==e.id)
  const hooks=item.training.hooks
  if(Array.isArray(hooks[e.hook]))hooks[e.hook]=hooks[e.hook].filter(p=>p.id!==e.id)
  if(!Array.isArray(hooks[e.hook])||!hooks[e.hook].length)delete hooks[e.hook]
  if(item.trainingUses?.[e.id]!==undefined){
   assert.ok(item.trainingUses[e.id]<s.players.S.turnsStarted,e.id)
   delete item.trainingUses[e.id]
   if(!Object.keys(item.trainingUses).length)delete item.trainingUses
  }
  initial??=board
  assert.deepEqual(board,initial,'Unequal starting conditions '+e.id)
  return s
 }
 function spot(name){
  const t=fixture[name]
  return {...t,commands(s,enabled){
   const old=JSON.stringify(s)
   const commands=typeof t.commands==='function'?t.commands(s,enabled):t.commands
   assert.equal(JSON.stringify(s),old,'Commands mutated the start position')
   recorded.push(hash([name,enabled,old,commands,t.probes,t.active,t.control]))
   return commands
  }}
 }
 if(e.replaces!==undefined&&e.hook==='battle.reaction'){
  const {positive:p,negative:n}=fixture
  const {action,target}=e.params
  const field={shield:'shield',heal:'health',cleanse:'spores',spore:'spores',mark:'mark',chill:'chill',thaw:'chill'}[action]
  assert.ok(field&&p.probes.length===1&&p.probes[0].pool==='units'&&p.probes[0].field===field)
  assert.deepEqual(p.probes,n.probes)
  const actor='S:'+(row.ownerId??row.id),victim=p.probes[0].id
  assert.equal(victim===actor,target==='self')
  assert.equal(victim.startsWith('N:'),target==='adjacentEnemy')
  if(action==='mark'){assert.equal(p.control[0],null);assert.equal(p.active[0].sourceTeam,'S')}
  else assert.equal(p.active[0]-p.control[0],['cleanse','thaw'].includes(action)?-1:1)
  assert.equal(p.commands[0].actorId,actor)
  assert.notEqual(n.commands[0].actorId,actor)
  if(row.ownerId){
   const play=p.commands[0]
   assert.equal(play.type,'play')
   assert.equal(create(true).cardInstances[play.cardId].definitionId,row.id)
  }
 }
 return {entry:{id:e.id,create,positive:spot('positive'),negative:spot('negative')},recorded}
}

export function verifyBranches(ctx,required,fixtures){
 const wrapped=fixtures.map(f=>{
  assert.ok(required.has(f.id),'Unrecognized case '+f.id)
  try{return checkedFixture(ctx,f,required.get(f.id))}
  catch(e){throw new Error(f.id+' '+e.message,{cause:e})}
 })
 // "all" is relative to the explicit obligation set. Nothing from the old
 // evidence is copied into these rows, including originally retained IDs.
 const rows=[...new Set([...required.values()].map(v=>v.row))]
 const evidence=ctx.verifyProgressionCases({engine:ctx.E,rulesId:ctx.catalog.rules.id,rows,cases:wrapped.map(w=>w.entry),all:true})
 for(const {entry,recorded} of wrapped){
  assert.equal(recorded.length,4)
  evidence.cases[entry.id].outcome=hash(recorded)
 }
 assert.deepEqual(new Set(Object.keys(evidence.cases)),new Set(required.keys()))
 return evidence
}

// Exercise exclusion through actual equalized and collection composition.
// A stored legacy selection must neither equip a replacement by accident
// nor continue to emit its old hook from a retired item.
export function verifyExclusions(ctx,required){
 const {base,catalog,composeMatch}=ctx,excluded={}
 const north=deck(ctx.E,'robots')
 for(const r of Object.values(base.byId)){
  const row=catalog.byId[r.id]
  for(const m of r.milestones)for(const e of m.choices){
   if(!required.has(e.id))continue
   const south=row.kind==='crew'?{characters:[r.id],commonCards:[]}:{characters:[],commonCards:[r.id]}
   const opts={south,north,allOwned:true}
   const selections={S:{[r.id]:{[m.id]:e.id}}}
   assert.throws(()=>composeMatch(catalog,{...opts,kind:'friend-equalized',equalLevel:15,branchSelections:selections}),/Invalid equalized branch selection/,e.id)
   const tr=composeMatch(catalog,{...opts,kind:'solo',profiles:{S:{items:{[r.id]:{level:15,unlockedEvolutions:[e.id]}}}}})
   const item=tr.teams.S[r.id]
   assert.deepEqual(item.evolutions,[],e.id)
   assert.deepEqual(item.hooks,{},e.id)
   excluded[e.id]=hash([selections,item])
  }
 }
 assert.deepEqual(new Set(Object.keys(excluded)),required)
 return excluded
}
