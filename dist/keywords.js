const BASE_GLOSSARY={
 energy:['Energy ⚡','Pays for every action. You get 2 on your first turn and 1 more each of your turns, up to 6. Unspent energy does not carry over.'],
 jab:['Jab (basic attack)','Deal the unit’s attack damage to an enemy within its range, with clear line of sight. 1 energy, once per unit per turn, no card needed.'],
 move:['Basic Move','Move up to the unit’s Move stat for 1 energy, once per unit per turn. No card needed. Moving fewer hexes is fine. Reset effects can ready it once more.'],
 shield:['Shield','Absorbs damage before health. Crew shields cap at 3, generals at 2.'],
 power:['Power','Adds its amount to the unit’s next primary hit on an enemy this turn.'],
 mark:['Mark','Marked enemies let Pulse signals chain: the first hit on a Marked enemy echoes 1 damage to the nearest other Marked enemy within 2.'],
 momentum:['Momentum','A Drive robot that moves 2+ ordinary hexes in one command gains Momentum: its next enemy hit this turn deals +1.'],
 root:['Root · Rooted','Stops voluntary walking, blink and tunnel/gate travel through the end of the unit’s next own turn. It can still Jab and play cards that do not move it. Pushes, pulls and swaps can still displace it. Cleanse removes Root early.'],
 spores:['Spores','Alien infection on enemies (max 3 each). Stays until consumed, cleansed or the unit is knocked out. Hitting a spored enemy can heal a wounded alien (Symbiosis).'],
 consume:['Consume','Remove Spores from an enemy for a bonus. Consuming 3 Spores from one target in a single effect makes the caster Evolve.'],
 evolve:['Evolve','An alien that consumes 3 Spores from one target in one effect transforms into its evolved form until it is knocked out.'],
 symbiosis:['Symbiosis','When an alien hits a spored enemy, the most wounded alien crew within 3 heals 1 — once per command, at most twice per turn.'],
 charge:['Charge','Robot team resource (start 1, max 5). The first spell shield each turn adds 1; Charge Generators add more. Guns and some cards spend it.'],
 circuit:['Circuit · Powered','Adjacent robots and finished robot buildings link into a Circuit. A Circuit touching your general, Volt or a Charge Generator is powered — guns and gates only work while powered. Gold lines on the board show live links.'],
 acorns:['Acorns','Squirrel team resource (start 2, max 6). The first two different squirrels to move each turn gather 1 each. Pack spells spend them.'],
 forage:['Forage','The first two different squirrel crew to make an ordinary move each turn gather 1 Acorn each.'],
 surround:['Surround','Two squirrels on opposite sides of an enemy surround it: the first hit on it each turn deals +1. Shown with an orange ring.'],
 link:['Link','The first spell shield gain each turn shares 1 shield with one adjacent Link ally.'],
 pulse:['Pulse','The first hit on a Marked enemy echoes 1 damage to the nearest other Marked enemy within 2.'],
 general:['General','Each side’s leader. 12 health that can never heal. Moves 1 hex inside its shaded home zone. Enemy effects must come from within 2 hexes. Defeat the rival general to win.'],
 ko:['Knocked out','At 0 health, crew leave the board. In normal matches, pay their deployment cost to return them once, from their next own turn. A second knockout is permanent. Generals never return. Prepared training positions use their shown return countdown.'],
 deploy:['Deploy · reserves','Normal matches start with crew in reserve; Assault starts with only the generals on the board. Spend a unit’s shown deployment cost from your shared energy to place it on a free home hex at full health. It can act immediately if you have energy left. Each crew unit may be redeployed once after its first knockout; its second knockout is permanent.'],
 los:['Line of sight','Crates block sight and movement. Units and buildings occupy hexes but do not block ranged attacks.'],
 push:['Push · Pull','Forced movement. It does not use the unit’s Move. Generals cannot be pushed, pulled or swapped.'],
 building:['Buildings','Placed on a free hex within 2 of the caster. They finish at the start of your next turn, occupy their hex and can be attacked. Tap one for its actions. Robots keep up to 4, aliens and squirrels 2.'],
 cycle:['Cycle','Once per turn, swap the selected card for a fresh draw at no cost.'],
 core:['Core','In Core Heist, carry the core to your extraction pads and keep enemies away to bank it. Carriers take +1 damage.']
};
// Rules vocabulary shared by every game screen. Longest phrases win, and every
// occurrence is linked without rewriting attributes, controls, SVGs or user text.
const EXTRA={
 adjacent:['Adjacent','Two hexes are adjacent when they share an edge: distance 1. The six hexes around a unit are its adjacent hexes. Diagonals on the screen can still share an edge.'],
 hex:['Hex · distance','A hex is one space on the board. Range and distance count the shortest number of hex-to-hex steps, rather than screen pixels. Crates and occupied spaces can make a movement route longer.'],
 range:['Range','The maximum hex distance an action can reach. Basic Jab uses the unit’s Range stat; cards use their printed range. Attacks need clear line of sight unless their rules say otherwise. Enemy effects on generals also require the acting source to be within 2 hexes.'],
 health:['Health · HP','Damage removes shield first, then health. A crew unit at 0 health is knocked out. Normal matches allow one paid redeployment; a second knockout is permanent. A general at 0 health loses the match and never returns. General health cannot heal.'],
 damage:['Damage · hit','Damage removes shield before health unless an effect says it bypasses shields. Basic Jab uses the acting unit’s attack stat; attack cards use their printed damage. Power, Momentum, and other qualifying bonuses can modify a hit.'],
 heal:['Heal · wounded','Healing restores missing crew health up to its maximum. A wounded unit has less than maximum health. Generals cannot regain health, and ordinary crew healing does not repair buildings.'],
 cleanse:['Cleanse','Removes Mark, Spores, Root, Chill and Frozen from the chosen unit. Removing cold grants Warm protection. It does not remove shields, health damage, or a unit’s evolved form.'],
 chill:['Chill','Cold stacks on individual enemy crew. Reaching 3 Chill freezes the unit and clears its Chill stacks. Otherwise it loses 1 Chill at the end of its own turn. Generals, buildings and Warm crew cannot gain Chill.'],
 frozen:['Frozen · Freeze','A frozen crew unit cannot take voluntary actions: Move, Jab, card spells, Pass or building travel. In Core Heist it cannot arm or complete extraction while frozen. It thaws at the end of its next own turn, when damage reaches its health, or when freed by Thaw or Cleanse. Shield-only damage does not thaw it. Thawing grants Warm protection against immediate freezing again. Generals and buildings cannot be frozen.'],
 thaw:['Thaw','Spend 1 shared energy to remove Chill and Frozen from a friendly crew unit, without needing a card or another acting unit. The freed unit becomes Warm and can act if its normal actions are still available. Health damage, natural expiry and cleansing can also thaw Frozen crew.'],
 warm:['Warm','Temporary immunity to gaining Chill or becoming Frozen, lasting through the end of the unit’s next own turn. Granted when a unit thaws so the rival cannot immediately freeze it again. It does not prevent ordinary damage, Root or other effects.'],
 shatter:['Shatter','A frost attack that consumes the target’s Chill or Frozen status for its printed damage bonus. Read the spell for its exact damage. Consuming the cold frees the target and grants Warm protection.'],
 passive:['Passive ability','A unit’s built-in rule. It triggers when its stated condition is met rather than being played as a card. Check its description for timing and once-per-turn limits.'],
 personal:['Personal card · spell','A card bound to its named crew member. Only that unit can play it, and it is unavailable while that owner is knocked out. Its portrait identifies the owner. Generals cannot play crew cards.'],
 shared:['Shared card','Faction cards and neutral cards can be played by any eligible crew member on your team. The acting unit still needs the card’s range and targets. Every action spends the team’s shared energy.'],
 neutral:['Neutral card','A shared card available to every faction. Any eligible crew member can play it; generals use their own command instead of crew cards.'],
 spell:['Spell · card order','An order played from your hand using its printed energy cost and effects. Movement and attack cards are separate from the unit’s basic Move and Jab.'],
 hand:['Hand · refill','The cards currently available to play. You start with 5 cards and refill to 5 when your turn ends. Playing a card does not immediately draw another one. An effect can put your hand above 5.'],
 deck:['Deck · draw pile','Your 14 cards are divided among hand, draw pile, discard pile, and cards attached to standing buildings. Draws come from your draw pile. The discard is shuffled back when a new draw needs it.'],
 discard:['Discard pile','Played cards normally go here. When the draw pile runs out, the discard is shuffled back for future draws. A standing building keeps its card attached until it is destroyed or dismantled.'],
 ready:['Ready · reset','A ready basic Move or Jab is available this turn. Grey readiness dots mean used. Each unit can receive one bonus readied Move and one bonus readied Jab per turn, but each additional use still costs energy. Readying an unused basic does not bank a use.'],
 turn:['Turn · round','During your turn, spend shared energy on your units’ actions in any order. End turn refills your hand; energy and basic actions refresh at your next turn start. A round includes a turn for each side. A global turn means either player’s turn.'],
 primary:['Primary hit','The main direct hit or hits of an attack or spell. Bonuses such as Power and Momentum apply to eligible primary hits. Secondary echoes, building fire, and trap damage do not count as primary hits.'],
 echo:['Echo · chain','A secondary hit caused by an effect such as Pulse. Pulse echoes 1 damage to the nearest other Marked enemy within 2 of the first target, with clear sight. An echo cannot start another Pulse echo.'],
 ordinary:['Ordinary movement','Walking movement from a basic Move or movement card. Forced pushes and pulls are different; they do not earn movement-triggered Momentum or Forage. Travel and blink have their own printed rules.'],
 blink:['Blink','Instantly move to a legal destination within the effect’s range, without walking through intervening hexes. Root blocks blink. In Core Heist, carrying a core still limits blink to 1 hex and uses core travel.'],
 swap:['Swap','Exchange the positions of two eligible crew units. Generals and buildings cannot swap. A swap involving a core carrier still uses the core’s travel allowance.'],
 pass:['Pass · handoff','In Core Heist, spend 1 energy to hand the core to an adjacent ally. This spends 1 of the core’s 2 shared travel hexes that turn. Only the current carrier can Pass.'],
 carrier:['Carrier · exposed','A crew member holding the core in Core Heist. Enemy primary hits deal +1 damage to it. It can move or blink only 1 hex per command, cannot use tunnels or gates, and shares the core’s total 2 travel hexes per turn.'],
 extraction:['Extraction · bank','In Core Heist, end your turn with the core on your own extraction pad and no adjacent enemies. Survive the rival’s reply to bank it at your next turn start. Moving off the pad or an enemy becoming adjacent interrupts extraction. Bank 2 cores to win.'],
 travel:['Travel · tunnels and gates','Spend a crew unit’s basic Move and 1 energy to travel from beside a completed entrance to a free hex beside its completed partner. Both Phase Gates need power. Rooted units, core carriers, and generals cannot use this travel.'],
 construction:['Construction · activation','A new building occupies its hex immediately but finishes at the start of your next turn. The rival gets a reply before it activates. Under-construction buildings count toward the faction’s building limit and can be attacked.'],
 fire:['Building fire','An active, powered robot gun can fire once per turn for 1 energy and 1 Charge. It needs clear sight within 3 hexes and can target enemy crew or buildings, never generals. Turrets deal 2 damage; siege cannons deal 3.'],
 repair:['Repair a building','A Robot crew member beside a friendly building can spend 1 energy to restore 2 of its missing health. Each building can be repaired once per turn. Ordinary crew healing does not repair buildings.'],
 dismantle:['Dismantle','Spend 1 energy to remove your own building and return its attached card to your discard pile. This frees a building slot.'],
 home:['General home zone','The shaded back two rows on your side of the Assault board. Your general can make a 1-hex basic Move but must stay in this zone. Enemy effects on it must originate within 2 hexes.'],
 flank:['Flank · coordinated attack','Position teammates around the same target. Crossfire gains its printed bonus when another ally is adjacent to the target. Squirrel Surround specifically needs two squirrel crew on opposite adjacent hexes.'],
 field:['Field · trap','A marked hex left by an effect. An eligible enemy entering it triggers its printed effect, then the field is removed. Fields are different from standing buildings.'],
 drive:['Drive family','Drive robots gain Momentum after moving at least 2 ordinary hexes in one command without carrying the core. Their next primary enemy hit that turn deals +1 damage.'],
 bloom:['The Bloom · aliens','Aliens spread persistent Spores and consume them for effects. Consuming 3 from one enemy in one effect evolves the caster. Symbiosis can heal wounded allied alien crew when an alien hits a spored enemy.'],
 bramble:['Bramblefolk · squirrels','Squirrel crew gather shared Acorns by moving, prepare tunnels and caches, and coordinate opposite-side Surround attacks. They start with 2 Acorns and can store up to 6.'],
 enemyreach:['Enemy reach overlay','An estimate of hexes the rival could hit next turn using basic Move plus Jab. It ignores line of sight and does not include every card or ability, so use it as a positioning aid rather than a guarantee.'],
 crate:['Crate','A fixed obstacle that blocks movement and line of sight. It is part of the arena, rather than a destructible building.'],
 crew:['Crew · acting unit','Your fighters. Choose a crew member as the caster or acting unit for a card. Generals are separate leaders: they can use basics and their own general command, but cannot play crew cards.'],
 resource:['Shared resource','The team supply used by faction effects: Robots spend Charge and squirrels spend Acorns. Spores are different: they are infection placed on individual enemies rather than a shared energy pool.'],
 armor:['Armor · damage reduction','Some passives or evolved forms reduce the first enemy hit each global turn by 1 damage. This is separate from shield, which is spent absorbing incoming damage. Check the unit’s passive for its exact condition.']
};
const BASE_ALIASES={
 energy:['energy'],deploy:['deployment','deploy','deployed','redeploy','redeployment','reserves','reserve'],jab:['Jab','Jabs','basic attack','basic attacks'],move:['basic Move','Move'],shield:['shield','shields','shielded','shielding'],power:['Power'],mark:['Mark','Marked','Marks'],momentum:['Momentum'],root:['Root','Rooted','Roots'],spores:['Spore','Spores','spored','infection','infected'],consume:['Consume','Consumes','Consumed','Consuming'],evolve:['Evolve','Evolves','Evolved','Evolution'],symbiosis:['Symbiosis'],charge:['Charge'],circuit:['Circuit','Circuits','powered','unpowered','disconnected'],acorns:['Acorn','Acorns'],forage:['Forage','Foraging'],surround:['Surround','Surrounded'],link:['Link'],pulse:['Pulse'],general:['general','generals','general command'],ko:['knockout','knockouts','knocked out','knocked-out','KO','KOs','respawn'],los:['line of sight','clear sight'],push:['push','pushes','pushed','pull','pulls','pulled','forced movement'],building:['building','buildings','build','builds'],cycle:['cycle','cycling'],core:['core','cores'],
 adjacent:['adjacent','adjacency'],hex:['hex','hexes'],range:['range'],health:['health','HP'],damage:['damage'],heal:['heal','heals','healing','wounded'],cleanse:['cleanse','cleansed','cleansing'],chill:['Chill','Chilled','Chilling'],frozen:['Frozen','Freeze','Freezes','Freezing'],thaw:['Thaw','Thaws','Thawed','Thawing'],warm:['Warm'],shatter:['Shatter','Shatters','Shattering'],passive:['passive','passives'],personal:['personal','personal card','personal cards','personal spell','personal spells','signature card','signature cards'],shared:['shared card','shared cards','faction card','faction cards','faction spell','faction spells'],neutral:['neutral','neutral card','neutral cards'],spell:['spell','spells','caster'],hand:['hand','hands','refill','refills'],deck:['deck','decks','draw pile'],discard:['discard','discard pile','discarded'],ready:['ready','readied','readying','reset','resets','readiness'],turn:['team turn','own turn','global turn','round'],primary:['primary hit','primary hits'],echo:['echo','echoes','chain','chains','chained'],ordinary:['ordinary move','ordinary moves','ordinary movement','ordinary hexes'],blink:['blink','blinks'],swap:['swap','swaps','swapped'],pass:['handoff','Pass'],carrier:['carrier','carriers','carrying','exposed'],extraction:['extraction','extraction pad','extraction pads','bank','banking','banked','contested','uncontested'],travel:['travel','tunnel','tunnels','gate','gates'],construction:['construction','under construction','activate','activates','activation','active turns'],fire:['fire','firing'],repair:['repair','repairs','repairing'],dismantle:['dismantle','dismantling'],home:['home zone'],flank:['flank','flanks','flanking','opposite-side'],field:['field','fields','trap','traps'],drive:['Drive'],bloom:['The Bloom','Bloom'],bramble:['Bramblefolk','pack tactics'],enemyreach:['Enemy reach'],crate:['crate','crates'],crew:['crew','crew member','crew members'],resource:['resource','resources'],armor:['armor','armored','armour']
};
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function createKeywords(content,base=BASE_GLOSSARY){
 const glossary={...base,...EXTRA},aliases=Object.entries(BASE_ALIASES).flatMap(([key,words])=>words.map(word=>({key,word})));
 glossary.link=['Link family','For each Link unit, its first actual shield gain from a spell or general command each turn shares 1 shield with one adjacent eligible Link ally. Shared and passive building shields do not start another share.'];
 glossary.mark=['Mark','A status that enables Pulse echoes. A Pulse robot’s first qualifying primary hit on a Marked enemy each turn can echo 1 damage to another nearby Marked enemy. Mark lasts through the rival’s reply and expires at the end of its source team’s next turn.'];
 glossary.pulse=['Pulse family','A Pulse robot’s first positive primary hit on a Marked enemy each global turn echoes 1 damage to the nearest other Marked enemy within 2 of that target, with line of sight. The echo cannot trigger another echo.'];
 glossary.charge=['Charge','Shared Robot resource: start with 1, maximum 5. The first actual spell or general-command shield gain during your team’s turn adds 1 Charge. Active Generators can also produce it. Guns and some spells spend Charge. Passive and shared shield gains do not generate it.'];
 const add=(key,title,description)=>{glossary[key]=[title,description];aliases.push({key,word:title});};
 for(const building of content.buildings||[])add('building_'+building.id,building.name,building.maxHealth+' health. '+building.text+' Construct within 2 of a crew member; it activates at your next turn start.');
 for(const [id,words] of Object.entries({relay_pylon:['Pylon','Pylons'],charge_generator:['Generator','Generators'],arc_turret:['Turret','Turrets'],siege_cannon:['Cannon','Cannons'],acorn_cache:['Cache','Caches'],living_husk:['Husk','Husks'],decoy_drey:['Drey','Dreys','Decoy','Decoys']}))if(glossary['building_'+id])for(const word of words)aliases.push({key:'building_'+id,word});
 const passiveNames=new Map();
 for(const c of content.characters||[]){
  if(c.passive&&c.passive.type!=='family'){const {type,name,text}=c.passive,key='passive_'+type+(passiveNames.has(type)&&passiveNames.get(type)!==name?'_'+c.id:'');if(!passiveNames.has(type))passiveNames.set(type,name);add(key,name,text);}
  if(c.evolution)add('form_'+c.id,c.evolution.name,c.evolution.text+' This is '+c.name+'’s evolved form. Consume 3 Spores from one enemy in a single effect to evolve until knockout.');
 }
 for(const family of content.families||[])if(!BASE_ALIASES[family.id])add('family_'+family.id,family.name,family.description);
 for(const general of content.generals||[])add('command_'+general.id,general.ability.name,general.ability.text+' This general command is available once per turn and spends the team’s shared energy.');
 const unique=[...new Map(aliases.filter(a=>glossary[a.key]).map(a=>[a.word.toLowerCase(),a])).values()].sort((a,b)=>b.word.length-a.word.length);
 const pattern=new RegExp('\\b(?:'+unique.map(a=>escapeRE(a.word)).join('|')+')\\b','gi'),lookup=new Map(unique.map(a=>[a.word.toLowerCase(),a.key]));
 function parts(text,exclude=null){const input=String(text),out=[];let end=0;for(const match of input.matchAll(pattern)){const key=lookup.get(match[0].toLowerCase());const prefix=input.slice(0,match.index);if(key===exclude||key==='link'&&(/\b(?:invite|room)\s+$/i.test(prefix)||match[0]==='link'&&!/[·•]\s*$/.test(prefix)))continue;if(match.index>end)out.push({text:input.slice(end,match.index)});out.push({text:match[0],key});end=match.index+match[0].length;}if(end<input.length)out.push({text:input.slice(end)});return out;}
 const html=(text,exclude=null)=>{const seen=new Set();return parts(text,exclude).map(p=>p.key&&!seen.has(p.key)&&seen.add(p.key)?'<span class="kw" data-kw="'+p.key+'" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Explain '+escapeHTML(p.text)+'">'+escapeHTML(p.text)+'</span>':escapeHTML(p.text)).join('');};
 return {glossary,parts,html};
}

