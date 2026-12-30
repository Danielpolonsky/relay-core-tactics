import * as E from './engine.js';
import {starterDeck,lessonOpponent} from './tutorial.js';

// Version 3 plays the live rules: First Battle, then an optional Battle Tactics.
// Reinforcements and Proving Ground remain only to resume older checkpoints.
export const LESSONS=[1,3];
export const lessonVersion=n=>LESSONS.includes(n)?3:2;
export const nextLesson=n=>LESSONS.find(id=>id>n)??null;

// Only opening positions and card order are staged. Every later combat change,
// including the opponent's responses, must be accepted by the live rules.
const K='S:zip', V='S:volt', R='S:ram', S='S:sentinel', M='S:mechanarch';
const mycel='N:mycel', scrapper='N:scrapper', wintermere='N:wintermere';
const foe='N:matriarch', rival='N:ram', sleet='N:sleet', snow='N:snowcap';
const guard='cmd_guard', capacitor='sig_volt_capacitor', slip='sig_slipstream';
const pylon='build_relay_pylon', bolt='cmd_bolt', strike='cmd_strike';
const hex=(q,r)=>({q,r});
const end={type:'end'};
const attack=(actorId,targetId)=>({type:'basic',action:'jab',actorId,targetId});
const card=(s,def,team='S')=>s.players[team].hand.find(id=>s.cardInstances[id].definitionId===def);
const play=(s,actorId,def,targetId)=>({type:'play',actorId,targetId,mode:'printed',cardId:card(s,def,'N')});
const lineOfSight=s=>p=>E.dist(p,s.units[snow].position)<=E.CA[bolt].effect.range&&E.los(s,p,s.units[snow].position);
const fixedHand=(s,team,defs)=>{
 const p=s.players[team],pool=[...p.hand,...p.drawPile];
 const ordered=defs.map(def=>{
  const i=pool.findIndex(id=>s.cardInstances[id].definitionId===def);
  if(i<0)throw Error('Missing training card '+def);
  return pool.splice(i,1)[0];
 });
 p.hand=ordered.slice(0,5);
 p.drawPile=[...ordered.slice(5),...pool];
};
const place=(s,id,q,r,health=E.unitMaxHealth(s.units[id]))=>{
 if(!E.free(s,hex(q,r)))throw Error('Occupied teaching position');
 Object.assign(s.units[id],{position:hex(q,r),health,deployments:1});
};

export const trainingNames=['First Battle','Reinforcements','Battle Tactics','Proving Ground'];
export function createTraining(n,seed=1+Math.floor(Math.random()*0x7ffffffe),version=2){
 if(!Number.isInteger(n)||n<1||n>4||version===3&&!LESSONS.includes(n))throw Error('Choose a training battle.');
 if(version===3)return liveBattle(n,seed);
 const step=scriptFor(version).starts[n-1];
 const north=lessonOpponent(n);
 const options={seed,mode:'solo',difficulty:'easy',objective:'assault',deploymentMode:'paid',firstTeam:'S'};
 // The staged replies and all v1 saves use the original cards. Proving
 // Ground starts directly in a normal shuffled Assault with the same crew.
 if(version===2&&n===4&&E.C.familyVersion===1){
  const s=E.createMatch({...options,familyVersion:1,ultimates:true,south:E.completeDeck(starterDeck),north});
  E.invariants(s);
  return {s,step,seed};
 }
 return E.withLegacy(()=>stagedBattle(n,north,options,step));
}
// Real cards, stats and ultimates. Only health, positions, the draw order and
// how far into the match we are have been arranged.
function liveBattle(n,seed){
 const crew=n===1?['scrapper','vesper','carapace','mycel']:['flurry','sleet','rimeguard','snowcap'];
 const preset=E.C.assaultPresets.find(d=>d.id===(n===1?'assault_aliens_easy':'assault_rime_control'));
 const s=E.createMatch({seed,mode:'solo',difficulty:'easy',objective:'assault',deploymentMode:'paid',firstTeam:'S',
  familyVersion:1,ultimates:true,south:E.completeDeck(starterDeck),north:{...preset,characters:crew}});
 E.general(s,'N').health=4;
 if(n===1){
  place(s,K,-1,3);
  place(s,mycel,0,0,1);
  place(s,scrapper,1,-2);
  s.ultimates.S.charge=2;
  fixedHand(s,'S',['family_volt',strike,'family_ram','cmd_dash',guard,'cmd_repair',strike,'cmd_cleanse',bolt]);
 }else{
  // Turn 4 for you, so one turn holds the whole lesson.
  s.globalTurn=7;s.completedPlayerTurns=6;
  s.players.S.turnsStarted=4;s.players.N.turnsStarted=3;
  s.players.S.energy=E.energyAllowance(s,'S');
  place(s,V,-3,1);
  place(s,R,2,-2);
  place(s,sleet,-1,-1);
  fixedHand(s,'S',[bolt,pylon,strike,'cmd_dash',guard,strike,'cmd_repair']);
 }
 s.events=[];
 E.invariants(s);
 return {s,step:scriptFor(3).starts[n-1],seed};
}
function stagedBattle(n,north,options,step){
 const south={...starterDeck,commonCards:starterDeck.commonCards.map((id,i)=>i===1?'fac_reboot':id)};
 const s=E.createMatch({...options,familyVersion:0,ultimates:false,south,north});
 if(n<4)E.general(s,'N').health=3*n;
 if(n===1){
  place(s,K,0,-1);
  place(s,S,2,-2);
  fixedHand(s,'S',[guard,'cmd_dash',bolt,'cmd_repair',strike]);
 }
 if(n===2){
  place(s,rival,0,0,3);
  fixedHand(s,'S',[guard,slip,'cmd_dash',capacitor,strike,bolt,'cmd_repair','cmd_swap']);
  fixedHand(s,'N',[strike,strike,guard,'cmd_dash','cmd_shove']);
 }
 if(n===3){
  E.general(s,'S').position=hex(-2,3);
  place(s,R,-2,1);
  place(s,sleet,-1,1);
  s.units[sleet].shield=1; // A powered Ram hit lands without ending the freeze lesson.
  place(s,snow,-2,-1);
  fixedHand(s,'S',[pylon,'cmd_repair',bolt,'fac_reboot','cmd_dash','cmd_shove',strike,'cmd_swap','cmd_cleanse']);
  fixedHand(s,'N',['fac_rime_frostbite','fac_rime_flashfreeze',strike,'cmd_guard','cmd_dash']);
 }
 E.invariants(s);
 return {s,step,seed:options.seed};
}

