# RELAY implementation verification

Verified October 27, 2026. This report covers the actual game implementation, separately from the earlier design-package validation.

## Automated rules

**45 tests passed** with Node's built-in test runner. They exercise all six original tutorial fixtures, deck composition and validation, first-player energy, atomic rejection, fallback commands from knocked-out signatures, cycle/shuffle conservation, turn-end draws, movement obstruction and ally crossing, carrier limits, swaps and forced movement, line-of-sight symmetry, shield absorption/caps/sharing, Pulse chains and retargeting, committed area damage after actor death, Momentum, Mark expiry, healing/cleanse restrictions, extraction timing/interruption, core respawn/pickup, knockout returns, turn caps, replay determinism, legal-action availability for all 28 card definitions, and bot independence from opponent hidden cards.

## Complete matches

Six deterministic bot-versus-bot matches completed: Easy and Standard on each of Atrium, Depot, and Crosscut. Every command passed state invariants, every match ended by banking two cores, and replaying every recorded command reproduced the final state. There were 213 commands in total and 8–12 completed player turns per match. These are small regression samples, not balance or strength measurements. Details are in `selfplay-results.json`.

## Browser interaction

Checked in headless Microsoft Edge (Chromium), using the actual buttons, cards, tiles, and worker:

- All six practice puzzles completed through the UI, including multi-target Mark, secondary/echo damage, Siphon recipient selection, forced extraction interruption, Handoff, banking after a rival reply, and a Momentum knockout.
- Custom three-robot crew saved, selected, and used on Depot.
- Reload/resume restored the exact saved state.
- Undo restored the exact previous state and four-card hand.
- The browser worker opponent played and ended its turn, returning control to the player.
- Replay viewing preserved the saved match.
- Pass-and-play hid cards behind the handover screen and revealed four only after Ready.
- Responsive layouts at 360 and 390 pixels had no horizontal page overflow. Desktop layouts were checked at 1365 and 1440 pixels.
- No JavaScript page errors in these interaction runs.

## Offline deliverable

The generated standalone `RELAY.html` was opened directly from disk with the browser's networking disabled. It loaded its bundled fonts, art, code and lessons, completed a bot turn, and returned a four-card player hand. It issued **zero HTTP requests** and produced no JavaScript page errors in that test. It includes a classic inline worker so file-origin browser restrictions do not prevent the opponent from loading.

## Limits

Human fun, balance, long-term retention, real-device touch ergonomics, Safari/iOS behavior, Android browser behavior, and app-store packaging are not validated by these tests. Online multiplayer and server-side hidden-information security are not implemented. The game is a complete local playtest version, with bot play and trusted pass-and-play.
