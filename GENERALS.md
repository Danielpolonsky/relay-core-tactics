# RELAY v0.6 — General Assault

Four crew units plus one general per side, 61 hexes, 36 crew units with individual health/Move/Jab stats, three faction generals, and 100 cards. Core Heist remains a separate mode with three-unit teams on 37 hexes.

## Win and turn rules

Defeat the rival general. Each general begins with 12 health; health damage is permanent. Direct healing rejects the general, and team healing, Symbiosis, Link healing and Siphon healing skip it. Generals can receive at most 2 shield; crew shields still cap at 3. General defeat ends the match after the current command resolves. Generals never respawn. Crew miss their next three full own turns and return on the fourth, at their original slot or the nearest available rear tile.

Each player receives 2 energy on their first own turn, then 3, 4, 5, and 6 on subsequent own turns, capped at 6. Unspent energy does not carry over. Both seats use this same curve regardless of initiative. All five friendly units share that energy. Each unit has one basic Move and one basic Jab per turn, each costing 1 energy without a card. Basic Move travels up to the unit’s Move stat (shorter paths allowed); Jab hits an adjacent enemy for its Jab stat before existing Power/Momentum/shield rules. Spells use their printed movement/damage values instead of multiplying by base stats. Printed movement is separate from basic Move.

Choose four different units from one faction. Their eight signature spells plus six chosen faction/neutral spells form a 14-card deck; maximum two copies per chosen spell. The faction general is added separately and does not take a crew slot or add cards. End turn to refill to five cards; cycle one card free per turn. The six original practice puzzles still use the Heist setup.

Generals move one hex per basic Move and must stay in their shaded home zone (the back two rows). They can Jab and use their faction command once per turn. They spend shared energy for all actions. Generals cannot cast crew cards, be pushed/pulled, or be swapped. Crew can heal, shield, buff and displace each other normally. Enemy direct effects on generals require an attacker within 2 hexes with line of sight. Area/chain damage and global infection cannot bypass that approach range; already placed traps can damage a general entering their hex. Units do not block ranged line of sight; crates do.

At 64 completed player turns, remaining general health decides; equal health is a draw, regardless of shields or surviving crew. There is no real-time turn timer.

## Faction generals

- **Mechanarch (robots)** — 12 health, Move 1, Jab 2. **War Protocol:** Spend 1 Charge and 2 energy. Give a crew ally within 4 one shield and Power +1 for its next hit this turn. Once per turn.

- **Matriarch (aliens)** — 12 health, Move 1, Jab 1. **Royal Infection:** Spend 1 energy. Add 2 Spores to an enemy within 3 and heal the most wounded Bloom crew ally within 3 for 1. Once per turn. Enemy generals still require distance 2.

- **King Briar (squirrels)** — 12 health, Move 1, Jab 2. **Breakthrough Order:** Spend 1 Acorn and 1 energy. Give a crew ally within 4 one shield and ready its spent basic Move. Each unit can receive one bonus Move per turn. Moving still costs energy. Once per turn.

## Crew stats

