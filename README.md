# RELAY — Factions & Buildings v0.8

A mobile-friendly, deterministic tactics game. General Assault pits four crew and a general against another team on 51 hexes. Defeat the rival general; its 12 health cannot heal. Core Heist uses three crew on 37 hexes and the original extraction objective. Both modes use 14 cards, five-card hands and the 2 → 6 energy curve.

Choose from 45 crew across robots, aliens and squirrels. Each character brings 0–2 personal cards locked to that unit; fill the rest of the deck with shared faction/neutral cards. Basic attacks have individual damage and ranges. Robot infrastructure creates powered networks; aliens consume infection to evolve; squirrels use light tunnels/caches and opposite-side flanks. There are 111 cards and 11 building types.

Open the hosted game or the included offline game at release/RELAY.html. Start with Circuit · Forward Foundry, Bloom · Evolving Colony or Bramblefolk · Hidden Paths, or build your own deck. Click a building on the board or its name above the board for its actions. Use Enlarge board on a phone. Select a unit and open abilities & spells to inspect its passive, personal cards and evolution.

v0.8 is a visual and clarity redesign: tabletop art direction, step-by-step command dock, readiness pips, tappable keyword glossary, Enemy reach overlay, beginner tips and a tabbed How to play. Rules are unchanged from v0.7.

**On your phone:** open the hosted game in Safari, tap Share → Add to Home Screen. It installs as a full-screen app that works offline and updates itself when a new version is deployed.

Auto-save, undo, match journal, replay viewing/export, sound controls, reduced motion, pass-and-play and six practice puzzles are included. Fixed stats, all content unlocked. No purchases, accounts, external AI services or progression grind. Online multiplayer and cross-device saves are not implemented. Balance remains in playtesting.

Start a fresh v0.7 match. Named decks remain stored; old 12-card decks receive valid shared cards to reach 14 on load. Review additions in the workshop. Current match storage: relay.match.v7. Older matches stay separately stored. Hosted and standalone saves are separate.

See FACTIONS.md for every unit/card, BUILDINGS.md for infrastructure and faction rules, GENERALS.md for the objective, and TESTING.md for checks and limitations.

## Source

Node.js 22+, no packages to install. Run npm start for http://127.0.0.1:4173 and npm test for rules checks. Run node tests/infrastructure-browser.cjs for browser checks and node tests/infrastructure-selfplay.mjs for six mirrored bot matches. Browser tests require optional Playwright and a supported browser (Edge by default on Windows, or Chromium). Build the included offline file with node build-standalone.mjs release/RELAY.html. Browser test captures go to artifacts/. On another machine, install optional Playwright with npm install --no-save playwright and npx playwright install chromium; use RELAY_TEST_BROWSER=chromium for that browser. Original vector art and bundled licensed fonts require no runtime CDN.

## For Claude or another developer

Start with README-CLAUDE.md for the full handoff: product goals, accepted rules, current implementation, code map, testing, publishing, limitations and future ideas. CLAUDE.md points to that document for automatic discovery. Current rules are in FACTIONS.md, BUILDINGS.md and GENERALS.md; TESTING.md records evidence and limitations.


**Phase Gate:** one 3-energy card builds two 4-HP gates. Choose two distinct visible free hexes within 2 of the casting crew member, then confirm once. Both gates use building slots, activate next own turn, and need power. Travel costs 1 energy and the traveler’s basic Move, granting 1 shield. The card returns to discard only when both gates are removed. Architect’s construction discount still applies.