// An inspection checkpoint is reached only from an actual card or unit inspection.
// The view can reconstruct that same inspection after a save and resume.
const note=(title,text,focus,more={})=>({title,text,focus,expect:'next',...more});
const hold=(title,text,id)=>note(title,text,id,{expect:'inspect',id});
const detail=(title,text,inspectId,part)=>note(title,text,'inspection',{inspectId,part});
const act=(title,text,focus,expect,fields={})=>note(title,text,focus,{expect,...fields});
const challenge=(title,text,expect,hints,fields={})=>act(title,text,'board',expect,{independent:true,hints,...fields});
const walks=(s,id,test)=>[...new Map(E.paths(s,s.units[id],E.moveRange(s,s.units[id])).map(path=>path.at(-1)).filter(test).map(p=>[E.key(p),p])).values()];
const approach=(s,id)=>walks(s,K,p=>E.dist(p,s.units[id].position)===1);
const inReach=(s,p)=>E.dist(p,s.units[K].position)<=E.CA[capacitor].effect.range&&E.los(s,p,s.units[K].position);
const closeToRam=p=>E.dist(p,hex(-2,1))===1&&E.dist(p,hex(-2,3))===1;
const playCard=(s,def,title,text,fields={})=>act(title,text,card(s,def),'play',{id:card(s,def),...fields});

const first={
 objective:()=>note('First Battle','The red general has 3 health. Reduce it to zero to win.',foe),
 protect:()=>note('Meet your general','This is Mechanarch, your general. Keep him safe. If his health reaches zero, you lose.',M),
 kiro:()=>hold('Meet Kiro','Hold Kiro on the board to inspect his abilities and stats.',K),
 health:()=>detail('Health and Move','Kiro has 4 health. Move 3 means he can walk up to three hexes.',K,'health'),
 range:()=>detail('Attack and Range','Attack 1 deals one damage. Range 1 reaches only adjacent hexes.',K,'stats'),
 passive:()=>detail('Quick Cover','In this practice deck, Kiro gains 1 shield after a basic Move.',K,'passive'),
 energy:()=>note('Shared energy','The box shows the energy your team can spend: 2 of 2 left. Move and Attack cost 1 each.','energy'),
 approach:s=>act('Close the distance','Tap Kiro, then a white hex beside the enemy general. Tap Kiro again to cancel.','move','basic',{action:'step',actorId:K,hexes:approach(s,foe)}),
 covered:()=>note('One energy left','Quick Cover gave Kiro 1 shield. Hits spend shield before taking health.',K),
 strike:()=>act('Strike','Tap Kiro again. Enemies he can attack glow red. Tap the enemy general.','attack','basic',{action:'jab',actorId:K,targetId:foe}),
 spent:()=>act('Two health left','Each unit normally gets one Move and one Attack, in either order. Both are spent. End your turn.','end','end'),
 refill:()=>note('Fresh energy','Unused energy disappears. Each turn refills your supply and raises its maximum by one, up to six.','energy'),
 sentinel:()=>hold('Compare your crew','Hold Sentinel to compare her stats with Kiro’s.',S),
 comparison:()=>detail('A longer reach','Both have 4 health. Sentinel moves 1 instead of 3, but hits for 2 from two hexes away.',S,'basics'),
 finish:()=>challenge('Your call','Defeat the enemy general without moving.','any',[
  'Attack can reach more than one hex. Check each unit’s Range.',
  'Count the hexes from Sentinel to the general. Compare her Attack with its health.',
  'Tap Sentinel, then the enemy general on the red hex.'
 ])
};

