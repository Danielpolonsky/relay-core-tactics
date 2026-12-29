import {enumerationWork} from '../search-enumeration.js';
// Only register the implemented minipool below. No runtime access to external catalogs.
const defs={
 "vesper.1.b": {
  "name": "Seed guard",
  "summary": "After actual basic infection, Vesper may cleanse one of its own Spores instead of infecting."
 },
 "vesper.2.a": {
  "name": "Spore Garden",
  "summary": "Give the first-basic-attack Spore to a surviving enemy adjacent to the struck crew instead of the initial foe."
 },
 "vesper.2.b": {
  "name": "Spore sleeve",
  "summary": "A basic infection can transfer one existing Spore from adjacent allied crew into the enemy instead of creating one."
 },
 "vesper.3.b": {
  "name": "Cross-pollination",
  "summary": "Once per match a fresh Spore placed by Vesper on a saturated enemy may instead mark a nearby infected crew; no cap overflow."
 },
 "mycel.1.a": {
  "name": "Mycel lattice",
  "summary": "Once each own turn select which tied wounded adjacent ally receives the normal Mender heal."
 },
 "mycel.1.b": {
  "name": "Understory",
  "summary": "Mender can cleanse one Spore from its chosen patient instead of healing it."
 },
 "mycel.2.a": {
  "name": "Field Care",
  "summary": "Mender may choose its patient relative to an adjacent living friendly building instead of itself."
 },
 "mycel.2.b": {
  "name": "Nurse roots",
  "summary": "If the patient is beside a living building, transfer one existing shield from Mycel to it instead of ordinary heal."
 },
 "leech.1.a": {
  "name": "Blood vessel",
  "summary": "When Leech would overheal from a basic attack, store one excess heal until its next own turn; cannot stockpile. The next time Leech itself suffers health damage and survives before expiry, it may consume that stored point to heal one. No resurrection or infinite storage."
 },
 "leech.1.b": {
  "name": "Filter feeder",
  "summary": "After a basic hit deals health damage, spend its lifesteal on stripping one shield from another adjacent enemy instead of healing."
 },
 "leech.2.a": {
  "name": "Field Care",
  "summary": "After a lifesteal hit, give up self-heal to cleanse one Spore from an adjacent friendly crew."
 },
 "leech.2.b": {
  "name": "Thornproof Skin",
  "summary": "After a basic attack deals genuine health damage, trade lifesteal to become immune to the next counterfire before next own turn. Normal hits still land; no redirected healing."
 },
 "leech.3.b": {
  "name": "Blood bank",
  "summary": "Once per match a lethal basic hit may bank one unused heal as a visible pickup on the defeated crew's hex."
 },
 "oracle.1.b": {
  "name": "Spore census",
  "summary": "Trade basic spread for marking the initially attacked infected crew instead."
 },
 "oracle.2.a": {
  "name": "Spore Garden",
  "summary": "Oracle may choose which adjacent enemy receives the spread rather than infecting all, concentrating one dose within the current cap."
 },
 "oracle.2.b": {
  "name": "Deep search",
  "summary": "After a spread reaches a second foe, swap the top two cards in your deck once per turn without drawing."
 },
 "wisp.1.b": {
  "name": "Veil walk",
  "summary": "After a basic Move, Wisp may cleanse itself instead of shielding."
 },
 "wisp.2.b": {
  "name": "Phase slip",
  "summary": "If Wisp's destination neighbors a living structure, move its earned shield to a wounded crew beside that structure."
 },
 "brood.1.b": {
  "name": "Carrier coat",
  "summary": "Brood's first basic infection can instead seed one Spore on a reachable neighboring crew if the actual target is already saturated."
 },
 "thorn.1.b": {
  "name": "Safe thorns",
  "summary": "Retaliation can strip one shield rather than dealing damage; never triggers another retaliation."
 },
 "thorn.2.a": {
  "name": "Focused Strike",
  "summary": "Trade retaliation damage for rooting only an adjacent attacking crew until next own turn, never as well as retaliation damage."
 },
 "thorn.3.b": {
  "name": "Garden guard",
  "summary": "Once per match a retaliation may redirect to one foe next to its attacker if that foe is rooted; never hit both."
 },
 "maw.1.a": {
  "name": "Pack feeder",
  "summary": "If a basic attack would overheal Maw, route a single overflow point to one wounded adjacent crew once per turn."
 },
 "maw.1.b": {
  "name": "Devourer’s Grasp",
  "summary": "After a basic attack deals health damage, sacrifice that hit's normal self-heal to Root the struck enemy crew only if it survived at one health. Do not transfer healing to another crew."
 },
 "maw.2.a": {
  "name": "Field Care",
  "summary": "If a lifesteal hit defeats crew, reserve one of its healing points for a future adjacent crew until next turn."
 },
 "maw.3.b": {
  "name": "Starving host",
  "summary": "Once per match surrender Maw's full lifesteal on a hit to strip one Spore and one shield from the surviving target."
 },
 "prism.2.b": {
  "name": "Friendly facet",
  "summary": "After spreading to multiple crew, transfer a Spore from a friendly nearby crew to one of the newly infected enemies."
 },
 "molt.1.b": {
  "name": "Living armor",
  "summary": "Trade first-hit mitigation to cleanse one Spore from Molt after that hit."
 },
 "molt.2.a": {
  "name": "Focused Strike",
  "summary": "Instead of reducing its own first hit, pledge that armor to an adjacent allied crew; armor expires if they separate."
 },
 "molt.2.b": {
  "name": "Husk guard",
  "summary": "Molt may spend its first armor absorption on an adjacent living building, rather than gaining new shield on a building."
 },
 "nexus.1.b": {
  "name": "Care exchange",
  "summary": "Mender may move an existing Mark from its patient to Nexus instead of healing."
 },
 "nexus.2.a": {
  "name": "Shield Transfer",
  "summary": "When Nexus heals, its patient may swap their shields with Nexus instead of taking the ordinary heal."
 },
 "nexus.2.b": {
  "name": "Graft line",
  "summary": "After healing an adjacent crew, Nexus may hand that crew one of its own shields, in place of its next passive heal."
 },
 "eclipse.1.b": {
  "name": "Seed eclipse",
  "summary": "In place of basic Spore spread, move one Spore from the attacked foe to an adjacent uninfected foe."
 },
 "eclipse.2.b": {
  "name": "Twilight",
  "summary": "Mark an infected survivor instead of propagating its Spores when it has no susceptible neighbors."
 },
 "stalker.1.b": {
  "name": "Patient zero",
  "summary": "After a successful basic hit on a spore-saturated crew, Mark the survivor rather than adding a wasted Spore."
 },
 "stalker.2.b": {
  "name": "Pursuit",
  "summary": "Trade the first basic Spore for one legal forward step into a vacated neighboring hex if that enemy is defeated."
 },
 "carapace.1.a": {
  "name": "Front shell",
  "summary": "Choose a neighboring crew to shelter at turn end: Carapace's next armor trigger can intercept one hit on that crew instead of on itself while adjacent."
 },
 "carapace.1.b": {
  "name": "Hull shed",
  "summary": "Spend unused armor to cleanse one Spore on itself when first struck rather than mitigating damage."
 },
 "carapace.2.a": {
  "name": "Field Care",
  "summary": "Redirect armor to a wounded adjacent ally instead of self only when a previewed incoming hit would damage health."
 },
 "carapace.2.b": {
  "name": "Guardian shell",
  "summary": "The armor may guard a neighboring living structure for one hit instead of Carapace."
 },
 "carapace.3.a": {
  "name": "Shed plate",
  "summary": "When shelter actually prevents damage, place one removable shield on the sheltered crew at Carapace's next turn start if both are still adjacent."
 },
 "grafter.1.b": {
  "name": "Graft keeper",
  "summary": "Instead of taking shield beside living buildings at turn start, heal one damaged neighboring living building one HP."
 },
 "grafter.2.b": {
  "name": "Graft donor",
  "summary": "Move one existing shield from Grafter to a crew neighboring the same living host instead of granting a new shield."
 }
};
// Approved v3.2.1 correction: the old Starving Host required health damage and leftover shield on a non-piercing basic attack.
defs['maw.3.b'].summary='Once per match, if Maw’s basic attack breaks a spored enemy crew’s last shield, deals health damage and leaves it alive, trade all healing from this attack to consume one Spore and Root the survivor through its next turn.';
delete defs['leech.3.b']; // bank pickup requires an independent field lifecycle
// Owner arms one *optional passive order* for this crew's next eligible passive opportunity.
// Stock behavior (and all costs) is preserved when no such order can legally resolve.
export const bloomDeltas=Object.freeze(Object.fromEntries(Object.entries(defs).map(([id,d])=>[id,Object.freeze({id,hook:'bespoke.'+id,...d})])));
const cmp=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0, d=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r)), near=(a,b)=>!!a?.position&&!!b?.position&&d(a.position,b.position)===1;
const body=u=>u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral;
const living=b=>b?.position&&b.health>0&&['organ','root','husk'].includes(b.kind);
const entities=s=>[...Object.values(s.units),...Object.values(s.buildings||{})].sort(cmp);
export const bloomHas=(u,id)=>Object.hasOwn(defs,id)&&u?.characterId===id.split('.')[0]&&Object.hasOwn(u.training?.hooks||{},'bespoke.'+id);
const targetIDs=new Set('vesper.2.a vesper.2.b vesper.3.b mycel.1.a mycel.2.a leech.1.b leech.2.a oracle.2.a wisp.2.b brood.1.b thorn.3.b maw.1.a maw.2.a prism.2.b molt.2.a molt.2.b eclipse.1.b carapace.1.a carapace.2.a carapace.2.b grafter.1.b grafter.2.b'.split(' '));
const enemyTarget=new Set('vesper.2.a vesper.3.b leech.1.b oracle.2.a brood.1.b thorn.3.b eclipse.1.b'.split(' '));
const structureTarget=new Set('mycel.2.a molt.2.b carapace.2.b grafter.1.b'.split(' '));
const single=new Set('vesper.3.b thorn.3.b maw.3.b'.split(' '));
const used=(s,u,id)=>!!s.bloomMatchUses?.[u.id+':'+id];
function legalTarget(s,u,id,v){if(!targetIDs.has(id))return v===null;return !!v&&v.id!==u.id&&(structureTarget.has(id)?living(v):body(v))&&(enemyTarget.has(id)?u.team!==v.team:u.team===v.team);}
export function orderOptions(s,u){enumerationWork('generate');
 if(!s.collectionRules||s.activeTeam!==u?.team||!body(u)||u.bloomOrderTurn===s.globalTurn)return [];
 const out=[];for(const k of Object.keys(u.training?.hooks||{})){enumerationWork('scan');if(!k.startsWith('bespoke.'))continue;const id=k.slice(8);
 if(!bloomHas(u,id)||id==='carapace.3.a'||single.has(id)&&used(s,u,id))continue;
 for(const v of targetIDs.has(id)?entities(s):[null]){enumerationWork('scan');if(legalTarget(s,u,id,v))out.push({type:'bloomOrder',actorId:u.id,choiceId:id,...(v?{targetId:v.id}:{})});}}return out;
}
export function order(s,cmd,c){const u=s.units[cmd.actorId];if(!orderOptions(s,u).some(a=>a.choiceId===cmd.choiceId&&a.targetId===cmd.targetId))throw Error('Bloom order unavailable');
 u.bloomOrder={id:cmd.choiceId,target:cmd.targetId||null,turn:s.globalTurn,ownerTurn:s.players[u.team].turnsStarted};u.bloomOrderTurn=s.globalTurn;c.log('bloomOrder',{unitId:u.id,choiceId:cmd.choiceId,targetId:cmd.targetId||null});}
