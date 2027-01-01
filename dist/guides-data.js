// Guide text lives beside its target, keeping UI selectors out of match rules.
export const titles = {
 home:'The harbor', campaign:'Campaign', decks:'Decks', cards:'Levels & upgrades',
 evolution:'Evolutions', research:'Research', builder:'Deck builder', chests:'Chests',
 arenas:'Arenas', ranked:'Ranked', friends:'Friend matches', custom:'Custom matches',
 results:'Match results', account:'Your account', robots:'The Circuit', aliens:'The Bloom',
 squirrels:'The Bramblefolk', frost:'The Rimebound', heist1:'Capture and Escape', heist2:'Intercept and Win'
};
export const screens={
 home:[
 ['#battle','Training uses practice decks. In regular Assault, damage enemy health to charge one ultimate. Your opponent gets a full turn to respond.'],
 ['#home-more','Open More for Campaign. Challenge rivals there to unlock more crews.'],
 ['[data-home-tab="decks"]','Build a deck in Decks. Meet each general and their crew in Factions.'],
 ['.art-settings summary','Open Settings for Help & Tutorials. Replay any lesson there.']
 ],
 campaign:[
 ['[data-pick],.council-preview','Try a faction first. Keep 6 crew, their personal actions and 2 faction orders. The starter deck fields 4 crew.'],
 ['[data-trail-faction]','Beat both rivals to earn that faction’s 6 crew and orders. Find more cards in chests.'],
 ['[data-rival]','Only your first qualifying win against each Campaign rival earns Research. Resume unfinished battles before starting another.'],
 ['[data-go="mastery"]','Mastery is an optional third challenge for factions you own.']
 ],
 decks:[
 ['.dc-deck-strip','Your active deck goes into battle. Open My decks and select a deck to switch.'],
 ['.dc-tabs','In Assault, each of your four crew adds a personal card automatically. Choose ten shared orders to complete the deck.'],
 ['.dc-card[data-collection-state="locked"],.dc-card[data-collection-state="faction-locked"]','Find enough copies in chests to unlock this card. A crew member brings its personal actions along.'],
 ['.dc-card[data-collection-state="owned"],.dc-card[data-collection-state="practice"],.dl-order','The seal shows rarity. Collected cards show levels and upgrade markers. Practice uses fixed stats.','card']
 ],
 cards:[
 ['.cp-costs,.cp-unlock,.cp-general-xp,.sp-upgrade-footer,.painted-popup','Copies unlock a card. After that, each level costs copies and Gold together, up to level 15.'],
 ['.cp-growrow,.sp-upgrade','Compare current and upcoming values. Some levels leave combat stats unchanged.'],
 ['.cp-levelrow,.sp-action-footer','Surplus beyond level 15 becomes wildcards. Spend matching wildcards to cover missing copies.'],
 ['.cp-levelrow,.sp-action-footer','Wildcard units per copy · Common 2, uncommon 3, rare 4, epic 6, legendary 12.'],
 ['.cp-tabs,[data-sp-tab]','Personal spells, shared spells and construction cards level separately. Generals earn their own XP.']
 ],
 evolution:[
 ['.cp-evo-prompt,[data-sp-milestone]','Milestones vary by card. Check linked requirements, then choose one option per milestone.'],
 ['.cp-evolution,[data-sp-choice]','Compare Kiro’s level 3 choices. His first basic Move each turn earns 1 shield if he moves at least two hexes.','evolution'],
 ['.cp-evoactions,[data-sp-evolve]','Choose equips the evolution. Switch where available. Arena level caps can disable higher milestones.'],
 ['.cp-tabs,[data-sp-tab]','Some upgrades are passive. Others add optional orders, reactions or delayed effects. Inspect their timing.']
 ],
 research:[
 ['[data-cp-tab="research"],[data-research-pin]','Pin one crew or action card you own. Generals earn their own XP instead.'],
 ['#crew-panel-research,[data-research-pin]','Qualifying wins give 2 points, losses give 1. Every 3 points automatically pays copies of your pinned card.'],
 ['#crew-panel-research,[data-reward]','Switch pins without losing points. In Campaign, only the first qualifying win against each rival earns points.']
 ],
 builder:[
 ['.wb-factions','Assault needs four different crew from one faction, including up to two neutral replacements. Heist needs three from the same faction.'],
 ['.wb-crew-grid','With a full team, tap a new recruit, then the highlighted slot to replace. Try a sample swap here.','crew'],
 ['.wb-collapse','Personal cards fill slots automatically. In Assault that means four signatures and ten shared orders.'],
 ['.wb-tabs','Mix neutral and faction cards, including buildings. Bring at most two copies of each shared card.'],
 ['#save-crew','Save when the deck is complete. Select it under My Decks.']
 ],
 chests:[
 ['.relay-chest-ui,.fp-rewards','A battle chest holds 3 random rolls. Each roll finds copies of one card from any faction you own, or a neutral card.'],
 ['.relay-chest-ui,.fp-rewards','Copies fill a new card’s bar. Common cards unlock at 12, uncommon 8, rare 5, epic 4, legendary 3. Extra copies carry over.'],
 ['.relay-chest-ui,.fp-rewards','Open Rewards for your daily gift, challenges, and weekly, season and faction goals. Achievements pay Gold for lifetime goals.'],
 ['.relay-chest-ui,.fp-rewards','Battles earn Gold too: 40 for a qualifying win, 20 for a loss. Spend it with copies to upgrade cards.'],
 ['.relay-chest-ui,.fp-rewards','Arena progress unlocks higher rarities. Matching wildcards replace missing copies, never Gold.'],
 ['.relay-chest-ui,.fp-rewards','Daily limits include 20 battle chests and 40 rewarded matches. Repeat opponents or stages have separate limits.']
 ],
 arenas:[
 ['#arena-practice','Guests unlock Arenas with one solo win. Signed in, reach level 2 with any general. Beat three arena rivals for a badge.'],
 ['#arena-ladder','Win trophies to climb the ranked arenas.']
 ],
 ranked:[
 ['.rk-human','Search for a human first. After 25 seconds a ranked AI rival may step in.'],
 ['.rk-arena','A qualifying win earns 30 trophies against a player or 18 against AI. Losses cost up to 12 or 8.'],
 ['.rk-arena','Arena floors protect trophies. New arenas start at 500, 1,200, 2,400 and 4,200.'],
 ['.rk-arena','Level caps rise from 4 to 6, 10, then 15. The lower arena sets the match cap.'],
 ['.rk-arena','Claim milestone rewards. Epic drops unlock in the second arena, legendary in the third.'],
 ['.rk-info','Second seat gets 1 extra opening energy and 1 general shield.'],
 ['.rk-info','Conceding or 20 minutes of inactivity can cost a loss. Play actively to qualify for rewards.']
 ],
 friends:[
 ['#online-objective','Choose a mode. Create a room and share its link or code, or join with a code.'],
 ['#friend-format','Choose equalized or owned levels. Both players must sign in for owned levels.'],
 ['#online-create','Pick decks and ready up. Hands stay private. Rejoin from this browser. Friend matches give no rewards.']
 ],
 custom:[
 ['[data-seg="objective-select"]','Only General Assault supports Collection progress. Core Heist is practice with three crew from one faction and no rewards.'],
 ['[data-seg="mode-select"]','Play a bot or pass the device between turns. Choose your board and starting side in match options.'],
 ['[data-seg="collection-mode"]','Practice uses fixed stats. Daily puzzle and Custom rival are practice tools with no rewards.']
 ],
 results:[
 ['#collection-result:not(:empty),.rs-record','Eligible matches earn general XP and Gold. Wins can earn chests. Campaign Research counts only on your first qualifying win against each rival.'],
 ['#rematch,#online-home','Rematch when available. Review the match journal or watch a supported replay without earning duplicate rewards.']
 ],
 account:[
 ['#account-form,.account-progression,.account-fine','Guest practice stays in this browser. Sign in to sync decks and keep collection progress.'],
 ['[data-account-mode="recover"],.account-progression','Keep your recovery key private. Use it to reset a username account’s password.']
 ]
};
// Shared by the roster and the replayable Field Guide. Names come from the
// client catalog so display aliases stay consistent with the crew shelves.
export const slots='General Assault · Pick four different crew from your general’s faction. Up to two neutrals can replace faction crew. Each crew brings one signature. Add ten shared orders.';
export const plays={
 mirrors:'Print a copy with Spark. Crossbar can spend it to give a neighboring ally 2 shield instead of 1.',
 engineers:'Use Solder to link Volt to a Circuit ally two hexes away. Volt can now give that ally 2 shield instead of 1.',
 magnets:'Pull an enemy into line with Hook. Leave one empty hex between Ram and the enemy so Ram can charge and hit for 2.',
 sporecasters:'Oracle gives an enemy a Spore and draws an order. Tick can spend that Spore to gain 1 shield while hitting the target.',
 puppeteers:'Use Nightcap to draw two enemies together. Once they’re neighbors, Cordyx can force one to strike the other.',
 hosts:'Shelter a wounded neighbor with Gulper. Wait for release to heal 2, or have Lichen release the passenger early with 1 shield.',
 trappers:'Set a snare with Teasel. Line up Cleaver across the snare and pull an enemy onto it to stop the pull there.',
 burrowers:'Open a tunnel with Burrow. Put an exit within two hexes of a rival so Scout can shoot from there without traveling.',
 quartermasters:'Oak stores an Acorn while gaining shield. Spend it with Hazel to heal a crew ally for 3 instead of 2.',
 winterborn:'Give an enemy 2 Chill with Sleet. Land Flurry beside it for the third Chill to freeze it before the cold fades.',
 ridgewrights:'Raise a ridge with Cairn just behind an enemy. Push it into the ridge with Permafrost to deal 1 damage.',
 forecasters:'Mark a hex with Sextant. Toll can shift the forecast one hex. An enemy on the final mark takes 2 damage at the start of your next turn.',
 strikers:'Wound an enemy crew member with Flint. Maw can then hit that wounded target for 2 damage.',
 guardians:'Have Tusk spend 1 health to heal another ally. Keep Willow beside Tusk to heal that loss afterward.',
 runners:'Give Skiff an extra hex of movement with Dart. Move Skiff beside a stranded ally, then use Skiff’s order to pull them out.'
};
export function notes(content,faction){
 return content.familyVersion===1?content.families.filter(f=>f.faction===faction).map(f=>({...f,tip:plays[f.id]})):[];
}

