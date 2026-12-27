# General Assault paired study

Main 9df0038, server edge bot, Standard, paid deployment, equal level 3. The four validated league recipes are Robots First Steps, Bloom Signal, Squirrels Easy and Frost Hail with their own generals. This isolates the opening rule at equal training. It does not estimate human win rates, browser planner performance or the full ranked deck pool.

## What to try next

Keep ranked reply compensation for now. Test it in ordinary games before changing faction numbers. In matched games it reduced first-player wins by **10.6 percentage points** (approximate 95% interval -18.2 to -3.0). South won 47.5% ordinary and 49.4% ranked. Retest ranked Robots against Bloom with more independent seeds and different rosters before attributing the gap to a faction. No rules or decks changed.

| Baseline | Ordinary | Ranked |
| --- | ---: | ---: |
| First wins / 320 | 190, 59.4% (53.9–64.8) | 156, 48.8% (42.9–54.6) |
| Draws / cap endings | 0 / 0 | 0 / 0 |
| First positive non-self damage, median (p10–90) | 6 (5–8) | 6 (5–7) |
| First general damage | 11 (5–18) | 11 (5–18) |
| Player turns including final attack | 25 (20–30) | 25 (21–30) |
| Opener / reply dead hands | 258 / 258 | 258 / 247 |
| Opener / reply hands with one legal card name | 41 / 41 | 41 / 42 |
| Opener / reply casting any card | 44 / 44 | 44 / 0 |

Each hand column has 320 opportunities per role. Dead means zero legal printed plays immediately after the bot's first deployment, before cycling, moving or deploying again. Energy and missing actors count. This is conditional on the chosen deployment. All four factions always opened Patch, Vesper, Hazel and Icicle respectively. Ordinary replies matched those choices. Ranked replies always deployed Ram, Leech, Hazel and Hail respectively. Hazel always followed with Dart. No illegal deployment was reproduced. Test a planner that compares affordable deploy-plus-card sequences before changing starting energy. Ranked replies passed up 73 hands with a legal play, though legality alone does not imply value.

In **180/320 games per rule** both sides simply deployed, cycled and ended their first turns. In ordinary Crosscut 310517, North Hazel and South Vesper both discarded Repair with no playable card. In ranked Depot 310002, North Vesper and South Leech both cycled Colony Drain. Damage waited until player turn 9, general damage until 22 of 26. These are repetitive bot choices, not proof of forced human lines.

## Non-mirror wins

Percent for the named faction or first faction of the pair, approximate 95% intervals. Each faction has 120 games per rule, each pairing 40. Mirrors add 20 games per faction per rule to seat and pacing estimates.

| Faction | Ordinary | Ranked |
| --- | ---: | ---: |
| Robots | 52.5 (43–62) | 59.2 (49–69) |
| Bloom | 45.0 (36–54) | 47.5 (36–59) |
| Squirrels | 51.7 (41–62) | 44.2 (35–54) |
| Frost | 50.8 (42–60) | 49.2 (39–59) |
| Robots v Bloom | 52.5 (39–66) | 70 (52–89) |
| Robots v Squirrels | 57.5 (34–81) | 62.5 (45–80) |
| Robots v Frost | 47.5 (32–63) | 45 (25–65) |
| Bloom v Squirrels | 42.5 (22–63) | 60 (39–81) |
| Bloom v Frost | 45 (27–64) | 52.5 (31–74) |
| Squirrels v Frost | 55 (37–74) | 55 (39–71) |

Ten distinct seed blocks per pairing, two per map. Each block crosses both starting sides, both physical assignments for distinct decks and both openings. Draw streams follow engine seats. Intervals cluster residuals by seed with a finite cluster correction and multiplier 2.262 for ten blocks, 2 otherwise. The opening difference uses within-game pairs. Descriptive, unadjusted for multiple comparisons. Mirror game outcomes count once.

## Bot regressions and replication

On d179184 both tactical fixtures picked Patch's remote jab. One left a one-health general exposed to Zip, the other ignored a three-damage flanked Crossfire win. Standard and above now prioritize probing direct lethal attacks and reward verified removal of a visible lethal jab threat. This is a public-board heuristic, not exhaustive threat search. The existing Matriarch energy and Colony Drain test passed. All 64 matched follow-up games retained their winners and lengths. No population improvement inferred.

Use Node 22.17.1. For baseline use d179184 in isolation, for the follow-up use this branch. Run one command at a time. Use fresh output paths per revision because the runner resumes an existing prefix. The first 20 baseline games were the pilot. Every game checks invariants after each order and deep-compares full replay.

    node tools/assault-study.mjs pilot.jsonl 20
    node tools/assault-study.mjs pilot.jsonl 640
    node tools/assault-summary.mjs pilot.jsonl
    node --test --test-concurrency=1 --test-name-pattern="one energy|flanked|Matriarch|Server routes|Winter Pass|All twelve" tests/assault-tactics.test.mjs tests/edge-bot-authority.test.mjs
    node tools/assault-study.mjs followup.jsonl 64
    node tools/assault-journeys.mjs 60 1

Raw [baseline](assault-base.jsonl), [follow-up](assault-after.jsonl) and [progression findings](assault-journeys.md).
