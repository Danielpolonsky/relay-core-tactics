// Pure, deterministic rules. The browser, bot and tests share this implementation.
export let C, CH, CA, CONTENT_HASH;
export function configure(content){C=content;CH=Object.fromEntries([...C.characters,...(C.generals||[])].map(c=>[c.id,c]));CA=Object.fromEntries(C.cards.map(c=>[c.id,c]));let h=2166136261;for(const c of JSON.stringify({rules:C.rules,characters:C.characters,cards:C.cards,maps:C.maps,generals:C.generals,assaultBoard:C.assaultBoard})){h=Math.imul(h^c.charCodeAt(0),16777619);}CONTENT_HASH=(h>>>0).toString(16);}
export const dirs=[{q:1,r:0},{q:1,r:-1},{q:0,r:-1},{q:-1,r:0},{q:-1,r:1},{q:0,r:1}];
export const key=p=>`${p.q},${p.r}`;
export const eq=(a,b)=>!!a&&!!b&&a.q===b.q&&a.r===b.r;
export const add=(a,b)=>({q:a.q+b.q,r:a.r+b.r});
export const dist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.q-b.r));
export const isAssault=s=>s?.objective==='assault';
export const radius=s=>isAssault(s)?4:3;
export const speed=u=>CH[u.characterId].moveSpeed||1;
export const jabPower=u=>CH[u.characterId].basicAttack||1;
export const general=(s,t)=>units(s).find(u=>u.team===t&&u.isGeneral);
export const homeAllowed=(s,u,p)=>!u.isGeneral||(u.team==='S'?p.r>=3:p.r<=-3);
export const cells=s=>{const a=[],n=radius(s);for(let r=-n;r<=n;r++)for(let q=-n;q<=n;q++)if(dist({q,r},{q:0,r:0})<=n)a.push({q,r});return a;};
export const other=t=>t==='S'?'N':'S';
export const side=(t,s)=> (isAssault(s)?C.assaultBoard:C.board)[t==='S'?'south':'north'];
export const units=s=>Object.values(s.units).sort((a,b)=>a.id.localeCompare(b.id,'en'));
export const alive=(s,t)=>units(s).filter(u=>u.position&&(!t||u.team===t));
export const at=(s,p)=>alive(s).find(u=>eq(u.position,p));
export const carries=(s,u)=>s.core.mode==='carried'&&s.core.carrierId===u.id;
export const blocked=(s,p)=>dist(p,{q:0,r:0})>radius(s)||C.maps.find(m=>m.id===s.mapId).blocked.some(b=>eq(b,p));
export const free=(s,p)=>!blocked(s,p)&&!at(s,p);
export const onPad=(u)=>u.position&&side(u.team).extraction.some(p=>eq(u.position,p));
export const contested=(s,u)=>!!u.position&&alive(s,other(u.team)).some(v=>dist(u.position,v.position)===1);
export const coreTravelLeft=s=>Math.max(0,(C.rules.coreOrdinaryTravelHexesPerTurn||2)-(s.coreTravelTurn===s.globalTurn?(s.coreTravelUsed||0):0));
export const coreCanTravel=s=>coreTravelLeft(s)>0;
function spendCoreTravel(s,n=1){assert(coreTravelLeft(s)>=n,'The core has already traveled its limit this turn');s.coreTravelUsed=(s.coreTravelTurn===s.globalTurn?(s.coreTravelUsed||0):0)+n;s.coreTravelTurn=s.globalTurn;}
export const cardCost=(s,d,a)=>d.id==='sig_lunge'&&a?.momentum?1:d.energy;
const assert=(b,msg='Illegal command')=>{if(!b)throw new Error(msg);};
const project=p=>({x:Math.sqrt(3)*(p.q+p.r/2),y:1.5*p.r});
// Clip a segment against each crate's open hex interior. Tangencies remain visible.
const visibility=new Map(),distanceCache=new Map();
export function los(s,a,b){const cache=`${s.mapId}:${key(a)}:${key(b)}`;if(visibility.has(cache))return visibility.get(cache);const p=project(a),end=project(b),v={x:end.x-p.x,y:end.y-p.y};let visible=true;
 for(const crate of C.maps.find(m=>m.id===s.mapId).blocked){const c=project(crate);let lo=0,hi=1;for(let i=0;i<6;i++){const angle=i*Math.PI/3,n={x:Math.cos(angle),y:Math.sin(angle)},num=Math.sqrt(3)/2-1e-8-n.x*(p.x-c.x)-n.y*(p.y-c.y),den=n.x*v.x+n.y*v.y;if(Math.abs(den)<1e-10){if(num<0){lo=2;break;}}else if(den>0)hi=Math.min(hi,num/den);else lo=Math.max(lo,num/den);}if(hi-lo>1e-8&&hi>0&&lo<1){visible=false;break;}}
 visibility.set(cache,visible);return visible;
}
const rng=(s,t)=>{let x=s.rngByTeam[t]|0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rngByTeam[t]=x>>>0;return (x>>>0)/4294967296;};
const shuffle=(s,t,a)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rng(s,t)*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
function refill(s,t){const p=s.players[t];while(p.hand.length<C.rules.startingHand){if(!p.drawPile.length){p.drawPile=shuffle(s,t,p.discardPile.splice(0));if(!p.drawPile.length)break;}p.hand.push(p.drawPile.shift());}}
function drawOne(s,t){const p=s.players[t];if(!p.drawPile.length)p.drawPile=shuffle(s,t,p.discardPile.splice(0));if(p.drawPile.length){p.hand.push(p.drawPile.shift());event(s,'draw',{team:t});}}
const event=(s,type,data={})=>s.events.push({type,...data});
export const factionOf=deck=>CH[deck.characters[0]]?.faction||'robots';
export const energyAllowance=(s,t=s.activeTeam)=>Math.min(C.rules.maxEnergy,C.rules.startingEnergy+Math.max(0,s.players[t].turnsStarted-1)*C.rules.energyGrowthPerOwnerTurn);
export const returnTurns=(s,u)=>u.position||u.isGeneral?0:Math.max(0,u.respawnAtOwnerTurn-s.players[u.team].turnsStarted);
export const rooted=(s,u)=>!!u.root&&u.root.untilOwnerTurn>=s.players[u.team].turnsStarted;
export function validateDeck(deck,{size=null}={}){assert((size?deck.characters.length===size:[3,4].includes(deck.characters.length))&&new Set(deck.characters).size===deck.characters.length&&deck.characters.every(c=>CH[c]&&!CH[c].isGeneral),'Choose '+(size||'three or four')+' different crew units');assert(new Set(deck.characters.map(id=>CH[id].faction)).size===1,'Choose units from one faction');assert(deck.commonCards.length===6&&deck.commonCards.every(c=>CA[c]?.kind==='common'),'Choose six faction or neutral spells');assert(deck.commonCards.every(id=>!CA[id].faction||CA[id].faction===factionOf(deck)),'A deck may use only its own faction spells and neutral spells');assert(deck.commonCards.every(c=>deck.commonCards.filter(x=>x===c).length<=2),'At most two copies of a common card');}
export function createMatch({south=null,north=null,mapId='atrium',seed=314159,mode='solo',difficulty='standard',firstTeam='S',objective='heist'}={}){
 assert(['heist','assault'].includes(objective),'Unknown game mode');south??=objective==='assault'?C.assaultPresets[4]:C.presets[0];north??=objective==='assault'?C.assaultPresets[5]:C.presets[1];validateDeck(south,{size:objective==='assault'?4:3});validateDeck(north,{size:objective==='assault'?4:3});assert(C.maps.some(m=>m.id===mapId));
 const s={schemaVersion:2,designVersion:C.designVersion,contentHash:CONTENT_HASH,objective,mapId,mode,difficulty,firstTeam,activeTeam:firstTeam,globalTurn:1,completedPlayerTurns:0,phase:'actions',units:{},players:{},cardInstances:{},core:objective==='assault'?{mode:'disabled'}:{mode:'ground',position:{q:0,r:0}},coreTravelTurn:0,coreTravelUsed:0,extraction:null,rngByTeam:{S:seed||1,N:(seed^0x7f4a7c15)>>>0||2},winner:null,resultReason:null,nextCommandSequence:0,events:[],history:[],zones:[]};
 for(const [t,deck]of [['S',south],['N',north]]){s.players[t]={characterIds:[...deck.characters],hand:[],drawPile:[],discardPile:[],energy:0,cyclesUsed:0,turnsStarted:0,score:0,faction:factionOf(deck),resource:factionOf(deck)==='squirrels'?2:factionOf(deck)==='robots'?1:0,resourceTriggerTurn:null};deck.characters.forEach((id,i)=>{const p={...side(t,s).startingSlots[i]};s.units[`${t}:${id}`]={id:`${t}:${id}`,characterId:id,team:t,position:p,originalSlot:{...p},health:CH[id].maxHealth,shield:0,mark:null,momentum:false,respawnAtOwnerTurn:null,linkUsedAtGlobalTurn:null,pulseUsedAtGlobalTurn:null};});
 if(isAssault(s)){const def=C.generals.find(g=>g.faction===factionOf(deck)),pos=side(t,s).generalSlot;s.units[t+':'+def.id]={id:t+':'+def.id,characterId:def.id,team:t,isGeneral:true,position:{...pos},originalSlot:{...pos},health:def.maxHealth,shield:0,mark:null,momentum:false,respawnAtOwnerTurn:null};}
 const defs=[...deck.characters.flatMap(id=>CH[id].signatureCardIds),...deck.commonCards];defs.forEach((id,i)=>{const instance=`${t}:c${i}`;s.cardInstances[instance]={definitionId:id,owner:t};s.players[t].drawPile.push(instance);});shuffle(s,t,s.players[t].drawPile);refill(s,t);}
 startTurn(s);return s;
}
function extractionValid(s){const e=s.extraction,u=e&&s.units[e.carrierId];return e&&u?.position&&carries(s,u)&&onPad(u)&&!contested(s,u);}
function checkExtraction(s){if(s.extraction&&!extractionValid(s)){s.extraction=null;event(s,'disarmed');}}
function pickup(s,u){if(s.core.mode==='ground'&&eq(s.core.position,u.position)){s.core={mode:'carried',carrierId:u.id};s.coreTravelTurn=s.globalTurn;s.coreTravelUsed=C.rules.coreOrdinaryTravelHexesPerTurn||2;event(s,'pickup',{unitId:u.id,position:{...u.position}});}}
function startTurn(s){const t=s.activeTeam,p=s.players[t];p.turnsStarted++;if(extractionValid(s)&&s.extraction.team===t){p.score++;event(s,'bank',{team:t,unitId:s.extraction.carrierId});s.extraction=null;s.core={mode:'pendingRespawn',afterTurn:s.globalTurn};if(p.score>=2){s.phase='ended';s.winner=t;s.resultReason='twoCores';return;}}
 for(const u of units(s).filter(u=>u.team===t&&!u.position&&!u.isGeneral&&u.respawnAtOwnerTurn<=p.turnsStarted)){const choices=[u.originalSlot,...cells(s).filter(p=>side(t,s).respawnRows.includes(p.r)).sort((a,b)=>dist(a,u.originalSlot)-dist(b,u.originalSlot)||a.r-b.r||a.q-b.q)];const pos=choices.find(p=>free(s,p));if(pos){u.position={...pos};u.health=CH[u.characterId].maxHealth;u.shield=0;u.respawnAtOwnerTurn=null;u.spores=0;u.root=null;u.power=0;pickup(s,u);event(s,'respawn',{unitId:u.id});}}
 p.energy=energyAllowance(s,t);p.cyclesUsed=0;s.phase='actions';event(s,'turn',{team:t});
}
function endTurn(s){const t=s.activeTeam,p=s.players[t];for(const u of units(s)){u.momentum=false;u.power=0;if(u.root&&u.team===t&&u.root.untilOwnerTurn<=p.turnsStarted)u.root=null;if(u.mark?.sourceTeam===t&&u.mark.expiresAfterSourceTurn<=p.turnsStarted)u.mark=null;}
 s.zones=(s.zones||[]).filter(z=>z.team!==t||z.expiresAfterOwnerTurn>p.turnsStarted);
 const carrier=s.core.mode==='carried'&&s.units[s.core.carrierId];if(carrier&&carrier.team===t&&onPad(carrier)&&!contested(s,carrier)){s.extraction={team:t,carrierId:carrier.id,armedAtTurn:s.globalTurn};event(s,'armed',{unitId:carrier.id});}refill(s,t);
 if(s.core.mode==='pendingRespawn'){s.core={mode:'ground',position:{q:0,r:0}};const u=at(s,s.core.position);if(u)pickup(s,u);event(s,'coreSpawn');}
 s.completedPlayerTurns++;if(isAssault(s)&&s.completedPlayerTurns>=64){s.phase='ended';const a=general(s,'S').health,b=general(s,'N').health;s.winner=a===b?null:a>b?'S':'N';s.resultReason='generalTurnCap';return;}if(!isAssault(s)&&s.completedPlayerTurns>=48){s.phase='ended';s.winner=s.players.S.score===s.players.N.score?null:s.players.S.score>s.players.N.score?'S':'N';s.resultReason='turnCap';return;}
 s.activeTeam=other(t);s.globalTurn++;startTurn(s);
}
function shield(s,u,n,printed=true){if(!u?.position)return;const gain=Math.min(n,(u.isGeneral?2:3)-u.shield);if(gain<=0)return;u.shield+=gain;if(printed&&s.activeTeam===u.team&&s.players[u.team].faction==='robots'&&s.players[u.team].resourceTriggerTurn!==s.globalTurn){s.players[u.team].resourceTriggerTurn=s.globalTurn;gainResource(s,u.team,1); }event(s,'shield',{unitId:u.id,amount:gain});if(printed&&CH[u.characterId].family==='link'&&u.linkUsedAtGlobalTurn!==s.globalTurn){u.linkUsedAtGlobalTurn=s.globalTurn;const v=alive(s,u.team).filter(v=>v.id!==u.id&&CH[v.characterId].family==='link'&&v.shield<(v.isGeneral?2:3)&&dist(u.position,v.position)===1).sort((a,b)=>a.shield-b.shield||a.id.localeCompare(b.id,'en'))[0];if(v)shield(s,v,1,false);}}
function mark(s,u,team){u.mark={sourceTeam:team,expiresAfterSourceTurn:s.players[team].turnsStarted+1};event(s,'mark',{unitId:u.id});}
function hit(s,source,target,n,primary,ctx){if(!target?.position)return;if(target.isGeneral&&source.team!==target.team&&(!(source.position||ctx.origin)||dist(source.position||ctx.origin,target.position)>2)&&!ctx.trap)return;const pos={...target.position},wasMarked=!!target.mark,wasSpored=(target.spores||0)>0;let amount=n;if(primary&&source.team!==target.team&&source.momentum){amount++;source.momentum=false;}
 if(primary&&source.team!==target.team&&source.power){amount+=source.power;source.power=0;}
 if(primary&&source.team!==target.team&&carries(s,target))amount++;
 const absorbed=Math.min(target.shield,amount);target.shield-=absorbed;target.health=Math.max(0,target.health-(amount-absorbed));event(s,'damage',{unitId:target.id,amount,absorbed,position:pos,sourceId:source.id});
 if(primary&&source.team!==target.team&&wasSpored&&CH[source.characterId].faction==='aliens'&&!ctx.symbiosis){ctx.symbiosis=true;const player=s.players[source.team],used=player.symbiosisTurn===s.globalTurn?(player.symbiosisUsed||0):0,ally=wounded(s,source);if(ally&&used<C.rules.symbiosisHealsPerTurn){healUnit(s,ally,1);player.symbiosisTurn=s.globalTurn;player.symbiosisUsed=used+1;}}
 if(primary&&source.team!==target.team&&wasMarked&&CH[source.characterId].family==='pulse'&&source.pulseUsedAtGlobalTurn!==s.globalTurn){source.pulseUsedAtGlobalTurn=s.globalTurn;ctx.echo={pos,exclude:target.id};}
 if(target.health===0){if(carries(s,target)){s.core={mode:'ground',position:pos};s.extraction=null;event(s,'drop',{position:pos});}target.position=null;target.shield=0;target.spores=0;target.root=null;target.power=0;target.mark=null;target.momentum=false;target.respawnAtOwnerTurn=target.isGeneral?null:s.players[target.team].turnsStarted+C.rules.respawnOwnerTurnOffset;event(s,'ko',{unitId:target.id});}checkExtraction(s);
}
function nearest(s,source,pos,exclude,range,marked,needsLOS=true){return alive(s,other(source.team)).filter(u=>u.id!==exclude&&(!u.isGeneral||source.position&&dist(source.position,u.position)<=2)&&(!marked||u.mark)&&dist(pos,u.position)<=range&&(!needsLOS||los(s,pos,u.position))).sort((a,b)=>dist(pos,a.position)-dist(pos,b.position)||a.id.localeCompare(b.id,'en'))[0];}
function echo(s,source,ctx){if(ctx.echo){const e=ctx.echo,t=nearest(s,source,e.pos,e.exclude,2,true);if(t){hit(s,source,t,1,false,{});event(s,'echo',{sourceId:source.id,unitId:t.id});}ctx.echo=null;}}
function move(s,u,path,max,cross=false){assert(!rooted(s,u),'This unit is Rooted through its next turn; walking and blink are blocked');assert(Array.isArray(path)&&path.length>0&&path.length<=max,'Choose a legal path');assert(!carries(s,u)||path.length<=1,'Carriers move one hex per command');const visited=new Set([key(u.position)]);let steps=0,carried=carries(s,u);
 if(carried)spendCoreTravel(s);
 for(let i=0;i<path.length;i++){const p=path[i];assert(p&&Number.isInteger(p.q)&&Number.isInteger(p.r)&&dist(u.position,p)===1&&!blocked(s,p)&&homeAllowed(s,u,p)&&!visited.has(key(p)),'Blocked path');const occ=at(s,p);assert(!occ||(cross&&occ.team===u.team&&i<path.length-1),'Occupied destination');visited.add(key(p));u.position={...p};steps++;if(!occ){enterZones(s,u);if(!u.position)break;pickup(s,u);if(carries(s,u)){carried=true;break;}}}
 if(steps)forage(s,u);
 if(u.position&&steps>=2&&!carried&&CH[u.characterId].family==='drive')u.momentum=true;checkExtraction(s);event(s,'move',{unitId:u.id});
}
function force(s,actor,target,n,pull){if(target.isGeneral)return 0;const d=dist(actor.position,target.position);const delta={q:(target.position.q-actor.position.q)/d,r:(target.position.r-actor.position.r)/d};assert(d>0&&dirs.some(v=>eq(v,delta)),'Target must be aligned');const step=pull?{q:-delta.q,r:-delta.r}:delta;let moved=0;for(let i=0;i<n;i++){const p=add(target.position,step);if(!free(s,p))break;target.position=p;moved++;enterZones(s,target);if(!target.position)break;pickup(s,target);checkExtraction(s);}if(moved)event(s,'move',{unitId:target.id});return moved;}
function swap(s,a,b){assert(!a.isGeneral&&!b.isGeneral,'Generals cannot be swapped or displaced');if(carries(s,a)||carries(s,b))spendCoreTravel(s);[a.position,b.position]=[b.position,a.position];enterZones(s,a);enterZones(s,b);if(a.position)pickup(s,a);if(b.position)pickup(s,b);checkExtraction(s);event(s,'move',{unitId:a.id});event(s,'move',{unitId:b.id});}

