import {enumerationWork} from '../search-enumeration.js';
// Authoritative crew hooks, separate from the frozen first Bloom tranche.
const names={
 "vesper.1.a": "Spore trail",
 "vesper.3.a": "Living trail",
 "mycel.3.a": "Nurse knot",
 "mycel.3.b": "Living transplant",
 "leech.3.a": "Transfusion",
 "leech.3.b": "Blood bank",
 "oracle.1.a": "Spore witness",
 "oracle.3.a": "Remote witness",
 "oracle.3.b": "Living chart",
 "wisp.1.a": "Rift shadow",
 "wisp.2.a": "Shield Transfer",
 "wisp.3.a": "Foldback",
 "wisp.3.b": "Second shadow",
 "brood.1.a": "Host nursery",
 "brood.2.a": "Set the Trap",
 "brood.2.b": "Brood shelter",
 "brood.3.a": "Hatch site",
 "brood.3.b": "Dormant brood",
 "thorn.1.a": "Barbed guard",
 "thorn.2.b": "Trapper",
 "thorn.3.a": "Briar anchor",
 "maw.2.b": "Health scent",
 "maw.3.a": "Feed the pack",
 "prism.1.a": "Prism seed",
 "prism.1.b": "Split seed",
 "prism.2.a": "Spore Garden",
 "prism.3.a": "Refracted ray",
 "prism.3.b": "Glass shield",
 "molt.1.a": "Cast shell",
 "molt.3.a": "Shell nest",
 "molt.3.b": "Skin cache",
 "nexus.1.a": "Colony bridge",
 "nexus.3.a": "Recall patient",
 "nexus.3.b": "Colony reunion",
 "eclipse.1.a": "Nova seed",
 "eclipse.2.a": "Field Tactics",
 "eclipse.3.a": "Orbital nova",
 "eclipse.3.b": "Blackout",
 "stalker.1.a": "Spore tracker",
 "stalker.2.a": "Marked Route",
 "stalker.3.a": "Shed trail",
 "stalker.3.b": "Silent carrier",
 "carapace.3.b": "Decoy hull",
 "grafter.1.a": "Rootstock",
 "grafter.2.a": "Shield Transfer",
 "grafter.3.a": "Transplant",
 "grafter.3.b": "Nursery"
};
const descriptions={
 "vesper.1.a": "After infecting crew with a basic attack, remember the first free neighboring hex they enter before Vesper's next turn. The next Spore Needle may leave one of its ordinary Spore points as a visible entry trap at that remembered cell instead of applying it immediately.",
 "vesper.3.a": "When Vesper's trail exists, Spore Needle may plant its single trap on that hex from the remembered target; consume the trail and obey trap limits.",
 "mycel.3.a": "The ally actually healed by Mender can act as Web center until turn end even if it moves away; maintain normal shield conditions.",
 "mycel.3.b": "Once per match Mender may redirect its heal to the wounded patient of a neighboring Mycel Root instead of Mycel's own patient.",
 "leech.3.a": "Casting Colony Drain may deliver the stored one-point heal to a second adjacent wounded ally; no storage from spell or shield damage.",
 "leech.3.b": "Once per match a lethal basic hit may bank one unused heal as a visible pickup on the defeated crew's hex.",
 "oracle.1.a": "After a basic attack successfully spreads Spores, identify one newly infected crew as a witness until turn end. The next Shared Vision may spend that witness to inspect the top two cards and select the one normal draw, bottoming the other. Shared Vision does not add an extra card.",
 "oracle.3.a": "Shared Vision may target Oracle's witness using the witness's own cell as origin; require Oracle alive, one cast and the original enemy target.",
 "oracle.3.b": "Once per match before an actual basic spread, nominate one infected crew as a sight anchor for the next ally's basic attack this turn.",
 "wisp.1.a": "After a basic Move that awards shield, the starting hex becomes a visible return marker until next own turn; only one marker. Rift Step may spend the marker to return to that still-empty cell instead of its selected destination; ordinary core travel restrictions remain.",
 "wisp.2.a": "Leave its shield at a Rift Shadow's origin for the first allied crew arriving before expiry, instead of wearing it.",
 "wisp.3.a": "Wisp may use Rift Step to return to its marked origin if empty instead of choosing a normal destination; remove marker and obey core travel rules.",
 "wisp.3.b": "Once per match a paid blink may exchange Wisp's existing shields with an adjacent friendly crew at arrival; no duplication.",
 "brood.1.a": "Crew infected by Brood's basic attack leaves a husk marker on its last hex on KO before Brood's next turn. Brood may plant its next paid Brood Pool at the husk's empty cell, spending the marker; the pool itself still has one trigger.",
 "brood.2.a": "When Brood infects a foe near an existing owned Pool, it may shift one of its Spores to the Pool, never forming a second trap.",
 "brood.2.b": "First owned Pool triggered each turn can confer one shield to nearest adjacent friendly crew instead of its printed Spore effect.",
 "brood.3.a": "Brood Pool may choose a remembered empty husk hex as its placement origin; never creates two pools or blocks spawn.",
 "brood.3.b": "Once per match nominate one owned trap's unused printed dose to remain on the triggering cell until next turn instead of triggering at once.",
 "thorn.1.a": "After retaliating, Thorn may mark the adjacent free hex closest to the attacker as a visible thorn until own turn ends. On the next enemy entry, consume the thorn to strip one shield (if any), or spend it earlier as a visible Tendril Snare anchor. One use, never both.",
 "thorn.2.b": "When a rooted neighboring enemy loses its root, Thorn may mark its prior hex for one legal following basic Move.",
 "thorn.3.a": "When its thorn exists, Thorn can anchor Tangle there without using the target's adjacent hex; validate adjacency at cast and clear on KO.",
 "maw.2.b": "After a basic hit wounds crew, mark its cell as a sight origin for Maw until end of turn.",
 "maw.3.a": "When Devour actually deals health damage, its heal can use Pack feeder's adjacent recipient for the entire normal heal budget instead of Maw; no double healing.",
 "prism.1.a": "Crew newly infected by Prism's basic spread retains one visible prism tag until the end of its next own turn. Splinter Ray may spend the tag to use the chosen infected crew as its secondary-ray origin, with ordinary secondary target limits and direct hit paid normally.",
 "prism.1.b": "An ordinary basic spread can resolve in a one-direction arc instead of all adjacent cells.",
 "prism.2.a": "Choose the direction of basic Spore spread when more than one neighbor could be infected; trade all around for one controlled line.",
 "prism.3.a": "If the first victim bears Prism's tag, measure the secondary ray from any one adjacent infected enemy; targets still must be distinct and visible from the new origin.",
 "prism.3.b": "Once per match the first shield lost by Prism can be converted to a single protective ward on an adjacent crew instead of a secondary offensive hit.",
 "molt.1.a": "After armor absorbs damage, the next hex Molt leaves this turn becomes a visible shell marker until next own turn. The next friendly crew entering the shell may consume it to clear Mark; alternately spend it as an origin for Shed Skin. No double pickup.",
 "molt.3.a": "Shed Skin may consume Molt's shell to center on its empty hex instead; no extra area, self-heal or permanent terrain.",
 "molt.3.b": "Once per match leave a one-use heal on the hex from which Molt was displaced after its armor was spent.",
 "nexus.1.a": "An ally healed by Nexus's Mender is linked until end of turn; show link in target preview. Colony Fold may swap with that actual Mender patient later this turn even if one intervening friendly crew blocks sight; require normal range and both legal movers. Spend link.",
 "nexus.3.a": "Colony Fold may choose the Mender-linked ally as the adjacent endpoint even after it moves; normal destination eligibility for the other unit.",
 "nexus.3.b": "Once per match choose an adjacent eligible friendly crew as a Mender anchor before the turn begins; only the normal heal fires.",
 "eclipse.1.a": "The first enemy newly infected by Eclipse's spreading attack this turn becomes the designated nucleus. Spore Nova may spend the nucleus to place its normal radius on the marked foe instead of on Eclipse; preview new footprint. Same paid cast, no extra area.",
 "eclipse.2.a": "When a nucleus target dies, keep a husk at its last cell until turn end rather than assigning a new nucleus automatically.",
 "eclipse.3.a": "Consume the nucleus tag to center Nova on that foe instead of Eclipse; only one area resolves, each target once, original vision and normal immunities.",
 "eclipse.3.b": "Once per match convert a basic spread into a one-hex vision anchor on that victim until turn end; sacrifices infection.",
 "stalker.1.a": "After infecting an enemy with a basic attack, Stalker can see that specific enemy as a target around one obstruction until turn end; no other range increase.",
 "stalker.2.a": "When its tracked crew is adjacent, exchange the next basic attack's one Spore for marking its empty escape hex.",
 "stalker.3.a": "If the tracked crew moves while infected, Stalker may use its next paid basic Move to enter the vacated hex when adjacent; don't bypass terrain or travel bans.",
 "stalker.3.b": "Once per match reserve Stalker's one basic Spore as a visible hazard on its target's last occupied hex; no duplicate infection.",
 "carapace.3.b": "Once per match after its armor triggers, leave a ward on its next vacated hex that protects the next friendly crew entering for one hit.",
 "grafter.1.a": "At turn start beside a living building, Grafter may reserve the same amount as one-hit damage prevention for the structure instead of itself.",
 "grafter.2.a": "On healing a damaged friendly living structure, defer its one current-turn wear tick instead of granting Grafter shield; only applicable to withering structures.",
 "grafter.3.a": "When Grafter is beside its active Husk, reserve its start-of-turn shield as one-hit damage prevention for the named host if active, or give it to one adjacent crew if the host is gone.",
 "grafter.3.b": "Once per match an expiring Living Husk may give a single unused health point to its neighboring allied crew, not spawn any new entities."
};
// Clarifications distinguish duplicate effects and avoid nonexistent board mechanics.
Object.assign(descriptions,{
 'vesper.1.a':'After your basic infection, watch the first adjacent cell the victim enters. Once it vacates that cell, divert one Spore from Spore Needle onto it as a one-use trap. Keep normal targeting.',
 'vesper.3.a':'Instead of using Vesper as firing origin, launch Spore Needle from the infected runner’s recorded trail. Spend the trail, preserve normal range and sight and apply the entire printed payload.',
 'wisp.1.a':'After a paid Move actually grants a shield, record the departure hex. On Rift Step, return there from within printed range and move the normal arrival burst to the hex you left.',
 'wisp.3.a':'After a shield-earning Move, Rift Step can return to the recorded departure even outside printed range. Keep the arrival burst there. Carriers still move at most one.',
 'brood.1.a':'After a basic-infected crew dies, place Brood Pool at its vacant husk without measuring range from Brood. Preserve field limits.',
 'brood.3.a':'After a basic-infected crew dies, aim one paid Brood Pool from its vacant husk, at a different free cell within the normal range and sight of the husk.',
 'thorn.1.a':'An actual retaliation leaves a thorn closest to the attacker. An enemy entering loses one shield, or spend it as Snare’s origin before it is triggered. Lasts through your next turn.',
 'thorn.2.b':'When a neighboring foe naturally loses Root, track the cell it vacates. Your next paid Move to that adjacent cell may cleanse your own Mark. No free Move.',
 'thorn.3.a':'After an actual retaliation, spend its thorn to let Tendril Snare wound the normal selected foe but transfer only its Root to another foe adjacent to the thorn.',
 'prism.1.b':'Trade an all-around basic spread for a 120-degree arc facing a nominated neighboring enemy; only that sector may be infected.',
 'prism.2.a':'Condense a basic spread into a straight two-cell line starting at the struck foe, aimed through a nominated enemy neighbor. Give up the other directions.',
 'prism.3.b':'After an enemy consumes your first shield, your next paid Splinter Ray can surrender its entire secondary bounce to shield one adjacent friendly crew. Once per match.',
 'nexus.1.a':'If the Mender patient moves out of sight, Colony Fold may swap with that exact living ally within its normal range. Core and mobility restrictions still apply.',
 'nexus.3.a':'Use the Mender-linked patient as a relay: swap the patient with a different friendly crew adjacent to it, instead of swapping Nexus. Both must be in range from Nexus.',
 'eclipse.1.a':'Move Nova’s single normal detonation footprint to the marked crew newly infected by a basic spread. Spend the nucleus.',
 'eclipse.3.a':'Instead of moving Nova’s area, keep it on Eclipse and reserve the nucleus’s Spores: the nucleus is omitted while all other eligible victims detonate normally. Spend the nucleus tag.',
 'stalker.1.a':'After a basic infection, one paid single-target hostile card can use a neighboring clear firing angle around a crate against that exact still-infected crew, without extending range.',
 'stalker.2.a':'Against tracked adjacent crew, exchange the next basic Spore for a Mark trap on the cell it actually vacates. The next enemy crew entering that cell is Marked, once.',
 'stalker.3.a':'Use a paid one-hex Move to its tracked foe’s vacated cell, and if that foe is still adjacent and infected, transfer one of its Spores onto Stalker as a shield. No free travel.',
 'grafter.2.a':'At own turn start adjacent to a wounded, active, withering Living Husk, trade Grafter’s whole printed shield for postponing the Husk’s expiry by exactly one owner turn. Once per Husk.',
 'leech.3.a':'After a basic hit earns unused leech healing, bank at most one point. Pay for Colony Drain to deliver that point to a wounded adjacent ally; never store from spell or shield damage.',
 'maw.3.a':'After an actual basic hit draws blood, Devour may redirect its entire actual heal to a chosen adjacent wounded crewmate rather than Maw. No second heal.',
 'oracle.3.b':'Once per match, on a successful basic spread choose an actually infected crew as a sight anchor for the next friendly basic Jab this turn. Range is measured from the attacker.'
});
export const bloomCompleteDeltas=Object.freeze(Object.fromEntries(Object.keys(names).map(id=>[id,Object.freeze({id,hook:'bespoke.'+id,name:names[id],summary:descriptions[id]})])));
export const owns=(u,id)=>!!(names[id]&&u?.characterId===id.split('.')[0]&&Object.hasOwn(u.training?.hooks||{},'bespoke.'+id));
const has=(u,...tails)=>tails.some(x=>owns(u,u.characterId+'.'+x)), body=u=>!!(u?.position&&u.health>0&&!u.isBuilding&&!u.isGeneral), ally=(a,v)=>body(v)&&a.team===v.team&&a.id!==v.id, foe=(a,v)=>body(v)&&a.team!==v.team,wardable=u=>body(u)&&u.shield+(u.pressureDressing?1:0)<3;
const list=s=>Object.values(s.units).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0), structures=s=>Object.values(s.buildings||{}).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
const used=(s,u,id)=>!!s.bloomMatchUses?.[u.id+':'+id], once=(s,u,id)=>(s.bloomMatchUses??={})[u.id+':'+id]=true;
const turns=(s,u)=>s.players[u.team].turnsStarted, key=(p)=>p&&p.q+','+p.r, same=(p,q)=>!!p&&!!q&&key(p)===key(q), d=(p,q)=>!p||!q?Infinity:Math.max(Math.abs(p.q-q.q),Math.abs(p.r-q.r),Math.abs(p.q+p.r-q.q-q.r)),near=(a,v)=>d(a?.position,v?.position)===1;
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]], neighbor=(p,i)=>({q:p.q+dirs[(i+6)%6][0],r:p.r+dirs[(i+6)%6][1]});
const eqDir=(p,q)=>dirs.findIndex((_,i)=>same(neighbor(p,i),q)), tagged=(u,key,target)=>u.bloomMemory?.[key]?.target===target?.id;
function remember(u,k,val){(u.bloomMemory??={})[k]=val;}function del(u,k){if(u?.bloomMemory)delete u.bloomMemory[k];}
function till(s,u,k,v,turn=s.globalTurn){remember(u,k,{target:v?.id,until:turn,hex:v?.position&&{...v.position}});}
function mark(s,u,k,hex,kind,val,until=s.globalTurn+1){remember(u,k,{hex:{...hex},kind,val,until});}
function trace(c,id,u,v){c.log('bloomEvolution',{choiceId:id,sourceId:u.id,targetId:v?.id||u.id});}
function need(x,msg='Bloom choice unavailable'){if(!x)throw Error(msg);}
const targetTypes={
 'mycel.3.b':'root','oracle.3.b':'foe','wisp.2.a':'none','brood.2.a':'none','brood.2.b':'none','brood.3.b':'none','prism.1.b':'foe','prism.2.a':'foe','molt.3.b':'none','stalker.2.a':'none','stalker.3.b':'none','carapace.3.b':'none','grafter.1.a':'host','grafter.2.a':'husk','grafter.3.a':'husk','grafter.3.b':'husk','nexus.3.b':'ally','eclipse.3.b':'none','leech.3.b':'none'};
