> v0.4: GENERAL ASSAULT adds four-unit teams, three generals and individual Move/Jab values. See [GENERALS.md](GENERALS.md) for current stats and rules; the spell catalog below remains available.

# RELAY v0.3 — Factions

36 units, 100 cards, 11 ready decks. All unlocked, fixed stats, no progression grind.

## Deck construction

Pick 3 different units from one faction. Each brings 2 unique signature spells (6 total). Choose 6 more spells from that faction and the neutral pool, maximum 2 copies each. The resulting deck has 12 cards. Save named decks in the workshop; both sides can use saved decks in match setup. Selection order determines starting slots.

## Shared rules

Three energy per turn, except the actual opening player gets one. Cards spend energy and go to the discard pile. Basic Move and basic Jab each cost one energy and are available once per unit per turn; Pass costs one energy. Readying a basic action allows another use, which still costs energy. Refill to four cards at turn end; cycle once free per turn. All damage is deterministic.

The core travels two ordinary hexes total per global turn, shared across walking, blink, passing, and swaps. A carrier moves or blinks only one hex per command; picking up the core exhausts its travel for that turn. Carrier swaps require adjacency. Forced pushes and pulls bypass core travel. Enemy primary hits deal +1 damage to the carrier. End on a home pad without an adjacent enemy, then survive the reply to bank a core at your next turn start. First to two wins; tied banked scores draw at the 48-turn cap.

Shields cap at three. Spores cap at three and persist until consumed, cleansed, or knocked out. Root blocks walking and blink through the target’s next own turn; pushes, pulls and swaps work. Power adds to the next primary enemy hit and expires at the current turn’s end; Power does not stack. Cleanse on new spells also removes Root. Ordinary attacks respect crates and line of sight. Blink can cross crates; area hits require line of sight, while team support effects use printed distance. Traps and spore fields are visible to both players, ignore allies, trigger once on the next entering enemy (walking, blink, forced movement or swaps), and expire after two subsequent owner turns. A crew can maintain three fields, with one per hex.

All new spells resolve in printed order; a knocked-out actor stops further new spell operations. Spore consumption happens before damage and therefore does not trigger Symbiosis. Secondary bounce/trap damage does not trigger primary-hit bonuses. Damage absorbed by shields is not health damage for Colony Drain. Symbiosis healing selects greatest missing health, then stable unit ID.

## The Circuit — Robots

Start with 1 Charge (cap 5). The first actual shield gain from a card each turn generates 1 shared Charge. Spend it on Circuit spells. Link shares shields, Pulse chains Marks, and Drive rewards movement.

### Patch · 5 HP

shield theft and repairs.

- **Siphon (2 energy):** Steal up to 2 shield from an enemy within 2 into an ally within 2 of Patch, then deal 1 damage. If no shield was stolen, heal that ally for 1 instead.

- **Patch Up (1 energy):** Heal an ally within 2 for 2. If that restores it to full health, also give it 1 shield. Require missing health.

### Coil · 7 HP

durable protector.

- **Bulwark (2 energy):** Give Coil 2 shield, then push each adjacent enemy 1 hex directly away if space allows.

- **Intercept (1 energy):** Swap Coil with an adjacent ally, then give Coil 1 shield.

### Loom · 5 HP

formation support.

- **Link Line (1 energy):** Give 1 shield to each of up to 2 allies within 2. Allies that already had shield also heal 1.

- **Reel In (2 energy):** Pull an aligned friendly or enemy unit within 3 toward Loom up to 2 hexes. Require movement. A friendly target gains 1 shield afterward.

### Spark · 5 HP

mark setup.

- **Tag (1 energy):** Mark up to 2 enemies within 2. Marking two different enemies also draws a card.

- **Pulse (2 energy):** Deal 2 primary damage within 2. If the target was Marked, deal 1 secondary damage to the nearest other surviving Marked enemy within 2 of its last position, with line of sight. Then resolve any family echo.

### Fuse · 4 HP

area damage.

- **Scatterburst (2 energy):** Target a non-crate hex within 2. Deal 2 primary damage to its occupant, then 1 primary damage to each adjacent occupant, including allies. Require a unit in the area.

- **Primer (1 energy):** Mark an enemy within 2, then deal 1 primary damage.

### Glint · 5 HP

target finishing.

- **Ricochet (2 energy):** Deal 2 damage to an enemy within 2. Bounce 1 damage to another enemy within 1 of it, or within 2 if the original target was Marked. Then resolve the family echo.

- **Consume Signal (1 energy):** Remove Mark from an enemy within 2, then deal 3 primary damage. The removed Mark cannot enable an echo.

### Zip · 4 HP

objective runner.

- **Slipstream (1 energy):** Move Zip up to 3 hexes, optionally through allies. Two or more steps earn Momentum. Pickup ends movement, and core travel is still capped at 2 total hexes per turn.

