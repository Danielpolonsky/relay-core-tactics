// Independent native board expectations for replaced crew slots only.
import assert from 'node:assert/strict';

const helpers={
 robots:['patch','loom','architect','relay'],
 aliens:['brood','cordyx','cuckoo','gulper'],
 squirrels:['teasel','hazel','oak','scout'],
 frost:['sextant','flurry','breakwater','cairn']
};
const pos=(q,r)=>({q,r});
const step=(actorId,to)=>({type:'basic',action:'step',actorId,path:[to]});

export function crewCases({E,content,catalog,composeMatch}){
 const cases=[],north=E.completeDeck({characters:[...helpers.robots]});
 for(const row of Object.values(catalog.byId)){
  if(row.kind!=='crew'||row.legacy)continue;
  const filler=helpers[row.access==='neutral'?'robots':row.access];
  const south=E.completeDeck({characters:[row.id,...filler.filter(id=>id!==row.id)].slice(0,4)});
  const [actor,ally,,other]=south.characters.map(id=>'S:'+id),foe='N:patch';
  for(const m of row.milestones)for(const choice of m.choices){
   if(!choice.replaces)continue;
   const {id,params:p}=choice;
   assert.equal(choice.hook,'battle.reaction');
   assert.equal(p.limit,'ownerTurn');
   assert.equal(p.amount,1);
   const victim={
    self:actor,adjacentEnemy:foe,adjacentLowShieldAlly:ally,adjacentWoundedAlly:ally
   }[p.target];
   assert.ok(victim,id);
   function create(enabled){
    const item=(unlockedEvolutions=[])=>({level:15,unlockedEvolutions});
    const profiles={S:{items:{[row.id]:item(enabled?[id]:[]),[row.signatureIds[0]]:item()}},N:{items:{patch:item()}}};
    const progression=composeMatch(catalog,{kind:'solo',allOwned:true,south,north,profiles});
    // Coil gains shield and Maple swaps on deploy. Start North to put opening reactions
    // and the tested play on different owner turns, without editing usage.
    let s=E.createMatch({south,north,progression,seed:2912,mapId:'atrium',objective:'assault',
     familyVersion:1,deploymentMode:'classic',firstTeam:['coil','maple'].includes(row.id)?'N':'S'});
    if(s.activeTeam==='N')s=E.apply(s,{type:'end'});
    if(s.family.bloom?.pending){
     const release=E.legalActions(s,{mode:'mantleOrder',actorId:actor}).find(c=>c.kind==='bloom:release');
     assert.ok(release,id);
     s=E.apply(s,release);
    }
    const a=s.units[actor],v=s.units[ally],x=s.units[foe];
    assert.deepEqual(a.training.evolutions,enabled?[id]:[],id);
    assert.notEqual(a.trainingUses?.[id],s.players.S.turnsStarted,id);
    // A single adjacent target of each allegiance. No other crew can
    // compete for the probe, including when a guard grants formation shield.
    Object.assign(a,{position:pos(0,p.after==='move'?1:0),health:E.unitMaxHealth(a)-2,shield:0,chill:p.action==='thaw'?1:0});
    Object.assign(v,{position:pos(-1,0),health:E.unitMaxHealth(v)-2,shield:0});
    Object.assign(x,{position:pos(1,0),health:p.after==='ko'?1:E.unitMaxHealth(x),shield:0});
    s.players.S.energy=content.rules.maxEnergy;
    const {hand,drawPile}=s.players.S,guard=k=>s.cardInstances[k].definitionId==='cmd_guard';
    if(!hand.some(guard)){
     const i=drawPile.findIndex(guard);
     assert.ok(i>=0,id);
     [hand[0],drawPile[i]]=[drawPile[i],hand[0]];
    }
    return s;
   }
   const state=create(false);
   const command={
    move:step(actor,pos(0,0)),
    basicHit:{type:'basic',actorId:actor,action:'jab',targetId:foe},
    ko:{type:'basic',actorId:actor,action:'jab',targetId:foe},
    shielded:{type:'play',actorId:actor,cardId:state.players.S.hand.find(k=>state.cardInstances[k].definitionId==='cmd_guard')}
   }[p.after];
   assert.ok(command,id);
   const [field,control,active]={
    mark:['mark',null,{sourceTeam:'S',expiresAfterSourceTurn:state.players.S.turnsStarted+1}],
    spore:['spores',0,1],chill:['chill',0,1],thaw:['chill',1,0],
    shield:['shield',0,1],heal:['health',state.units[victim].health,state.units[victim].health+1]
   }[p.action];
   const probes=[{pool:'units',id:victim,field}];
   cases.push({id,create,
    positive:{commands:[command],probes,control:[control],active:[active]},
    negative:{commands:[step(other,pos(0,2))],probes,control:[control],active:[control]}
   });
  }
 }
 return cases;
}
