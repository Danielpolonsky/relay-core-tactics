# RELAY — Factions & Buildings v0.9.1

A mobile-friendly, deterministic tactics game. General Assault pits four crew and a general against another team on 51 hexes. Defeat the rival general; its 12 health cannot heal. Core Heist uses three crew on 37 hexes and the original extraction objective. Both modes use 14 cards, five-card hands and the 2 → 6 energy curve.

Choose from 45 crew across robots, aliens and squirrels. Each character brings 0–2 personal cards locked to that unit; fill the rest of the deck with shared faction/neutral cards. Basic attacks have individual damage and ranges. Robot infrastructure creates powered networks; aliens consume infection to evolve; squirrels use light tunnels/caches and opposite-side flanks. There are 111 cards and 11 building types.

Open the hosted game or the included offline game at release/RELAY.html. New players should choose **Learn to play**: a guided General Assault tutorial teaches 14 orders across movement, attacks, shared energy, cards, a powered building, general support, and a coordinated victory. It uses a fixed Zip / Volt / Ram / Sentinel team, saves progress separately, and leads into an Easy bot match. Replay it from How to play. The six Core Heist puzzles remain optional practice for the other mode.

The tutorial keeps the board at its regular size. On phones, a translucent floating coach moves away from the required unit and target. Use **Why this move?** for detail or **Hide / Show step** to clear the board. On short screens, the coach can automatically fold into a small step pill while you choose an order. Desktop guidance sits in the command panel beside the board.

Dotted words throughout the game open explanations, including cards, passives, buildings, stats, the workshop, rules, and tutorial text. Related words inside an explanation are clickable too. Tap a card title to select the card. On phones, long unit/card/building details scroll inside the bottom panel while Cancel and Confirm stay visible.

For a full match, start with Circuit · Forward Foundry, Bloom · Evolving Colony or Bramblefolk · Hidden Paths, or build your own deck. Click a building on the board or its name above the board for its actions. Select a unit and open its Info to inspect its passive, personal cards and evolution.

v0.9.1 combines the guided tutorial, narrower 51-hex Assault board, private friend matches and current input controls with the v0.8 tabletop UI, command dock, readiness pips, keyword glossary, Enemy reach overlay and beginner tips.

Auto-save, undo, match journal, replay viewing/export, sound controls, reduced motion, pass-and-play and six practice puzzles are included. Fixed stats, all content unlocked. No purchases, accounts, external AI services or progression grind. Private online friend rooms are included through Netlify Functions and Blobs. Offline saves remain local. Balance remains in playtesting.

Start a fresh match after the board update. Named decks remain stored; old 12-card decks receive valid shared cards to reach 14 on load. Review additions in the workshop. Current match storage: relay.match.v7. Tutorial progress is separate in relay.tutorial.v1. Hosted and standalone saves are separate; online rooms from the previous board version need to be recreated.

See FACTIONS.md for every unit/card, BUILDINGS.md for infrastructure and faction rules, GENERALS.md for the objective, and TESTING.md for checks and limitations.

## Source

Node.js 22.12+. Run npm ci to install the Netlify function dependency. Run npm start for http://127.0.0.1:4173 and npm test for rules checks. Run node tests/infrastructure-browser.cjs for browser checks and node tests/infrastructure-selfplay.mjs for six mirrored bot matches. Browser tests require optional Playwright and a supported browser (Edge by default on Windows, or Chromium). Build the included offline file with node build-standalone.mjs release/RELAY.html. Browser test captures go to artifacts/. On another machine, install optional Playwright with npm install --no-save playwright and npx playwright install chromium; use RELAY_TEST_BROWSER=chromium for that browser. Original vector art and bundled licensed fonts require no runtime CDN.

## For Claude or another developer

Start with README-CLAUDE.md for the full handoff: product goals, accepted rules, current implementation, code map, testing, publishing, limitations and future ideas. CLAUDE.md points to that document for automatic discovery. Current rules are in FACTIONS.md, BUILDINGS.md and GENERALS.md; TESTING.md records evidence and limitations.

## Play with a friend

Choose Play with a friend, create a room and send the invite link. Your friend chooses their own deck; the host starts the match. Moves sync between devices, with private hands and reconnect support. See MULTIPLAYER.md for deployment and rules. Online matches require deploying the whole repository to Netlify; the single offline HTML works for solo/pass-and-play.