| Faction | Unit | Health | Move | Jab | Role |
|---|---|---:|---:|---:|---|
| robots | Patch | 5 | 1 | 1 | shield theft and repairs |
| robots | Coil | 7 | 1 | 2 | durable protector |
| robots | Loom | 5 | 1 | 1 | formation support |
| robots | Spark | 5 | 2 | 1 | mark setup |
| robots | Fuse | 4 | 1 | 1 | area damage |
| robots | Glint | 5 | 2 | 1 | target finishing |
| robots | Zip | 4 | 3 | 1 | objective runner |
| robots | Hook | 6 | 1 | 2 | displacement |
| robots | Rook | 6 | 1 | 3 | close-range duelist |
| robots | Volt | 4 | 1 | 1 | charge engine and chain discharge |
| robots | Relay | 4 | 3 | 1 | formation resets and emergency transport |
| robots | Bastion | 8 | 1 | 3 | shield sacrifice and formation artillery |
| aliens | Vesper | 4 | 2 | 1 | spore seeding and spreading |
| aliens | Mycel | 6 | 1 | 1 | colony healing and growth |
| aliens | Leech | 5 | 2 | 1 | draining infections into team healing |
| aliens | Oracle | 3 | 1 | 1 | long range infection and hand cycling |
| aliens | Wisp | 3 | 3 | 1 | blink courier and spore ambush |
| aliens | Brood | 6 | 1 | 2 | spore fields and colony volleys |
| aliens | Thorn | 6 | 1 | 2 | root control and infected punishment |
| aliens | Maw | 8 | 1 | 3 | close range infection finisher |
| aliens | Prism | 4 | 2 | 1 | infection ricochet and shields |
| aliens | Molt | 4 | 1 | 1 | sacrificial healing and mutation |
| aliens | Nexus | 4 | 2 | 1 | position exchange and colony amplification |
| aliens | Eclipse | 3 | 1 | 1 | infection detonation and area denial |
| squirrels | Pip | 3 | 3 | 1 | stash gathering and agile escapes |
| squirrels | Hazel | 5 | 1 | 1 | shared food and team recovery |
| squirrels | Bramble | 7 | 1 | 2 | durable pack anchor |
| squirrels | Flint | 4 | 2 | 1 | explosive acorns and ranged pressure |
| squirrels | Tuck | 5 | 2 | 2 | stash conversion and shield theft |
| squirrels | Willow | 4 | 2 | 1 | pack support and safe paths |
| squirrels | Scout | 3 | 3 | 1 | reconnaissance and flank finishing |
| squirrels | Burrow | 4 | 2 | 1 | tunnels and hidden traps |
| squirrels | Oak | 8 | 1 | 3 | guarding the pack and siege attacks |
| squirrels | Nib | 3 | 2 | 1 | machine gun acorns and stockpiling |
| squirrels | Maple | 5 | 2 | 1 | pack swaps and food shields |
| squirrels | Kingnut | 6 | 1 | 2 | pack commander and grand finale |

## Mode compatibility and saves

Core Heist keeps its three-unit, 12-card decks and original board and core rules, with the new five-card hand, 2-to-6 energy curve, and longer cooldown. New Move/Jab/health values apply in both modes. A core carrier still moves only one hex per command regardless of its base speed, sharing two ordinary travel points per turn; pickup exhausts that travel. Zip’s Snatch changes in Assault to move up to three hexes and gain one shield, without needing a core. Its alternate text appears in the match.

The workshop filters decks to the selected mode’s team size. Existing three-unit named decks remain available in Heist; four-unit decks are saved alongside them. New matches save to relay.match.v6. Previous match data under v2/v3/v4 remains stored separately, and is not resumed with changed stats. Start a fresh match for this update.

## Validation and playtesting

See TESTING.md for current rules/browser verification and sample matches. See BALANCE.md for the v0.6 balance changes.

## v0.6 faction and reset rules

**The Circuit:** Start with 1 Charge (cap 5). The first actual shield gain from a spell or general command each team turn generates 1 shared Charge. Spend it on Circuit spells. Link shares shields, Pulse chains Marks, and Drive rewards movement.

**The Bloom:** Spores persist on enemies (cap 3) until consumed, cleansed, or knocked out. A primary hit on a spored enemy can heal the most wounded Bloom crew ally within 3 for 1: once per command and at most twice per team turn. Spread infections, then consume them for a burst.

**The Bramblefolk:** Start with 2 shared Acorns (cap 6). The first two different squirrel crew units to make an ordinary move each team turn gather 1 Acorn each. Repeated moves by the same unit and forced movement do not gather extra. Spend the stash on pack spells.

Reset effects can ready each unit’s spent basic Move once more and spent basic Jab once more per turn, shared across sources. Printed movement and attack spells remain separate. See FACTIONS.md for every current spell.