function forage(s,u){const p=s.players[u.team],used=p.forageTurn===s.globalTurn?(p.forageUsed||0):0;if(p.faction==='squirrels'&&!u.isGeneral&&u.forageAtTurn!==s.globalTurn&&used<C.rules.forageUnitsPerTurn){u.forageAtTurn=s.globalTurn;p.forageTurn=s.globalTurn;p.forageUsed=used+1;gainResource(s,u.team,1);}}
export function canReadyBasic(s,u,action){const field=action==='step'?'basicMoveTurn':'basicJabTurn',bonus=action==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn';return !!u?.position&&u[field]===s.globalTurn&&u[bonus]!==s.globalTurn;}
function readyBasic(s,u,action){if(!canReadyBasic(s,u,action))return;const field=action==='step'?'basicMoveTurn':'basicJabTurn',bonus=action==='step'?'extraMoveReadiedTurn':'extraJabReadiedTurn';u[field]=null;u[bonus]=s.globalTurn;event(s,'ready',{unitId:u.id,action});}
function gainResource(s,t,n){const p=s.players[t],cap=p.faction==='squirrels'?6:p.faction==='robots'?5:0,before=p.resource||0;p.resource=Math.min(cap,before+n);if(p.resource!==before)event(s,'resource',{team:t,amount:p.resource-before});}
function spendResource(s,t,n){const p=s.players[t];assert((p.resource||0)>=n,'Needs '+n+' '+(p.faction==='squirrels'?'Acorns':'Charge')+' in your shared supply');p.resource-=n;event(s,'resource',{team:t,amount:-n});return n;}
function healUnit(s,u,n){if(!u?.position||u.isGeneral||n<=0)return;const actual=Math.min(n,CH[u.characterId].maxHealth-u.health);if(actual>0){u.health+=actual;event(s,'heal',{unitId:u.id,amount:actual});}}
function wounded(s,a){return alive(s,a.team).filter(u=>!u.isGeneral&&CH[u.characterId].faction==='aliens'&&dist(a.position,u.position)<=C.rules.symbiosisHealRange&&u.health<CH[u.characterId].maxHealth).sort((a,b)=>(CH[b.characterId].maxHealth-b.health)-(CH[a.characterId].maxHealth-a.health)||a.id.localeCompare(b.id,'en'))[0];}
function infect(s,u,n){if(!u?.position)return;const before=u.spores||0;u.spores=Math.min(3,before+n);if(u.spores!==before)event(s,'spore',{unitId:u.id,amount:u.spores-before});}
function rootUnit(s,u){if(u?.position){u.root={untilOwnerTurn:s.players[u.team].turnsStarted+1};event(s,'root',{unitId:u.id});}}
function enterZones(s,u){if(!u.position)return;for(const z of [...(s.zones||[])]){if(!u.position||!eq(z.position,u.position)||z.team===u.team)continue;s.zones=s.zones.filter(v=>v!==z);if(z.kind==='spore')infect(s,u,z.amount);else hit(s,s.units[z.sourceId],u,z.amount,false,{trap:true});event(s,'fieldTriggered',{unitId:u.id,kind:z.kind});}}
function spell(s,a,t,e,command,ctx){const team=a.team,p=s.players[team],origin=t?.position?{...t.position}:null;let consumed=0,spent=0;
 if(e.spend)spent=spendResource(s,team,e.spend==='all'?Math.max(1,p.resource||0):e.spend==='upTo4'?Math.min(4,Math.max(1,p.resource||0)):e.spend);
 const friends=(o={})=>alive(s,team).filter(u=>(!o.excludeSelf||u.id!==a.id)&&dist(a.position,u.position)<=(o.radius??2));
 const enemies=()=>alive(s,other(team)).filter(u=>!u.isGeneral||dist(a.position,u.position)<=2);
 const cleanse=u=>{if(u?.position){u.mark=null;u.spores=0;u.root=null;event(s,'cleanse',{unitId:u.id});}};
 const attack=(u,n)=>{if(u?.position)hit(s,a,u,n,true,ctx);};
 const amount=(o,u=t)=>{let n=(o.amount||0)+consumed*(o.perConsumed||0)+spent*(o.perSpent||0);if(u){n+=(u.spores||0)*(o.perSpore||0);if(u.spores)n+=o.ifSpored||0;if(o.flank)n+=Math.min(2,alive(s,team).filter(v=>v.id!==a.id&&u.position&&dist(v.position,u.position)===1).length)*o.flank;}if(o.armoredAllies)n+=Math.min(o.bonusCap||2,friends({radius:1,excludeSelf:true}).filter(v=>v.shield>0).length)*o.armoredAllies;if(o.stashThreshold&&(p.resource||0)>=o.stashThreshold)n+=o.stashBonus||0;if(o.infectedBonus)n+=enemies().filter(v=>v.spores>0).length*o.infectedBonus;return Math.min(o.maxAmount??o.maxDamage??99,n);};
 for(const o of e.ops){if(!a.position)break;const u=o.who==='actor'?a:t||a,n=amount(o,u);switch(o.type){
 case 'gain':gainResource(s,team,n);break;
 case 'shield':if(u.position)shield(s,u,n);break;
 case 'heal':healUnit(s,u,n);break;
 case 'healWounded':healUnit(s,wounded(s,a),n);break;
 case 'hit':attack(u,n);break;
 case 'spore':infect(s,u,n);break;
 case 'mark':if(u.position)mark(s,u,team);break;
 case 'draw':drawOne(s,team);break;
 case 'cleanse':cleanse(u);break;
 case 'root':rootUnit(s,u);break;
 case 'power':if(u.position){u.power=Math.max(u.power||0,n);event(s,'power',{unitId:u.id,amount:n});}break;
 case 'readyMove':readyBasic(s,u,'step');break;
 case 'readyJab':readyBasic(s,u,'jab');break;
 case 'requireSpore':assert(u.spores>0,'Choose an enemy with Spores');break;
 case 'consume':assert(u.spores>0,'Choose an enemy with Spores to consume');consumed=u.spores;u.spores=0;event(s,'consume',{unitId:u.id,amount:consumed});break;
 case 'teamHeal':for(const v of friends(o))healUnit(s,v,n);break;
 case 'teamShield':for(const v of friends(o))shield(s,v,n);break;
 case 'teamCleanse':for(const v of friends(o))cleanse(v);break;
 case 'teamPower':for(const v of friends(o)){v.power=Math.max(v.power||0,n);event(s,'power',{unitId:v.id,amount:n});}break;
 case 'proliferate':for(const v of enemies().filter(v=>v.spores>0))infect(s,v,n);break;
 case 'spread':for(const v of enemies().filter(v=>v.id!==t.id&&dist(v.position,origin)===1))infect(s,v,n);break;
 case 'adjacentSpores':for(const v of enemies().filter(v=>dist(a.position,v.position)<=(o.radius||1)))infect(s,v,n);break;
 case 'symbioticShield':for(const v of friends())if(enemies().some(w=>w.spores>0&&dist(v.position,w.position)===1))shield(s,v,n);break;
 case 'infectedShield':{const count=enemies().filter(v=>v.spores>0).length;assert(count,'Requires a spored enemy');shield(s,u,count);break;}
 case 'splash':case 'splashMark':case 'sporeBounce':for(const v of enemies().filter(v=>v.id!==t.id&&dist(v.position,origin)<=(o.type==='sporeBounce'?2:1)&&los(s,origin,v.position)&&(o.type!=='sporeBounce'||v.spores>0))){if(o.type==='splashMark')mark(s,v,team);else hit(s,a,v,n,false,ctx);}break;
 case 'drain':{const before=u.health;attack(u,n);healUnit(s,wounded(s,a),Math.min(o.maxHeal??99,Math.max(0,before-u.health)));break;}
 case 'detonate':{const ts=enemies().filter(v=>v.spores>0&&dist(a.position,v.position)<=o.radius&&los(s,a.position,v.position));assert(ts.length,'Requires a spored enemy within range');for(const v of ts){const count=v.spores;v.spores=0;attack(v,o.amount+count*o.perSpore);}break;}
 case 'areaHit':for(const v of enemies().filter(v=>dist(a.position,v.position)<=o.radius&&los(s,a.position,v.position)))attack(v,n);break;
 case 'convertShield':{const count=Math.min(o.amount,a.shield);assert(count>0,'Requires your own shield');a.shield-=count;gainResource(s,team,count);break;}
 case 'sacrifice':assert(a.health>n,'Need more than '+n+' health');a.health-=n;event(s,'damage',{unitId:a.id,amount:n,absorbed:0,position:{...a.position},sourceId:a.id});break;
 case 'stealShield':{const count=Math.min(n,u.shield);u.shield-=count;shield(s,a,count);break;}
 case 'formationGain':if(alive(s,team).some(v=>v.id!==u.id&&dist(v.position,u.position)===1))gainResource(s,team,n);break;
 case 'koGain':if(!t.position)gainResource(s,team,n);break;
 case 'optionalShield':if(p.resource>=1){spendResource(s,team,1);shield(s,a,n);}break;
 case 'optionalRoot':if(t.position&&p.resource>=1){spendResource(s,team,1);rootUnit(s,t);}break;
 case 'shelter':for(const v of friends(o)){const before=v.shield;shield(s,v,n);if(v.id!==a.id&&v.shield>before)gainResource(s,team,1);}break;
 case 'push':case 'pull':if(t.position){const d=dist(a.position,t.position),delta={q:(t.position.q-a.position.q)/d,r:(t.position.r-a.position.r)/d};if(d>0&&dirs.some(v=>eq(v,delta)))force(s,a,t,n,o.type==='pull');else if(o.type==='pull')assert(false,'Pull requires an aligned enemy');}break;
 case 'pushAll':for(const v of enemies().filter(v=>dist(a.position,v.position)===1))force(s,a,v,n,false);break;
 case 'swap':assert((!carries(s,a)&&!carries(s,t))||dist(a.position,t.position)===1,'Carrier swaps require adjacency');swap(s,a,t);break;
 case 'move':move(s,a,command.path,o.amount,o.cross);break;
 case 'blink':{const pos=command.hex;assert(!rooted(s,a),'This unit is Rooted; blink is blocked');assert(pos&&free(s,pos)&&homeAllowed(s,a,pos)&&dist(a.position,pos)<=e.range&&dist(a.position,pos)>0,'Choose a free destination in range');if(carries(s,a)){assert(dist(a.position,pos)===1,'Carriers blink only one hex');spendCoreTravel(s);}a.position={...pos};enterZones(s,a);if(a.position)pickup(s,a);checkExtraction(s);forage(s,a);event(s,'move',{unitId:a.id});break;}
 case 'zone':{const pos=command.hex;assert(pos&&free(s,pos)&&dist(a.position,pos)<=e.range&&los(s,a.position,pos),'Place a field on a visible free hex');assert(!(s.zones||[]).some(z=>eq(z.position,pos)),'This hex already has a field');s.zones??=[];assert(s.zones.filter(z=>z.team===team).length<3,'At most three fields per crew');s.zones.push({team,sourceId:a.id,position:{...pos},kind:o.zone,amount:n,expiresAfterOwnerTurn:p.turnsStarted+2});event(s,'field',{team,position:pos,kind:o.zone});break;}
 default:throw new Error('Unimplemented spell operation '+o.type);
 }}echo(s,a,ctx);checkExtraction(s);
}

export function apply(state,command,{record=true}={}){const s=structuredClone(state);s.events=[];assert(s.phase==='actions','Match has ended');const team=s.activeTeam,p=s.players[team];
 if(command.type==='end'){endTurn(s);}else if(command.type==='concede'){s.phase='ended';s.winner=other(team);s.resultReason='concession';}else{
 const basic=command.type==='basic',royal=command.type==='general';let def;
 if(royal){const g=s.units[command.actorId];assert(isAssault(s)&&g?.isGeneral&&g.team===team&&g.position,'Choose your living general');assert(g.generalAbilityTurn!==s.globalTurn,'Your general already used its ability this turn');def={id:'general_'+g.characterId,actor:g.characterId,energy:CH[g.characterId].ability.energy,effect:{handler:'spell',...CH[g.characterId].ability}};}
 else if(basic){assert(['step','jab','handoff'].includes(command.action),'Unknown basic action');def={id:'basic_'+command.action,energy:1,effect:{handler:command.action},actor:'anyFriendly'};}
 else{const card=s.cardInstances[command.cardId];assert(card&&p.hand.includes(command.cardId),'Card is not in this hand');def=CA[card.definitionId];}
 if(command.type==='cycle'){assert(p.cyclesUsed===0,'Already cycled this turn');if(!p.drawPile.length)p.drawPile=shuffle(s,team,p.discardPile.splice(0));p.hand.splice(p.hand.indexOf(command.cardId),1);p.drawPile.push(command.cardId);p.hand.push(p.drawPile.shift());p.cyclesUsed++;event(s,'cycle',{team});}
 else{assert(royal||basic||command.type==='play','Unknown command');assert(basic||!command.mode||command.mode==='printed','Basic actions do not use cards');const mode=basic?command.action:'printed';const a=s.units[command.actorId];assert(a?.position&&a.team===team,'Select an active friendly unit');const cost=basic?1:cardCost(s,def,a);assert(p.energy>=cost,'Not enough energy');assert(royal||basic||def.actor==='anyFriendly'||a.characterId===def.actor,'This signature belongs to another unit');
 assert(basic||!def.faction||def.faction===p.faction,'This spell belongs to another faction');
 assert(!a.isGeneral||basic||royal,'Generals use basics and their command ability, not crew cards');
 const handler=basic?mode:def.effect.handler,e=basic?{}:def.effect,ctx={origin:{...a.position}};
 const target=(range,faction='enemy',allowSelf=false)=>{const t=s.units[command.targetId];assert(t?.position&&(allowSelf||t.id!==a.id),'Select a target');assert(faction==='any'||(faction==='ally'?t.team===team:t.team!==team),'Wrong target team');assert(dist(a.position,t.position)<= (t.isGeneral&&t.team!==team?Math.min(range,2):range)&&los(s,a.position,t.position),'Target out of range or behind a crate');return t;};
 const targets=(range,faction,max,allowSelf=false)=>{const ids=command.targetIds||[command.targetId];assert(ids.length>=1&&ids.length<=max&&new Set(ids).size===ids.length,'Select distinct targets');return ids.map(id=>{const before=command.targetId;command={...command,targetId:id};const t=target(range,faction,allowSelf);command={...command,targetId:before};return t;}).sort((a,b)=>a.id.localeCompare(b.id,'en'));};
 const damage=(t,n)=>{hit(s,a,t,n,true,ctx);};
 switch(handler){
 case 'spell':{let t=null;if(e.target==='enemy')t=target(e.range);else if(e.target==='ally'||e.target==='allyOther')t=target(e.range,'ally',e.target==='ally');else if(e.target==='self')t=a;spell(s,a,t,e,command,ctx);break;}
 case 'step':assert(a.basicMoveTurn!==s.globalTurn,'This unit already used its basic Move');move(s,a,command.path,speed(a));a.basicMoveTurn=s.globalTurn;break;
 case 'move':move(s,a,command.path,e.maxSteps,!!e.mayCrossAllies);break;
 case 'jab':assert(a.basicJabTurn!==s.globalTurn,'This unit already used its basic Jab');damage(target(1),jabPower(a));a.basicJabTurn=s.globalTurn;echo(s,a,ctx);break;
 case 'damage':{const t=target(e.range);const flank=e.flankBonus&&alive(s,team).some(v=>v.id!==a.id&&dist(v.position,t.position)===1);damage(t,e.damage+(flank?e.flankBonus:0)+(t.mark?(e.markedDamage||0):0));echo(s,a,ctx);break;}
 case 'handoff':{const t=target(1,'ally');assert(carries(s,a),'Only a carrier can pass');spendCoreTravel(s);s.core={mode:'carried',carrierId:t.id};s.extraction=null;event(s,'pickup',{unitId:t.id});break;}
 case 'shield_self':assert(a.shield<3||e.pushAdjacent&&alive(s,other(team)).some(t=>dist(a.position,t.position)===1),'Shield is full');shield(s,a,e.amount+(e.formationBonus&&alive(s,team).some(t=>t.id!==a.id&&dist(a.position,t.position)===1)?e.formationBonus:0));if(e.pushAdjacent)for(const t of alive(s,other(team)).filter(t=>dist(a.position,t.position)===1))force(s,a,t,1,false);break;
 case 'heal':{const t=target(e.range,'ally',true);assert(!t.isGeneral,'General health damage is permanent');assert(t.health<CH[t.characterId].maxHealth,'Health is full');const n=Math.min(e.amount,CH[t.characterId].maxHealth-t.health);t.health+=n;event(s,'heal',{unitId:t.id,amount:n});if(e.shield)shield(s,t,e.shield);if(e.fullHealthShield&&t.health===CH[t.characterId].maxHealth)shield(s,t,e.fullHealthShield);break;}
 case 'cleanse':{const t=target(e.range,'ally',true),removed=!!t.mark||e.cleanseAll&&(!!t.root||(t.spores||0)>0);assert(removed||t.shield<(t.isGeneral?2:3),'Nothing to cleanse');t.mark=null;if(e.cleanseAll){t.root=null;t.spores=0;}shield(s,t,e.shield+(removed?(e.markedBonus||0):0));break;}
 case 'jam':{const t=target(e.range);assert(t.shield>0,'Target has no shield');t.shield=0;event(s,'jam',{unitId:t.id});break;}
 case 'mark_many':{const ts=targets(e.range,'enemy',e.maxTargets);for(const t of ts){if(e.stripShield)t.shield=Math.max(0,t.shield-e.stripShield);mark(s,t,team);}if(e.drawOnPair&&ts.length===2)drawOne(s,team);break;}
 case 'link_line':{const ts=targets(e.range,'ally',e.maxTargets,true);assert(ts.some(t=>t.shield<3||t.health<CH[t.characterId].maxHealth),'No effect');for(const t of ts){const armored=t.shield>0;shield(s,t,1);if(!t.isGeneral&&armored&&e.healArmored){t.health=Math.min(CH[t.characterId].maxHealth,t.health+1);event(s,'heal',{unitId:t.id,amount:1});}}break;}
 case 'siphon':{const t=target(e.range),r=s.units[command.recipientId];assert(r?.position&&r.team===team&&dist(a.position,r.position)<=(e.recipientRange||2)&&los(s,a.position,r.position),'Choose a shield recipient within range');const stolen=Math.min(e.shieldSteal,t.shield);t.shield-=stolen;if(stolen)shield(s,r,stolen);else if(!r.isGeneral&&e.healUnshielded&&r.health<CH[r.characterId].maxHealth){r.health++;event(s,'heal',{unitId:r.id,amount:1});}damage(t,1);echo(s,a,ctx);break;}
 case 'swap':case 'intercept':{const t=target(e.range,'ally');assert((!carries(s,a)&&!carries(s,t))||dist(a.position,t.position)===1,'Carrier swaps require adjacency');swap(s,a,t);if(handler==='intercept')shield(s,a,1);break;}
 case 'grapple':case 'reel_in':{const t=target(e.range,handler==='reel_in'?'any':'enemy'),moved=force(s,a,t,2,true);assert(moved>0,'Pull is blocked');if(handler==='reel_in'&&t.team===team)shield(s,t,1);if(e.fullPullDamage&&moved===2){damage(t,e.fullPullDamage);echo(s,a,ctx);}break;}
 case 'push':case 'repulsor':{const t=target(1),moved=force(s,a,t,1,false);assert(moved||handler==='repulsor','Push is blocked');if(handler==='repulsor'){damage(t,1);echo(s,a,ctx);}break;}
 case 'pulse':case 'ricochet':{const t=target(e.range),pos={...t.position},marked=!!t.mark,id=t.id;damage(t,e.damage);if(handler==='ricochet'||marked){const t2=nearest(s,a,pos,id,e.secondaryRange+(marked?(e.markedRangeBonus||0):0),handler==='pulse',handler==='pulse');if(t2)hit(s,a,t2,1,false,ctx);}echo(s,a,ctx);break;}
 case 'primer':{const t=target(e.range);mark(s,t,team);damage(t,1);echo(s,a,ctx);break;}
 case 'consume_signal':{const t=target(e.range);assert(t.mark,'Target must be Marked');t.mark=null;damage(t,3);echo(s,a,ctx);break;}
 case 'scatterburst':{const pos=command.hex;assert(pos&&!blocked(s,pos)&&dist(a.position,pos)<=e.range&&los(s,a.position,pos),'Choose a visible hex within range');const center=at(s,pos),neighbors=alive(s).filter(t=>dist(t.position,pos)===1).sort((a,b)=>a.id.localeCompare(b.id,'en'));assert(center||neighbors.length,'No units in blast');if(center)damage(center,2);for(const t of neighbors)damage(t,1);echo(s,a,ctx);break;}
 case 'emp':{const pos=command.hex;assert(pos&&!blocked(s,pos)&&dist(a.position,pos)<=e.range&&los(s,a.position,pos),'Choose a visible hex within two');const ts=alive(s,other(team)).filter(t=>dist(t.position,pos)<=1&&(!t.isGeneral||dist(a.position,t.position)<=2));assert(ts.length,'No enemies in the field');for(const t of ts){t.shield=Math.max(0,t.shield-e.stripShield);mark(s,t,team);}break;}
 case 'snatch':{if(isAssault(s)){move(s,a,command.path,3);shield(s,a,1);break;}const moved=command.path?.length,hadCore=carries(s,a);if(moved)move(s,a,command.path,1);if(!a.position)break;let picked=false;if(!carries(s,a)&&s.core.mode==='ground'&&dist(a.position,s.core.position)===1&&!at(s,s.core.position)){s.core={mode:'carried',carrierId:a.id};s.coreTravelTurn=s.globalTurn;s.coreTravelUsed=C.rules.coreOrdinaryTravelHexesPerTurn||2;picked=true;event(s,'pickup',{unitId:a.id});}if(!hadCore&&carries(s,a)&&e.pickupShield)shield(s,a,e.pickupShield);assert(moved||picked,'Must move or pick up the core');break;}
 case 'lunge':if(command.path?.length)move(s,a,command.path,1);if(!a.position)break;damage(target(1),3);echo(s,a,ctx);break;
 case 'backstep':damage(target(1),1);echo(s,a,ctx);if(command.path?.length){move(s,a,command.path,e.maxStepsAfter||1);if(e.retreatShield)shield(s,a,e.retreatShield);}break;
 default:throw new Error('Unimplemented card '+handler);
 }
 if(royal)a.generalAbilityTurn=s.globalTurn;p.energy-=cost;if(!basic&&!royal){p.hand.splice(p.hand.indexOf(command.cardId),1);p.discardPile.push(command.cardId);}event(s,royal?'general':basic?'basic':'play',{team,actorId:a.id,cardId:basic?null:def.id,mode});}
 }
 if(isAssault(s)){const gs=['S','N'].map(t=>general(s,t));if(gs.some(g=>g.health===0)){s.phase='ended';s.winner=gs.every(g=>g.health===0)?null:gs[0].health===0?'N':'S';s.resultReason='generalDefeated';}}
 s.nextCommandSequence++;if(record)s.history.push(structuredClone(command));return s;
}
export function paths(s,u,max,cross=false){const out=[];if(rooted(s,u))return out;if(carries(s,u)){if(!coreCanTravel(s))return out;max=1;}function visit(pos,path,seen){if(path.length>=max)return;for(const d of dirs){const p=add(pos,d);if(blocked(s,p)||!homeAllowed(s,u,p)||seen.has(key(p)))continue;const occ=at(s,p);if(occ&&(!cross||occ.team!==u.team))continue;const next=[...path,p];if(!occ)out.push(next);if(s.core.mode==='ground'&&eq(p,s.core.position))continue;visit(p,next,new Set([...seen,key(p)]));}}visit(u.position,[],new Set([key(u.position)]));return out.sort((a,b)=>a.length-b.length);}
export function legalActions(s,{cardId=null,mode=null,actorId=null,includeCycle=false}={}){if(s.phase!=='actions')return [];const p=s.players[s.activeTeam],out=[],seen=new Set();const tryAdd=a=>{const route=a.path?.filter(p=>(s.zones||[]).some(z=>eq(z.position,p))||s.core.mode==='ground'&&eq(s.core.position,p));const token=JSON.stringify({...a,path:a.path?.length?[a.path.at(-1),a.path.length>=2?'long':'short',route]:a.path});if(seen.has(token))return;try{apply(s,a,{record:false});seen.add(token);out.push(a);}catch{}};
 const actors=alive(s,s.activeTeam).filter(a=>!actorId||a.id===actorId);
 if(!cardId&&mode!=='printed'&&p.energy>=1)for(const action of mode?[mode]:['step','jab','handoff'])for(const a of actors){const base={type:'basic',action,actorId:a.id};if(action==='step'){if(a.basicMoveTurn!==s.globalTurn)for(const path of paths(s,a,speed(a)))tryAdd({...base,path});}else for(const t of alive(s).filter(t=>dist(a.position,t.position)===1))tryAdd({...base,targetId:t.id});}
 if(isAssault(s)&&(!mode||mode==='general')&&!cardId){for(const a of actors.filter(a=>a.isGeneral))for(const t of alive(s))tryAdd({type:'general',actorId:a.id,targetId:t.id});}
 if(mode&&mode!=='printed')return out;
 for(const id of cardId?[cardId]:p.hand){const def=CA[s.cardInstances[id]?.definitionId];if(!def)continue;if(includeCycle&&p.cyclesUsed===0)tryAdd({type:'cycle',cardId:id});for(const a of actors){if(a.isGeneral||def.actor!=='anyFriendly'&&def.actor!==a.characterId||cardCost(s,def,a)>p.energy)continue;const base={type:'play',cardId:id,mode:'printed',actorId:a.id},h=def.effect.handler,e=def.effect;
 const candidates=alive(s).filter(t=>dist(a.position,t.position)<=(e.range||1));
 if(h==='spell'){if(e.target==='self')tryAdd(base);else if(e.target==='hex'){for(const hex of cells(s))if(dist(a.position,hex)<=e.range)tryAdd({...base,hex});}else if(e.target==='path'){const o=e.ops.find(o=>o.type==='move');for(const path of paths(s,a,o.amount,o.cross))tryAdd({...base,path});}else for(const t of candidates)tryAdd({...base,targetId:t.id});}
 else if(h==='move'){for(const path of paths(s,a,e.maxSteps,e.mayCrossAllies))tryAdd({...base,path});}
 else if(h==='shield_self')tryAdd(base);
 else if(h==='snatch'){for(const path of isAssault(s)?paths(s,a,3):[[],...paths(s,a,1)])tryAdd({...base,path});}
 else if(['scatterburst','emp'].includes(h)){for(const hex of cells(s))if(dist(a.position,hex)<=e.range)tryAdd({...base,hex});}
 else if(h==='lunge'){for(const path of [[],...paths(s,a,1)])for(const t of alive(s,other(a.team)))tryAdd({...base,path,targetId:t.id});}
 else if(h==='backstep'){for(const t of alive(s,other(a.team)).filter(t=>dist(a.position,t.position)===1)){tryAdd({...base,targetId:t.id,path:[]});for(const path of paths(s,a,e.maxStepsAfter||1))tryAdd({...base,targetId:t.id,path});}}
 else if(h==='siphon'){for(const t of candidates.filter(t=>t.team!==a.team))for(const r of alive(s,a.team))tryAdd({...base,targetId:t.id,recipientId:r.id});}
 else if(['mark_many','link_line'].includes(h)){const ts=candidates.filter(t=>h==='link_line'?t.team===a.team:t.team!==a.team);for(let i=0;i<ts.length;i++){tryAdd({...base,targetIds:[ts[i].id]});if(e.maxTargets>1)for(let j=i+1;j<ts.length;j++)tryAdd({...base,targetIds:[ts[i].id,ts[j].id]});}}
 else for(const t of candidates)tryAdd({...base,targetId:t.id});
 }}return out;
}
export function invariants(s){const seen=new Set();for(const u of units(s)){if(u.isGeneral&&u.position)assert(homeAllowed(s,u,u.position),'General home-zone invariant');assert((u.spores||0)>=0&&(u.spores||0)<=3,'Spore invariant');assert(u.shield>=0&&u.shield<=(u.isGeneral?2:3),'Shield invariant');assert(u.health>=0&&u.health<=CH[u.characterId].maxHealth,'Health invariant');if(u.position){assert(u.health>0&&!blocked(s,u.position)&&!seen.has(key(u.position)),'Position invariant');seen.add(key(u.position));}else assert(u.health===0&&(u.isGeneral||u.respawnAtOwnerTurn!==null),'KO invariant');}if(s.core.mode==='carried')assert(s.units[s.core.carrierId]?.position,'Carrier invariant');if(s.core.mode==='ground')assert(!at(s,s.core.position),'Ground core invariant');if(s.extraction)assert(extractionValid(s),'Extraction invariant');for(const p of Object.values(s.players)){assert((p.resource||0)>=0&&(p.resource||0)<=(p.faction==='squirrels'?6:5),'Resource invariant');assert(p.energy>=0&&p.energy<=C.rules.maxEnergy);assert(new Set([...p.hand,...p.drawPile,...p.discardPile]).size===p.hand.length+p.drawPile.length+p.discardPile.length,'Card zones invariant');}return true;}
export function shortestDistance(s,start,goals,{ignoreUnits=true}={}){const cache=ignoreUnits?`${CONTENT_HASH}:${radius(s)}:${s.mapId}:${key(start)}:${goals.map(key).sort().join(';')}`:null;if(cache&&distanceCache.has(cache))return distanceCache.get(cache);const queue=[[start,0]],seen=new Set([key(start)]);while(queue.length){const [p,d]=queue.shift();if(goals.some(g=>eq(p,g))){if(cache)distanceCache.set(cache,d);return d;}for(const dir of dirs){const v=add(p,dir);if(!blocked(s,v)&&!seen.has(key(v))&&(ignoreUnits||!at(s,v))){seen.add(key(v));queue.push([v,d+1]);}}}if(cache)distanceCache.set(cache,20);return 20;}