const singles=new Set('mycel.3.b leech.3.b oracle.3.b wisp.3.b brood.3.b prism.3.b molt.3.b nexus.3.b eclipse.3.b stalker.3.b carapace.3.b grafter.3.b'.split(' '));
export function options(s,u){enumerationWork('generate');if(!body(u)||u.team!==s.activeTeam||!s.collectionRules||u.bloomOrderTurn===s.globalTurn)return [];
 const out=[];for(const [id,k] of Object.entries(targetTypes)){enumerationWork('scan');if(!owns(u,id)||singles.has(id)&&used(s,u,id))continue;
 const targets=k==='none'?[null]:k==='ally'?list(s).filter(v=>(enumerationWork('scan'),ally(u,v)&&near(u,v))):k==='foe'?list(s).filter(v=>(enumerationWork('scan'),foe(u,v))):structures(s).filter(b=>(enumerationWork('scan'),b.team===u.team&&(k==='host'?['root','organ','husk'].includes(b.kind):b.kind===k)&&near(u,b)));
 for(const v of targets){enumerationWork('scan');out.push({type:'bloomOrder',actorId:u.id,choiceId:id,...(v?{targetId:v.id}:{})});}}return out;}
export function order(s,cmd,c){const u=s.units[cmd.actorId];need(options(s,u).some(o=>o.choiceId===cmd.choiceId&&o.targetId===cmd.targetId));
 u.bloomPlan={id:cmd.choiceId,target:cmd.targetId||null,until:s.globalTurn+2};u.bloomOrderTurn=s.globalTurn;c.log('bloomOrder',{unitId:u.id,choiceId:cmd.choiceId,targetId:cmd.targetId||null});}
