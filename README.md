# RELAY — Backyard After Dark v0.9

A mobile-friendly, deterministic tactics game. General Assault pits four crew and a general against another team on 51 hexes. Defeat the rival general; its 12 health cannot heal. Core Heist uses three crew on 37 hexes and the original extraction objective. Both modes use 14 cards, five-card hands and the 2 → 6 energy curve.

Choose from 45 crew across robots, aliens and squirrels. Each character brings 0–2 personal cards locked to that unit; fill the rest of the deck with shared faction/neutral cards. Basic attacks have individual damage and ranges. Robot infrastructure creates powered networks; aliens consume infection to evolve; squirrels use light tunnels/caches and opposite-side flanks. There are 111 cards and 11 building types.

Open the hosted game or the included offline game at release/RELAY.html. Choose **Learn to play** for a guided first match: nine orders teach movement, Jab, shared energy, cards, and defeating a general. A separate optional five-order lesson teaches a powered Pylon, general support, and extra movement. The training rival passes while you learn. Continue into an Easy bot match, or replay from **How to play → Guided first match**. Six Core Heist puzzles provide practice for the other mode.

The tutorial keeps the board at its regular size. The screen fades around one highlighted unit, card, button, or destination. A short prompt on the faded area points to the next tap; unrelated controls stay inactive. Each action still uses the real selection, preview, confirmation, and rules. **Exit → Save & exit** pauses the lesson without replacing your regular match.

Dotted terms open short explanations. Tap a card to select it and use its preview before confirming.

For a full match, start with Circuit · Forward Foundry, Bloom · Evolving Colony or Bramblefolk · Hidden Paths, or build your own deck. Click a building on the board or its name above the board for its actions. Select a unit and open its Info to inspect its passive, personal cards and evolution.

v0.9 combines the narrower 51-hex Assault board with the Backyard After Dark art, custom display font, action animations, readiness pips, Enemy reach overlay, beginner tips, and spotlight tutorial.

Auto-save, undo, match journal, replay viewing/export, sound controls, reduced motion, pass-and-play and six practice puzzles are included. Fixed stats, all content unlocked. No purchases, accounts, external AI services or progression grind. Saves remain local. Balance remains in playtesting.

Start a fresh match after the board update. Named decks remain stored; old 12-card decks receive valid shared cards to reach 14 on load. Review additions in the workshop. Current match storage: relay.match.v7. Spotlight tutorial progress is separate in relay.tutorial.v2; the older tutorial save is left untouched. Hosted and standalone saves are separate.

See FACTIONS.md for every unit/card, BUILDINGS.md for infrastructure and faction rules, GENERALS.md for the objective, and TESTING.md for checks and limitations.

## Source

Node.js 22.12+. Run npm start for http://127.0.0.1:4173 and npm test for rules checks. Run node tests/spotlight-browser.cjs for the full tutorial on desktop and three phone sizes, node tests/infrastructure-browser.cjs for building checks, and node tests/infrastructure-selfplay.mjs for six mirrored bot matches. Browser tests require optional Playwright and a supported browser (Edge by default on Windows, or Chromium). Build the included offline file with node build-standalone.mjs release/RELAY.html. Browser test captures go to artifacts/. On another machine, install optional Playwright with npm install --no-save playwright and npx playwright install chromium; use RELAY_TEST_BROWSER=chromium for that browser. Original vector art and bundled licensed fonts require no runtime CDN.

## For Claude or another developer

Start with README-CLAUDE.md for the full handoff: product goals, accepted rules, current implementation, code map, testing, publishing, limitations and future ideas. CLAUDE.md points to that document for automatic discovery. Current rules are in FACTIONS.md, BUILDINGS.md and GENERALS.md; TESTING.md records evidence and limitations.

## Play with a friend

Choose pass-and-play in match setup for local play. The v0.9 app currently exposes solo and pass-and-play; older online modules and MULTIPLAYER.md remain in the repository but are not connected to this UI.
