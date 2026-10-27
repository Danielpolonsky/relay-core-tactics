# RELAY — Factions v0.3

A mobile-friendly tactical core heist with three factions, 36 units, 100 cards and custom decks. Pick three units from a faction; combine their six signature spells with six faction or neutral spells. All units and cards are unlocked with fixed stats.

## Play

Use the hosted game or open standalone RELAY.html offline. Choose a ready deck or Build a deck. In the workshop, inspect a unit’s two spells before selecting it, choose six additional spells, and save a named deck. Match setup supports your saved decks on both sides, solo bots, pass-and-play, three maps and either starting player.

Click a card, choose its unit if necessary, select a highlighted destination or target, review the preview, and confirm. Basic Move, Jab and Pass cost energy without consuming cards. Each unit gets one basic Move and one basic Jab per turn; cards can grant more actions.

Read FACTIONS.md for all rules, units and spells. TACTICS-UPDATE.md summarizes the expansion and TESTING.md records validation. Six interactive practice puzzles cover the core rules and the original robot families.

## Factions

- The Circuit: robots generate and spend shared Charge while shielding the formation. Link, Pulse and Drive remain available as robot specialties.
- The Bloom: aliens seed and spread Spores; hitting infected enemies heals the colony, while finishers consume the setup.
- The Bramblefolk: squirrels gather a shared Acorn stash and spend it on pack attacks, food and buffs.

Auto-save, undo, journal, replay viewing/export, sound, reduced motion and stronger outlines remain included. The expansion saves separately from v0.2; start a new match for new content. Named decks persist on this browser/device. Hosted and standalone editions have separate storage. No accounts, stat upgrades, purchases, tracking, timers or external AI calls are used by the game. The hosting service may require owner sign-in for its private link.

This is a playable prototype. Balance still needs human playtesting. Online multiplayer, rankings, payments and cross-device saves are not implemented.

## Source

Node.js 22+, no package installation required. Run npm start for the local server at http://127.0.0.1:4173. Run npm test for engine checks, node tests/factions-selfplay.mjs for full faction bot matches, node tests/factions-browser.cjs for browser deck/interaction checks and node tests/board-input.cjs for knockout/basic input regressions. Browser tests require Playwright and a supported browser (default Edge); override RELAY_TEST_BROWSER or RELAY_TEST_URL if needed. Build offline HTML with node build-standalone.mjs /absolute/path/RELAY.html.

Engine and bot share deterministic rules. Browser assets live in dist/. Original vector art and bundled licensed fonts need no runtime CDN.
