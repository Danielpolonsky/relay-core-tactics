import * as E from './engine.js';

// Training positions and a fixed card order; every order still uses E.apply.
// v3: lessons use paid deployment like real matches (older saved lesson progress is discarded).
export const TUTORIAL_VERSION=3;
export const starterDeck={id:'tutorial_circuit',name:'Circuit · First Steps',faction:'robots',objective:'assault',characters:['zip','volt','ram','sentinel'],commonCards:['cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_dash','cmd_dash','build_relay_pylon','cmd_bolt','cmd_cleanse','cmd_repair']};
const p=(q,r)=>({q,r});
const basic=(action,actorId,extra)=>({type:'basic',action,actorId,...extra});
const step=(chapter,title,why,instruction,order,success)=>({chapter,title,why,instruction,order,success});
export const tutorialSteps=[
 step(1,'Move into position','Win by defeating the rival general. Teal health bars are yours; coral bars are the rival’s. All five teammates share your 2 energy.','Tap Zip, tap the outlined teal hex in front of it, then Confirm.',basic('step','S:zip',{path:[p(0,1)]}),'Zip moved for 1 energy, without using a card. Its teal readiness dot is now grey. You have 1 energy left.'),
 step(1,'Jab without a card','Move and Jab are separate basics: each unit gets one of each per turn, at 1 energy each. This practice defender has just 1 health left.','Choose Jab with Zip, tap the outlined rival Stalker, review the damage, then Confirm.',basic('jab','S:zip',{targetId:'N:stalker'}),'Zip’s Jab knocked out Stalker. A knocked-out crew member can come back only if its owner pays to redeploy it, once; a second knockout is permanent. Generals never return. Both of Zip’s basic-action dots are now grey.'),
 step(1,'End your first turn','You spent both energy: moving brought Zip into attack range, then Jab cleared a defender. The training rival will pass its turns while you learn.','Press End turn. Your hand will refill to 5 and your next turn starts with 3 energy.',{type:'end'},'Your second turn begins with 3 energy. Energy grows 2 → 3 → 4 → 5 → 6; unused energy never carries over. Move and Jab are ready again.'),
 step(2,'Protect a teammate','Cards use energy too. Formation gives 2 shield beside an ally. Sentinel is beside your general; shield absorbs incoming damage before health.','Tap Formation, choose Sentinel, then Confirm.',{type:'play',definitionId:'cmd_guard',actorId:'S:sentinel',mode:'printed'},'Sentinel gained 2 shield. The first spell shield this turn also earned shared Charge. Personal cards have an owner portrait; shared cards like Formation work for any crew member.'),
 step(2,'Build a powered connection','Robots and finished buildings link when adjacent. A Circuit touching your general, Volt, or a Charge Generator has power. Gold lines show that connection.','Tap Relay Pylon, choose Volt, then tap the outlined hex beside your crew and Confirm.',{type:'play',definitionId:'build_relay_pylon',actorId:'S:volt',mode:'printed',hex:p(-1,2)},'You spent the last 2 energy on a Relay Pylon. It is under construction until your next turn; buildings cannot act immediately.'),
 step(2,'Let construction finish','The Pylon is beside Sentinel and Volt. Once active and powered, it gives a connected crew member 1 shield at the start of your turns.','Press End turn. Watch the Pylon finish and its Circuit turn gold.',{type:'end'},'Your Pylon is active and powered, and it shielded a connected teammate. You now have 4 energy. Buildings support the push; robot guns cannot shoot generals.'),
 step(2,'Bring another fighter forward','Share your energy across teammates. Ram hits hard but moves only 1 hex with its basic Move. Different units have different Move, Jab damage, and range.','Tap Ram, tap the outlined teal hex ahead and to the right, then Confirm.',basic('step','S:ram',{path:[p(1,2)]}),'Ram spent its basic Move. You have 3 energy left. You can still use a movement card on Ram this turn.'),
 step(2,'Use your general to support','Your general stays in the shaded home zone. Its command spends shared energy and faction resources. War Protocol gives an ally shield and Power +1 for its next hit this turn.','Tap War Protocol, then tap Ram and Confirm.',{type:'general',actorId:'S:mechanarch',targetId:'S:ram'},'Ram gained shield and Power +1. War Protocol spent 2 energy and 1 shared Charge; an eligible first shield can also earn Charge. You have 1 energy left.'),
 step(2,'Cards can add another move','Dash is separate from the basic Move Ram already used. It moves up to 3 hexes for 1 energy. A real match asks you to balance movement, protection, and attacks.','Tap Dash, choose Ram, then tap the outlined hex toward the rival and Confirm.',{type:'play',definitionId:'cmd_dash',actorId:'S:ram',mode:'printed',path:[p(1,1),p(1,0),p(1,-1)]},'Ram advanced again despite its spent basic Move. Next, jump to a prepared endgame to learn how crew finish a general.'),
 step(3,'Close in on the general','Prepared endgame: the rival general has already lost 6 of its 12 health. That damage can never heal. Enemy effects must originate within 2 hexes of a general, even with a longer-range card.','Volt is 3 hexes away. Move Volt onto the outlined hex to get within 2, then Confirm.',basic('step','S:volt',{path:[p(1,-2)]}),'Volt is now within 2 hexes of the rival general, with clear sight. Its ranged Jab can reach the general from here.'),
 step(3,'Make permanent progress','Volt’s Jab has range 2 and deals 1 damage. The rival general’s remaining health is shown at the top of the board.','Choose Jab with Volt, tap the rival general, then Confirm.',basic('jab','S:volt',{targetId:'N:matriarch'}),'The rival general fell from 6 to 5 health. General health never heals; protecting your own general is just as important as pushing forward.'),
 step(3,'Set up a stronger attack','Ram’s Jab deals 3 damage but only at range 1. Sentinel is already beside the general, ready to help with a coordinated card attack.','Move Ram one hex onto the outlined space beside the rival general, then Confirm.',basic('step','S:ram',{path:[p(2,-3)]}),'Ram is adjacent to the general. Moving and attacking cost separate energy; Ram still has its basic Jab ready.'),
 step(3,'Use the basic hit first','You have 2 energy left. Ram can Jab for 3, then use a card for another hit. Attack cards are separate from the basic Jab.','Choose Jab with Ram, tap the rival general, then Confirm.',basic('jab','S:ram',{targetId:'N:matriarch'}),'Ram dealt 3 damage. The rival general has 2 health left, and you have 1 energy for a finishing card.'),
 step(3,'Finish together','Crossfire deals 2 damage, or 3 when another ally is adjacent to the target. Sentinel supplies that support. Defeating the general ends the match immediately.','Tap Crossfire, choose Ram, tap the rival general, check the preview, then Confirm.',{type:'play',definitionId:'cmd_strike',actorId:'S:ram',mode:'printed',targetId:'N:matriarch'},'You defeated the rival general using real match rules: move into range, spend shared energy, support teammates, and combine basics with cards.'),
 step(2,'Deploy a teammate','In a real match your crew start in reserve, off the board. Each unit has its own deploy cost, paid from the same energy as moves and cards. Volt is waiting in the Deploy tray above the board.','Tap Volt’s card in the Deploy tray, tap the glowing home hex, then Confirm.',{type:'deploy',unitId:'S:volt',hex:p(-2,3)},'Volt entered at full health for 2 energy and can act right away when you have energy left. Each crew member can be deployed twice: after a first knockout you may pay again once; a second knockout is permanent.')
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
 if(!tutorialAllows(s,index,command))throw new Error('Follow the current tutorial step, or use Show me.');
 let next=E.apply(s,command);E.invariants(next);
 if(command.type==='end'){next=E.apply(next,{type:'end'});E.invariants(next);}
 return next;
}