function plan(u){return u?.bloomPlan?.id;}function spend(s,u,c,v){const id=plan(u);delete u.bloomPlan;if(singles.has(id))once(s,u,id);trace(c,id,u,v);}
export function afterEnd(s){for(const a of list(s)){for(const [k,v] of Object.entries(a.bloomMemory||{}))if(v.until<=s.globalTurn)del(a,k);if(a.bloomPlan?.until<=s.globalTurn)delete a.bloomPlan;}}
export function ko(s,v,pos,c){for(const a of list(s)){if(a.id===v.id){delete a.bloomMemory;delete a.bloomPlan;delete a.bloomOneHit;continue;}
 if(tagged(a,'brood',v)&&foe(a,{...v,health:1})&&body(a)){mark(s,a,'husk',pos,'husk',1,s.globalTurn+1);del(a,'brood');}
 if(tagged(a,'nucleus',v)&&owns(a,'eclipse.2.a')){mark(s,a,'nucleus',pos,'emptyNucleus',1,s.globalTurn);trace(c,'eclipse.2.a',a,v);}
 for(const [k,m] of Object.entries(a.bloomMemory||{}))if(m.target===v.id)del(a,k);
 }}
export function moved(s,v,from,forced,c){if(!body(v)||same(from,v.position))return;
 for(const a of list(s).filter(body)){const m=a.bloomMemory||{};
 if(tagged(a,'vesper',v)&&v.spores&&!m.trail&&d(from,v.position)===1)mark(s,a,'trail',v.position,'trail',1,m.vesper.until);
 if(tagged(a,'stalk',v)&&v.spores)mark(s,a,'escape',from,'escape',1,m.stalk.until);
 if(tagged(a,'movingMark',v)){mark(s,a,'markTrap',from,'mark',1,s.globalTurn+1);del(a,'movingMark');}
 if(tagged(a,'stalkDose',v)){mark(s,a,'drop',from,'spore',1,s.globalTurn+1);del(a,'stalkDose');}
 if(tagged(a,'lostRoot',v)){mark(s,a,'follow',from,'follow',1,m.lostRoot.until);del(a,'lostRoot');}
 }
 const mem=v.bloomMemory||{};
 if(mem.armor){if(v.characterId==='molt'&&has(v,'1.a','3.a'))mark(s,v,'shell',from,'shell',1,s.globalTurn+1);
 if(plan(v)==='carapace.3.b'){mark(s,v,'carapace',from,'ward',1,s.globalTurn+1);spend(s,v,c);}
 if(forced&&plan(v)==='molt.3.b'){mark(s,v,'moltHeal',from,'heal',1,s.globalTurn+1);spend(s,v,c);}
 del(v,'armor');}
}
export function entered(s,v,c){if(!body(v))return;
 for(const a of list(s).filter(body)){for(const [k,m] of Object.entries(a.bloomMemory||{})){if(!same(m.hex,v.position))continue;
 let consume=false;if(ally(a,v)){
 if(m.kind==='shell'&&v.mark){v.mark=null;consume=true;}
 if(m.kind==='heal'&&v.health<c.max(v)){c.heal(v,1);consume=true;}
 if(m.kind==='shield'&&wardable(v)){c.shield(v,m.val);consume=true;}
 if(m.kind==='ward'&&!v.bloomOneHit){v.bloomOneHit={source:a.id,until:m.until};consume=true;}
 }else if(foe(a,v)){if(m.kind==='thorn'){if(v.shield)v.shield--;consume=true;}if(m.kind==='spore'){c.infect(v,m.val);consume=true;}if(m.kind==='mark'){c.mark(v,a.team);consume=true;}}
 if(consume){c.log('bloomPickup',{sourceId:a.id,targetId:v.id,kind:m.kind,hex:m.hex});del(a,k);}
 }}}
