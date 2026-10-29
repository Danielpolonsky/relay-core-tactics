# Testing

## Global keyword help and bounded mobile panels (October 28, 2026)

- Shared keyword help now covers repeated terms across the game, with 105 glossary entries including content-derived buildings, passives, commands, and evolved forms. Three new unit tests verify repeated/longest-phrase matching, content-derived definitions, abbreviations, text preservation, boundaries, and escaping. All 178 rules/server/keyword tests pass.
- `tests/keywords-browser.cjs` checks desktop and 390×844 / 320×568 phones: welcome, tutorial, disabled tutorial-card descriptions, workshop, passives, resource help, stats, rules, nested explanations, Escape/close, viewport bounds, and unchanged saves. Keyword activation does not select cards or advance tutorial orders. Browser interaction tests select card titles and crew portraits when they intend to issue an order rather than open keyword/stat help.
- `tests/mobile-panels-browser.cjs` checks 320×568, 360×640, and 390×844: tutorial Pylon inspection and active controls, all 11 buildings, powered gate/tunnel pairs, expanded card/building text, internal scrolling to action/actor buttons, bounded unit inspection, visible Cancel/Confirm, and unchanged board height. The cause was clipped overflow in the fixed-height details area plus irrelevant crew buttons taking space in building menus.
- Claude’s raised tiles, terrain slab, in-board phone score plaques, and floating knockout notices are retained. Existing tutorial, friend rooms, double-click/hold controls, and save behavior are preserved. North/South plaques stay at their corresponding home zones for both online seats. Assault, infrastructure, input shortcuts, tutorial, and two-browser friend-room checks pass on the merged UI. Both offline releases embed keyword help and the current tutorial/online modules.

## Tutorial board size and floating mobile coach (October 28, 2026)

Tutorial text no longer takes height from the arena. Desktop guidance sits in the command panel; phones use a translucent fixed coach with target avoidance, Hide / Show step, and optional explanations. Short screens can fold it automatically while choosing an order. Tutorial progress and game rules are unchanged.

The tutorial browser check now compares the board's width, height, and position with the coach visible and hidden, and hit-tests the required unit and destination before and after selection. The full flow, expandable text, hide/show, checkpoint resume, victory, starter match, and existing-save preservation are exercised at 1365×950, 390×844, 360×640, and 320×568, including the offline release. All 175 rules/server cases also pass.

## v0.9.1 synchronized release (October 28, 2026)

This release combines the completed 14-order tutorial and 51-hex Assault board with private friend rooms and the double-click/hold controls on main. All 175 rules/server tests pass (157 board/game/tutorial cases plus 18 room API cases). The full tutorial passes at desktop and phone sizes both hosted locally and in the offline build. Multiplayer and shortcut checks are recorded below; the merged release is rebuilt from its actual modules, including both tutorial.js and online.js. Netlify builds run npm test before publishing. Older sections below retain their historical version counts.

## v0.9 private friend rooms (October 28, 2026)

All 171 rules/server cases pass: the previous 153 plus 18 online interactions. tests/online-browser.cjs passes with two independent browser contexts, one at 1365px and one at 390px: invite/create/join, private deck selection and hands, real board move/double-click sync, North-side controls, turn handoff, page refresh and reconnect, a pending offline move retry, and concession observed by both players. No browser errors. Local development uses the same Request/Response handler as the production Netlify function, with a different storage adapter. Production Netlify verification is separate from these local results. The regenerated offline game still passes its bot reply/refill/no-network check.

## Guided General Assault tutorial (October 28, 2026)

- All 157 rules tests pass, including three new tutorial cases: valid fixed 14-card decks and both prepared positions, every guided order through real engine application and a general defeat, energy/card/support effects, rejected off-step commands, and serialized checkpoints. Gameplay rules and the content fingerprint are unchanged by this tutorial work.
- `node tests/tutorial-browser.cjs` and `node tests/tutorial-browser.cjs --offline` pass at 1365×950 and 390×844. Checks play all 14 orders using the normal controls (plus the optional Show me helper), exercise both waiting and active checkpoint resume, verify completion and the Easy starter match, restart/exit, and preserve an existing match byte for byte. No page errors or horizontal overflow. Offline runs make no HTTP requests.
- Both offline releases are rebuilt with the tutorial module embedded. Tutorial captures are in artifacts/tutorial-*.png. Intentional reference images are docs/screenshots/tutorial-desktop.png and tutorial-phone.png.
- Existing Assault, infrastructure, knockout/undo/input, and standalone bot/refill browser regressions also pass. Match replacement after tutorial completion requires an in-game choice; keeping or resuming an existing match preserves its save.
- Training rivals deliberately pass their replies. The final chapter explicitly loads a prepared endgame with a general already at 6/12 health. These teaching overrides do not change unit stats, action costs, targeting, construction, or victory rules. The tutorial covers one Robot starter team, not every faction mechanic; beginner comprehension still benefits from human playtesting.