const idOf=(s,u)=>{const o=u?.bloomOrder;return o&&body(u)&&bloomHas(u,o.id)&&s.globalTurn<=o.turn+2&&!used(s,u,o.id)?o.id:'';};
const dst=(s,u)=>s.units[u?.bloomOrder?.target]||s.buildings?.[u?.bloomOrder?.target];
function consume(s,u,id,c,v){delete u.bloomOrder;if(single.has(id))(s.bloomMatchUses??={})[u.id+':'+id]=true;c.log('bloomEvolution',{sourceId:u.id,choiceId:id,targetId:v?.id||u.id});return true;}
const canShield=u=>body(u)&&u.shield+(u.pressureDressing?1:0)<3;
const ferry=(c,src,to)=>{if(src.shield<=0||!canShield(to))return false;src.shield--;c.shield(to,1);return true;};
const wounded=(u,c)=>body(u)&&u.health<c.max(u);
const allied=(u,v)=>body(u)&&body(v)&&u.team===v.team&&u.id!==v.id;
const enemy=(u,v)=>body(v)&&u.team!==v.team;
const habitat=(s,u)=>Object.values(s.buildings||{}).filter(b=>living(b)&&b.team===u.team&&s.players[u.team].turnsStarted>=b.readyAtOwnerTurn);
const prune=(s,u)=>{if(u.bloomOrder&&s.globalTurn>=u.bloomOrder.turn+2)delete u.bloomOrder;};
export function afterOwnStart(s,team,c){for(const u of Object.values(s.units).filter(u=>u.team===team)){
 if(u.bloomArmorAid){const v=s.units[u.bloomArmorAid];if(body(u)&&allied(u,v)&&near(u,v)&&bloomHas(u,'carapace.3.a')){c.shield(v,1);c.log('bloomEvolution',{choiceId:'carapace.3.a',sourceId:u.id,targetId:v.id});}delete u.bloomArmorAid;}
 delete u.bloomLeechBank;delete u.bloomCounterWard;delete u.bloomMawBank;if(s.familyVersion!==1||u.characterId!=='mycel'||!u.position)prune(s,u);
 }}