export function guard(s,att,v,n,c){if(n<=0||v.team===att.team)return n;
 if(v.bloomOneHit){const w=v.bloomOneHit;delete v.bloomOneHit;if(w.until>=s.globalTurn&&body(s.units[w.source]))return Math.max(0,n-1);}
 if(v.isBuilding){for(const a of list(s).filter(body)){const w=a.bloomMemory?.hostWard;if(w?.target===v.id&&w.until>=s.globalTurn){del(a,'hostWard');return Math.max(0,n-w.val);}}}return n;}
export function armor(s,u){if(body(u)&&has(u,'1.a','3.a','3.b')&&['molt','carapace'].includes(u.characterId))till(s,u,'armor',u,s.globalTurn+1);}
export function infection(s,u,v,n,c){if(!foe(u,v)||n<1)return false;const id=plan(u);
 if((id==='stalker.3.b'||id==='stalker.2.a'&&tagged(u,'stalk',v)&&near(u,v))&&(v.spores||0)<3){if(n>1)c.infect(v,n-1);till(s,u,id==='stalker.3.b'?'stalkDose':'movingMark',v,s.globalTurn+1);spend(s,u,c,v);return true;}
 if(id==='brood.2.a'&&v.spores>0){const z=s.zones?.find(z=>z.sourceId===u.id&&z.kind==='spore'&&z.amount<3&&d(z.position,v.position)<=1);if(z){v.spores--;z.amount++;c.infect(v,n);spend(s,u,c,v);return true;}}return false;}