export const factions={
 robots:[
 'Patch gained shield and Power. His next primary hit against an enemy this turn deals 1 extra damage.',
 'Coil shares shield with an adjacent ally. Spark counterattacks nearby attackers. Mark targets for combos like Pulse.',
 'Link adjacent robots and structures to Mechanarch, Volt or a Generator. A powered Pylon grants shield at turn start.',
 'Turrets and Cannons need power to fire. Power both Gates for travel. Repair damaged links before the line breaks.'
 ],
 aliens:[
 'Royal Infection added 2 Spores. Each host holds up to 3. Spread them or consume them for stronger effects.',
 'Colony Drain hits infected targets harder. Lifesteal heals from health damage. Cleanse removes infection.',
 'Spore Nova detonates Spores. Root holds crew in place. Brood Pool infects enemies stepping into its trap.',
 'Living structures work automatically. Spore Organ infects nearby enemies. Mycel Root heals a wounded ally.'
 ],
 squirrels:[
 'Breakthrough Order restored Pip’s spent Move and added shield. Moving again still costs energy.',
 'Position an ally beside Scout’s target for extra damage. Move Dart two hexes to pierce 1 shield this turn.',
 'Reposition through paired Tunnels. Start beside a Trail Cache for a longer Move, up to three hexes.',
 'Decoy Drey ambushes approaching enemies. Bramble Trap damages the next enemy to enter its hex.'
 ],
 frost:[
 'Winter’s Grasp added 2 Chill, bringing Kiro to 3. He froze and lost most actions.',
 'Thaw costs 1 energy. It removes cold and gives Warm, blocking fresh Chill. Generals and buildings resist Chill.',
 'Health damage breaks Frozen. Shield-only damage leaves it intact. Shatter removes cold for a stronger hit.',
 'Hold crew to inspect passives. Flurry adds Chill on a damaging Attack. Icicle hits cold enemies harder.'
 ]
};
export const heist={
 heist1:[
 'Three crew. No general. On this smaller board the core starts in the center. Bank two to win.',
 'Step onto the core to pick it up. That ends its travel for this turn.',
 'Try it now. Use Dash with Kiro to reach the core. The puzzle menu offers hints and restarts.'
 ],
 relay:[
 'Tap Pass core first. Pick an adjacent ally. Moves and passes share two single-hex steps each turn.',
 'Enemy primary hits deal 1 extra damage to carriers. Pass to Coil, then play Formation on Coil.',
 'End on your own uncontested pad. Extraction arms at turn end. Survive the response to bank next turn.'
 ],
 heist2:[
 'An adjacent enemy contests extraction. Freezing the carrier or moving them off the pad interrupts it too.',
 'Knock out the carrier to drop the core. Walk onto the drop to recover it.',
 'Carrier blinks and swaps go only one hex. Carriers cannot take Gates or Tunnels.',
 'Stop Patch from banking. Use Hook’s Grapple to pull Patch off the pad.'
 ],
 bank:['You banked a core. It reappears at the center at the end of the banking turn.'],
 win:[
 'Extraction stopped. In a full match, bank two cores or permanently eliminate all three rivals.',
 'Each crew has two deployments in standard paid matches. After 48 player turns, higher score wins. Ties draw.'
 ]
};


