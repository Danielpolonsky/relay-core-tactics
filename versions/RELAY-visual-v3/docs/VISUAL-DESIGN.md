# RELAY visual v3: Moonlit Garden

Version 3 treats the game as a little garden brought to life after sunset. The world uses moss, blue slate, timber, soft moonlight and amber lanterns. The interface uses the same colours and lighting: dark enamel for frames, warm brass for the primary action, and lightly coloured cardstock around the original illustrations. Each faction keeps its own accent colour and recognizable characters.

Stormbound's production quality was the reference for a coherent board, illustration and interface composition. Its artwork and interface were not copied. Reference reviewed: [Paladin Studios' official Stormbound presentation](https://www.paladinstudios.com/stormbound/).

## Stylesheet ownership

The game keeps four ordered stylesheets. No additional skin or override file is loaded.

1. `style.css` owns shared tokens, base markup, legacy feature layout and animation primitives. The opening `:root` contains the night, surface, moon, mist, brass, parchment, faction, spacing, shadow and timing tokens. Existing gameplay status selectors remain here.
2. `match-style.css` arranges the battlefield, roster, command panel and hand across desktop and mobile. It preserves the one-screen phone composition.
3. `match-sheets.css` owns inspection, rules and crew page layouts. Its **Moonlit Garden** section owns the final shared component materials for actions, counters, cards, sheets, home, workshop and arena pages. It replaces the former signature-button, SVG border-image ornate kit, and CSS gem-button systems. The old candy controls and stretched SVG number frames were removed from `style.css` too.
4. `ui-layout.css` owns responsive geometry and accessibility corrections: readable collections, complete five-card hands, scrollable extra draws, forms, sheet containment and the focused board view. The shortest-phone composition reserves less room for chrome and more for the terrain. A selected order swaps the hand for its readable details rather than showing two competing surfaces.

The old `:not(#_)` specificity escalation was removed throughout these files. Scope new rules to the real component; do not recreate fake IDs or append another competing skin. Change existing material rules in their owning section. Keep content/layout fixes in `ui-layout.css` separate from control artwork.

## Materials and type

- Night: `--night` / `--night-raised`; illuminated frames: `--surface` / `--surface-lit`.
- Readable light text: `--paper` and `--moon`; supporting labels: `--mist`.
- Main action: `--brass` and `--brass-light`. Disabled actions step back to slate.
- Actions share a modest bevel and short grounded lip. All close controls retain the original × and their existing handlers.
- Relay Display is reserved for prominent game headings. DM Sans gives small controls, card names and explanation text clean spacing and readable numbers.
- Original spell illustrations stay in their faction-tinted art windows. A single card silhouette replaces the incompatible faction corner shapes and ornate ribbons.
- `garden-scene.svg` provides the home garden illustration. Its native SVG is bundled into the standalone build and cached for installed play.

## Motion and rendering

Motion uses short transform/opacity transitions, quieter character idles and restrained foliage/lantern movement. Existing movement, telegraph, attack, deployment and damage sequences remain authoritative. The terrain, props and character material highlights are native SVG, with no remote fonts, art service or rendering framework required at runtime.

Respect both the saved motion preference and `prefers-reduced-motion`. Do not animate layout measurements, continuously blur the scene, or add per-frame JavaScript scenery updates. Decorative SVG geometry must remain behind hit targets and ignore pointer input.

## Verification

`tests/visual-v3-browser.cjs` captures the same legal five-card midgame in each source version and checks real rendered bounds at 320×568, 390×844, 768×1024 and 1365×950. It also checks inspection, help, keywords, results, faction pages, decks and workshop surfaces. Keep the exact original source screenshots; do not replace them with a hand-built mockup.

Functional browser suites remain important because selectors and controls are shared with the tutorial, deployment, online play and hold inspection. Engine, content, balance and save schemas are outside this visual change.