export function infected(s,u,v,delta){if(delta<=0||!foe(u,v))return;
 if(u.characterId==='vesper'&&has(u,'1.a','3.a')){till(s,u,'vesper',v,s.globalTurn+2);del(u,'trail');}
 if(u.characterId==='brood'&&has(u,'1.a','3.a'))till(s,u,'brood',v,s.globalTurn+1);
 if(u.characterId==='stalker'&&has(u,'1.a','2.a','3.a','3.b'))till(s,u,'stalk',v,s.globalTurn+2);}
export function spread(s,u,first,others,n,c){if(!u.position||!others.length||n<=0)return false;
 const id=plan(u),dst=s.units[u.bloomPlan?.target],victims=others.filter(v=>foe(u,v)&&(v.spores||0)<3);
 if((id==='prism.1.b'||id==='prism.2.a')&&victims.includes(dst)&&victims.length>=2){const i=eqDir(first.position,dst.position);if(i<0)return false;
 const chosen=id==='prism.1.b'?others.filter(v=>[i,(i+1)%6,(i+5)%6].includes(eqDir(first.position,v.position))):[dst,...list(s).filter(v=>foe(u,v)&&same(v.position,neighbor(dst.position,i)))];
 if(chosen.length===others.length&&chosen.every(v=>others.includes(v)))return false;for(const v of chosen)c.infect(v,n);spend(s,u,c,dst);return true;}
 if(id==='eclipse.3.b'&&body(first)&&victims.length){till(s,u,'sight',first);spend(s,u,c,first);return true;}
 return false;}
export function spreadDone(s,u,first,others,prior,c){const fresh=others.filter((v,i)=>foe(u,v)&&prior[i]===0&&v.spores>0).sort((a,b)=>a.id.localeCompare(b.id,'en'));if(!fresh.length)return;const v=fresh[0];
 if(u.characterId==='oracle'&&has(u,'1.a','3.a'))till(s,u,'witness',v);
 if(u.characterId==='prism'&&has(u,'1.a','3.a'))till(s,u,'prism',v,s.globalTurn+1);
 if(u.characterId==='eclipse'&&has(u,'1.a','2.a','3.a')&&!u.bloomMemory?.nucleus)till(s,u,'nucleus',v);
 if(plan(u)==='oracle.3.b'){const chosen=fresh.find(v=>v.id===u.bloomPlan.target);if(chosen){till(s,u,'sight',chosen);spend(s,u,c,chosen);}}
}
export function blood(s,u,v,loss,pos,c){if(loss<=0||v.isGeneral||v.isBuilding)return false;
 if(u.characterId==='maw'&&has(u,'2.b','3.a')&&v.health>0)till(s,u,'blood',v);
 if(u.characterId==='leech'&&owns(u,'leech.3.a')&&loss>c.max(u)-u.health&&!u.bloomLeechBank&&!u.bloomMemory?.drainBank)till(s,u,'drainBank',u,s.globalTurn+1);
 if(plan(u)==='leech.3.b'&&v.health===0&&loss>c.max(u)-u.health){mark(s,u,'bank',pos,'heal',1,s.globalTurn+1);spend(s,u,c,v);}
 return false;}
export function runner(s,u,start,n,c){if(plan(u)==='wisp.2.a'&&n>0){mark(s,u,'drop',start,'shield',n,s.globalTurn+1);spend(s,u,c);return true;}return false;}
export function runnerPaid(s,u,start,gain){if(gain>0&&u.characterId==='wisp'&&has(u,'1.a','3.a'))mark(s,u,'shadow',start,'shadow',1,s.globalTurn+1);}
export function counter(s,u,att,c){if(!body(u)||!has(u,'1.a','3.a')||u.characterId!=='thorn')return;
 const p=dirs.map((_,i)=>neighbor(u.position,i)).filter(c.free).sort((a,b)=>d(a,att.position)-d(b,att.position)||a.r-b.r||a.q-b.q)[0];if(p)mark(s,u,'thorn',p,'thorn',1,s.activeTeam===u.team?s.globalTurn:s.globalTurn+1);}