- **Snatch (2 energy):** Move Zip up to 1 hex, then take an adjacent ground core if possible. Taking a core with this card gives Zip 1 shield.

### Hook · 6 HP

displacement.

- **Grapple (2 energy):** Pull an aligned enemy within 3 up to 2 hexes toward Hook. If it moves the full 2 hexes, deal 1 damage afterward. Pulls bypass the core travel limit.

- **Repulsor (1 energy):** Push an adjacent enemy one hex away if possible, then deal 1 primary damage. A blocked push still deals damage.

### Rook · 6 HP

close-range duelist.

- **Lunge (2 energy):** Move Rook up to 1 hex, then deal 3 damage to an adjacent enemy. Costs only 1 energy if Rook has Momentum before the command.

- **Backstep (1 energy):** Deal 1 damage to an adjacent enemy, then optionally move 1 hex. Retreating also gives Rook 1 shield.

### Volt · 5 HP

charge engine and chain discharge.

- **Capacitor (1 energy):** Gain 2 Charge. Give an ally within 2 one shield.

- **Arc Network (2 energy):** Spend 2 Charge. Hit an enemy within 3 for 2, then each other enemy adjacent to it for 1.

### Relay · 4 HP

formation resets and emergency transport.

- **Fresh Orders (1 energy):** Give an ally within 2 one shield and ready its basic Move.

- **Phase Gate (2 energy):** Blink to a free hex within 2, then shield allies adjacent to the destination for 1. Carriers blink only 1.

### Bastion · 7 HP

shield sacrifice and formation artillery.

- **Living Battery (1 energy):** Lose up to 2 of your shield. Gain that much Charge, then heal yourself for 1. Requires shield.

- **Siege Formation (2 energy):** Hit within 3 for 1, plus 1 per adjacent shielded ally (up to +2). Spend 1 Charge to also Root the target.

### Faction spells

- **Overcharge (1 energy):** Gain 2 Charge. Give yourself 1 shield.

- **Shared Discharge (2 energy):** Spend 2 Charge. Hit within 3 for 3. Mark each other enemy adjacent to it.

- **Shield Grid (2 energy):** Spend 1 Charge. Give every ally within 2 two shield.

- **Emergency Vent (1 energy):** Lose up to 2 of your shield, gaining that much Charge. Push every adjacent enemy 1 hex away. Requires shield.

- **Recalibrate (1 energy):** Give an ally within 2 one shield. Remove its Spores and Mark and ready its basic Jab.

- **Rail Lance (2 energy):** Spend 1 Charge. Hit within 3 for 2, plus 1 if another shielded ally is adjacent to you.

## The Bloom — Aliens

Spores persist on enemies (cap 3) until consumed, cleansed, or knocked out. Once per command, a primary hit on a spored enemy heals the most wounded Bloom ally within 2 of the attacker for 1. Ties use unit name order. Spread spores, then cash them in.

### Vesper · 5 HP

spore seeding and spreading.

- **Spore Needle (1 energy):** Hit an enemy within 3 for 1, then add 2 Spores.

- **Contagion (2 energy):** Choose a spored enemy within 3. Add 1 Spore to it and 2 to every enemy adjacent to it.

### Mycel · 6 HP

colony healing and growth.

- **Mycelial Web (1 energy):** Heal each ally within 2 for 1. Allies adjacent to a spored enemy also gain 1 shield.

- **Accelerated Growth (2 energy):** Add 1 Spore to every already spored enemy anywhere. Give each ally within 2 one shield.

### Leech · 5 HP

draining infections into team healing.

- **Colony Drain (2 energy):** Hit within 2 for 1 + its Spores (max 4). Heal the most wounded ally within 2 for the health damage dealt. Spores remain.

- **Harvest Host (1 energy):** Consume all Spores on an enemy within 2. Heal each ally within 2 for that amount.

### Oracle · 4 HP

long range infection and hand cycling.

- **Shared Vision (1 energy):** Add 1 Spore and Mark an enemy within 3. Draw a card.

- **Foretold Rupture (2 energy):** Consume all Spores within 3. Hit that enemy for 1 + twice the Spores consumed.

### Wisp · 4 HP

blink courier and spore ambush.

- **Rift Step (1 energy):** Blink to a free hex within 2. Add 1 Spore to every adjacent enemy. Carriers blink only 1.

- **Veil Escort (1 energy):** Give an ally within 2 two shield. Remove its Spores and Mark.

### Brood · 6 HP

spore fields and colony volleys.

- **Brood Pool (1 energy):** Place a spore field on a free hex within 2. The next enemy entering gets 2 Spores; expires after 2 of your turns.

- **Brood Chorus (2 energy):** Hit an enemy within 2 for 1 + the number of allies adjacent to it (max +2). Add 1 Spore.