export function afterOwnEnd(s,team){for(const u of Object.values(s.units).filter(v=>v.team===team)){if(u.bloomOrder&&s.globalTurn>u.bloomOrder.turn)delete u.bloomOrder;}}
export function loseBody(u){for(const k of ['bloomOrder','bloomLeechBank','bloomCounterWard','bloomMawBank','bloomArmorAid','bloomSkipMend'])delete u[k];}
export function infection(s,u,v,budget,pos,c){
 const id=idOf(s,u),to=dst(s,u);
 if(id==='stalker.2.b'&&!v?.position&&!v.isGeneral&&!v.isBuilding&&d(u.position,pos)===1&&c.walkable(u,pos)){c.step(u,pos);return consume(s,u,id,c,v);}
 if(!enemy(u,v)||budget<1)return false;
 if(id==='vesper.1.b'&&u.spores>0){u.spores--;return consume(s,u,id,c);}
 if(id==='stalker.1.b'&&(v.spores||0)>=3&&!v.mark){c.mark(v,u.team);return consume(s,u,id,c,v);}
 if((id==='vesper.2.a'||id==='brood.1.b'&&(v.spores||0)>=3)&&enemy(u,to)&&near(v,to)&&(to.spores||0)<3){c.infect(to,budget);return consume(s,u,id,c,to);}
 if(id==='vesper.2.b'&&allied(u,to)&&near(u,to)&&to.spores>0&&(v.spores||0)<3){to.spores--;c.infect(v,1);return consume(s,u,id,c,v);}
 if(id==='vesper.3.b'&&v.spores>=3&&enemy(u,to)&&to.id!==v.id&&near(v,to)&&to.spores>0&&!to.mark){c.mark(to,u.team);return consume(s,u,id,c,to);}return false;
}
export function propagation(s,u,v,others,budget,c){
 const id=idOf(s,u),to=dst(s,u),sus=others.filter(e=>(e.spores||0)<3),pcs=sus.filter(body);
 if(!enemy(u,v)||!v.spores||budget<1)return false;
 if((id==='oracle.1.b'&&sus.length||id==='eclipse.2.b'&&!sus.length)&&!v.mark){c.mark(v,u.team);return consume(s,u,id,c,v);}
 if(id==='eclipse.1.b'&&pcs.includes(to)&&!to.spores){v.spores--;c.infect(to,1);return consume(s,u,id,c,to);}
 if(id==='oracle.2.a'&&pcs.includes(to)){c.infect(to,budget);return consume(s,u,id,c,to);}
 const p=s.players[u.team];
 if(id==='oracle.2.b'&&pcs.length&&p.drawPile.length>=2){for(const e of others)c.infect(e,budget);[p.drawPile[0],p.drawPile[1]]=[p.drawPile[1],p.drawPile[0]];return consume(s,u,id,c,pcs[0]);}
 if(id==='prism.2.b'&&pcs.length>=2&&allied(u,to)&&near(u,to)&&to.spores>0){const rec=pcs.find(e=>(e.spores||0)+budget<3);if(rec){for(const e of others)c.infect(e,budget);to.spores--;c.infect(rec,1);return consume(s,u,id,c,rec);}}
 return false;
}
export function steal(s,u,v,budget,c,shieldBroken=false){
 if(budget<=0||!body(u))return false;
 const id=idOf(s,u),to=dst(s,u),victim=!v.isGeneral&&!v.isBuilding&&v.team!==u.team,excess=Math.max(0,budget-(c.max(u)-u.health));
 if(id==='leech.1.a'&&excess>0&&!u.bloomLeechBank){u.bloomLeechBank=1;c.heal(u,budget);return consume(s,u,id,c);}
 if(id==='leech.1.b'&&enemy(u,to)&&to.id!==v.id&&near(u,to)&&to.shield>0){to.shield--;return consume(s,u,id,c,to);}
 if(id==='leech.2.a'&&allied(u,to)&&near(u,to)&&to.spores>0){to.spores--;return consume(s,u,id,c,to);}
 if(id==='leech.2.b'&&!u.bloomCounterWard){u.bloomCounterWard=true;return consume(s,u,id,c);}
 if(id==='maw.1.a'&&excess>0&&allied(u,to)&&near(u,to)&&wounded(to,c)){c.heal(u,budget);c.heal(to,1);return consume(s,u,id,c,to);}
 if(id==='maw.1.b'&&victim&&v.health===1&&!v.root){c.root(v);return consume(s,u,id,c,v);}
 if(id==='maw.2.a'&&victim&&v.health===0&&allied(u,to)&&near(u,to)&&!u.bloomMawBank){u.bloomMawBank=to.id;c.heal(u,budget-1);return consume(s,u,id,c,to);}
 if(id==='maw.3.b'&&victim&&v.health>0&&v.spores>0&&shieldBroken&&!v.root){v.spores--;c.root(v);return consume(s,u,id,c,v);}
 return false;
}
export function postHealthLoss(s,u,c){if(!body(u))return;if(u.bloomLeechBank){delete u.bloomLeechBank;c.heal(u,1);}for(const g of Object.values(s.units).sort(cmp))if(body(g)&&g.bloomMawBank===u.id&&near(g,u)&&g.team===u.team){delete g.bloomMawBank;c.heal(u,1);}}
export function counter(s,u,v,budget,c){
 if(v.bloomCounterWard){delete v.bloomCounterWard;c.log('bloomWard',{unitId:v.id});return true;}
 const id=idOf(s,u),to=dst(s,u);if(budget<=0||!enemy(u,v))return false;
 if(id==='thorn.1.b'&&v.shield>0){v.shield--;return consume(s,u,id,c,v);}
 if(id==='thorn.2.a'&&near(u,v)&&!v.root){c.root(v);return consume(s,u,id,c,v);}
 if(id==='thorn.3.b'&&enemy(u,to)&&near(v,to)&&to.root&&d(u.position,to.position)<=2&&c.los(u.position,to.position)){consume(s,u,id,c,to);c.hit(u,to,budget,{retaliation:true});return true;}return false;
}
export function armorBefore(s,u,att,budget,amount,c){
 const id=idOf(s,u);if((id==='molt.1.b'||id==='carapace.1.b')&&u.spores>0&&budget>0&&amount>0){consume(s,u,id,c,u);return true;}return false;
}
export function armorGuard(s,att,v,amount,c){if(amount<=0||att.team===v.team||v.isGeneral||!v.position)return amount;
 for(const g of Object.values(s.units).sort(cmp)){
  const id=idOf(s,g);if(!['molt.2.a','molt.2.b','carapace.1.a','carapace.2.a','carapace.2.b'].includes(id)||dst(s,g)?.id!==v.id||!near(g,v)||g.armorUsedTurn===s.globalTurn||c.disabled(g))continue;
  if((id.endsWith('2.b')?!living(v):!allied(g,v))||id==='carapace.2.a'&&(!wounded(v,c)||amount<=v.shield+(v.pressureDressing?1:0)))continue;
  const reduction=Math.min(amount,c.passive(g,'reduction'));if(reduction<=0)continue;g.armorUsedTurn=s.globalTurn;consume(s,g,id,c,v);if(bloomHas(g,'carapace.3.a')&&body(v))g.bloomArmorAid=v.id;return amount-reduction;
 }return amount;}
