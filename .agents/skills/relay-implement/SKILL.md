---
name: relay-implement
description: Implement an accepted Relay screen on a local design branch, preserving the engine and progression.
---

# Relay implement

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

Run node design/studio/control.mjs status first. Confirm owner direction and requested scope. Non-battle screens require gate. Work in the current JS, SVG and CSS. Compare dist/app.js battleFaceHTML, inspectorFace, workshopArt and dist/deck-catalog.js before changing shared card UI. Preserve board touch coordinates, opponent facing, hold inspection, safe areas, tutorial veil and cache behavior. Replace conflicting styles at source. No extra !important layers. Avoid AI raster text. Use one writer. Run capture and verify interactions before handoff.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
