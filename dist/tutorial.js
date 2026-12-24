import * as E from './engine.js';

// Training positions and a fixed card order; every order still uses E.apply.
// v3: lessons use paid deployment like real matches (older saved lesson progress is discarded).
export const TUTORIAL_VERSION=4;
export const starterDeck={id:'tutorial_circuit',name:'Circuit · First Steps',faction:'robots',objective:'assault',characters:['zip','volt','ram','sentinel'],commonCards:['cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_dash','cmd_dash','build_relay_pylon','cmd_bolt','cmd_cleanse','cmd_repair','cmd_shove','cmd_swap']};
const p=(q,r)=>({q,r});
const basic=(action,actorId,extra)=>({type:'basic',action,actorId,...extra});
const step=(chapter,title,why,instruction,order,success)=>({chapter,title,why,instruction,order,success});
export const tutorialSteps=[
 step(1,'Move into position','Defeat rival general. Teal health: yours; coral: rival. All 5 teammates share 2 energy.','Tap Zip → aqua lily ahead → Confirm.',basic('step','S:zip',{path:[p(0,1)]}),'Zip moved: 1 energy, no card. Teal readiness dot: grey. 1 energy left.'),
 step(1,'Jab without a card','Each unit: 1 Move + 1 Jab per turn, 1 energy each. This defender has 1 health.','Zip: Jab → Stalker on the coral lily → review damage → Confirm.',basic('jab','S:zip',{targetId:'N:stalker'}),'Zip’s Jab knocked out Stalker. Crew: 1 paid redeploy; second knockout permanent. Generals never return. Both Zip readiness dots: grey.'),
 step(1,'End your first turn','Move brought Zip into range; Jab cleared defender. Both energy spent. Training rival passes while you learn.','End turn: refill hand to 5; next turn starts with 3 energy.',{type:'end'},'Turn 2: 3 energy. Growth: 2 → 3 → 4 → 5 → 6. Unspent energy expires. Move/Jab ready again.'),
 step(2,'Shield with Formation','Formation shields its user: 1 shield, or 2 if that unit is beside an ally. Sentinel is beside your general. Shield absorbs before health.','Tap Formation → Sentinel → Confirm.',{type:'play',definitionId:'cmd_guard',actorId:'S:sentinel',mode:'printed'},'Sentinel: +2 shield. Portrait: personal, owner only. Shared cards: any crew.'),
 step(2,'Build a powered connection','Adjacent Circuit crew and finished buildings form a network. Mechanarch, Volt or a Generator powers it. Gold lines indicate power.','Tap Relay Pylon → Volt → aqua lily beside crew → Confirm.',{type:'play',definitionId:'build_relay_pylon',actorId:'S:volt',mode:'printed',hex:p(-1,2)},'Relay Pylon cost last 2 energy. Under construction until next own turn; cannot act yet.'),
 step(2,'Let construction finish','A powered Pylon gives 1 shield to one connected crew member at the start of your next turn.','End turn. Pylon finishes; Circuit turns gold.',{type:'end'},'Pylon active/powered; shielded connected crew. 4 energy now. Buildings support; robot guns cannot shoot generals.'),
 step(2,'Bring another fighter forward','Shared energy; different Move, Jab damage and Range per unit. Ram hits hard; basic Move: 1 hex.','Tap Ram → aqua lily ahead/right → Confirm.',basic('step','S:ram',{path:[p(1,2)]}),'Ram used basic Move. 3 energy left. Movement cards can still move Ram this turn.'),
 step(2,'Use your general to support','General stays in shaded home zone. Command uses shared energy. War Protocol: ally gains shield; Power +1 for next hit this turn.','Tap War Protocol → Ram → Confirm.',{type:'general',actorId:'S:mechanarch',targetId:'S:ram'},'Ram: shield + Power +1. Cost: 2 energy. 1 energy left.'),
 step(2,'Cards can add another move','Dash: up to 3 hexes for 1 energy, separate from spent basic Move. Balance movement, protection and attacks.','Tap Dash → Ram → aqua lily toward rival → Confirm.',{type:'play',definitionId:'cmd_dash',actorId:'S:ram',mode:'printed',path:[p(1,1),p(1,0),p(1,-1)]},'Dash moved Ram after basic Move. Next: prepared endgame; finish a general.'),
 step(3,'Close in on the general','New practice position: the rival general is at 6 of 12 health. In General Assault, lost general health does not return. You must get within 2 hexes to damage a general.','Volt is 3 hexes away. Move to aqua lily within 2 → Confirm.',basic('step','S:volt',{path:[p(1,-2)]}),'Volt within 2 of general, with clear sight. Ranged Jab can reach.'),
 step(3,'Make permanent progress','Volt’s Jab: range 2, damage 1. Rival general’s health: top of board.','Volt: Jab → rival general → Confirm.',basic('jab','S:volt',{targetId:'N:matriarch'}),'Rival general: 6 → 5 health. Cannot heal. Protect your general while advancing.'),
 step(3,'Set up a stronger attack','Ram’s Jab: 3 damage, range 1. Sentinel is beside general for a coordinated card attack.','Move Ram 1 hex to aqua lily beside rival general → Confirm.',basic('step','S:ram',{path:[p(2,-3)]}),'Ram beside general; Jab ready. Move/attack cost separate energy.'),
 step(3,'Use the basic hit first','2 energy left. Ram can Jab for 3, then play an attack card. Cards and Jab are separate.','Ram: Jab → rival general → Confirm.',basic('jab','S:ram',{targetId:'N:matriarch'}),'Ram dealt 3. Rival general: 2 health. 1 energy left for finishing card.'),
 step(3,'Finish together','Crossfire deals 2 damage, plus 1 if another ally is beside the target. Sentinel is beside Matriarch, so Ram deals 3. Defeating the general ends the match.','Tap Crossfire → Ram → rival general → check preview → Confirm.',{type:'play',definitionId:'cmd_strike',actorId:'S:ram',mode:'printed',targetId:'N:matriarch'},'General defeated. Move into range, share energy, support allies; combine basics/cards.'),
 step(2,'Deploy a teammate','Normal crew start off-board in reserve. Each has a deploy cost; shares energy with moves/cards. Volt waits in Deploy tray.','Tap Volt in Deploy tray → aqua home lily → Confirm.',{type:'deploy',unitId:'S:volt',hex:p(-2,3)},'Volt: full health for 2 energy; acts immediately with energy left. 2 deployments per crew: pay again after first knockout; second permanent.')
];