const second={
 reserve:()=>hold('Reinforcements','Your crew waits in reserve. Hold Kiro’s portrait to see what you’re bringing into battle.',K),
 crewCost:()=>detail('Read a crew card','Check the name and portrait. Kiro costs 2 energy to deploy.',K,'cost'),
 crewStats:()=>detail('Know the recruit','Health, Move, Attack and Range describe his basics. Quick Cover is his automatic passive.',K,'recruit'),
 crewLives:()=>detail('Two lives','Each crew member can deploy twice per battle. Check Kiro’s remaining lives here.',K,'lives'),
 deploy:s=>act('Deploy Kiro','Tap Kiro’s portrait, then choose a free home hex. New crew can act immediately with enough energy.',K,'deploy',{id:K,hexes:E.deploymentHexes(s,s.units[K])}),
 pass:()=>challenge('Your turn','Both generals are Mechanarch. Yours is teal. Pass play to the red rival with 6 health.','end',[
  'No energy remains to Move or Attack.',
  'Look for a control that passes play to the rival.',
  'Tap End Turn.'
 ]),
 actions:()=>act('Open your hand','Crew shows reserves. Your crew also uses powerful action cards. Tap Actions.','actions','actions'),
 formation:s=>hold('Five cards in hand','Your deck holds 14 actions. You normally hold five. Hold Formation to inspect its effect.',card(s,guard)),
 shared:s=>detail('Shared action','Any eligible crew member can cast Formation for 1 energy. Generals can’t use crew cards.',card(s,guard),'shared'),
 caster:s=>detail('Who benefits?','Formation shields its caster. Other cards target allies, enemies, hexes or groups. Check each card’s range.',card(s,guard),'effect'),
 cast:s=>playCard(s,guard,'Give Kiro cover','Use Formation with Kiro. He’s the caster and receives the shield himself.',{actorId:K}),
 forward:s=>act('Basics still available','Cards normally leave Move and Attack ready. Move Kiro beside the wounded enemy Ram.','move','basic',{action:'step',actorId:K,hexes:approach(s,rival)}),
 engage:()=>act('Press the attack','Tap Kiro, then tap Ram on the red hex. Action cards can have different damage, movement and range.','attack','basic',{action:'jab',actorId:K,targetId:rival}),
 personal:s=>hold('Personal cards','Personal cards belong to one crew member. Hold Capacitor to see who can use it.',card(s,capacitor)),
 owner:s=>detail('Volt only','Only Volt can cast Capacitor. He must be deployed and able to act. Right now he’s in reserve.',card(s,capacitor),'owner'),
 timing:s=>detail('Draws and deployment','You can draw a personal card before its owner arrives. Deploying its owner won’t draw the card for you.',card(s,capacitor),'timing'),
 replenish:()=>act('Refill your hand','Formation went to discard. End Turn draws back to five. Watch how Ram responds.','end','end'),
 back:()=>act('Bring in Volt','Kiro survived. Switch to Crew to deploy Volt. His deployment and card cost energy separately.','crew','crew'),
 volt:s=>act('Stay within range','Deploy Volt within three clear hexes of Kiro so Capacitor can reach him.',V,'deploy',{id:V,hexes:E.deploymentHexes(s,s.units[V]).filter(p=>inReach(s,p))}),
 unlock:()=>act('Owner on the field','Tap Actions. Capacitor is ready now that Volt is deployed.','actions','actions'),
 charge:s=>playCard(s,capacitor,'Caster and target','Use Capacitor to give Kiro 2 shield. Volt casts it for 1 energy. Kiro receives it.',{actorId:V,targetId:K}),
 counter:()=>act('Watch the counterattack','Extra draws can grow your hand. An empty deck reshuffles discards when needed. End your turn.','end','end'),
 knocked:()=>note('Kiro fell','Kiro has one life left. You can pay 2 energy to redeploy him starting this turn.',K),
 lives:()=>note('One more chance','A second knockout removes Kiro for this battle. You can’t use his personal card while he’s off the board.',K),
 trade:()=>act('Free Cycle','Open Actions. Once each turn, trade one card for free, even at zero energy.','actions','actions'),
 cycle:s=>challenge('Choose a trade','Trade the personal card whose owner is currently knocked out.','cycle',[
  'Hold cards to compare their owners with your crew.',
  'Kiro is off the board. Look for his name on an action card.',
  'Drag Slipstream, Kiro’s personal card, onto Cycle.'
 ],{focus:'hand',id:card(s,slip)}),
 exchanged:()=>note('Your battle now','Slipstream went to the bottom. Its replacement arrived immediately. Redeploy or use your other crew to win.','hand')
};


