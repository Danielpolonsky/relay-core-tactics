# RELAY v0.2 implementation verification

## v0.2.1 input and guidance fix

Reproduced the reported Patch/Siphon knockout at the center tile before changing the renderer: the rules engine correctly freed the tile, but the invisible defeated robot retained a child SVG hit area that intercepted the click.

The renderer now removes inactive robot groups entirely and recreates them when the robot returns. Robot clicks ignore inactive records defensively. Used Move and Jab actions show an explicit Used badge and a per-robot status line, and both empty-tile and occupied-robot clicks explain the used action instead of showing a generic target error.

The executable browser regression `tests/board-input.cjs` passed at desktop (1365 pixels) and phone (390 pixels): knockout, move into the vacated center, undo, reload/resume, and move again. It also verified separate Move/Jab availability, precise used-action messages on both tile and robot clicks, movement cards after a used basic Move, reset on a subsequent turn, and normal clicks after respawn. No JavaScript page errors occurred. The existing 72 rules tests also passed. Gameplay rules, save key, and content fingerprint were preserved, so existing v0.2 matches remain resumable.

Verified October 27, 2026. This report covers the actual game implementation, separately from the earlier design-package validation.

## Automated rules

**72 tests passed** with Node's built-in test runner. They cover the updated six tutorial fixtures, deck validation, opening handicap for either seat, atomic rejection, card-free basics (including with an empty hand), per-robot Move/Jab limits, extra actions granted by cards, cycle/shuffle conservation, turn-end draws, movement obstruction and ally crossing, shared two-hex core travel, pickup stopping further travel, Pass/Swap accounting, pushes/pulls, line-of-sight symmetry, shield absorption/sharing, Mark and Momentum, Pulse chains/retargeting, committed blast effects after actor death, all revised card interactions, exposed carriers, adjacent-enemy extraction interruption, core respawn, knockout returns, turn caps, replay determinism, all 28 cards' legal-action availability, and bot independence from opponent hands and future Tag draws.

## Complete matches

Six mixed-squad bot-versus-bot matches completed: Easy and Standard on each arena. Every command passed state invariants, each match ended by banking two cores, and command replay reproduced each final state. Matches lasted 16–47 completed player turns. Details are in `selfplay-results.json`.

Eight additional matches used identical squads and flipped the opening seat for each seed. The opening seat won **5**, the second seat won **3**, with **0 draws**. Matches could end at the 48-turn cap with a banked-score lead. Each command passed invariants and every replay reproduced the final state. Details are in `seat-balance-results.json`. This small, selected deterministic sample is not statistical proof of competitive balance.

Eight more matches pitted a deliberately greedy pickup-and-retreat policy against Standard, using identical squads and flipping the opening seat across four seeds. The rush policy lost **all eight**, including **all four in which it went first**. The same four first-seat rush cases won two matches under v0.1. This compares the combined rules and bot update, not the isolated contribution of any one change. Details for the final version are in `rush-balance-results.json`.

These are **22 complete matches of the final rules**. Experimental one-hex and pinned-carrier variants were rejected after testing and are not the shipped rules.

## Browser interaction

Checked in headless Microsoft Edge (Chromium), using the actual buttons, cards, tiles, and worker:

- All six updated practice puzzles completed through the UI, including multi-target Mark/draw, secondary/echo damage, Siphon recipient selection, forced extraction interruption and carrier bonus damage, card-free Pass, banking after a rival reply, and a Momentum/Crossfire knockout.
- Basic Move spent one energy while preserving the exact hand, draw pile, and discard. Undo restored the exact prior state. Card selection showed no fallback-mode controls.
- Clicking a robot selected its basic Move. The three independent basic buttons remained available separately from cards.
- Custom crew building retains its existing implementation; the prior version verified saving and playing a custom three-robot crew on Depot.
- Reload/resume restored the exact saved state.
- Undo restored the exact previous state and four-card hand.
- The browser worker opponent played and ended its turn, returning control to the player.
- Replay viewing preserved the saved match.
- Pass-and-play hid cards behind the handover screen and revealed four only after Ready.
- The North-first selection received one opening energy, then handed three energy to South on the next turn.
- The final responsive layout at 390 pixels had no horizontal page overflow; desktop interaction used 1365 pixels. The previous version additionally checked 360 and 1440 pixels. Phone cards now keep consistent heights and ready-to-confirm actions have a fixed confirmation bar.
- No JavaScript page errors in these interaction runs.

## Offline deliverable

The generated standalone `RELAY.html` was opened directly from disk with the browser's networking disabled. It loaded its bundled fonts, art, code and lessons, completed a bot turn, and returned a four-card player hand. It issued **zero HTTP requests** and produced no JavaScript page errors in that test. It includes a classic inline worker so file-origin browser restrictions do not prevent the opponent from loading.

## Limits

Human fun, balance, long-term retention, real-device touch ergonomics, Safari/iOS behavior, Android browser behavior, and app-store packaging are not validated by these tests. Online multiplayer and server-side hidden-information security are not implemented. The game is a complete local playtest version, with bot play and trusted pass-and-play.
