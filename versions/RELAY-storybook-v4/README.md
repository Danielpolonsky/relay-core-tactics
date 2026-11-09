# RELAY — Moonlit Garden v0.14

Play the current game at **https://relay-core-tactics.daniel-polonsky22.workers.dev/**. Cloudflare now hosts the full game, private rooms and accounts. GitHub `main` publishes automatically after the Node tests pass. See [CLOUDFLARE.md](CLOUDFLARE.md).

Choose **Play with a friend** on the home screen or match setup to create a private room. Share its invite link or the displayed room code; your friend can join from a separate device, choose a deck, and wait for the host to start. Both General Assault and Core Heist support friend matches. Reconnect from the same browser through the friend screen. Online play requires the full Cloudflare deployment (or `npm start` locally); standalone HTML supports solo and pass-and-play. See [MULTIPLAYER.md](MULTIPLAYER.md).

Arena 1, **Moonlit Garden**, is a three-opponent solo journey: face squirrel flanks, an alien colony, and Wintermere’s frost crew. Choose any ready or saved four-unit deck, defeat each rival to open the next, and earn the Garden Champion badge. Arena progress and the resumable battle save separately from free play and the tutorial. Losses cost nothing. All cards and fixed stats stay available while we test. See [ARENA.md](ARENA.md).

A mobile-friendly, deterministic tactics game. General Assault pits four crew and a general against another team on 51 hexes. Defeat the rival general; its 12 health cannot heal. Core Heist uses three crew on 37 hexes and the original extraction objective. Both modes use 14 cards, five-card hands and the 2 → 6 energy curve.

Normal matches start with crew in reserve; only generals start on the Assault board. Pay each unit's displayed deployment cost to bring it into play. Each unit gets one paid redeployment after its first knockout; its second knockout is permanent. Hold a hand card for full details, open crew info for labeled stats and abilities, and use Reserves for deployment and remaining lives. See [deployment rules](DEPLOYMENT.md). Start a new match after this rules update; saved decks remain compatible.

Five solo opponents: **Very Easy, Easy, Normal, Hard and Nightmare**. Normal and above search enemy counterattacks; Hard and Nightmare consider several possible enemy hands, and Nightmare also plans its following turn. They use fair information and run offline. Nightmare is the strongest search, with longer thinking time; it does not promise perfect or unbeatable play. Existing Standard matches use Normal. See [AI.md](AI.md) for planning, difficulty and verification details.

The v0.14 simplification gives each crew one defining passive and at most one personal card. Shared Charge/Acorn management, automatic Robot family bonuses and universal alien healing/evolution are removed. Newcomers get a recommended First Steps team and a prominent guided first match. Cards and selected-unit readouts show essentials; full descriptions and exact faction rules stay available on inspection. See [SIMPLIFICATION.md](SIMPLIFICATION.md).

The v0.14 simplification gives each crew one defining passive and at most one personal card. Shared Charge/Acorn management, automatic Robot family bonuses and universal alien healing/evolution are removed. Newcomers get a recommended First Steps team and a prominent guided first match. Cards and selected-unit readouts show essentials; full descriptions and exact faction rules stay available on inspection. See [SIMPLIFICATION.md](SIMPLIFICATION.md).

Choose from 57 crew across robots, aliens, squirrels, and the Rimebound frost creatures. Each character brings 0–1 personal cards locked to that unit; fill the rest of the deck with shared faction/neutral cards. Basic attacks have individual damage and ranges. Robot infrastructure creates powered networks; aliens consume infection for printed effects; squirrels reposition and coordinate attacks; the Rimebound stack Chill, Freeze crew, and Shatter cold targets. There are 143 cards, four generals, and 11 building types.

The new Rimebound faction has 12 crew, Wintermere as its general, 12 personal spells, 20 shared spells, and Winter Lock / Shatter Hunt starter decks in both modes. Three Chill freezes crew until thawed or the end of their next own turn. Every faction can spend one energy to Thaw a teammate, even if all its crew are Frozen. Health damage and cleansing also free Frozen crew; Warm prevents immediate repeat freezes. Generals and buildings cannot freeze. See [RIMEBOUND.md](RIMEBOUND.md) for the full roster and counterplay.

