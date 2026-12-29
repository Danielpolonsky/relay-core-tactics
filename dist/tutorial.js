import * as E from './engine.js';

// Only lesson checkpoints depend on the script. Match and account saves are separate.
export const TUTORIAL_VERSION=5;
export const starterDeck={id:'tutorial_circuit',name:'Circuit · First Steps',faction:'robots',objective:'assault',characters:['zip','volt','ram','sentinel'],commonCards:['cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_dash','cmd_dash','build_relay_pylon','cmd_bolt','cmd_cleanse','cmd_repair','cmd_shove','cmd_swap']};
// A checkpoint stores the seed and orders, including card instance IDs.
// Keep the original opponent decks in order even when Campaign presets change.
const opponents=[
 {characters:['grafter','stalker','carapace','oracle'],
  commonCards:['build_spore_organ','build_mycel_root','fac_seed','fac_seed','fac_rupture','fac_rupture','cmd_dash','cmd_dash','cmd_cleanse','fac_exchange','cmd_guard','cmd_guard']},
 {characters:['patch','zip','ram','sentinel'],
  commonCards:['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_shove','cmd_repair','cmd_repair','cmd_swap','cmd_swap']},
 {characters:['flurry','sleet','rimeguard','snowcap'],
  commonCards:['fac_rime_frostbite','fac_rime_flashfreeze','fac_rime_whiteout','fac_rime_shelter','cmd_dash','cmd_cleanse','cmd_dash','cmd_guard','cmd_guard','cmd_strike']},
 {characters:['flurry','rimeguard','snowcap','icicle'],
  commonCards:['cmd_dash','cmd_dash','cmd_guard','cmd_guard','cmd_strike','cmd_strike','cmd_shove','cmd_shove','cmd_repair','cmd_repair']}
];
export const lessonOpponent=n=>structuredClone(opponents[n-1]);
const p=(q,r)=>({q,r});
const basic=(action,actorId,extra)=>({type:'basic',action,actorId,...extra});

const play=(definitionId,actorId,extra)=>({type:'play',definitionId,actorId,mode:'printed',...extra});
const step=(title,order,result)=>({title,order,result});
export const tutorialSteps={
 deploy:step('Meet your crew',{type:'deploy',unitId:'S:zip',hex:p(-1,3)},
  'Each lit lantern is 1 energy. New crew can act right away if you have any left.'),
 pass:step('End your turn',{type:'end'}),
 shield:step('Play an action card',play('cmd_guard','S:zip'),
  'Standing beside an ally doubled your shield to 2. Hits take shield before health.'),
 move:step('Get close',basic('step','S:zip',{path:[p(0,2),p(0,1)]})),
 jab:step('Attack without a card',basic('jab','S:zip',{targetId:'N:stalker'}),
  'Stalker can return for another deployment fee next turn. A second knockout is permanent.'),
 cycle:step('Trade a card for free',{type:'cycle',definitionId:'sig_volt_capacitor'},
  'Capacitor went to the bottom of your deck. You drew a new card without spending energy.'),
 protocol:step('Use your general',{type:'general',actorId:'S:mechanarch',targetId:'S:volt'}),
 aim:step('Check your range',basic('step','S:volt',{path:[p(1,-2)]})),
 fire:step('Take the shot',basic('jab','S:volt',{targetId:'N:matriarch'})),
 finish:step('Win this turn',play('cmd_strike','S:ram',{targetId:'N:matriarch'}),
  'Crossfire dealt 2 damage. Sentinel stood beside the general, adding the last point you needed.'),
 build:step('Build a Relay Pylon',play('build_relay_pylon','S:volt',{hex:p(-1,2)}),
  'The Pylon needs one turn to finish. Buildings take up space and enemies can destroy them.'),
 power:step('Connect the Circuit',{type:'end'},
  'Gold links carry power. The Pylon shields one connected ally each turn. Hold a building to see its abilities.'),
 advance:step('Move Ram',basic('step','S:ram',{path:[p(1,2)]})),
 dash:step('Move twice',play('cmd_dash','S:ram',{path:[p(1,1),p(1,0),p(1,-1)]}),
  'Ram moved twice. Cards let you do more even after you’ve used Move or Attack.')
};
export const tutorialTracks={
 core:['deploy','pass','shield','move','jab','cycle','protocol','aim','fire','finish'],
 buildings:['build','power','advance','dash']
};
function orderedHand(s,definitions){
 const player=s.players.S,pool=[...player.hand,...player.drawPile,...player.discardPile],chosen=[];
 for(const def of definitions){const id=pool.find(id=>s.cardInstances[id].definitionId===def&&!chosen.includes(id));if(!id)throw new Error('Missing training card: '+def);chosen.push(id);}
 player.hand=chosen;player.drawPile=pool.filter(id=>!chosen.includes(id));player.discardPile=[];
}

export function makeTrack(track='core'){
 if(E.C.familyVersion===1)return E.withLegacy(()=>makeTrack(track));
 const north=lessonOpponent(1);
 const s=E.createMatch({familyVersion:0,objective:'assault',mode:'lesson',deploymentMode:'paid',south:starterDeck,north,seed:20261028});
 const place=(id,q,r,health=E.CH[s.units[id].characterId].maxHealth)=>
  Object.assign(s.units[id],{position:p(q,r),health,deployments:1});
 if(track==='core'){
  place('N:stalker',0,0,1);
 }else if(track==='finish'){
  s.globalTurn=7;s.completedPlayerTurns=6;s.players.S.turnsStarted=4;s.players.N.turnsStarted=3;
  s.players.S.energy=E.energyAllowance(s,'S');
  E.general(s,'S').position=p(0,3);
  E.general(s,'N').health=5;
  place('S:volt',1,-1);place('S:ram',2,-3);place('S:sentinel',1,-3);
  place('N:carapace',3,-3);place('N:oracle',0,-4);
 }else if(track==='buildings'){
  place('S:volt',-2,3);place('S:ram',0,3);
 }else throw new Error('Unknown lesson');
 orderedHand(s,['cmd_guard','build_relay_pylon','cmd_strike','cmd_dash','sig_volt_capacitor']);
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
 if(!tutorialAllows(s,index,command))throw new Error('Follow this step or tap Hint.');
 let next=E.apply(s,command);E.invariants(next);
 if(command.type==='end'){next=E.apply(next,{type:'end'});E.invariants(next);}
 return next;
}
