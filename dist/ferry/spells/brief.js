// What a spell effect is allowed to know. It is read from the events the engine
// already produced, never from the card's printed numbers, so levels, evolutions
// and other rules variants reach the art without new code.
//   from   caster on the board, to   the chosen unit or hex (or null)
//   units  everyone the order touched, with what happened to each
//   cells  the spaces the order covers, with their distance in steps; bite, those
//          where it touches enemies, when its help to the crew reaches further
// A `wide` brief also tells of moves, lost shields and drawn cards:
//   path   the hexes the caster crossed, end  where they stand afterwards
//   old, now  on a unit: where the order found it and where it left it
const TOUCH={damage:'damage',shield:'shield',spore:'spores',consume:'spent',chill:'chill',heal:'heal',power:'power'}
const STATE={freeze:'froze',thaw:'thawed',shatter:'shattered',mark:'marked',root:'rooted',ko:'ko',buildingDestroyed:'ko',cleanse:'cleansed',jam:'jammed'}
export function readOrder({command,prev,next,E,xy,radius=0,sight=false,strike=radius,tells,wide=false,arrive=false}){
 const now=id=>E.entity(next,id),was=id=>E.entity(prev,id),caster=was(command.actorId),end=now(command.actorId)?.position||command.path?.at(-1)||command.hex&&caster.position||caster.position,origin=arrive?end:caster.position
 const seat=e=>e.position||was(e.unitId)?.position||now(e.unitId)?.position,units=new Map(),steps=p=>E.dist(origin,p)
 const add=(id,p,who)=>{const u=units.get(id)||{id,...xy(p),hex:E.key(p),steps:steps(p),main:id===command.targetId,enemy:who.team!==caster.team};units.set(id,u);return u}
 for(const e of next.events){
  if(wide&&e.type==='ready'){const p=now(e.unitId)?.position,who=was(e.unitId);if(p&&who)add(e.unitId,p,who)[e.action==='step'?'step':'jab']=true;continue}
  if(!e.unitId||!(TOUCH[e.type]||STATE[e.type]))continue
  // Someone else's answer to the order (a passive, a counter) is not the spell.
  if(e.type==='damage'?e.sourceId!==caster.id||e.unitId===caster.id:e.type!=='ko'&&e.type!=='buildingDestroyed'&&tells&&!tells.has(e.type))continue
  const p=(wide?e.unitId===caster.id?end:was(e.unitId)?.position:null)||seat(e),who=was(e.unitId);if(!p||!who)continue
  const u=add(e.unitId,p,who)
  if(TOUCH[e.type])u[TOUCH[e.type]]=(u[TOUCH[e.type]]||0)+(e.amount||0)
  else u[STATE[e.type]]=true
  if(e.absorbed)u.absorbed=(u.absorbed||0)+e.absorbed
  units.set(e.unitId,u)
 }
 if(wide)for(const who of E.combatants(prev)){
  const p=who.position,q=now(who.id)?.position;if(!p)continue
  // Someone knocked out at the end of a pull fell where the pull had brought them.
  const fell=q||next.events.findLast(e=>e.unitId===who.id&&e.position)?.position||p
  const lost=(who.shield||0)-(now(who.id)?.shield||0)-(units.get(who.id)?.absorbed||0),moved=E.key(p)!==E.key(fell)&&who.id!==caster.id
  if(q&&lost>0)add(who.id,p,who).stripped=lost
  if(moved)add(who.id,p,who).moved=true
  if(who.id===command.targetId&&who.mark&&!now(who.id)?.mark&&!units.get(who.id)?.cleansed)add(who.id,p,who).unmarked=true
  const u=units.get(who.id);if(u&&who.id!==caster.id)Object.assign(u,{old:xy(p),now:xy(fell)})
 }
 const goal=command.hex||command.targetId&&was(command.targetId)?.position||null,center=wide&&(command.path||!command.targetId&&E.key(end)!==E.key(caster.position))?end:goal||origin
 const crossed=command.path||[],stop=crossed.findIndex(p=>E.key(p)===E.key(end)),route=[caster.position,...stop>=0?crossed.slice(0,stop+1):E.key(end)===E.key(caster.position)?[]:[end]]
 const cells=E.cells(next).map(p=>({...xy(p),hex:E.key(p),steps:E.dist(center,p),open:!E.blocked(next,p)&&(!sight||E.los(next,center,p))}))
 return {path:route.map(xy),end:{...xy(end),hex:E.key(end),id:caster.id},draws:next.events.filter(e=>e.type==='draw'&&e.team===caster.team).length,north:xy({q:0,r:1}).y>xy({q:0,r:0}).y,
  from:{...xy(origin),hex:E.key(origin),id:caster.id},to:goal&&{...xy(goal),hex:E.key(goal)},units:[...units.values()],
  cells:cells.filter(c=>c.open&&c.steps<=radius),bite:cells.filter(c=>c.open&&c.steps<=strike),board:cells.map(({x,y,hex,open})=>({x,y,hex,open})),seed:[...E.key(origin),...(goal?E.key(goal):'')].join('')}
}