const third={
 scout:()=>challenge('Battle Tactics','Ram is already fighting. Hold any reserve to inspect a potential reinforcement.','inspect',[
  'Your team starts with 2 energy.',
  'Look at the portraits above your cards.',
  'Press and hold Kiro, Sentinel or Volt in reserve.'
 ],{focus:'crew'}),
 recruit:()=>challenge('Choose your crew','Deploy any affordable reinforcement on your home side.','deploy',[
  'Each crew member has a deployment price.',
  'Look for a card marked 2.',
  'Choose any reserve, then tap an open home hex.'
 ],{focus:'hand'}),
 opening:()=>challenge('Over to you','You’ve spent your energy. Finish your opening turn.','end',[
  'New turns replenish energy.',
  'Look for the turn controls.',
  'Tap End Turn.'
 ]),
 enemy:()=>hold('Know your opponent','Sleet hit Ram. Hold Sleet to read the enemy’s stats and passive.',sleet),
 frost:()=>detail('Frost Touch','Sleet’s first damaging basic attack adds Chill. Three Chill freeze a unit.',sleet,'passive'),
 reach:()=>act('Read their reach','Tap the eye to estimate enemy movement and basic attacks.','eye','eye'),
 threats:()=>note('An estimate','Cards, abilities and obstacles can change enemy reach. Tap Next to hide the overlay.','eye'),
 command:()=>act('War Protocol','Each general has a unique command. Spend 2 energy to empower any friendly crew within four hexes.','general','general',{actorId:M}),
 power:s=>{
  const target=E.alive(s,'S').find(u=>u.power);
  return note('Once per turn','War Protocol grants 1 shield and Power. The next primary hit against an enemy this turn deals 1 extra damage.',target?.id||M);
 },
 home:()=>note('Guard the home zone','Generals can Move and Attack but stay in their home rows. They can’t use crew cards.',M),
 restrictions:()=>note('Protect your general','Enemy effects must come from within two hexes. Lost general health won’t heal.',M),
 optional:s=>s.players.S.energy?challenge('Your reply','Attack Sleet if you wish, then finish your turn.','end',[
  'Power expires at turn end.',
  'Ram can reach Sleet with a basic Attack.',
  'Tap Ram, then tap Sleet, or just tap End Turn.'
 ],{focus:'end'}):act('Finish your turn','Tap End Turn.','end','end'),
 ice:()=>hold('Ram is Frozen','Hold Ram to inspect his status. Tap highlighted keywords for definitions.',R),
 cold:()=>detail('Trapped in ice','Frozen blocks most actions. Health damage breaks the ice. Shield damage alone leaves it intact.',R,'status'),
 thaw:()=>act('Break the ice','Spend 1 energy to Thaw Ram. Warm prevents immediate refreezing.','thaw','thaw',{targetId:R}),
 construction:()=>act('Build a connection','Open Actions. Buildings start as cards. The Circuit can have four structures in play.','actions','actions'),
 build:s=>playCard(s,pylon,'Relay Pylon','Spend 2 energy. Have Ram build on the free hex connecting him to Mechanarch.',{actorId:R,hexes:E.cells(s).filter(closeToRam)}),
 activate:s=>act('Under construction','Tap End Turn. If the Pylon survives, it activates at the start of your next turn.',E.structures(s,'S')[0].id,'end'),
 links:s=>note('Power restored','The link to Mechanarch powered the Pylon. At turn start it shields a connected crew member.',E.structures(s,'S')[0].id),
 structures:s=>note('Building orders','Hold to inspect. Select to dismantle or repair with nearby crew. Powered guns fire and gates enable travel.',E.structures(s,'S')[0].id),
 obstacle:()=>note('Blocked shot','This obstacle blocks walking and ordinary attack sight. Units and buildings usually block walking but allow shots through.','obstacle',{hexes:[hex(-2,0)]}),
 angle:()=>challenge('Find a firing angle','Snowcap is within Overload’s range, but out of sight. Move Ram to get a clear shot.','basic',[
  'Range counts hexes directly. Walking follows a path around obstacles.',
  'Look for a hex beside the obstacle with a clear line to Snowcap.',
  'Tap Ram, then a white hex to either side of the obstacle.'
 ],{actorId:R,action:'step'}),
 options:()=>note('Combine orders','Try Overload on Snowcap, Dash after moving or Field Repair on Ram. Shove pushes adjacent enemies.','hand'),
 ready:s=>note('A second attack','Recalibrate removes harmful effects and readies a spent Attack. The next Attack still costs 1 energy.',card(s,'fac_reboot')||'hand'),
 gestures:()=>note('Quick controls','Tap an empty unmarked hex to cancel. During a basic action, tap another ally to switch.','board'),
 utilities:()=>note('Take command','Open the menu to pause or read Battle rules. Use the recap and journal to review earlier turns.','menu'),
 release:()=>note('The field is yours','Undo is available for some local orders. Defeat Wintermere on your own.','board')
};

// Keep checkpoint order stable for replay. In v2 the explanation travels
// with the order, so changing hand views never consumes another checkpoint.
const opening={
 approach:s=>act('Defeat the enemy general','Tap Kiro, then a white hex beside the enemy general.','move','basic',{
  action:'step',actorId:K,hexes:approach(s,foe),
  tip:'The general has 3 health. Hold any unit to inspect it.'
 }),
 strike:s=>act(`${s.players.S.energy} energy left`,'Tap Kiro again, then the enemy general to attack.','attack','basic',{
  action:'jab',actorId:K,targetId:foe,
  tip:'Quick Cover gave Kiro 1 shield. Most hits take shield before health.'
 }),
 spent:s=>act(`Enemy general · ${E.general(s,'N').health} health`,'Kiro used his Move and Attack. Tap End Turn.','end','end',{
  tip:'Each unit normally gets one Move and one Attack in either order.'
 }),
 finish:s=>challenge('Win this turn','Defeat the enemy general without moving anyone.','any',[
  'Check each unit’s Range. Who can reach the general without moving?',
  `Sentinel has Range ${E.jabRange(s.units[S])} and Attack ${E.jabPower(s.units[S])}. Compare that with the general’s health.`,
  'Tap Sentinel, then the enemy general.'
 ],{tip:'Unused energy expires. Your maximum rises by 1 on your turns, up to 6.'})
};

