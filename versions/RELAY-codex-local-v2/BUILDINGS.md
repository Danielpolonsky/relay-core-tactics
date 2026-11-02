# RELAY v0.7 — Infrastructure and team identities

Both modes use exactly 14 cards. Pick four crew in General Assault or three in Core Heist, all from one faction. Each crew member brings its listed 0–2 personal cards; these can only be played by that named unit. Personal cards remain unusable while their owner is knocked out. Fill the remaining slots with faction or neutral cards, at most two copies of each. Every crew member in the faction can use its shared cards; generals use their own command and basics. Buildings occupy deck slots too.

Each player receives 2, 3, 4, 5, then 6 energy on subsequent own turns. Five-card opening/refill target; refill at turn end, one free cycle per turn. Each unit can use one basic Move and one basic attack for 1 energy each per turn. Move uses its speed; attacks use the unit’s damage and range, with clear line of sight. Units and buildings do not block ranged sight; crates do. Reset effects can ready one additional spent Move and one additional spent attack per unit per turn, still costing energy. Direct movement and attack cards follow their own printed values. Crew shields cap at 3; general shields cap at 2. Knocked-out crew miss their next three full own turns and return on the fourth.

## Construction and buildings

Buildings are constructed on a visible free hex within two of the casting crew member. They immediately occupy their hex but activate at the start of their owner’s next turn, after the opponent has had a response. Building cards remain attached outside hand/draw/discard while standing; destruction or dismantling returns the card to discard. Crew basics and offensive spells can damage buildings. They cannot move, carry a core, use crew cards, be pushed/swapped, or gain shields. Ordinary crew healing skips them. Robots can repair a building from an adjacent crew member for 1 energy, restoring two health, once per building per turn. Any owner can dismantle a building for 1 energy.

Robots may maintain four buildings; aliens and squirrels two. Construction counts toward this limit. One of each named building may stand, except gates and tunnels, which allow two for a pair. A faction’s shared buildings may be constructed by any of its crew; the three specialist buildings remain owner-locked. No construction within two of the enemy general. In Heist, extraction pads, the core, and its central spawn hex stay clear. Buildings block movement but not ranged sight.

Adjacent robots and completed robot buildings form a Circuit. A Circuit is powered if it connects to the general, Volt, or an active Charge Generator. Destroying a connector, or moving a crew member, can break the connection. Turrets and siege cannons fire once per turn for one energy and one Charge, requiring clear sight within three. They target crew and buildings; a crew breakthrough is still needed to defeat the general. Pylons shield one connected crew member at turn start; a Generator with connected crew makes one Charge. Passive building shields do not generate additional Charge or recursive Link shares.

Travel through a completed paired Tunnel Entrance or powered Phase Gate costs one energy and spends that crew member’s basic Move. Enter from a hex adjacent to one entrance, emerge on a free hex adjacent to the other. Roots and core carrying prevent travel. Both phase gates need power; phase travel grants one shield. Waykeeper gains a shield after tunnel travel as its personal passive.

| Building | Faction | HP | Base energy | Who can build | Purpose |
| --- | --- | ---: | ---: | --- | --- |
| Relay Pylon | robots | 4 | 2 | Any faction crew | Connects adjacent robots and buildings into a Circuit. While powered, shields the least-shielded crew member in its Circuit for 1 at turn start. |
| Charge Generator | robots | 5 | 3 | Any faction crew | Powers its connected Circuit. If a crew member is connected, generates 1 Charge at the start of your turn. |
| Arc Turret | robots | 5 | 3 | Any faction crew | While powered, fire once per turn: spend 1 energy and 1 Charge to hit an enemy crew unit or building within 3 for 2. |
| Phase Gate | robots | 4 | 2 | Any faction crew | Pair two powered gates. A nearby crew member can spend its basic Move and 1 energy to emerge beside the other gate, gaining 1 shield. |
| Siege Cannon | robots | 6 | 4 | Architect only | Architect only. While powered, fire once per turn for 1 energy and 1 Charge: deal 3 damage within 3 to enemy crew or buildings. |
| Spore Organ | aliens | 4 | 2 | Any faction crew | Start your turn by adding 1 Spore to each enemy within 2, with clear sight. Enemy generals still require distance 2. |
| Mycel Root | aliens | 4 | 2 | Any faction crew | Start your turn by healing the most wounded allied crew unit within 2 for 2. |
| Living Husk | aliens | 5 | 1 | Grafter only | Grafter only. A living obstacle. Withers after two active turns. |
| Tunnel Entrance | squirrels | 2 | 1 | Any faction crew | Pair two entrances. A nearby crew member can spend its basic Move and 1 energy to emerge beside the other entrance. |
| Acorn Cache | squirrels | 2 | 1 | Any faction crew | Squirrel crew starting a basic Move beside it get +1 Move, up to 3. At turn start, if crew is adjacent, gather 1 Acorn and heal the most wounded adjacent crew for 1. |
| Decoy Drey | squirrels | 2 | 1 | Waykeeper only | Waykeeper only. The first enemy crew to enter an adjacent hex takes 2 damage; the drey is then destroyed. |

