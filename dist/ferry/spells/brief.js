// What a spell effect is allowed to know. It is read from the events the engine
// already produced, never from the card's printed numbers, so levels, evolutions
// and other rules variants reach the art without new code.
//   from   caster on the board, to   the chosen unit or hex (or null)
//   units  everyone the order touched, with what happened to each
//   cells  the spaces the order covers, with their distance in steps
const TOUCH={damage:'damage',shield:'shield',spore:'spores',consume:'spent',chill:'chill',heal:'heal'}
const STATE={freeze:'froze',thaw:'thawed',shatter:'shattered',mark:'marked',root:'rooted',ko:'ko',buildingDestroyed:'ko'}
export function readOrder({command,prev,next,E,xy,radius=0,sight=false,tells}){
 const now=id=>E.entity(next,id),was=id=>E.entity(prev,id),caster=was(command.actorId),origin=caster.position
 const seat=e=>e.position||was(e.unitId)?.position||now(e.unitId)?.position,units=new Map(),steps=p=>E.dist(origin,p)
 for(const e of next.events){
  if(!e.unitId||!(TOUCH[e.type]||STATE[e.type]))continue
  // Someone else's answer to the order (a passive, a counter) is not the spell.
  if(e.type==='damage'?e.sourceId!==caster.id||e.unitId===caster.id:e.type!=='ko'&&e.type!=='buildingDestroyed'&&tells&&!tells.has(e.type))continue
  const p=seat(e),who=was(e.unitId);if(!p||!who)continue
  const u=units.get(e.unitId)||{id:e.unitId,...xy(p),hex:E.key(p),steps:steps(p),main:e.unitId===command.targetId,enemy:who.team!==caster.team}
  if(TOUCH[e.type])u[TOUCH[e.type]]=(u[TOUCH[e.type]]||0)+(e.amount||0)
  else u[STATE[e.type]]=true
  if(e.absorbed)u.absorbed=(u.absorbed||0)+e.absorbed
  units.set(e.unitId,u)
 }
 const goal=command.hex||command.targetId&&was(command.targetId)?.position||null,center=goal||origin
 const cells=E.cells(next).map(p=>({...xy(p),hex:E.key(p),steps:E.dist(center,p),open:!E.blocked(next,p)&&(!sight||E.los(next,center,p))}))
 return {from:{...xy(origin),hex:E.key(origin),id:caster.id},to:goal&&{...xy(goal),hex:E.key(goal)},units:[...units.values()],
  cells:cells.filter(c=>c.open&&c.steps<=radius),board:cells.map(({x,y,hex,open})=>({x,y,hex,open})),seed:[...E.key(origin),...(goal?E.key(goal):'')].join('')}
}
