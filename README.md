# RELAY — Core Tactics v0.2

The tactics update adds 19 revised cards, independent basic actions, and a more contestable core. Read `TACTICS-UPDATE.md` for the full changes.

A playable, mobile-friendly strategy game: three persistent robots, command cards, one power core. Capture it, return it to an extraction pad, survive the rival reply, and bank two cores to win.

## Play

- Open the private hosted game in a modern browser, or double-click the standalone `RELAY.html` download. The standalone edition includes its code, art, fonts, and practice puzzles and needs no installation or connection.
- Choose **Learn to play** for six short, interactive puzzles.
- Pick a card, choose its robot, select a highlighted tile or target, review the result, and confirm.
- Spend energy on a card or on the separate basic Move, Jab, and Pass buttons. Basics consume no card. Each robot gets one basic Move and one basic Jab per turn. Cycle one card free per turn.
- Your match saves on the current browser and device. A downloaded file and the hosted game have separate saves.

## Included

All nine robots, all 28 cards, three arenas, four preset crews, custom crew/deck selection, Easy and Standard bots, pass-and-play, automatic saves, undo before information changes, match journal, replay viewing/export, optional sound, reduced motion, stronger outlines, and keyboard-accessible board controls.

Stats are fixed. All content is unlocked. No turn timer, purchases, accounts, analytics, advertisements, or external AI services are required by the game. The hosting service may require the owner's sign-in for its private link.

This is a playable first version, not an app-store release. Online multiplayer, ranking, payments, and cross-device saves are not implemented. Balance and retention need human playtesting. Pass-and-play is meant for trusted people sharing a device; it is not a secure online protocol.

## Run the source

Requires Node.js 22 or later. There are no packages to install.

```sh
npm start
```

Open `http://127.0.0.1:4173`. All browser assets live in `dist/` and can also be served by any static web server. To play from another device, use the hosted link; the local server intentionally binds to this computer only.

The actual opening player receives 1 energy; every subsequent turn receives 3. The core can travel two total ordinary hexes per turn, and pickup ends its travel for the current turn. Enemy primary hits deal +1 to carriers; an adjacent enemy interrupts extraction.

```sh
npm test
node tests/selfplay.mjs
node build-standalone.mjs /absolute/path/RELAY.html
```

## Structure

- `dist/engine.js`: deterministic rules, legal commands, geometry, seeded draws, invariant checks.
- `dist/bot.js`: shared-rule search; Easy considers one command, Standard searches up to three commands with a beam of twelve. It uses its own hand, public units, and scores; it does not inspect the opponent hand or draw order. Computation runs in a worker.
- `dist/app.js`: browser controls, animation, saves, lesson flow, replay, and menus.
- `dist/art.js`: original vector robots and icon system.
- `dist/content.json`: character, card, arena, and preset definitions adapted from the saved v0.1 design.
- `dist/lessons.js`, `dist/lessons.json`: six practice fixtures.
- `tests/`: executable rules and self-play verification.

Save compatibility uses a rules/content fingerprint. Saves with a different fingerprint are preserved in browser storage but are not silently resumed under new stats. Replay files export their initial state and commands; replay import is not included in this version.

Undo restores the immediately previous confirmed human command during the current turn. Cycling, any new card draw (including Tag), an opponent reply, and victory clear that opportunity. Canceling an unconfirmed preview is always free.

DM Sans and Space Grotesk are bundled under their SIL Open Font Licenses in `dist/fonts/`. No runtime CDN is needed. Original robot art is generated from consistent SVG shapes.