Architect reduces its own construction costs by one energy, minimum one. Workshop values show base costs; the hand and confirmation show the actual cost for the selected builder.

## Faction interactions

**The Circuit:** Build durable infrastructure: up to 4 buildings. Adjacent robots and buildings form Circuits, powered by your general, Volt, or a completed Generator. Powered turrets and cannons spend shared Charge to fire. Start with 1 Charge (cap 5); the first actual spell/command shield gain each team turn generates 1. Link, Pulse and Drive retain their specialties.

**The Bloom:** Seed persistent Spores (cap 3). Primary hits on infected enemies heal wounded Bloom crew within 3, once per command and twice per team turn. Consuming 3 Spores at once evolves the caster until knockout. Each alien has a fixed evolved form. Living buildings nurture the colony; at most 2 buildings.

**The Bramblefolk:** Prepare tunnels and light caches: at most 2 buildings. Opposite adjacent squirrel crew Surround an enemy; the first primary hit on that enemy each turn deals +1. The first two different moving crew each team turn gather an Acorn. Start with 2 shared Acorns (cap 6).

Surround uses two squirrel crew on opposite adjacent hexes of an enemy. Buildings and generals do not provide the flank. The first primary hit on that enemy in the global turn gets one extra damage, including ranged attacks from another squirrel. Orange unit outlines indicate a surround. Existing adjacent-ally bonuses on individual spells still follow their printed rules.

Evolution has no choice menu: every alien has one fixed form, shown in the workshop and unit inspector. Consuming three Spores at once evolves the caster; spores consumed from several targets are not pooled toward a threshold. A knockout removes evolution. Regeneration and shield forms trigger on own-turn starts; lifesteal forms trigger on the first positive primary hit each global turn.

## New starter teams

- Circuit · Forward Foundry: Architect, Volt, Ram and Sentinel; engineering and a flexible 11-card shared selection.
- Bloom · Evolving Colony: Grafter, Stalker, Carapace and Oracle; infection, living structures and evolution.
- Bramblefolk · Hidden Paths: Waykeeper, Scrapper, Dart and Burrow; tunnels, ambushes and melee/ranged coordination.

## Verification

153 rules tests pass, including 25 infrastructure cases and coverage that each of the 111 cards has reachable legal plays in both modes. Desktop and phone tests cover the varied 14-card workshop, owner locks, construction/payment/undo/resume/activation, powered firing, dismantling, ranged attacks, travel, evolution and layout. Prior Assault controls, knockout-input and pacing checks pass. The offline edition is verified without HTTP requests or page errors.

Six complete mirrored Standard bot matches use all three new starter teams on three arenas. All 513 commands pass invariants and exact replay. All end with a defeated general (9–36 completed player turns). Robots win 2, aliens 2, squirrels 2; the opening player wins 2 of six. This small selected sample does not establish faction parity or initiative balance. The matches exercise 29 constructions, 4 paid firing actions, 4 evolutions, 2 Surround bonuses and 21 ranged basics. No tunnel travel occurred in this bot sample; dedicated rules and browser scenarios verify travel. Mean decision times are 399–996ms, peak 4179ms on this machine with concurrent simulations. Fingerprinted results: infrastructure-selfplay-results.json.