function orderedHand(s,definitions){
 const player=s.players.S,pool=[...player.hand,...player.drawPile,...player.discardPile],chosen=[];
 for(const def of definitions){const id=pool.find(id=>s.cardInstances[id].definitionId===def&&!chosen.includes(id));if(!id)throw new Error('Missing training card: '+def);chosen.push(id);}
 player.hand=chosen;player.drawPile=pool.filter(id=>!chosen.includes(id));player.discardPile=[];
}
export function makeTutorial(finale=false){
 const north=E.C.assaultPresets.find(d=>d.id==='assault_bloom_evolution');
 const s=E.createMatch({objective:'assault',mode:'lesson',south:starterDeck,north,seed:20261028});
 const place=(id,q,r)=>{s.units[id].position=p(q,r);};
 place('S:zip',0,2);place('S:volt',-2,3);place('S:ram',0,3);place('S:sentinel',-1,3);
 place('N:stalker',0,0);s.units['N:stalker'].health=1;
 if(finale){
  // A disclosed new teaching position, rather than teleporting during an order.
  s.globalTurn=7;s.completedPlayerTurns=6;s.players.S.turnsStarted=4;s.players.N.turnsStarted=3;s.players.S.energy=5;
  place('S:zip',0,-2);place('S:volt',1,-1);place('S:ram',2,-2);place('S:sentinel',1,-3);
  place('N:stalker',3,-1);place('N:carapace',3,-3);place('N:oracle',0,-4);place('N:grafter',4,-3);
  E.general(s,'N').health=6;
 }
 s.deploymentMode='paid';
 if(!finale)Object.assign(s.units['S:volt'],{position:null,health:0});
 for(const u of Object.values(s.units).filter(u=>!u.isGeneral))Object.assign(u,{deployments:u.position?1:0,deployAvailableOwnerTurn:0,respawnAtOwnerTurn:null});
 orderedHand(s,['cmd_guard','build_relay_pylon','cmd_dash','cmd_strike','sig_volt_capacitor']);
 s.events=[];s.history=[];E.invariants(s);return s;
}
export function tutorialCommand(s,index){
 const {definitionId,...order}=tutorialSteps[index].order;
 if(definitionId){const cardId=s.players.S.hand.find(id=>s.cardInstances[id].definitionId===definitionId);if(!cardId)throw new Error('Training card is not in hand');return {...order,cardId};}
 return structuredClone(order);
}
export function tutorialAllows(s,index,command){
 const expected=tutorialCommand(s,index);
 return Object.entries(expected).every(([k,v])=>k==='path'?E.eq(command.path?.at(-1),v.at(-1)):JSON.stringify(command[k])===JSON.stringify(v));
}
export function applyTutorial(s,index,command){
 if(!tutorialAllows(s,index,command))throw new Error('Follow this step or use Show me.');
 let next=E.apply(s,command);E.invariants(next);
 if(command.type==='end'){next=E.apply(next,{type:'end'});E.invariants(next);}
 return next;
}

