# Crew deployment and limited lives

Normal matches start with crew in reserve. General Assault starts with each faction's general on the board; Core Heist starts with both crews in reserve. Open **Reserves** to inspect the units and pay for deployment. No crew card needs to be drawn to deploy a unit.

Each of the 57 crew has an individually authored `deploymentCost` in `dist/content.json`, from 1 to 4 energy. Prices consider health, movement, attack, range, passive abilities, personal spells and faction utility. These are initial playtest prices, not a claim of established balance. Every starter deck includes at least one unit affordable with the existing 2-energy opening. The normal energy curve remains 2, 3, 4, 5, then 6; deployment, movement and spells share that budget.

A deployment places the unit at full health on a free rear home hex, preferring its original starting position. If that position is occupied, another free home hex is used. The unit can act immediately if energy remains. Deployment does not spend or draw a spell card. Personal spell cards show their own cast cost separately from their owner's deployment cost.

Each crew member can enter play twice:

1. Pay its deployment cost to bring it into play for the first time.
2. After its first knockout, pay the same cost to redeploy it once, from the start of its next own turn. It returns at full health with statuses cleared. Waiting never returns it for free.
3. Its second knockout is permanent. No payment, cooldown or card can redeploy it again.

Generals start deployed, never pay a deployment cost and never return after defeat. Deployment does not change deck construction, deck size or spell costs. Permanent owners' personal cards remain unusable and can be cycled using the existing free cycle.

Core Heist ends if a crew loses all its remaining lives. If both Assault crews are permanently eliminated, remaining general health decides the outcome immediately, with equal health producing a draw. This avoids passing empty turns until the existing turn limit.

The rules engine validates all deployments, including team ownership, remaining lives, next-turn availability, energy and free home space. Friend rooms use the same engine and only accept authoritative deployments. Bots search legal deployments and value reserves and permanent losses. Saves and replays retain deployment counts and eligibility.

Prepared tutorial and puzzle positions retain their authored starting armies and classic return countdowns. The engine exposes `deploymentMode: 'paid'` for normal matches and defaults to `'classic'` for these authored positions and existing rule fixtures. Normal game starts and friend rooms explicitly select paid deployment.

The content fingerprint changes with unit prices, so start a new match after updating. Saved deck lists remain compatible.

## Initial unit prices

### The Circuit

| Crew | Deploy / redeploy energy |
| --- | ---: |
| Patch | 1 |
| Architect | 2 |
| Fuse | 2 |
| Loom | 2 |
| Sentinel | 2 |
| Spark | 2 |
| Volt | 2 |
| Zip | 2 |
| Coil | 3 |
| Glint | 3 |
| Hook | 3 |
| Ram | 3 |
| Relay | 3 |
| Rook | 3 |
| Bastion | 4 |

### The Bloom

| Crew | Deploy / redeploy energy |
| --- | ---: |
| Grafter | 2 |
| Molt | 2 |
| Mycel | 2 |
| Nexus | 2 |
| Oracle | 2 |
| Vesper | 2 |
| Wisp | 2 |
| Brood | 3 |
| Eclipse | 3 |
| Leech | 3 |
| Prism | 3 |
| Stalker | 3 |
| Thorn | 3 |
| Carapace | 4 |
| Maw | 4 |

### The Bramblefolk

| Crew | Deploy / redeploy energy |
| --- | ---: |
| Dart | 1 |
| Pip | 1 |
| Burrow | 2 |
| Flint | 2 |
| Hazel | 2 |
| Maple | 2 |
| Nib | 2 |
| Scout | 2 |
| Scrapper | 2 |
| Waykeeper | 2 |
| Willow | 2 |
| Bramble | 3 |
| Tuck | 3 |
| Kingnut | 4 |
| Oak | 4 |

### The Rimebound

| Crew | Deploy / redeploy energy |
| --- | ---: |
| Drift | 2 |
| Flurry | 2 |
| Glaze | 2 |
| Icicle | 2 |
| Meltwick | 2 |
| Sleet | 2 |
| Snowcap | 2 |
| Hail | 3 |
| Hoarfang | 3 |
| Whiteout | 3 |
| Permafrost | 4 |
| Rimeguard | 4 |

