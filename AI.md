# AI opponents

RELAY has five solo difficulties in both General Assault and Core Heist. Select one in match setup; the choice is remembered for the next setup and stored with the match. Existing `standard` saves display as **Normal**. The tutorial still leads into Easy.

| Level | Planning | Candidate turn endings | Possible enemy hands |
| --- | --- | ---: | ---: |
| Very Easy | One action; sometimes picks a weaker purposeful option | 6 | No reply search |
| Easy | Up to two actions | 3 | No reply search |
| Normal | Up to six actions, then an enemy turn | 3 | 1 |
| Hard | Wider turn and reply searches, plus one action of its following turn | 4 | 2 |
| Nightmare | Widest search, enemy replies, then up to three actions of its following turn | 4 | 3 |

Nightmare uses the strongest search available in this release. It is not a solved-game opponent and does not guarantee perfect play or an unbeatable result. Unknown cards, limited search and imperfect position evaluation still matter. It can take longer to think, especially in crowded positions with construction cards. Real-phone performance and human difficulty calibration require playtesting.

## Planning and fairness

`dist/bot.js` ranks candidate turns with the shared deterministic rules engine. Separate objective evaluations consider permanent general damage or extraction, unit health, attack reach, crew losses, cold, evolution, resources, infrastructure and vulnerability. Diverse first orders remain in the search so preparation is not immediately discarded. Normal and above simulate enemy turns against candidate endings; Hard and Nightmare weigh the average and worst sampled outcome. Hard checks one action after the reply; Nightmare checks a longer continuation. This helps judge temporary setbacks against the opportunity to respond. These are bounded heuristic searches, not exhaustive minimax or a trained model.

Search uses the board, public crew identities, public discard/attached cards, the bot's current hand and its own known deck composition. `createSearchState` replaces private enemy cards with hypothetical faction/neutral cards, includes personal spells implied by the public crew, and respects the common-card copy limit. It randomizes its own remaining draw order. Real RNG, hidden enemy definitions, private card assignment and history are excluded. Seeds depend only on information the bot may use, so changing hidden cards or draw ordering cannot change a decision.

A root plan cannot spend a card it has not drawn yet. The worker replans after an actual draw or cycle. Simulated replies and following turns can use sampled cards; these model possibilities, not the real future. Sampling does not model a human's habits or infer their whole deck from earlier shuffled discards.

## Runtime and compatibility

The worker reuses the chosen action sequence between animations. It checks the expected visible state, validates every next order, and discards its plan on draws, cycles, changed positions, undo, a new turn, or difficulty changes. Visible piece lists are reused within each evaluation, without retaining stale lists between calls. Fixed work budgets keep uncached decisions reproducible; a complete action expansion may exceed the nominal budget. Root beam widths are 1 / 2 / 5 / 8 / 12. Root candidate budgets are 300 / 700 / 1,800 / 2,600 / 3,600. Reply budgets for Normal / Hard / Nightmare are 300 / 400 / 600 per candidate and sampled hand; continuations use 150 / 300 candidates for Hard / Nightmare. These limits bound search work rather than promise a device-independent response time.

`legalActions(..., {withStates:true})` returns validated `{action,state}` pairs, allowing search to reuse the states already created during validation. Existing callers still receive commands. There are no rule, content-fingerprint, save-schema or deck changes. The offline builder embeds the same planner and worker. The service-worker release cache changes atomically. If browser workers fail, the UI falls back to the lighter Easy search.

## Verification

```sh
npm test
node tests/bot-browser.cjs
node tests/bot-browser.cjs --offline
node tests/spotlight-browser.cjs
node tests/pwa-update-browser.cjs
node tests/bot-selfplay.mjs
node tests/bot-selfplay.mjs --pair=standard,easy --objective=heist --seeds=2
```

Browser tests require the optional Playwright installation described in TESTING.md and a running `npm start` server for hosted tests. Bot browser checks exercise all five profiles in both objectives at desktop and phone sizes, including real replies from the bundled offline worker. Tactical tests cover winning moves, movement preparation, a losing counterattack, extraction interruption, hidden-information independence, input immutability, sampling, cache invalidation and validated successors.

Self-play uses identical decks and switches each difficulty between South and North. Every action is invariant-checked and each completed game must replay exactly. JSON reports in `artifacts/` record content/source fingerprints, seeds, outcomes and timing. Use `--baseline=<git SHA>` to compare against an older revision's Standard bot. Selected automated matches are correctness and calibration evidence; they do not prove faction balance, universal difficulty ordering, or human win rates.

## Paid deployment calibration (October 29, 2026)

The difficulty levels were originally calibrated with classic (free-return) matches. After paid deployment became the normal rule, `node tests/deployment-calibration.mjs --pair=<strong>,<weak> --games=8 [--objective=heist] [--mode=classic]` measures paid matches: mirrored decks across all four factions, alternating seats, with deployment timing, unspent energy, idle affordable reserves, paid returns, permanent losses and think time.

**Problem found:** every reserve unit × every free home hex was a separate search branch (up to ~40). That slowed the bots (single decisions up to ~7 s for Normal and ~16 s for Hard on a shared 2-core server) and spent their fixed search budget on near-identical deployments, so Easy and Very Easy played the same (4–4).

**Change:** `legalActions` accepts an optional `deployHexes(s, unit, hexes)` filter. The bot's search (`deployChoices`) considers at most three hexes per reserve unit: its usual slot, the hex nearest the objective, and the hex nearest its own general. Rules and the player's choices are unchanged. Very Easy's deliberate near-best mistakes stay deployments when deploying is best, so it never skips its crew.

**Results after the change (General Assault, paid, 8 games per pair):**

| Pair | Result for the stronger level | Slowest decision (stronger / weaker) |
| --- | --- | --- |
| Easy vs Very Easy | 6–2 | 0.4 s / 0.2 s |
| Normal vs Easy | 8–0 | 2.0 s / 0.3 s |
| Hard vs Normal | 7–1 | 4.3 s / 2.0 s |
| Nightmare vs Hard | 6–2 | 10.4 s / 4.6 s |

All levels deploy all crew, leave essentially no energy unspent in Assault, never end a turn with an affordable deployable reserve unused, and redeploy on the first allowed turn. Times are server measurements; phones will be slower, especially Nightmare.

**Observations, not changed here:** paid Assault games are often short (13–20 player turns; one robot mirror ended in 8), because generals start alone and an early push is strong — a rules/balance question for playtesting. In Core Heist, bots rarely bank cores and often reach the 48-turn cap; classic-rule Heist does the same or worse (6 of 8 capped), so that is an existing Heist evaluation weakness rather than a deployment one. Normal vs Easy in paid Heist: 5 wins, 5 draws, 2 losses over 12 games.