// Keep the first lesson focused. Infrastructure is a separate, optional lesson.
export const tutorialTracks={core:[0,1,2,3,14,9,10,11,12,13],buildings:[4,5,6,7,8]};
export const tutorialNotes={
 0:['Move Zip','Zip moved: 1 energy spent, 1 left.'],
 1:['Make an attack','Move + Jab can share a turn.'],
 2:['Start a fresh turn','Next turn: 3 energy. End turn: refill hand to 5.'],
 3:['Shield with Formation','Formation gave Sentinel 2 shield because he stood beside an ally. Shields absorb hits before health.'],
 4:['Build a Pylon','Pylon under construction; finishes next own turn start.'],
 5:['Power the team','Pylon ready. Gold links show crew connected to a power source. A powered Pylon shields one connected crew member each turn.'],
 6:['Move a teammate','Ram’s basic Move spent. Movement cards still work.'],
 7:['Your general can help','War Protocol: Ram gains shield + Power for next hit.'],
 8:['Go further with a card','Dash moved Ram again. Combine cards + basics.'],
 9:['Get within range','Volt can now reach the general.'],
 10:['Hit the general','Matriarch is at 5 health. In General Assault, lost general health is permanent; shields can still protect her.'],
 11:['Bring Ram closer','Ram hits harder; must be adjacent.'],
 12:['Use a stronger hit','Ram dealt 3. Rival general: 2 health left.'],
 13:['Finish together','Ram’s Crossfire dealt 3 damage because Sentinel was beside Matriarch. General defeated!'],
 14:['Deploy a teammate','Volt deployed at full health. Deploying costs shared energy, and you can switch back to action cards at any time.']
};
// Each result teaches a distinct consequence instead of repeating "Nice move".
export const tutorialResultTitles={0:'Move complete',1:'Defender defeated',2:'Energy refilled',3:'Shield gained',4:'Construction started',5:'Circuit powered',6:'Ram in position',7:'Support granted',8:'Extra movement',9:'Within range',10:'Damage dealt',11:'Attack set up',12:'Ready for the finish',13:'Victory!',14:'Volt deployed'};
export function makeTrack(track='core'){
 let s=makeTutorial();
 // The optional buildings lesson starts from a prepared Robot team with Volt already deployed.
 if(track==='buildings'){for(let i=0;i<4;i++)s=applyTutorial(s,i,tutorialCommand(s,i));Object.assign(s.units['S:volt'],{position:p(-2,3),health:E.CH.volt.maxHealth,deployments:1});E.invariants(s);}
 return s;
}