export function rootLoss(s,v){for(const u of list(s).filter(u=>body(u)&&foe(u,v)&&near(u,v)&&owns(u,'thorn.2.b')))till(s,u,'lostRoot',v,s.globalTurn+2);}
export function stepDone(s,u,p,c){if(!body(u))return;const m=u.bloomMemory||{};
 if(owns(u,'thorn.2.b')&&u.mark&&same(m.follow?.hex,u.position)&&d(p,u.position)===1){u.mark=null;del(u,'follow');trace(c,'thorn.2.b',u);}
 if(owns(u,'stalker.3.a')&&same(m.escape?.hex,u.position)&&d(p,u.position)===1){const v=s.units[m.stalk?.target];if(foe(u,v)&&near(u,v)&&v.spores&&wardable(u)){v.spores--;c.shield(u,1);del(u,'escape');trace(c,'stalker.3.a',u,v);}}
}
export function healed(s,u,v,n){if(n>0&&body(v)&&((u.characterId==='mycel'&&has(u,'3.a'))||(u.characterId==='nexus'&&has(u,'1.a','3.a'))))till(s,u,'patient',v);}
export function mend(s,u,c){const id=plan(u),t=s.units[u.bloomPlan?.target]||s.buildings?.[u.bloomPlan?.target];
 let v;if(id==='mycel.3.b'&&t?.kind==='root'&&near(u,t)&&t.team===u.team&&c.active(t)){const r=u.bloomMemory?.rootPatient,x=s.units[r?.target];if(r?.host===t.id&&r.until===s.globalTurn&&ally(u,x)&&x.health<c.max(x))v=x;}
 if(id==='nexus.3.b'&&ally(u,t)&&near(u,t))v=list(s).filter(x=>ally(u,x)&&near(t,x)&&x.health<c.max(x)).sort((a,b)=>(c.max(b)-b.health)-(c.max(a)-a.health)||a.id.localeCompare(b.id,'en'))[0];
 if(v){c.heal(v,c.passive(u,'heal'));healed(s,u,v,1);spend(s,u,c,v);return true;}return false;}
export function colony(s,u,c){const id=plan(u),b=s.buildings[u.bloomPlan?.target];
 if(id==='grafter.3.a'&&!b){const v=list(s).find(x=>ally(u,x)&&near(u,x)&&wardable(x));if(v){c.shield(v,c.passive(u,'shield'));spend(s,u,c,v);return true;}}
 if(!b||b.team!==u.team||!near(u,b)||!c.active(b))return false;
 if(id==='grafter.1.a'||id==='grafter.3.a'){remember(u,'hostWard',{target:b.id,val:c.passive(u,'shield'),until:s.globalTurn+1});spend(s,u,c,b);return true;}
 if(id==='grafter.2.a'&&b.kind==='husk'&&b.health<c.max(b)&&b.expiresAfterOwnerTurn&&!b.bloomDeferred){b.expiresAfterOwnerTurn++;b.bloomDeferred=true;spend(s,u,c,b);return true;}return false;}
export function wither(s,b,c){if(b.kind!=='husk'||b.health<=0)return;for(const u of list(s)){if(plan(u)!=='grafter.3.b'||!body(u)||u.bloomPlan.target!==b.id||!near(b,u))continue;
 const v=list(s).find(v=>ally(u,v)&&near(b,v)&&v.health<c.max(v));if(v){c.heal(v,1);spend(s,u,c,v);break;}}}
export function shieldLost(s,v,n){if(n>0&&owns(v,'prism.3.b')&&!s.bloomFirstShieldLoss?.[v.id]&&!used(s,v,'prism.3.b')){(s.bloomFirstShieldLoss??={})[v.id]=true;till(s,v,'shieldLost',v,Number.MAX_SAFE_INTEGER);}}
export function rootPatient(s,b,v,gain){if(!body(v)||gain<=0)return;for(const u of list(s))if(body(u)&&u.team===b.team&&near(u,b)&&plan(u)==='mycel.3.b'&&u.bloomPlan.target===b.id)remember(u,'rootPatient',{host:b.id,target:v.id,until:s.globalTurn});}
export function previewOracleDraw(s,actorId,viewingTeam){const a=s.units[actorId];if(!body(a)||a.team!==viewingTeam||a.team!==s.activeTeam||!owns(a,'oracle.1.a')||!foe(a,s.units[a.bloomMemory?.witness?.target]))return [];const p=s.players[a.team];if(p.drawPile.length<2||!p.hand.some(id=>s.cardInstances[id]?.definitionId==='sig_oracle_vision'))return [];const faces=p.drawPile.slice(0,2).map((id,index)=>({index,definitionId:s.cardInstances[id]?.definitionId}));return faces.every(f=>f.definitionId)?faces:[];}
export function pool(s,u,z,c){const a=s.units[z.sourceId],id=plan(a);if(!body(a)||z.kind!=='spore'||!foe(a,u))return false;
 if(id==='brood.2.b'){const v=list(s).find(v=>ally(a,v)&&near(v,u)&&wardable(v));if(v){c.shield(v,1);spend(s,a,c,v);return true;}}
 if(id==='brood.3.b'){mark(s,a,'poolDose',z.position,'spore',z.amount,s.globalTurn+1);spend(s,a,c,u);return true;}return false;}
// Cast variants belong only to the crew with the selected evolution. The card is still paid and discarded normally.
// Explicitly reject spell-branch combinations for overlapping printed payloads rather than dropping either branch.
const casts={
 'vesper.1.a':'sig_vesper_seed','vesper.3.a':'sig_vesper_seed','mycel.3.a':'sig_mycel_web','leech.3.a':'sig_leech_drain','oracle.1.a':'sig_oracle_vision','oracle.3.a':'sig_oracle_vision',
 'wisp.1.a':'sig_wisp_rift','wisp.3.a':'sig_wisp_rift','wisp.3.b':'sig_wisp_rift','brood.1.a':'sig_brood_pool','brood.3.a':'sig_brood_pool','thorn.1.a':'sig_thorn_snare','thorn.3.a':'sig_thorn_snare',
 'maw.3.a':'sig_maw_bite','prism.1.a':'sig_prism_ray','prism.3.a':'sig_prism_ray','prism.3.b':'sig_prism_ray','molt.3.a':'sig_molt_shed','nexus.1.a':'sig_nexus_fold','nexus.3.a':'sig_nexus_fold',
 'eclipse.1.a':'sig_eclipse_nova','eclipse.2.a':'sig_eclipse_nova','eclipse.3.a':'sig_eclipse_nova'};