## v0.8 board reshape (October 28, 2026)

At the owner's request the Assault board lost the outer hex of each of its five middle rows (rows r=-2..2), going from 61 to 51 hexes so it is narrower and can be drawn larger on phones. This is a rules/content change: CONTENT_HASH changed, so matches saved before it cannot be resumed (named decks are unaffected). npm test: 154/154 (the 61-hex assertion became 51, plus a new regression test that the removed hexes are off the board, blocked and never legal destinations). infrastructure-selfplay: six complete mirrored bot matches on the new board, every command invariant-checked and replays exact; 5 general defeats + 1 turn cap, faction wins 2/2/2, first player won 2 of 6 (see infrastructure-selfplay-results.json). Browser tests pass at 1365px and 390px.

## v0.8 UI redesign (October 28, 2026)

Rules unchanged. npm test: 153/153 pass. Browser (Chromium, 1365px and 390px): infrastructure-browser, assault-browser, board-input, pacing-browser all pass against the new UI. offline-browser passes on the rebuilt release/RELAY.html (bot turn, refill, bundled fonts, no network). factions-browser and balance-browser were already failing on v0.7 (historical content expectations) and were not changed.


- All 153 rules tests pass: 128 prior cases adapted to fixed 14-card decks and the new roster, plus 25 infrastructure cases. Every one of the 111 cards has reachable legal plays in both modes. New checks cover owner locks, attached cards, construction timing, power graph disruption, paid once-per-turn fire, repair limits, faction caps, placement, paired travel and restrictions, range/sight, Surround, effective evolution/reset, combat passives, building turn effects, decoys, husk expiry, cached path updates and the general’s one-hex limit beside caches.
- Desktop and phone browser checks (1365px and 390px) pass for the 15-unit workshop, dynamic 14-card totals, overfilled-deck correction, named deck reload, owner-only personal cards, actual construction/payment/undo/resume/activation, powered fire, dismantle/undo, ranged basics, tunnels, evolution and responsive layout. No page errors. Assault controls/results, knockout input, five-card hands, 2→6 energy and three-turn KO cooldown regressions pass.
- Older 12-card saved crews are completed to 14 on load; an invalid sibling does not discard valid saved crews. Old match storage remains untouched.
- Six complete mirrored Standard bot matches use all three new starter teams on three arenas. All 513 commands pass invariants and exact replay. All end with a defeated general (9–36 completed player turns). Robots win 2, aliens 2, squirrels 2; the opening player wins 2 of six. This small selected sample does not establish faction parity or initiative balance. The matches exercise 29 constructions, 4 paid firing actions, 4 evolutions, 2 Surround bonuses and 21 ranged basics. No tunnel travel occurred in this bot sample; dedicated rules and browser scenarios verify travel. Mean decision times are 399–996ms, peak 4179ms on this machine with concurrent simulations. Fingerprinted results: infrastructure-selfplay-results.json.
- Standalone verified offline with a real bot reply, five-card refill, bundled fonts/art, zero HTTP requests and no page errors.
- Browser scripts use tests/browser-runtime.cjs for local Playwright discovery, Windows Edge defaults or bundled Chromium on other platforms. Captures go to artifacts/ inside this project. Set RELAY_TEST_BROWSER=chromium to use bundled Chromium explicitly.

Current match key: relay.match.v7. Named decks: relay.decks.v3. Previous match keys remain separately stored. Older sections below are historical and their counts/rules refer to those versions.

# v0.6 balance validation

- All 128 rules tests pass (116 prior checks plus 12 dedicated balance cases). Current card fixtures cover all 100 spells in both modes. New cases cover movement ranges and costs, carrier limits, blink/retreat, one bonus Move/Jab per unit across reset sources, no banked reset, Symbiosis allowance/range, distinct Forage gatherers, capped healing/Nova, cleansing and stash preservation.
- Twelve mirrored bot matches cover three arenas, two difficulties and both opening seats. All 1,199 commands pass invariants, and replay exactly reproduces every final state. All twelve finish by general defeat; the first player wins six. Robots win five, aliens two and squirrels five in these selected matchups. This is a limited deterministic sample, not statistical balance validation. Alien setup decks remain a human-playtesting priority. Results: balance-selfplay-results.json; initial tuning run: balance-initial-results.json.
- Balance browser checks pass at 1365px and 390px: real three-hex Dash, one-energy payment, basic Move preserved, undo, one reset allowance, accurate preview when a further reset does nothing, used-action explanation, faction counters and no horizontal overflow or page errors. Assault builder, commands, result screen and knockout input regressions also pass. The knockout regression now scrolls its raw-coordinate click target into view before tapping on phones.
- Offline standalone is rebuilt and checked with an actual bot turn, five-card refill, bundled assets, no external HTTP requests and no page errors.