### Thorn · 6 HP

root control and infected punishment.

- **Tendril Snare (2 energy):** Hit within 2 for 1 and Root the enemy through its next turn. Root blocks walking and blink, not pushes or swaps.

- **Barbed Signal (1 energy):** Hit within 3 for 1. If already spored, hit for 3 instead.

### Maw · 7 HP

close range infection finisher.

- **Devour (2 energy):** Consume all Spores on an adjacent enemy. Hit for 2 + consumed Spores. Heal yourself for 2.

- **Feeding Tendril (1 energy):** Pull an aligned enemy within 3 up to 2 hexes closer. Add 1 Spore.

### Prism · 5 HP

infection ricochet and shields.

- **Splinter Ray (2 energy):** Hit within 3 for 2. Bounce for 1 to each other spored enemy within 2 of the target.

- **Crystal Symbiosis (1 energy):** Give an ally within 2 one shield + 1 per spored enemy (max 3 total).

### Molt · 6 HP

sacrificial healing and mutation.

- **Shed Skin (1 energy):** Lose 1 health (cannot knock yourself out), heal every other ally within 2 for 2 and cleanse them.

- **Adaptive Carapace (2 energy):** Give yourself 2 shield. Add 1 Spore to each adjacent enemy and ready your basic Jab.

### Nexus · 5 HP

position exchange and colony amplification.

- **Colony Fold (1 energy):** Swap with an ally within 2. Both gain 1 shield. Carrier swaps require adjacency and core travel.

- **Colony Awakening (2 energy):** All allies within 2 gain 1 Power for their next hit this turn. Add 1 Spore to all already spored enemies.

### Eclipse · 4 HP

infection detonation and area denial.

- **Spore Nova (3 energy):** Consume all Spores on enemies within 2. Each takes 1 + twice its consumed Spores. Uninfected enemies are untouched.

- **Dark Bloom (1 energy):** Place a spore field on a free hex within 3. Gain 1 shield. Field gives 2 Spores to the next entering enemy.

### Faction spells

- **Seed the Host (1 energy):** Add 2 Spores to an enemy within 3.

- **Bloom Again (1 energy):** Add 1 Spore to every already spored enemy anywhere. Heal yourself for 1.

- **Host Rupture (2 energy):** Consume all Spores within 2. Hit that enemy for 2 + consumed Spores.

- **Root Network (2 energy):** Choose a spored enemy within 2. Root it through its next turn and give yourself 1 shield.

- **Spore Communion (1 energy):** Give an ally within 2 one shield for each spored enemy (max 3). Heal it for 1. Requires a spored enemy.

- **Miasma (2 energy):** Add 1 Spore and deal 1 damage to every enemy within 2.

## The Bramblefolk — Squirrels

Start with 2 shared Acorns (cap 6). Your first ordinary move each turn gathers 1 Acorn. Spend the shared stash on spells; pack attacks reward nearby allies. Forced movement does not forage.

### Pip · 4 HP

stash gathering and agile escapes.

- **Scamper (1 energy):** Move up to 2 hexes through allies, then gather 1 Acorn in addition to Forage.

- **Pocket Sand (1 energy):** Spend 1 Acorn. Hit an adjacent enemy for 2, then push it 1 hex away if clear.

### Hazel · 5 HP

shared food and team recovery.

- **Autumn Harvest (1 energy):** Gather 2 Acorns. Heal an ally within 2 for 1.

- **Forest Feast (2 energy):** Spend 2 Acorns. Heal each ally within 2 for 2 and give them 1 shield.

### Bramble · 7 HP

durable pack anchor.

- **Briar Wall (1 energy):** Give an ally within 2 two shield. If another ally is adjacent to it, gather 1 Acorn.

- **Pack Stampede (2 energy):** Spend 2 Acorns. Hit within 2 for 2 + allies adjacent to the target (max +2), then push it 1 hex if aligned.

### Flint · 5 HP

explosive acorns and ranged pressure.

- **Slingshot (1 energy):** Hit within 3 for 1, plus 1 if your stash has at least 3 Acorns. No Acorns spent.

- **Acorn Bomb (2 energy):** Spend 2 Acorns. Hit within 3 for 2 and all other enemies adjacent to it for 1.

### Tuck · 5 HP

stash conversion and shield theft.

- **Highway Robbery (1 energy):** Steal up to 2 shield from an adjacent enemy into yourself. Gather 1 Acorn.

- **Ransom (2 energy):** Spend 3 Acorns. Hit an enemy within 2 for 4.

### Willow · 5 HP

pack support and safe paths.

- **Safe Trail (1 energy):** Give an ally within 2 one shield and ready its basic Move. Gather 1 Acorn.