const reinforcements={
 deploy:s=>act('Bring in Kiro','Tap Kiro’s portrait, then an empty home hex.',K,'deploy',{
  id:K,hexes:E.deploymentHexes(s,s.units[K]),
  tip:`Deploy for ${E.deployCost(s,s.units[K])} energy. Crew can act immediately with energy left.`
 }),
 pass:()=>challenge('No energy left','Give your opponent a turn.','end',[
  'You’ve spent all your energy.',
  'Find the button that passes play to your opponent.',
  'Tap End Turn.'
 ],{focus:'end',tip:'Protect your general. If its health reaches 0, you lose.'}),
 cast:s=>playCard(s,guard,'Shield Kiro',`Tap ${E.CA[guard].name}, then Kiro.`,{
  actorId:K,tip:'Gain 1 shield, or 2 beside an ally.'
 }),
 forward:s=>act(`Kiro gained ${s.units[K].shield} shield`,'Move Kiro beside the wounded enemy Ram.','move','basic',{
  action:'step',actorId:K,hexes:approach(s,rival),tip:'Move and Attack are still ready.'
 }),
 engage:()=>act('Attack Ram','Tap Kiro, then the enemy Ram to attack.','attack','basic',{
  action:'jab',actorId:K,targetId:rival,tip:'A basic Attack costs 1 energy.'
 }),
 replenish:()=>act('Refill your hand','Tap End Turn to draw back to five. Watch Ram’s response.','end','end',{
  tip:`${E.CA[guard].name} went to your discard pile.`
 }),
 volt:s=>act('Bring in Volt',`Deploy Volt within ${E.CA[capacitor].effect.range} hexes of Kiro with a clear line of sight.`,V,'deploy',{
  id:V,hexes:E.deploymentHexes(s,s.units[V]).filter(p=>inReach(s,p)),
  tip:`Deploy for ${E.deployCost(s,s.units[V])} energy. ${E.CA[capacitor].name} costs ${E.CA[capacitor].energy} more.`
 }),
 charge:s=>playCard(s,capacitor,'Shield Kiro',`Tap ${E.CA[capacitor].name}, then Kiro.`,{
  actorId:V,targetId:K,tip:`Only Volt can play ${E.CA[capacitor].name}. He’s selected automatically.`
 }),
 counter:s=>act(`Kiro gained ${s.units[K].shield} shield`,'Tap End Turn and watch Ram attack again.','end','end',{
  tip:`Kiro has a second life. After a knockout, redeploy him for ${E.deployCost(s,s.units[K])} energy.`
 }),
 cycle:s=>challenge('Which card can’t you use?','Drag your fallen crew member’s personal card onto Cycle.','cycle',[
  'Hold an action card to check who can use it.',
  'Kiro is off the board. Find his personal card.',
  `Drag ${E.CA[slip].name} onto Cycle.`
 ],{focus:'hand',id:card(s,slip),tip:'The card goes to the bottom of your deck. Draw a replacement immediately.'})
};

const tactics={
 recruit:()=>challenge('Choose a teammate','Deploy a crew member you can afford on an empty home hex.','deploy',[
  'You have 2 energy to spend.',
  'Look for a deployment cost of 2.',
  'Tap a crew portrait, then an empty home hex.'
 ],{focus:'hand',tip:'Ram is already on the board.'}),
 opening:()=>challenge('Finish your turn','You’ve spent your energy. Give your opponent a turn.','end',[
  'Your energy refills next turn.',
  'Find the control that passes play to your opponent.',
  'Tap End Turn.'
 ],{focus:'end',tip:'Your hand refills to five cards at the end of your turn.'}),
 enemy:()=>act('Sleet hit Ram','Inspect Sleet to check the enemy’s passive ability.',sleet,'inspect',{
  id:sleet,tip:'Hold Sleet or tap Inspect. At 3 Chill, crew freeze.'
 }),
 reach:()=>act('Enemy reach','Tap the eye to estimate enemy movement and basic attacks.','eye','eye',{
  tip:'Cards, abilities and obstacles can change it.'
 }),
 command:()=>{
  const ability=E.CH.mechanarch.ability;
  return act(ability.name,`Tap ${ability.name}, then a crew member within ${ability.range} hexes of Mechanarch.`,'general','general',{
   actorId:M,tip:`Spend ${ability.energy} energy to give them 1 shield and Power.`
  });
 },
 optional:s=>s.units[R].basicJabTurn===s.globalTurn
  ?act('Finish your turn','Ram has attacked. Tap End Turn.','end','end')
  :challenge('Your move','Attack Sleet with Ram or end your turn now.','end',[
   'Power expires when your turn ends.',
   'Ram can reach Sleet without moving.',
   'Tap Ram, then Sleet to attack. You can also tap End Turn.'
  ],{focus:'end',tip:'Power adds 1 damage to the next primary hit against an enemy this turn.'}),
 thaw:()=>act('Ram is Frozen','Tap Thaw, then Ram. It costs 1 energy.','thaw','thaw',{
  targetId:R,tip:'Thaw lets Ram act now. Waiting until turn end is free.'
 }),
 build:s=>playCard(s,pylon,`Build a ${E.CA[pylon].name}`,`Tap ${E.CA[pylon].name}, Ram, then the empty hex between Ram and Mechanarch.`,{
  actorId:R,hexes:E.cells(s).filter(closeToRam),tip:'Warm blocks Chill through the end of your next turn.'
 }),
 activate:s=>act('Under construction','Tap End Turn. If the Pylon survives, it activates at the start of your next turn.',E.structures(s,'S')[0].id,'end',{
  tip:'Mechanarch powers the Pylon from the next hex.'
 }),
 angle:()=>challenge('Find a clear shot',`An obstacle blocks ${E.CA[bolt].name}. Move Ram until he can see Snowcap.`,'basic',[
  'Range counts the distance between hexes. Obstacles can still block a shot.',
  'Look beside the obstacle for a clear line to Snowcap.',
  'Tap Ram, then a white hex on either side of the obstacle.'
 ],{actorId:R,action:'step',tip:'The powered Pylon shields the connected crew member with the least shield.'})
};