export function installKeywordHelp(keywords,{root=document.body,popover=document.querySelector('#kw-pop')}={}){
 // Compact labels (stat lines, card family/footers, counts) stay plain; keywords show as bold, once per block.
 const scope='.modal,#tutorial-guide,#selected-details,#instruction,#objective-text,#basic-status,#coach,.hand-sub,.card-summary,.family-text,.plate-role,.faction-meter strong,.faction-allowance,.preview-change,.return-status';
 const buttonText='p,.card-summary,.family-text,.faction-meter strong,.faction-allowance';
 const plain='.mini-stats,.unit-stats,.personal-count,.stat,.card-family,.card-bottom,.basic-label,.chip,.tag,.crew-info-kind,.crew-spell-kind,.wb-legend,.wb-head,.setup-label,.slot-name small';
 const blockOf=el=>el.closest('p,li,dd,h2,h3,h4,.card-summary,.signature-box,.how-step,#instruction,#objective-text,#basic-status,#coach,.preview-change,.faction-meter,.faction-allowance,.plate-role,.hand-sub,.family-text,.glossary>div,.kw-pop-body')||el;
 let pending=false,returnAnchor=null,currentKey=null,keywordPointer=null,openedAt=0;
 function enhance(){
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode(node){
   if(node.nodeType===1)return node.matches('svg,script,style,select,option,input,textarea,[data-kw],#kw-pop,.room-players,[data-user-text],'+plain)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP;
   const parent=node.parentElement;if(!node.textContent.trim()||!parent?.closest(scope))return NodeFilter.FILTER_REJECT;
   if(parent.closest('button,a,summary')&&!parent.closest(buttonText))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_ACCEPT;
  }}),nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  const seenIn=new Map();const seenFor=block=>{if(!seenIn.has(block))seenIn.set(block,new Set([...block.querySelectorAll('[data-kw]')].map(e=>e.dataset.kw)));return seenIn.get(block);};
  for(const node of nodes){const seen=seenFor(blockOf(node.parentElement)),pieces=keywords.parts(node.textContent).map(p=>p.key&&seen.has(p.key)?{text:p.text}:(p.key&&seen.add(p.key),p));if(!pieces.some(p=>p.key))continue;const flow=document.createElement('span');flow.className='kw-flow';for(const piece of pieces){if(!piece.key)flow.append(document.createTextNode(piece.text));else{const span=document.createElement('span');span.className='kw';span.dataset.kw=piece.key;span.setAttribute('role','button');span.tabIndex=0;span.setAttribute('aria-haspopup','dialog');span.setAttribute('aria-label','Explain '+piece.text);span.textContent=piece.text;flow.append(span);}}node.replaceWith(flow);}
 }
 function schedule(){if(!pending){pending=true;queueMicrotask(()=>{pending=false;enhance();});}}
 const observer=new MutationObserver(schedule);observer.observe(root,{childList:true,subtree:true,characterData:true});
 function hide(restore=false){popover.hidden=true;currentKey=null;if(restore&&returnAnchor?.isConnected)returnAnchor.focus({preventScroll:true});}
 function show(anchor){
  const key=anchor.dataset.kw,entry=keywords.glossary[key];if(!entry)return;
  const inside=popover.contains(anchor),rect=anchor.getBoundingClientRect();if(!inside)returnAnchor=anchor;
  currentKey=key;openedAt=performance.now();popover.setAttribute('role','dialog');popover.setAttribute('aria-modal','false');popover.setAttribute('aria-labelledby','kw-title');
  popover.innerHTML='<div class="kw-pop-head"><b id="kw-title">'+escapeHTML(entry[0])+'</b><button type="button" id="kw-close" class="close-control" aria-label="Close explanation"><svg class="close-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg></button></div><p class="kw-pop-body">'+keywords.html(entry[1],key)+'</p><small class="kw-pop-tip">Tap a bold term for more.</small>';
  popover.hidden=false;popover.scrollTop=0;const width=Math.min(340,innerWidth-24);popover.style.width=width+'px';
  const height=popover.getBoundingClientRect().height;
  if(!inside){popover.style.left=Math.min(Math.max(12,rect.left+rect.width/2-width/2),innerWidth-width-12)+'px';const below=rect.bottom+8;popover.style.top=Math.max(12,Math.min(below+height<=innerHeight-12?below:rect.top-height-8,innerHeight-height-12))+'px';}
  else{popover.style.left=Math.max(12,Math.min(parseFloat(popover.style.left)||12,innerWidth-width-12))+'px';popover.style.top=Math.max(12,Math.min(parseFloat(popover.style.top)||12,innerHeight-height-12))+'px';}
  popover.querySelector('#kw-close').focus({preventScroll:true});
 }
 root.addEventListener('click',event=>{const word=event.target.closest?.('[data-kw]');if(word){event.preventDefault();event.stopImmediatePropagation();show(word);return;}if(event.target.closest?.('#kw-close')){event.preventDefault();event.stopImmediatePropagation();hide(true);return;}if(!popover.hidden&&!popover.contains(event.target))hide();},true);
 root.addEventListener('pointerdown',event=>{const word=event.target.closest?.('[data-kw]');keywordPointer=word?{word,x:event.clientX,y:event.clientY}:null;if(word)event.stopPropagation();},true);
 root.addEventListener('pointerup',event=>{const press=keywordPointer;keywordPointer=null;if(press&&press.word===event.target.closest?.('[data-kw]')&&press.word.closest('button:disabled')&&Math.hypot(event.clientX-press.x,event.clientY-press.y)<8){event.preventDefault();event.stopImmediatePropagation();show(press.word);}},true);
 root.addEventListener('pointercancel',()=>{keywordPointer=null;},true);
 root.addEventListener('dblclick',event=>{if(event.target.closest?.('[data-kw]')){event.preventDefault();event.stopPropagation();}},true);
 root.addEventListener('keydown',event=>{
  const word=event.target.closest?.('[data-kw]');if(word&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.stopImmediatePropagation();show(word);return;}
  if(popover.hidden)return;
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();hide(true);return;}
  if(event.key==='Tab'){const items=[...popover.querySelectorAll('button,[data-kw]')],index=items.indexOf(document.activeElement);event.preventDefault();event.stopImmediatePropagation();items[(index+(event.shiftKey?-1:1)+items.length)%items.length]?.focus();}
 },true);
 // Dismiss on an actual outside scroll gesture, not delayed focus/smooth-scroll layout events.
 root.addEventListener('wheel',event=>{if(!popover.contains(event.target))hide();},{capture:true,passive:true});root.addEventListener('touchmove',event=>{if(!popover.contains(event.target))hide();},{capture:true,passive:true});window.addEventListener('resize',()=>hide());
 enhance();return {enhance,hide,show,get currentKey(){return currentKey;},disconnect:()=>observer.disconnect()};
}
