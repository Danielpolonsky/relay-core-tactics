# RELAY — General Assault v0.6

A mobile-friendly strategy game with 36 crew units, three faction generals, 100 cards and custom decks. General Assault is the default mode: choose four crew units from a faction, combine their eight signature spells with six faction/neutral spells, and protect your general while breaking through to the rival’s. Each unit has individual health, movement speed and basic attack damage. All content is unlocked with fixed stats.

## Play

Open the hosted game or standalone RELAY.html. Play General Assault to choose a ready deck, or Build a deck to inspect units’ stats/spells and save named teams. The workshop shows the faction general and its ability. Match setup supports solo bots, pass-and-play, three arenas, either starting player and a separate Core Heist mode. Existing three-unit decks remain in Heist; four-unit decks are used in Assault.

Play a card or select a unit for a basic Move/Jab. Choose a highlighted target, review the preview, and confirm. A Move travels up to the unit’s Move stat; Jab deals its attack stat. Each costs one energy and is usable once per unit per turn. Generals have a separate command button and share team energy. Reset effects can ready one extra spent Move and one extra spent Jab per unit per turn, still costing energy. Direct movement and attack cards use their own printed values. Use Enlarge board on phones for a scrollable larger view.

General health cannot heal. Generals remain in their shaded home zones, cannot be displaced, and enemies must get within two hexes to affect them. Defeat the general to win. Each player’s energy grows 2 → 3 → 4 → 5 → 6 on their own turns, capped at 6. Hands start and refill at five cards. Knocked-out crew miss their next three full team turns and return on the fourth. See GENERALS.md for full rules/stats and FACTIONS.md for the spell catalog. TESTING.md records checks.

Auto-save, undo, match journal, replay viewing/export, optional sound, reduced motion, stronger outlines and six core-rules practice puzzles remain included. The update uses a fresh match save; old version data is kept separately. Decks and matches are saved on the current browser/device, with separate storage in standalone and hosted editions. No card leveling, purchases, accounts, analytics or external AI services are used by the game. Private hosting may require owner sign-in.

This is a playable prototype. Balance and long-term appeal need human playtesting. Online multiplayer, rankings, payments and cross-device saves are not implemented.

The v0.6 balance pass improves movement/support reach and adjusts team effects, reset loops and faction engines. See BALANCE.md for the complete changes and FACTIONS.md for the current spell catalog.

## Source

Node.js 22+, no packages to install. Run npm start for http://127.0.0.1:4173. Run npm test for rules checks, node tests/balance-selfplay.mjs for twelve mirrored bot matches, node tests/assault-browser.cjs for browser checks and node tests/board-input.cjs for knockout input regressions. Browser checks require Playwright and Edge by default. Build offline HTML with node build-standalone.mjs /absolute/path/RELAY.html.

The browser and bot share the deterministic engine. Assets live in dist/. Original vector art and bundled licensed fonts require no runtime CDN.

The current match save uses relay.match.v6. Previous saves remain stored separately; start a fresh match for new balance rules. Saved decks remain available. Balance browser coverage: node tests/balance-browser.cjs. Pacing coverage: node tests/pacing-browser.cjs.