// Version 3. One order and at most one reason per prompt. `lights` keeps
// everyone the sentence names in colour before a unit is selected.
const beside=(s,id,target)=>walks(s,id,p=>E.dist(p,s.units[target].position)===1&&E.dist(p,s.units[id].position)>1);
const shotAt=(s,id,target)=>walks(s,id,p=>E.dist(p,s.units[target].position)<=E.CA[bolt].effect.range&&E.los(s,p,s.units[target].position));
const cardName=def=>E.CA[def].name;
// A live step is a short run of taps. `cues` holds one line for each tap, and no
// line is ever used twice, so the panel always says something new. Short screens
// hide the title, so every line must make sense without it and name who it means:
//  pick  the first tap     actor who plays the card
//  aim   where it goes     done  confirm the choice
const guide=(title,cues,focus,expect,fields={})=>act(title,cues.pick,focus,expect,{cues,...fields});
const guideCard=(s,def,title,cues,fields={})=>guide(title,cues,card(s,def),'play',{id:card(s,def),...fields});
const battle={
 goal:()=>note('Defeat the red general','The red general is your enemy. Get its health to 0 to win. The teal general is yours. Keep it alive.',foe,{lights:[foe,M]}),
 move:s=>guide('Move Kiro',{
  pick:`Tap Kiro, one of your crew. He can walk up to ${E.moveRange(s,s.units[K])} hexes. A Move costs 1 of your ${s.players.S.energy} energy.`,
  aim:'Tap a lit hex to move Kiro there. They’re all next to Mycel, the enemy you’ll attack.'
 },'move','basic',{action:'step',actorId:K,hexes:beside(s,K,mycel)}),
 hit:()=>guide('Attack Mycel',{
  pick:'Tap Kiro again. Moving 2 or more hexes gave him 1 shield. Shield absorbs damage before health does.',
  aim:'Now tap Mycel to attack. An Attack also costs 1 energy.'
 },'attack','basic',{action:'jab',actorId:K,targetId:mycel}),
 rest:()=>guide('First knockout',{
  pick:'You knocked out Mycel. Crew can come back once, but a second knockout is permanent. You’re out of energy, so tap End Turn.'
 },'end','end'),
 recruit:s=>guide('Bring in Volt',{
  pick:`Tap Volt’s portrait to bring him in for ${E.deployCost(s,s.units[V])} energy. Your energy refills every turn and grows by 1, up to 6.`,
  aim:'Tap a lit hex near your general to place Volt. Any energy you don’t spend this turn is lost.'
 },V,'deploy',{id:V,hexes:E.deploymentHexes(s,s.units[V]).filter(p=>E.dist(p,s.units[K].position)<=E.CA.family_volt.effect.range&&E.los(s,p,s.units[K].position))}),
 lend:s=>guideCard(s,'family_volt','Shield Kiro',{
  pick:`Tap ${cardName('family_volt')}, a card that shields an ally. It’s Volt’s personal card, so only he can play it.`,
  aim:'Now tap Kiro to give him the shield.'
 },{actorId:V,hexes:[{...s.units[K].position}],show:K}),
 refill:()=>guide('Finish your turn',{
  pick:'Tap End Turn to refill your hand to 5 cards. Each turn, every unit can Move once and Attack once.'
 },'end','end'),
 protocol:()=>guide('Power up Kiro',{
  pick:'Tap War Protocol, your general’s command. For 2 energy, a crew member gets 1 shield and 1 extra damage on their next hit.',
  aim:'Tap Kiro to give him both bonuses.'
 },'general','general',{actorId:M,targetId:K}),
 crossfire:s=>guideCard(s,strike,'Hit Scrapper',{
  pick:`Tap ${cardName(strike)}, an attack card. It’s a shared card, so any of your crew can play it.`,
  actor:`Tap Kiro to have him play ${cardName(strike)}. Playing a card doesn’t use up his Move or Attack.`,
  aim:'Tap Scrapper, the enemy next to Kiro, to hit it.'
 },{actorId:K,targetId:scrapper}),
 trade:s=>guide('Swap a card for free',{
  pick:`Ram isn’t on the board, so you can’t play ${cardName('family_ram')}. Drag it onto Cycle for a new card. It’s free once per turn.`,
  aim:`Now tap ${cardName('family_ram')} to swap it for a new card.`,
  done:`Slide ${cardName('family_ram')} right, onto the Cycle banner.`
 },'hand','cycle',{id:card(s,'family_ram')}),
 ultimate:()=>guide('Your ultimate is ready',{
  pick:'Tap the glowing meter to use your ultimate, a powerful move you get once per battle. Damaging enemies charged it.',
  aim:'Overdrive gives one crew member extra free Moves and Attacks. Tap Kiro, who’s closest to the red general.',
  done:'Tap Announce to confirm Overdrive on Kiro.'
 },'ultimate','ultimateSignal',{targetId:K}),
 warn:()=>guide('Overdrive is announced',{
  pick:'Overdrive starts on your next turn, so your enemy gets one turn to react first. Tap End Turn.'
 },'end','end'),
 win:s=>challenge('Your turn to win',`Every choice is yours now. Defeat the red general this turn. Only ${s.units[foe].health} health to go.`,'any',[
  'Overdrive lets Kiro Move twice and Attack twice for free.',
  'Move Kiro next to the red general, then Attack it twice.',
  `Finally, play ${cardName(strike)} on the red general with Kiro.`
 ],{focus:foe,freeplay:true})
};
const field={
 meet:()=>act('Know your enemy','Hold Sleet, an enemy, or tap Inspect to see its stats. Any unit or card works. The eye shows how far enemies reach.',sleet,'inspect',{id:sleet}),
 sight:s=>guide('Find a clear shot',{
  pick:'Tap Volt. The reeds block his view of Sleet. Ranged attacks and most cards need a clear line to their target.',
  aim:'Tap a lit hex to move Volt there. He’ll have a clear line to Sleet.'
 },'move','basic',{action:'step',actorId:V,hexes:shotAt(s,V,sleet),lights:[V,sleet,hex(-2,0)]}),
 shoot:s=>guideCard(s,bolt,'Take the shot',{
  pick:`Tap ${cardName(bolt)}, an attack card that reaches ${E.CA[bolt].effect.range} hexes. Generals are the exception. They can only be hit from within 2.`,
  actor:`Tap Volt to have him play ${cardName(bolt)}.`,
  aim:'Tap Sleet to hit it.'
 },{actorId:V,targetId:sleet}),
 construct:s=>guideCard(s,pylon,`Build a ${cardName(pylon)}`,{
  pick:`Tap ${cardName(pylon)}, a building card. Each turn, the Pylon gives 1 shield to a crew member connected to it.`,
  actor:'Tap Volt to have him build the Pylon. He powers buildings next to him.',
  aim:'Tap a lit hex next to Volt to place the Pylon.'
 },{actorId:V,hexes:E.cells(s).filter(p=>E.free(s,p)&&E.dist(p,s.units[V].position)===1)}),
 ready:()=>guide('Buildings take a turn',{
  pick:'Tap End Turn to give the Pylon time to start. It works from your next turn, unless enemies destroy it first.'
 },'end','end'),
 melt:()=>guide('Free Ram',{
  pick:'Enemies gave Ram 3 Chill, so he’s Frozen and can’t Move or Attack. Tap Thaw, which costs 1 energy.',
  aim:'Now tap Ram to free him.'
 },'thaw','thaw',{targetId:R}),
 victory:s=>challenge('One last push',`Wintermere, the red general, is down to ${s.units[wintermere].health} health. Finish the battle this turn.`,'any',[
  'Ram hits hard, but he can only attack enemies right next to him.',
  `Move Ram next to Wintermere, then Attack for ${E.jabPower(s.units[R])} damage.`,
  `Then play ${cardName(strike)} on Wintermere for the last 2 damage.`
 ],{focus:wintermere,freeplay:true})
};