export function mend(s,u,patients,c){
 if(u.bloomSkipMend){delete u.bloomSkipMend;return true;}
 const id=idOf(s,u),to=dst(s,u),ordered=[...patients].sort((a,b)=>(c.max(b)-b.health)-(c.max(a)-a.health)||cmp(a,b)),v=ordered[0],sp=c.passive(u,'heal');
 if(id==='mycel.2.a'&&habitat(s,u).includes(to)&&near(u,to)){const alt=Object.values(s.units).filter(x=>allied(u,x)&&near(to,x)&&wounded(x,c)).sort((x,y)=>(c.max(y)-y.health)-(c.max(x)-x.health)||cmp(x,y))[0];if(alt){c.heal(alt,sp);return consume(s,u,id,c,alt);}}
 if(!v)return false;
 if(id==='mycel.1.a'&&ordered.includes(to)&&c.max(v)-v.health===c.max(to)-to.health){c.heal(to,sp);return consume(s,u,id,c,to);}
 if(id==='mycel.1.b'&&v.spores>0){v.spores--;return consume(s,u,id,c,v);}
 if(id==='mycel.2.b'&&habitat(s,u).some(b=>near(b,v))&&ferry(c,u,v))return consume(s,u,id,c,v);
 if(id==='nexus.1.b'&&v.mark&&!u.mark){u.mark={...v.mark};v.mark=null;return consume(s,u,id,c,v);}
 if(id==='nexus.2.a'&&v.shield!==u.shield&&!(Math.max(v.shield,u.shield)>=3&&(v.pressureDressing||u.pressureDressing))){[v.shield,u.shield]=[u.shield,v.shield];return consume(s,u,id,c,v);}
 if(id==='nexus.2.b'&&ferry(c,u,v)){c.heal(v,sp);u.bloomSkipMend=true;return consume(s,u,id,c,v);}return false;
}
export function colony(s,u,c){const id=idOf(s,u),to=dst(s,u),bs=habitat(s,u).filter(b=>near(u,b));if(!bs.length)return false;
 if(id==='grafter.1.b'&&bs.includes(to)&&to.health<c.max(to)){to.health++;c.log('repairBuilding',{unitId:to.id,amount:1});return consume(s,u,id,c,to);}
 if(id==='grafter.2.b'&&allied(u,to)&&bs.some(b=>near(b,to))&&ferry(c,u,to))return consume(s,u,id,c,to);return false;
}
export function runner(s,u,start,budget,c){const id=idOf(s,u),to=dst(s,u);
 if(id==='wisp.1.b'&&(u.mark||u.root||u.spores>0||u.chill>0)){u.spores=0;u.mark=null;u.root=null;u.chill=0;return consume(s,u,id,c,u);}
 if(id==='wisp.2.b'&&allied(u,to)&&wounded(to,c)&&canShield(to)&&habitat(s,u).some(b=>near(b,u)&&near(b,to))){c.shield(to,budget);return consume(s,u,id,c,to);}return false;
}