const recs={'vesper':'trail','oracle':'witness','wisp':'shadow','brood':'husk','thorn':'thorn','prism':'prism','molt':'shell','mycel':'patient','nexus':'patient','eclipse':'nucleus','maw':'blood'};
const modes={'maw.3.a':'ally','leech.3.a':'ally','wisp.3.b':'ally','prism.3.b':'ally','thorn.3.a':'foe','prism.3.a':'foe','oracle.1.a':'index'};
const sights=['stalker.1.a','maw.2.b','eclipse.3.b','oracle.3.b'];
export function candidates(s,cmd){enumerationWork('generate');if(!s.collectionRules)return [];const u=s.units[cmd.actorId];if(!body(u)||!(cmd.type==='play'||cmd.type==='basic'&&cmd.action==='jab'))return [];const out=[];
 if(cmd.targetId){for(const a of list(s).filter(v=>(enumerationWork('scan'),body(v)&&v.team===u.team))){enumerationWork('scan');for(const id of sights){enumerationWork('scan');if(owns(a,id)&&((id==='stalker.1.a'||id==='maw.2.b')?a.id===u.id:cmd.type==='basic'))out.push({...cmd,bloomSight:{id,source:a.id}});}}}
 if(cmd.type!=='play')return out;const card=s.cardInstances[cmd.cardId];for(const [id,def] of Object.entries(casts)){enumerationWork('scan');if(card?.definitionId!==def||!owns(u,id)||singles.has(id)&&used(s,u,id))continue;const k=modes[id];const params=k==='index'?[{index:0},{index:1}]:k?list(s).filter(v=>(enumerationWork('scan'),k==='ally'?ally(u,v):foe(u,v))).map(v=>((enumerationWork('scan'),{targetId:v.id}))):[{}];for(const arg of params){enumerationWork('scan');out.push({...cmd,bloomCrew:{id,...arg}});}}return out;}
export function sight(s,u,t,cmd,range,c){const x=cmd.bloomSight;if(!x)return false;const a=s.units[x.source];need(body(a)&&a.team===u.team&&owns(a,x.id)&&foe(u,t)&&!cmd.bloomCrew&&!cmd.sightOrder&&d(u.position,t.position)<=range,'Invalid crew sight');
 const m=a.bloomMemory||{},id=x.id;let pos;if(id==='stalker.1.a'&&u===a&&cmd.type==='play'&&tagged(a,'stalk',t)&&t.spores&&!c.los(u.position,t.position)){pos=dirs.map((_,i)=>neighbor(u.position,i)).find(p=>c.free(p)&&c.los(u.position,p)&&c.los(p,t.position));}
 if(id==='maw.2.b'&&u===a&&m.blood&&!c.los(u.position,t.position)&&c.los(m.blood.hex,t.position))pos=m.blood.hex;
 if((id==='eclipse.3.b'||id==='oracle.3.b')&&cmd.type==='basic'&&cmd.action==='jab'&&a!==u&&m.sight&&!c.los(u.position,t.position)){const v=s.units[m.sight.target];if(body(v)&&c.los(v.position,t.position))pos=v.position;}
 need(pos,'No actual sight exception');del(a,id==='stalker.1.a'?'stalk':id==='maw.2.b'?'blood':'sight');c.log('bloomSightUsed',{choiceId:id,sourceId:a.id,targetId:t.id});return true;}