function script(...lessons){
 const starts=lessons.map(lesson=>Object.keys(lesson)[0]??null);
 const specs=Object.assign({},...lessons);
 const next=new Map(lessons.flatMap(lesson=>Object.keys(lesson).map((key,i,keys)=>[key,keys[i+1]??null])));
 return {starts,specs,next};
}
const legacy=script(first,second,third,{prove:()=>note('Proving Ground','Defeat Wintermere and protect Mechanarch. Both generals start with 12 health.','board')});
const short=script(opening,reinforcements,tactics,{});
const live=script(battle,{},field,{});
function scriptFor(version){
 if(version===1)return legacy;
 if(version===2)return short;
 if(version===3)return live;
 throw Error('Unknown training version.');
}
export function current(s,step,version=2){
 if(step==null)return null;
 if(version<3&&E.C.familyVersion===1)return E.withLegacy(()=>current(s,step,version));
 const {specs,next}=scriptFor(version);
 if(!next.has(step))throw Error('Unknown training checkpoint.');
 return {hints:[],...specs[step](s)};
}

const uiEvents=new Set(['inspect','actions','crew','eye','next']);
const optionalAttack=(event,version)=>event.type==='basic'&&event.action==='jab'&&event.targetId===sleet&&(version===1||event.actorId===R);
function matches(spec,event){
 if(spec.expect!==event.type&&spec.expect!=='any')return false;
 if(spec.id&&spec.id!==(event.id??event.cardId??event.unitId))return false;
 if(spec.actorId&&spec.actorId!==event.actorId)return false;
 if(spec.targetId&&spec.targetId!==event.targetId)return false;
 if(spec.action&&spec.action!==event.action)return false;
 const p=event.hex||event.path?.at(-1);
 return !spec.hexes||!p||spec.hexes.some(cell=>E.eq(p,cell));
}
// For rendering: leave independent puzzles fully visible. The submitted command
// is still checked against the objective before any changes can be committed.
export function allowed(s,step,command,version=2){
 const spec=current(s,step,version);
 // "Without moving": never offer an order that would be refused for moving.
 if(step==='finish'&&(command.path||command.type==='concede'))return false;
 if(version===2&&step==='optional')return matches(spec,command)||(!!spec.independent&&optionalAttack(command,version));
 return !spec||spec.independent||matches(spec,command);
}