Open the hosted game or the included offline game at release/RELAY.html. Choose **Learn to play** for a guided first match: ten orders teach movement, Jab, shared energy, cards, and defeating a general. A separate optional five-order lesson teaches a powered Pylon, general support, and extra movement. The training rival passes while you learn. Continue into an Easy bot match, or replay from **How to play → Guided first match**. Six Core Heist puzzles provide practice for the other mode.

The tutorial keeps the board at its regular size. The screen fades around one highlighted unit, card, button, or destination. A short prompt on the faded area points to the next tap; unrelated controls stay inactive. Each action still uses the real selection, preview, confirmation, and rules. **Exit → Save & exit** pauses the lesson without replacing your regular match.

Bold keywords throughout the game open explanations, including unit descriptions, personal spells, passives, workshop, cards, rules, previews, and tutorial prompts. For example, **Root** in Siege Formation’s card description explains what movement it blocks and what the unit can still do. Related terms inside explanations work too; touch, keyboard, and small screens are supported. Tap a card title to select the card and use its preview before confirming.

**Hold a unit or building for half a second** to read its description, stats, and abilities. This works for friendly and enemy pieces, generals, and the tutorial. Normal taps still select or target; dragging or scrolling cancels the hold. Descriptions preserve your pending order and saved match.

For a full match, start with Circuit · Forward Foundry, Bloom · Evolving Colony or Bramblefolk · Hidden Paths, or build your own deck. Click a building on the board or its name above the board for its actions. Select a unit and open its Info to inspect its passive, personal cards and evolution.

v0.10 preserves the 51-hex Assault board, Backyard After Dark art, custom display font, action animations, readiness pips, Enemy reach overlay, beginner tips, and spotlight tutorial.

Auto-save, undo, match journal, replay viewing/export, sound controls, reduced motion, pass-and-play and six practice puzzles are included. Fixed stats, all content unlocked. No purchases, accounts, external AI services or progression grind. Saves remain local. Balance remains in playtesting.

Start a fresh match after the Rimebound content update; older match/tutorial positions have a different content fingerprint. Named decks remain stored; old 12-card decks receive valid shared cards to reach 14 on load. Review additions in the workshop. Current match storage: relay.match.v7. Spotlight tutorial progress is separate in relay.tutorial.v2; the older tutorial save is left untouched. Hosted and standalone saves are separate.

See FACTIONS.md for every unit/card, BUILDINGS.md for infrastructure and faction rules, GENERALS.md for the objective, and TESTING.md for checks and limitations.

## Source

Node.js 22.12+. Run npm start for http://127.0.0.1:4173 and npm test for rules checks. Run node tests/spotlight-browser.cjs for the full tutorial on desktop and three phone sizes, node tests/infrastructure-browser.cjs for building checks, and node tests/infrastructure-selfplay.mjs for six mirrored bot matches. Browser tests require optional Playwright and a supported browser (Edge by default on Windows, or Chromium). Build the included offline file with node build-standalone.mjs release/RELAY.html. Browser test captures go to artifacts/. On another machine, install optional Playwright with npm install --no-save playwright and npx playwright install chromium; use RELAY_TEST_BROWSER=chromium for that browser. Original vector art and bundled licensed fonts require no runtime CDN.

## For Claude or another developer

Start with README-CLAUDE.md for the full handoff: product goals, accepted rules, current implementation, code map, testing, publishing, limitations and future ideas. CLAUDE.md points to that document for automatic discovery. Current rules are in FACTIONS.md, BUILDINGS.md and GENERALS.md; TESTING.md records evidence and limitations.

## Play with a friend

On the Battle tab, choose **Play with a friend → Create room** to get an invite link and room code. Your friend chooses **Play with a friend → Join room** and enters that code. Custom match also has a **Friend room** button. Choose pass-and-play in match setup for local play on one device.

For an installed home-screen app, use the Cloudflare URL above and add it to your home screen. An existing Netlify shortcut still opens Netlify. Future updates appear as **New version ready · Tap to update**. Deploying just the standalone HTML does not include the room service. Browser-only saves remain with their original site address; keep the old site's data if you need those saves.

## Install on your phone

On iPhone, use Safari’s Share → Add to Home Screen. Android browsers can install the game from their app menu. The installed game caches its runtime for offline solo play and offers an update button when new files are available. Saved matches remain on that browser/device.

Phase Gate costs 3 energy and builds two gates with one card. Choose two hexes, then confirm. The card stays attached until both gates are removed. Architect’s existing construction discount still applies.
