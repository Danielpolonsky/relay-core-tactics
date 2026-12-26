---
name: relay-assets
description: Create original Relay crew, environment, UI frame and icon assets in the selected direction.
---

# Relay assets

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

Use the selected concept and existing sprites together. Verify IDs against dist/content.json and compare silhouettes at token size. Keep transparent foregrounds and stretchable trim independent of labels, baked text and stats. Use one atlas manifest with source, facing, center pivot, crop, scale, matching reverse view and output path. Reuse one energy glyph across card, inspector and hand. Compare each faction as a group. Work in design/studio/drafts until approved. External credit services are off.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
