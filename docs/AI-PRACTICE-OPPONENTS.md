# AI Practice Opponents

Open **Battle → Custom match → AI opponents** (or the Battle settings menu's
**AI opponents** entry). Select a faction filter, select a rival's profile,
then Challenge. The current deck, General Assault/Core Heist mode, arena and
first-turn choice carry into the practice match. The roster defaults to all
20, and Surprise me chooses among the currently shown rivals.

Each rival is a fictional authored AI practice opponent, visibly marked
**AI** in the roster, profile, battle entry and match HUD. A profile includes
an illustrated crew avatar, a predefined legal 14-action-card deck, a
faction, difficulty, playstyle priorities, tactical description and a
counterplay tip. It does not simulate a human account, online status, rank,
trophies, global wins or friends. The actual device-local practice results
show only the player's real wins/draws/losses against that AI; repeated
views of an ended match do not count twice. No named AI practice match
awards collection copies, research, rank trophies or General XP.

| AI | Style | Difficulty |
|---|---|---|
| CopperRush | Opening rush | Easy |
| PatchPilot | Field medic | Very Easy |
| RelaySmith | Fortification | Hard |
| MirrorCoil | Counterpunch | Normal |
| Sparkline | Marked strikes | Normal |
| SporeScout | Infection spread | Normal |
| MawMender | Drain and recover | Easy |
| EclipseHex | Trap control | Hard |
| GlassPrism | Shield formation | Normal |
| NexusBurst | Spore finisher | Hard |
| PipPace | Fast flank | Easy |
| HazelHearth | Pack healer | Easy |
| TunnelTuck | Ambush routes | Normal |
| CrownVolley | Heavy barrage | Hard |
| AcornVault | Resource keeper | Normal |
| DriftDash | Ice runner | Easy |
| FrostLatch | Freeze control | Normal |
| IcicleEdge | Shatter hunter | Hard |
| Snowkeep | Glacier guard | Normal |
| WhiteHowl | Calculated blizzard | Nightmare |

The personas use the existing deterministic bot search and official engine:
weights on publicly observed position, crew, shields, attacks, control,
buildings, movement lanes, resources and objective progress supplement the
generic evaluation. Action bonuses come from real reducer events (such as
damage, a useful heal or a construction), not random scripted moves.
Weights are descriptive preferences, not ratings or hidden advantages.
The search still favors a terminal win; all orders are generated/validated
by the game. Enemy draw order and private card definitions remain hidden.
No collection/evolved/arena/ranked match receives a named practice persona.

QA commands:

    node --test tests/bot-opponents.test.mjs tests/bot.test.mjs
    node tests/bot-opponents-browser.cjs
    node tests/bot-opponents-perf-browser.cjs

The unit suite compares styles on identical decks, board and Easy search:
forward pressure (Dash) vs fortification (Relay Pylon) vs support
(Formation); a fast flank vs shield and central push; safe heist extraction
with alternate escort/formation orders and correct second bank; imminent
enemy extraction stopped via distinct legal interception moves. It verifies
40 actual opening turns in both modes and exact deterministic replay. These
fixtures are not a full Core Heist balance calibration; physical phone
performance and broader human playtesting remain to be measured.

Release integration: add bot-opponents.js, bot-opponent-ui.js and
bot-opponents.css to the service-worker asset manifest and refresh set
together with bot.js, app.js and index.html. Preserve the existing
progression-aware planner and use the named practice style additions only
in the legacy/untrained search path. Do not add AI profiles to human ranked
matchmaking or server-side progression settlement.