function enemyTurn(s,step){
 const events=[...s.events];
 function order(command){
  s=E.apply(s,command);
  events.push(...s.events);
 }
 if(step==='spent')order({type:'deploy',unitId:'N:grafter',hex:hex(-1,-3)});
 if(step==='replenish'||step==='counter'){
  order(attack(rival,K));
  if(s.units[K].position)order(play(s,rival,strike,K));
 }
 if(step==='opening'||step==='activate')order(attack(sleet,R));
 if(step==='optional'){
  order(play(s,sleet,'fac_rime_frostbite',R));
  order(play(s,sleet,'fac_rime_flashfreeze',R));
 }
 if(step==='activate')order(play(s,sleet,strike,R));
 order(end);
 s.events=events;
 return s;
}
// The rival plays real orders too. Kiro survives every scripted reply.
function liveReply(s,step){
 const events=[...s.events];
 const order=command=>{s=E.apply(s,command);events.push(...s.events)};
 const close=(id,target)=>{
  if(E.dist(s.units[id].position,s.units[target].position)<=E.jabRange(s.units[id])&&E.los(s,s.units[id].position,s.units[target].position))return;
  const reach=E.jabRange(s.units[id]);
  const path=E.paths(s,s.units[id],E.moveRange(s,s.units[id])).filter(p=>E.dist(p.at(-1),s.units[target].position)<=reach&&E.los(s,p.at(-1),s.units[target].position)).sort((a,b)=>a.length-b.length)[0];
  if(path)order({type:'basic',action:'step',actorId:id,path});
 };
 const strikeAt=(id,target)=>{close(id,target);order(attack(id,target))};
 if(step==='refill'){
  // Far from Kiro, so Mycel's return never boosts Scrapper's attack.
  const homes=E.deploymentHexes(s,s.units[mycel]).sort((a,b)=>E.dist(b,s.units[K].position)-E.dist(a,s.units[K].position)||a.q-b.q||a.r-b.r);
  order({type:'deploy',unitId:mycel,hex:homes[0]});
 }
 if(['rest','refill','warn'].includes(step))strikeAt(scrapper,K);
 if(step==='ready'){
  strikeAt(sleet,R);
  order({type:'general',actorId:wintermere,targetId:R});
 }
 order(end);
 s.events=events;
 return s;
}
function validateFinish(s,next){
 for(const u of E.alive(s,'S')){
  if(!E.eq(u.position,next.units[u.id].position))throw Error('Leave your units where they are. Try an attack instead.');
 }
 if(next.winner==='S')return;
 // A nonlethal first hit or another legal setup is fine if it still leaves
 // the ranged finish available this turn. Never consume the last way to win.
 if(next.activeTeam!=='S'||next.players.S.energy<1||next.units[S].basicJabTurn===s.globalTurn||
    E.apply(next,attack(S,foe)).winner!=='S')throw Error('Keep enough energy to defeat the general this turn. Try another action.');
}
export function advance(s,step,event,version=2){
 if(version<3&&E.C.familyVersion===1)return E.withLegacy(()=>advance(s,step,event,version));
 const spec=current(s,step,version);
 if(!spec)throw Error('Independent battle. Use normal combat orders.');
 const ui=uiEvents.has(event.type);
 if(ui&&spec.expect!==event.type){
  if(event.type==='next')throw Error(spec.text);
  return {s,step};
 }
 if(step==='scout'&&event.type==='inspect'){
  if(!E.canDeploy(s,s.units[event.id]))throw Error('Hold one of your reserve crew cards.');
 }else if(step==='optional'&&optionalAttack(event,version)){
  const result=E.apply(s,event);
  E.invariants(result);
  return {s:result,step};
 }else if(!matches(spec,event)){
  if(step==='cycle'&&event.type==='cycle')throw Error('That isn’t Kiro’s personal card. Hold a card to check its owner.');
  if(ui&&event.type==='inspect')return {s,step};
  throw Error(spec.text);
 }
 if(step==='finish'&&event.type==='concede')throw Error(spec.text);
 let next=ui?s:E.apply(s,event);
 if(version===3){
  // A missed win is never a dead end. The battle simply carries on.
  if(spec.freeplay){
   E.invariants(next);
   return {s:next,step:next.winner||event.type==='end'?null:step};
  }
  if(event.type==='end')next=liveReply(next,step);
  E.invariants(next);
  return {s:next,step:live.next.get(step)};
 }
 if(step==='finish'){
  if(event.type==='end')throw Error('You can win this turn. Defeat the enemy general before tapping End Turn.')
  validateFinish(s,next);
  if(next.winner!=='S')return {s:next,step};
 }
 if(step==='angle'&&!lineOfSight(next)(next.units[R].position))throw Error('Ram still can’t see Snowcap. Try a hex beside the obstacle.');
 if(event.type==='end')next=enemyTurn(next,step);
 E.invariants(next);
 return {s:next,step:scriptFor(version).next.get(step)};
}