export function beginCast(s,a,cmd,card,c){const x=cmd.bloomCrew;if(!x)return null;const id=x.id,m=a.bloomMemory||{},k=modes[id];
 need(s.collectionRules&&cmd.type==='play'&&owns(a,id)&&card===casts[id]&&!cmd.sightOrder&&!cmd.bloomSight&&!(cmd.evolutionOps||[]).length,'No compatible paid crew signature');
 need(Object.keys(x).every(n=>n==='id'||k==='index'&&n==='index'||['ally','foe'].includes(k)&&n==='targetId'),'Unknown crew cast argument');
 const other=s.units[x.targetId];if(k==='ally')need(ally(a,other));if(k==='foe')need(foe(a,other));if(k==='index')need(x.index===0||x.index===1);
 if(singles.has(id))need(!used(s,a,id));let rec=recs[a.characterId],r=m[rec],v=s.units[r?.target];
 if(id==='prism.3.b'){rec='shieldLost';r=m[rec];}else if(id==='wisp.3.b')r={};else if(id==='leech.3.a')r=a.bloomLeechBank||m.drainBank?{}:null;
 need(r,'No earned Bloom receipt');const b={id,other,v,r,index:x.index};
 if(id==='vesper.1.a')need(c.free(r.hex)&&!(s.zones||[]).some(z=>same(z.position,r.hex))&&!m.needle);
 if(id==='vesper.3.a'||id==='thorn.1.a')b.origin=r.hex;
 if(id==='oracle.3.a'){need(foe(a,v)&&v.id===cmd.targetId);b.origin=v.position;}
 if(id==='nexus.1.a'){need(ally(a,v)&&v.id===cmd.targetId&&d(a.position,v.position)<=3&&!c.los(a.position,v.position)&&dirs.map((_,i)=>neighbor(a.position,i)).some(p=>c.free(p)&&c.los(a.position,p)&&c.los(p,v.position))&&c.mobile(v)&&c.mobile(a));b.origin=v.position;}
 if(id==='wisp.1.a'||id==='wisp.3.a')need(same(r.hex,cmd.hex));
 if(id==='wisp.3.a')need(d(a.position,cmd.hex)>3,'Master return is only needed beyond normal range');
 if(id==='brood.1.a')need(same(cmd.hex,r.hex));if(id==='brood.3.a')need(!same(cmd.hex,r.hex)&&c.free(r.hex));
 if(id==='mycel.3.a'||id==='nexus.3.a')need(ally(a,v));
 if(id==='maw.3.a'||id==='leech.3.a')need(near(a,other)&&other.health<c.max(other));
 if(id==='prism.1.a')need(foe(a,v)&&v.spores&&v.id!==cmd.targetId);
 if(id==='prism.3.a')need(foe(a,v)&&v.id===cmd.targetId&&foe(a,other)&&other.spores>0&&near(v,other));
 if(id==='prism.3.b')need(near(a,other)&&wardable(other));
 if(id==='thorn.3.a')need(other.id!==cmd.targetId&&d(other.position,r.hex)===1&&!other.root);
 if(id==='oracle.1.a')need(foe(a,v)&&s.players[a.team].drawPile.length>=2);
 if(id==='eclipse.1.a'||id==='eclipse.3.a')need(foe(a,v)&&v.spores>0);if(id==='eclipse.2.a')need(r.kind==='emptyNucleus'&&c.free(r.hex));
 if(id==='molt.3.a')need(c.free(r.hex));if(id==='nexus.3.a'){const t=s.units[cmd.targetId];need(ally(a,t)&&t.id!==v.id&&near(t,v)&&d(a.position,v.position)<=3&&c.mobile(t)&&c.mobile(v));}
 if(id==='maw.3.a')need(foe(a,v));
 if(id==='leech.3.a'){delete a.bloomLeechBank;del(a,'drainBank');}else if(id!=='wisp.3.b')del(a,rec);
 if(singles.has(id))once(s,a,id);trace(c,id,a,other||v);return b;
}
export function castSight(a,t,b,reach,c){if(!b?.origin)return false;need(d(b.origin,t.position)<=reach&&c.los(b.origin,t.position));return true;}
export function center(b,normal){if(!b)return normal;if(b.id==='mycel.3.a')return b.v.position;if(b.id==='molt.3.a'||b.id==='eclipse.2.a')return b.r.hex;if(b.id==='eclipse.1.a')return b.v.position;return normal;}
export function castOp(s,a,t,b,o,n,cmd,origin,ctx,c){if(!b)return false;const id=b.id;
 if(id==='vesper.1.a'&&o.type==='spore'){need(t.position&&n>=1);c.infect(t,n-1);mark(s,a,'needle',b.r.hex,'spore',1,s.globalTurn+2);return true;}
 if(id==='oracle.1.a'&&o.type==='draw'){const p=s.players[a.team],pair=p.drawPile.splice(0,2);p.drawPile.unshift(pair[b.index]);p.drawPile.push(pair[1-b.index]);return false;}
 if(id==='wisp.1.a'&&o.type==='adjacentSpores'){for(const v of c.enemies(a).filter(v=>d(origin,v.position)<=(o.radius||1)))c.infect(v,n);return true;}
 if(id==='thorn.3.a'&&o.type==='root'){c.root(b.other);return true;}
 if(id==='leech.3.a'&&o.type==='drain'){c.heal(b.other,1);return false;}
 if(id==='maw.3.a'&&o.type==='drain'){const hp=t.health;c.attack(a,t,n,ctx);const loss=hp-t.health;need(loss>0);c.heal(b.other,Math.min(o.maxHeal??99,loss));return true;}
 if(id==='prism.3.b'&&o.type==='sporeBounce'){need(c.enemies(a).some(v=>v.id!==t.id&&v.spores&&d(origin,v.position)<=2&&c.los(origin,v.position)),'No bounce to exchange');c.shield(b.other,1);return true;}
 if((id==='prism.1.a'||id==='prism.3.a')&&o.type==='sporeBounce'){const via=id==='prism.1.a'?b.v:b.other;need(body(via));const targets=c.enemies(a).filter(v=>v.id!==t.id&&v.id!==via.id&&v.spores&&d(via.position,v.position)<=2&&c.los(via.position,v.position));need(targets.length);for(const v of targets)c.hit(a,v,n,ctx);return true;}
 if(id==='nexus.3.a'&&o.type==='swap'){need(!c.carrier(b.v)&&!c.carrier(t)||near(b.v,t));c.swap(b.v,t);return true;}
 return false;}
export function postBlink(s,a,b,c){if(b?.id!=='wisp.3.b')return;const v=b.other;need(ally(a,v)&&near(a,v)&&v.shield!==a.shield&&a.shield<=3-Number(!!v.pressureDressing)&&v.shield<=3-Number(!!a.pressureDressing));[a.shield,v.shield]=[v.shield,a.shield];}

export function extraTargets(s,a,card){return !!(a.bloomMemory&&(card==='sig_oracle_vision'&&owns(a,'oracle.3.a')||card==='sig_vesper_seed'&&owns(a,'vesper.3.a')||card==='sig_thorn_snare'&&owns(a,'thorn.1.a')));}
export function extraHex(s,a,card,hex){const m=a.bloomMemory;if(!m)return false;if(card==='sig_wisp_rift')return owns(a,'wisp.3.a')&&same(m.shadow?.hex,hex);if(card==='sig_brood_pool'&&m.husk)return owns(a,'brood.1.a')&&same(m.husk.hex,hex)||owns(a,'brood.3.a')&&d(m.husk.hex,hex)<=2;return false;}

// Visible board objects and source/recipient tethers, suitable for the battle HUD and target preview.
// Does not expose cards in either deck. Object keys are opaque per owner and stable through replay.
export function visibleBloomObjects(s){const out=[];for(const a of list(s).filter(body))for(const [key,m] of Object.entries(a.bloomMemory||{})){
 const t=s.units[m.target]||s.buildings?.[m.target];const hex=m.kind?m.hex:t?.position||m.hex;if(!hex||m.until<s.globalTurn)continue;
 out.push({key:a.id+':'+key,sourceId:a.id,team:a.team,kind:m.kind||key,hex:{...hex},targetId:t?.id||null,amount:m.val||null,expiresAfterTurn:m.until});}return out;}
export function pathTouchesTrace(s,p){for(const id in s.units){const mem=s.units[id].bloomMemory;if(mem)for(const k in mem){const m=mem[k];if(m.kind&&same(p,m.hex))return true;}}return false;}
