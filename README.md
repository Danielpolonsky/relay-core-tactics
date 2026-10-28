# RELAY — Factions & Buildings v0.9

A mobile-friendly, deterministic tactics game. General Assault pits four crew and a general against another team on 61 hexes. Defeat the rival general; its 12 health cannot heal. Core Heist uses three crew on 37 hexes and the original extraction objective. Both modes use 14 cards, five-card hands and the 2 → 6 energy curve.

Choose from 45 crew across robots, aliens and squirrels. Each character brings 0–2 personal cards locked to that unit; fill the rest of the deck with shared faction/neutral cards. Basic attacks have individual damage and ranges. Robot infrastructure creates powered networks; aliens consume infection to evolve; squirrels use light tunnels/caches and opposite-side flanks. There are 111 cards and 11 building types.

Open the hosted game or the included offline game at release/RELAY.html. Start with Circuit · Forward Foundry, Bloom · Evolving Colony or Bramblefolk · Hidden Paths, or build your own deck. Click a building on the board or its name above the board for its actions. Single-click a destination tile to preview; double-click it to confirm, or use the Confirm button. Hold a unit for half a second to inspect its stats, passive, personal cards and evolution. Moving your pointer or canceling a touch cancels the hold.

v0.8 is a visual and clarity redesign: tabletop art direction, step-by-step command dock, readiness pips, tappable keyword glossary, Enemy reach overlay, beginner tips and a tabbed How to play. Rules are unchanged from v0.7.

Auto-save, undo, match journal, replay viewing/export, sound controls, reduced motion, pass-and-play and six practice puzzles are included. Fixed stats, all content unlocked. No purchases, accounts, external AI services or progression grind. Private online friend rooms are included through Netlify Functions and Blobs. Offline saves remain local. Balance remains in playtesting.

Start a fresh v0.7 match. Named decks remain stored; old 12-card decks receive valid shared cards to reach 14 on load. Review additions in the workshop. Current match storage: relay.match.v7. Older matches stay separately stored. Hosted and standalone saves are separate.

See FACTIONS.md for every unit/card, BUILDINGS.md for infrastructure and faction rules, GENERALS.md for the objective, and TESTING.md for checks and limitations.

## Source

Node.js 22.12+. Run npm ci to install the Netlify function dependency. Run npm start for http://127.0.0.1:4173 and npm test for rules checks. Run node tests/infrastructure-browser.cjs for browser checks and node tests/infrastructure-selfplay.mjs for six mirrored bot matches. Browser tests require optional Playwright and a supported browser (Edge by default on Windows, or Chromium). Build the included offline file with node build-standalone.mjs release/RELAY.html. Browser test captures go to artifacts/. On another machine, install optional Playwright with npm install --no-save playwright and npx playwright install chromium; use RELAY_TEST_BROWSER=chromium for that browser. Original vector art and bundled licensed fonts require no runtime CDN.

## For Claude or another developer

Start with README-CLAUDE.md for the full handoff: product goals, accepted rules, current implementation, code map, testing, publishing, limitations and future ideas. CLAUDE.md points to that document for automatic discovery. Current rules are in FACTIONS.md, BUILDINGS.md and GENERALS.md; TESTING.md records evidence and limitations.

## Play with a friend

Choose Play with a friend, create a room and send the invite link. Your friend chooses their own deck; the host starts the match. Moves sync between devices, with private hands and reconnect support. See MULTIPLAYER.md for deployment and rules. Online matches require deploying the whole repository to Netlify; the single offline HTML works for solo/pass-and-play.