Fresh match key: relay.match.v6. Deck storage remains relay.decks.v3. Earlier match saves are retained separately.

# v0.5 pacing validation

- All 116 rules tests pass, including all prior lessons/cards and seven dedicated pacing tests. Ramps are checked for both modes and both starting seats through 2,3,4,5,6,6,6. Five-card opening/refill, card-zone conservation, spending, cap, no banking, exact three-turn KO absence on either side’s turn, status reset and six-energy bot legality are checked.
- Pacing browser tests pass on desktop (1365px) and phone (390px) in both modes: 5→4→5 hand behavior, energy spent/allowance, both players through the cap, reload/resume, real knockout countdown and absence for three full team turns followed by return on the fourth. No page errors or horizontal overflow. Prior Assault builder/controls/results and knockout input regressions pass.
- Six full deterministic Assault matches pass invariants and exact replay: 731 commands, 297 movement commands, six general defeats and no turn-cap finishes in this sample (7–44 completed player turns). Standard mean 237–315ms, peak 1402ms on this machine. Sample play does not prove balance. Results: assault-selfplay-results.json.
- Standalone rebuilt and checked offline with a bot reply, five-card refill, bundled assets, no external network requests and no page errors.

Start a fresh match for new rules. Saved decks remain available; previous v2/v3/v4 match storage is retained separately.

# v0.4 General Assault validation

- 109 engine tests pass. Prior tests remain passing. New tests cover 4+general teams, 61-hex geometry, 14-card decks, authored stats, variable basic movement/damage, printed spell values, general home limits, displacement immunity, permanent damage, healing paths, anti-snipe targeting, all three commands, resource/card conservation, death/victory/respawn, alternate Snatch, turn caps and bot legality. All 100 cards have reachable legal plays in Assault and Heist authored fixtures, with state invariants checked.
- Browser checks at 1365px and 390px cover named 4-unit decks and persistence, stat/ability panels, 61-hex board and phone zoom, real speed-3 movement, undo, general command/payment/once-per-turn explanations, resume, correct victory screen, and switching to 37-hex Heist. No browser errors or horizontal overflow. Legacy Heist workshop and knockout input regressions pass.
- Six complete bot matches: 962 commands, 395 movement commands, four general knockouts and two turn-cap results, with exact deterministic replay and invariant checks. Results in assault-selfplay-results.json. Standard mean 182–245ms, peak 948ms on this machine. This is sample play, not statistical balance validation; defensive lineups still need human playtesting.
- Original art for all three generals renders in both team palettes.
- Standalone is rebuilt and checked offline with a bot reply, hand refill, bundled assets, no external network requests and no page errors.

Start a new match for new stats and generals. Previous v2/v3 data remains separately stored. See GENERALS.md.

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
# v0.3 faction expansion validation

- All 90 engine tests pass, including all prior rules and lessons. New checks cover faction/deck restrictions, all 100 cards with reachable legal commands, invariants for every enumerated command in authored fixtures, team resources, spores, consumption, healing, Root timing, blink/core limits, Power, action resets, public fields, lethal traps, and bot legality/hidden opponent hands.
- Desktop (1365 px) and phone (390 px) browser tests open every unit's two signature spells, switch all factions, build a legal 12-card deck, enforce copy/slot limits, save a named deck, reload it, and start a cross-faction match. No horizontal overflow or browser errors. A Vesper-to-Leech setup/payoff combo was executed with actual board clicks, confirmation previews and saves.
- Knockout input regression passes at both sizes, including undo, reload, moving into the vacated center, used-basic explanations, extra movement cards, turn resets and returned-unit clicks.
- Six deterministic full bot matches across all three arenas complete with invariant checks and exact replay reproduction: 704 commands total, four two-core finishes and two turn-cap draws. Standard bot sampled mean 46–54 ms per decision, maximum 283 ms on this machine. Results are in faction-selfplay-results.json. These are correctness checks, not statistical balance evidence.
- The standalone HTML passes offline in Edge with an alien-versus-squirrel bot reply, four-card refill, bundled fonts, no external network requests and no page errors.
- Original art for all 36 units renders in both team palettes (72 SVG variants).

The new rules use relay.match.v3. Prior v0.2 data is preserved separately; start a new match for the expansion. Named decks are stored on the current browser/device. Balance still requires human playtesting; two of six sampled matches reached the 48-turn cap.

Commands: `npm test`, `node tests/factions-browser.cjs`, `node tests/board-input.cjs`, `node tests/factions-selfplay.mjs`. Browser checks require Playwright and a supported browser (Edge by default).

