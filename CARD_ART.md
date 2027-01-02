# Card art

The icon library covers 175 spells. The Circuit, Bloom and Bramblefolk each have 40, Rimebound has 45, and 10 are neutral. Building cards use the drawings in `art.js`. The full card frames use the separate painted sheets in `dist/ferry`. The ten `mantle-cards` sheets (0–9) hold every face as 288px tiles on a 296px pitch, 6 across and 7 down; `painting()` in `ferry/cards.js` and `background-size` in `ferry/cards.css` depend on that layout.

**Style A (v0.15.4).** Every current crew member, general and order uses the Style A paintings with the paper grain finish. Legacy crew and retired signature orders keep their earlier paintings for old saves. Slots 0–289 and 294–328 keep their indices; the 55 family orders that used to borrow an older signature painting now have their own slots from 329 (sheets 7–9). The battle Crew row and every menu portrait show Style A faces from `ferry/crew-faces.webp` (10×10, 128px tiles, 90 crew and 4 generals; order in `ferry/faces.js`). `crewPortrait()` in `ferry/field.js` returns `facePortrait()` first, a circle-clipped face, so Campaign, Help, setup, results, deck badges and the profile use it; legacy crew without a face keep their earlier portrait. The faces are cropped from each unit's board art (`anim/v3/portraits/make.py`, outside the repository). `release/offline-art/` holds 62.5% copies of the sheets and faces that `build-standalone.mjs` embeds instead, so `release/RELAY.html` stays below 25 MiB. Rebuild both sets together when art changes. `release/offline-art/rigs` holds 240px stills of the tutorial crew and every building for the same reason. `ferry/deck-king.webp` (Defeat, Pause, My Decks, sign-in and battle picker) is the approved overhead Mechanarch on the old 721×800 canvas. Add a drawing for each new spell before release. The coverage check lives in `tests/card-art.test.mjs`.

## Where it lives

- **`dist/card-art.js`**: `CARD_ART` maps each card id to an SVG fragment. `cardIllustration(id, size)` wraps the fragment in the shared `<svg>` and ink outline. `hasCardArt(id)` is the switch the UI uses.
- **`app.js`**:
  - `cardArt(d, team, size)` picks the right picture for a card.
  - `ownerBadge(d, team)` adds the owner's portrait coin to personal cards.
  - The picture shows up in the hand, deck workshop slots, library cards, the card sheet, the crew-info mini cards and the hold-to-read card info.
- **Fallbacks:** a card without art falls back to what it showed before:
  - a building card shows its building;
  - a personal card shows its owner's portrait;
  - a shared card shows its effect icon.

  So you can add factions one batch at a time and nothing breaks halfway.
- **Frames (`match-sheets.css`, "Card art frames"):**
  - Each faction's art window carries a faint motif: circuit traces (Circuit), spores (Bloom), leaves (Bramblefolk), frost (Rimebound) or diamonds (neutral).
  - Personal cards get the owner's portrait coin in the bottom-right corner.
  - You do not need to draw the owner into the art.
- **Offline and installed copies:** `card-art.js` is already in `sw.js` ASSETS and in `build-standalone.mjs`.

## Style rules

The goal is that a card looks like it belongs next to the crew and buildings.

1. **Canvas:** the drawing sits in a 64×64 box centred on 0,0 (`viewBox="-32 -32 64 64"`). Keep every shape inside ±29.
2. **Outline:** the wrapper already sets an ink outline (`#273f43`, width 2.4, round joins and caps). Shapes inherit it, so don't set the outline again unless a line needs a different weight.
3. **Fills:** flat colours from the palette at the top of `card-art.js`. Use at most one light highlight per shape. No gradients, filters, text, images or `url()`/`href` references (the unit test enforces this).
4. **Readable at 36px.** One clear subject, plus at most two supporting marks: a small shield, a burst, a mark, sparks.
   - If it reads as noise at hand size, cut detail.
   - Run the contact sheet to check, because it shows every drawing at 36px too.
5. **Show what the card does.** Draw the verb, not the faction:
   - Ricochet is a bolt bouncing off a wall.
   - Grapple is a three-prong hook on a rope.
   - Purge is a water drop with sparkles.
6. **Reuse the shared parts** so effects read the same on every card:
   - `shield()` for shields;
   - `burst()` for damage;
   - `mark()` for Mark;
   - `heart()` for healing;
   - `bolt()` for Charge or energy;
   - `battery()`, `gear()`, `hexTile()` and `bot()` for objects;
   - `qArrow()` for movement and push/pull.

   Keep each drawing's core idea unique.
7. **Faction materials.** Draw in each faction's own materials:
   - Circuit: teal metal, gold power.
   - Bloom: purple flesh, spores, glow `#e9f2bd`.
   - Bramblefolk: wood `#98663f`, fur `#bd885c`, acorns and leaves.
   - Rimebound: ice `#d9f5fc`, blue `#83bedc`, snow `#f4fcff`, navy `#284963`.

   Faction colours that aren't in the palette yet can be copied from `art.js`.
8. **No new shared colours** without adding them to the palette constants. Keep each drawing under about 4,000 characters.

## How to add a faction batch

1. List the faction's spell cards, i.e. every card with that faction whose effect is not `build`. Personal cards count under their owner's faction.

   ```
   node -e "const C=require('./dist/content.json'),crew=Object.fromEntries(C.characters.map(c=>[c.id,c])),f=c=>c.kind==='signature'?crew[c.actor]?.faction:c.faction||'neutral';for(const c of C.cards)if(f(c)==='aliens'&&c.effect.handler!=='build')console.log(c.id,'|',c.name,'|',(c.assaultText||c.text))"
   ```

2. Add one `CARD_ART` entry per card id under a `// ── The Bloom ──` heading, grouped by owner like the Circuit section.
3. Render the contact sheet and look at both sizes:

   ```
   NODE_PATH=$(npm root -g) node tools/card-art-sheet.cjs aliens
   ```

   The output goes to `artifacts/card-art-aliens.png`. Redraw anything that is unclear, too small, off-centre, or hard to tell apart from a sibling card.
4. Add the faction to `DONE` in `tests/card-art.test.mjs`, so missing cards fail the test from then on.
5. Run `npm test`, plus the workshop, deploy-tray, crew-info, keywords and ui-layout browser tests.
6. Bump `VERSION` in `dist/sw.js`, then rebuild both offline copies:

   ```
   node build-standalone.mjs release/RELAY.html && cp release/RELAY.html release/phone-upload/index.html
   ```

## Brief for another agent (copy as-is)

> Read CARD_ART.md and dist/card-art.js. Add hand-drawn SVG illustrations for every spell card of ONE faction (start with The Bloom / `aliens`, then `squirrels`, then `frost`), following the style rules exactly and reusing the shared parts. Show what each card does, keep it readable at 36px, and make every card in the faction distinct. Review with `node tools/card-art-sheet.cjs <faction>` and fix weak drawings before committing. Add the faction to DONE in tests/card-art.test.mjs, run npm test and the workshop/deploy-tray/crew-info/keywords/ui-layout browser tests, bump the sw.js VERSION, rebuild release/RELAY.html and release/phone-upload/index.html, then commit and push. Do not change card text, balance, or the frames.