// Keep the first lesson focused. Infrastructure is a separate, optional lesson.
export const tutorialTracks={core:[0,1,2,3,14,9,10,11,12,13],buildings:[4,5,6,7,8]};
export const tutorialNotes={
 0:['Move Zip','Zip moved for 1 energy. You still have 1 energy to spend.'],
 1:['Make an attack','Nice hit. A unit can Move and Jab in the same turn.'],
 2:['Start a fresh turn','Next turn: 3 energy. End turn also refills your hand to 5.'],
 3:['Play a card','Formation added shield. Shield absorbs damage before health.'],
 4:['Build a Pylon','Your Pylon is being built. It finishes at the start of your next turn.'],
 5:['Power the team','The Pylon is ready. Gold links show its powered connection.'],
 6:['Move a teammate','Ram used its basic Move. A movement card can still move it again.'],
 7:['Your general can help','War Protocol gave Ram shield and Power for its next hit.'],
 8:['Go further with a card','Dash moved Ram again. Cards and basic actions work together.'],
 9:['Get within range','Volt is now close enough to attack the general.'],
 10:['Hit the general','The general lost 1 health. General health never heals.'],
 11:['Bring Ram closer','Ram hits harder, but it needs to be right beside the target.'],
 12:['Use a stronger hit','Ram dealt 3 damage. The rival general has just 2 health left.'],
 13:['Finish together','You defeated the general. That is how you win General Assault.'],
 14:['Deploy a teammate','Volt joined at full health. Deploying uses the same energy as everything else.']
};
export function makeTrack(track='core'){
 let s=makeTutorial();
 // The optional buildings lesson starts from a prepared Robot team with Volt already deployed.
 if(track==='buildings'){for(let i=0;i<4;i++)s=applyTutorial(s,i,tutorialCommand(s,i));Object.assign(s.units['S:volt'],{position:p(-2,3),health:E.CH.volt.maxHealth,deployments:1});E.invariants(s);}
 return s;
}