export const kiroChoices=[
 ['Slip guard','Give the movement shield to an adjacent crew ally instead.'],
 ['Courier guard','Remove Kiro’s Mark instead of gaining the shield.']
];

export const tips={
 formation:'Gain 1 shield, or 2 beside an ally. Crew can hold up to 3 shield.',
 shove:'Push adjacent enemy crew one hex into a free space. Generals and buildings cannot be pushed.',
 recalibrate:'Spend 2 energy to Cleanse and ready a spent Attack. Keep 1 energy for the Attack. Each unit gets at most one bonus Attack per turn.',
 mantle:'This action belongs to one crew member. Select the card to see its targets and any choices you can make.',
 mark:'Marked targets take extra damage from some cards. Pulse can bounce between them.',
 root:'Rooted crew can still attack. They cannot move until the effect ends or is cleansed.',
 spore:'Infection stacks up to 3 Spores. Some cards hit harder or consume the Spores.',
 consume:'Consuming removes Spores to fuel a printed effect. Check the card before spending them.',
 chill:'At 3 Chill, crew freeze. Otherwise they lose 1 Chill at the end of their turn.',
 freeze:'Wait through the affected turn for free, or pay 1 energy to Thaw now. Cleanse and health damage also break the ice.',
 thaw:'Thaw clears Chill or Frozen for 1 energy. Warm blocks Chill through the end of your next turn.',
 warm:'Warm blocks Chill through the end of this crew member’s next turn.',
 shatter:'Shatter removes cold for extra damage. Frozen targets take a bigger hit.',
 power:'Power boosts the next primary hit against an enemy this turn. Secondary damage leaves it ready.',
 cleanse:'Cleanse removes Mark, Spores, Root, Chill and Frozen. Clearing cold grants Warm.',
 ready:'A spent basic order is ready again. Using it still costs energy.',
 field:'A trap waits on the board. Inspect its source to see who triggers it and when it expires.',
 decoyTriggered:'Decoy Drey hits approaching enemy crew once, then disappears.',
 build:'Buildings activate next own turn. Played plans stay attached. Crew can Build once per deployment without a card.',
 buildingReady:'Select a completed building to check its actions. Hold to inspect health and automatic effects.',
 travel:'Paired travel spends a Move and 1 energy. Both Gates need power. Core carriers cannot travel.',
 disconnected:'Reconnect a turret or cannon to Mechanarch, Volt or a Generator to fire.',
 fire:'Tap a powered gun to fire once per turn for 1 energy. Choose visible enemy crew or buildings within three hexes.',
 repairBuilding:'An adjacent eligible crew member can repair up to 2 health once per building per turn. Dismantle needs no crew. Either costs 1 energy.',
 buildingDestroyed:'Destroying a connecting structure can leave several buildings without power.',
 shield:'Shield absorbs ordinary damage before health. Crew normally hold 3 shield, generals 2.',
 pierce:'Piercing bypasses shield. It can damage health even while shield remains.',
 damage:'Health damage and shield loss differ. Lifesteal only counts damage that reaches health.',
 heal:'Healing stops at maximum health. Generals normally cannot recover lost health.',
 counterfire:'A surviving defender with Counterfire can hit back within 2. Retaliation cannot trigger another counterattack.',
 evolutionTrigger:'An evolution just triggered. Inspect the source for reaction conditions and delayed effects.',
 evolution:'Evolved actions can change targets or timing. Open Orders to compare legal options.',
 ko:'Pay to redeploy on your next turn. A second knockout removes that crew for this battle.',
 eliminated:'That crew is out for this battle. Personal cards without an owner can still be cycled.',
 missing:'The owner is in reserve. Deploy them before playing their personal card, or cycle it.',
 permanent:'This card’s owner is eliminated. Trade the card with Free Cycle.',
 pickup:'The core stops after pickup. On later turns, moves and passes share two steps.',
 drop:'A knocked-out carrier drops the core. Step onto it to take possession.',
 armed:'Stay on your pad and keep enemies away until your next turn to score.',
 disarmed:'Extraction stopped. Reach your pad and finish a turn uncontested to arm it again.',
 bank:'Bank two cores to win. The next core returns to the center at turn end.',
 cap:'After 64 combined turns or when both teams run out of crew, higher general health wins. Equal health draws.',
 heistCap:'After 48 completed turns, higher core score wins. A tie is a draw.',
 splash:'Area effects can reach several pieces. Check whether the card also hits allies.',
 scatterburst:'Friendly fire! Scatterburst hits allies too. Check both the center and adjacent hexes.',
 bounce:'Secondary hits follow the printed bounce rule. They can reach beyond your first target.',
 primary:'The selected target takes the primary hit. Bonuses may not apply to other hits.',
 conditional:'Check the condition in the description. Extra damage requires the right status or position.',
 steal:'Stealing transfers available shield. A target with no shield has nothing to give.',
 siphon:'Siphon steals up to 2 shield for an ally. Choose an enemy with shield to steal.',
 move:'Movement cards grant extra travel without spending a basic Move. Follow the card’s own distance.',
 cross:'This card lets you cross allies. Finish on a free hex.',
 push:'Push sends crew away. A blocked landing can prevent displacement.',
 pull:'Pull brings aligned crew closer. Obstacles and occupied spaces can stop them early.',
 swap:'Swap trades positions. A core carrier can only swap with an adjacent unit.',
 blink:'Blink skips intervening hexes. Choose an empty destination. Core carriers blink only one hex.',
 multiple:'This card can affect multiple targets. Check its target limit and range.',
 backstep:'Backstep hits first. An optional retreat lets you finish on a different hex.',
 lunge:'Choose where to land, then hit an enemy beside your destination.',
 draw:'Extra draws can take you above five cards. End Turn refills to five. An empty deck reshuffles discards when needed.',
 timer:'Some effects expire at a turn boundary. Hold the affected piece for current details.',
 command:'A commander uses its own ability. Hold a general to compare its range and effect.'
};
export const handlerTips={mantle:'mantle',
 siphon:'siphon',heal:'heal',shield_self:'shield',intercept:'swap',link_line:'multiple',reel_in:'pull',
 mark_many:'mark',pulse:'bounce',scatterburst:'scatterburst',primer:'mark',ricochet:'bounce',consume_signal:'conditional',
 move:'move',snatch:'pickup',grapple:'pull',repulsor:'push',lunge:'lunge',backstep:'backstep',damage:'conditional',
 push:'push',swap:'swap',cleanse:'cleanse',emp:'splash',build:'build'
};
export const operationTips={
 hit:'primary',splash:'splash',readyMove:'ready',blink:'blink',teamShield:'shield',requireSpore:'spore',
 spread:'spore',teamHeal:'heal',symbioticShield:'shield',proliferate:'spore',drain:'damage',
 adjacentSpores:'spore',zone:'field',sporeBounce:'bounce',teamPower:'power',detonate:'consume',
 stealShield:'steal',readyJab:'ready',areaHit:'splash',splashMark:'mark',pushAll:'push',
 infectedShield:'shield',areaChill:'chill',teamCleanse:'cleanse',spreadChill:'chill'
};