- **Rally the Drey (2 energy):** Spend 2 Acorns. Give each ally within 2 one Power for its next hit this turn, then heal them for 1.

### Scout · 4 HP

reconnaissance and flank finishing.

- **Trail Signs (1 energy):** Mark an enemy within 3. Gather 1 Acorn and draw a card.

- **Pack Ambush (2 energy):** Hit within 2 for 2 + 1 per ally adjacent to the enemy (max +2). Gather 1 Acorn if it is knocked out.

### Burrow · 5 HP

tunnels and hidden traps.

- **Tunnel Hop (1 energy):** Blink to a free hex within 2. Spend 1 Acorn if available to gain 1 shield. Carriers blink only 1.

- **Bramble Trap (1 energy):** Spend 1 Acorn. Place a trap on a free hex within 3. The next enemy entering takes 2 damage. Expires after 2 of your turns.

### Oak · 7 HP

guarding the pack and siege attacks.

- **Under the Boughs (2 energy):** Give each ally within 1 two shield. Gather 1 Acorn for each other ally shielded.

- **Oaken Ram (2 energy):** Spend 1 Acorn. Hit an adjacent enemy for 3, push it 1 hex and gain 1 shield.

### Nib · 4 HP

machine gun acorns and stockpiling.

- **Secret Cache (1 energy):** Gather 3 Acorns. Give yourself 1 shield.

- **Stash Volley (2 energy):** Spend all Acorns (minimum 1). Hit an enemy within 3 for 1 + Acorns spent (max 5 damage).

### Maple · 5 HP

pack swaps and food shields.

- **Branch Exchange (1 energy):** Swap with an ally within 2. Gather 1 Acorn. Carrier swaps require adjacency and core travel.

- **Emergency Pantry (1 energy):** Spend 1 Acorn. Heal an ally within 2 for 2, remove its Spores and Mark, and give it 1 shield.

### Kingnut · 6 HP

pack commander and grand finale.

- **Royal Decree (1 energy):** Gather 1 Acorn. An ally within 2 gains 1 Power for its next hit this turn and readies its basic Jab.

- **Crown Volley (3 energy):** Spend 3 Acorns. Hit every enemy within 2 for 3. Give all adjacent allies 1 shield.

### Faction spells

- **Deep Forage (1 energy):** Gather 2 Acorns. Give yourself 1 shield.

- **Nut Barrage (2 energy):** Spend 2 Acorns. Hit within 3 for 3.

- **Pack Picnic (1 energy):** Spend 1 Acorn. Heal each ally within 1 for 2.

- **Pincer Attack (2 energy):** Hit within 2 for 1 + 1 per ally adjacent to the target (max +2). Gather 1 Acorn.

- **Second Wind (1 energy):** Spend 1 Acorn. Ready an ally’s basic Move and Jab within 2. Give it 1 shield.

- **Stash Defense (2 energy):** Spend 2 Acorns. Give each ally within 2 two shield.

## Neutral spells

- **Dash (1 energy):** Move any friendly robot up to 2 hexes. This is separate from its basic Move. Pickup ends movement. The core can travel only 2 total hexes per turn.

- **Crossfire (1 energy):** Deal 2 damage to an adjacent enemy, or 3 if another ally is also adjacent to that enemy.

- **Shove (1 energy):** Push an adjacent enemy one hex directly away. Require a legal destination. No damage.

- **Swap (1 energy):** Swap with an ally within 2, with line of sight. If either carries the core, require adjacency.

- **Formation (1 energy):** Gain 1 shield, or 2 if you are adjacent to another ally. Link sharing can trigger.

- **Scramble (1 energy):** Strip 1 shield from an enemy within 3, then Mark it.

- **Overload (2 energy):** Deal 2 damage to an enemy within 3, or 3 if it is Marked. The Mark stays in place.

- **Field Repair (2 energy):** Heal a friendly robot within 2 for 2, then give it 1 shield. Require missing health.

- **Purge (1 energy):** Remove Mark from an ally within 2, then give it 1 shield. If a Mark was removed, give 2 shield instead.

- **EMP Field (2 energy):** Target a visible hex within 2. Each enemy on that hex or adjacent to it loses up to 2 shield and becomes Marked.

## Design inspiration

Original factions, characters, wording and art. The faction systems take broad inspiration from resource engines, counter growth and cooperative creature strategies in card games. See Wizards’ [mechanics overview](https://magic.wizards.com/en/news/feature/modern-horizons-mechanics-2019-05-31) for proliferate and convoke; RELAY uses its own rules and has no affiliation with Magic: The Gathering.

## Saves and balance

The expansion uses relay.match.v3 and named decks use relay.decks.v3. Previous v0.2 match data remains separately stored under relay.match.v2 and is not silently interpreted using changed content. New matches are required for the expansion. Unit stats and spell balance are a playable first pass, not competitive balance certification.
