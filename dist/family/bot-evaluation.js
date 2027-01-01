// Public board features shared by local practice and the campaign policy.
// The reducer owns legality, reaction order, terrain expiry and all damage.
import {actions,blocks,probe,extraRange} from '../mantle/rules.js';
import {enumerationInterrupted,withEnumerationBudget} from '../search-enumeration.js';

export {blocks,extraRange};
// Ice Cairn shields only engaged crew. Avoid taking a slot and spending
// Cairn's deployment charge when no ally in building reach can benefit.
export function usefulBuilder(s,a,E,hex=null){
 if(a.characterId!=='cairn')return true;
 const foes=E.alive(s,E.other(a.team)).filter(u=>!u.isGeneral);
 return E.alive(s,a.team).some(u=>!u.isGeneral&&u.shield<3&&
  (hex?E.dist(hex,u.position)===1:E.dist(a.position,u.position)<=3)&&
  foes.some(v=>E.dist(v.position,u.position)===1));
}
export const deniedStep=(s,u,from,p,E)=>s.familyVersion===1&&
 E.blockedStep(s,u,from,p);
export function* fieldOrders(s){
 if(s.familyVersion===1&&s.mantle)for(const a of actions(s))if(a.kind!=='Plan')yield a;
}

// The ordinary mantleOrder menu also generates every standing Plan. Ask
// only for the requested field order, keeping native pick indices and the
// same reducer budget (including rejected branches) as legalActions.
export function fieldChoices(s,base,E,searchBudget){
 const rows=[];
 function visit(action){
  try{
   const state=probe(action,()=>E.apply(s,action,{record:false}),visit);
   if(state)rows.push({action,state});
  }catch(err){if(enumerationInterrupted(err))throw err;}
 }
 return withEnumerationBudget(searchBudget,()=>{visit(base);return rows;},rows);
}

export function familyValue(s,team,E){
 if(s.familyVersion!==1)return 0;
 const sign=t=>t===team?1:-1;
 let score=0;
 for(const f of s.mantle?.fields||[]){
  if(!f.team)continue;
  const value=f.hp?2+f.hp:f.kind==='Cable'?2:3;
  score+=sign(f.team)*value;
 }
 for(const t of ['S','N']){
  const b=s.family?.bramblefolk?.[t];
  if(b){
   score+=sign(t)*((b.acorns||0)*2+(b.trap?3:0)+(b.tunnel?3:0));
  }
  for(const u of E.alive(s,t)){
   const m=u.m;
   if(m?.nBoost===s.globalTurn||m?.brambleMove===s.globalTurn)score+=sign(t)*2;
   if(m?.brambleAttack?.turn===s.globalTurn||m?.brambleRange===s.globalTurn)score+=sign(t)*3;
  }
  const mark=s.family?.rimebound?.marks?.[t];
  if(!mark)continue;
  const harmful=mark.kind==='area'||mark.kind==='strike';
  const targets=harmful?E.combatants(s,E.other(t)):E.alive(s,t);
  for(const u of targets){
   if(E.dist(u.position,mark.at)>(mark.kind==='area'?1:0))continue;
   if(harmful)score+=sign(t)*Math.min(mark.n,u.health+(u.shield||0))*(u.isGeneral?12:3);
   else if(!u.isGeneral)score+=sign(t)*Math.min(mark.n,mark.kind==='shield'?3-u.shield:E.unitMaxHealth(u)-u.health)*2;
  }
 }
 for(const hole of s.family?.ice?.breaches||[]){
  // A breach is permanent and helps either side. Reward access on a
  // route toward the rival general, not the side that paid to open it.
  for(const u of E.alive(s))if(!u.isGeneral&&E.dist(u.position,hole.position)<=2){
   const goal=E.general(s,E.other(u.team))?.position;
   if(goal&&E.dist(goal,hole.position)<E.dist(goal,u.position))score+=sign(u.team)*3;
  }
 }
 for(const shelf of s.family?.ice?.shelves||[]){
  // A shelf can be used by either side. Prefer an opening our crew can reach.
  for(const u of E.alive(s))if(!u.isGeneral&&shelf.tiles.some(p=>E.dist(p,u.position)<=1))score+=sign(u.team)*2;
 }
 return score;
}

// Recovery on a silent worker runs on the game thread. Explore only native
// standalone commands and the acting hand's signatures. Charge every prefix,
// including rejected ones, and stop after the first useful successor.
export function emergencyChoice(s,E,take){
 const team=s.activeTeam,p=s.players[team],goal=E.general(s,E.other(team))?.position;
 function* candidates(){
  yield* fieldOrders(s);
  if(!p.energy)return;
  for(const cardId of p.hand){
   const d=E.matchCardDefinition(s,cardId);
   if(d?.effect.handler!=='mantle'||d.energy>p.energy)continue;
   const a=s.units[team+':'+d.actor];
   if(a?.position&&!E.frozen(s,a))yield {type:'play',mode:'printed',cardId,actorId:a.id};
  }
 }
 let remaining=10,work=1200;
 for(const action of candidates()){
  if(remaining<=0||work<=0)break;
  // One prefix and one complete placement are enough for recovery.
  let tries=s.units[action.actorId]?.characterId==='cairn'&&action.type==='play'?2:remaining;
  const budget={take(kind,n=1){
   if((work-=n)<0)return false;
   if(kind!=='attempt')return true;
   if(tries<=0||remaining<=0)return false;
   tries--;remaining--;
   return take();
  }};
  for(const row of fieldChoices(s,action,E,budget)){
   const next=row.state;
   if(next.phase==='ended'){
    if(next.winner===team)return row.action;
    continue;
   }
   let gain=familyValue(next,team,E)-familyValue(s,team,E);
   for(const u of Object.values(s.units)){
    const v=next.units[u.id],sign=u.team===team?1:-1;
    if(u.inside&&v.position)gain+=sign*6;
    gain+=sign*((v.health-u.health)*(u.isGeneral?9:3)+v.shield-u.shield);
    if(goal&&u.team===team&&u.position&&v.position)gain+=E.dist(u.position,goal)-E.dist(v.position,goal);
   }
   if(gain>0)return row.action;
  }
 }
}
