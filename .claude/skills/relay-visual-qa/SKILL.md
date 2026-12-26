---
name: relay-visual-qa
description: Independently test real Relay screenshots, legibility and interactions against the approved visual target.
---

# Relay visual qa

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

Run node design/studio/capture.cjs. Inspect all output files at actual phone width. Check identity, crowded positions, thumb reach, team color, selected cell, visible energy and rarity, name length, safe areas, highlights, keyboard and disabled states. Compare to live component measurements and target side by side. Separate failures from untested states. Report file, route, size, reproducible trigger, observed defect, expected result and severity. Remain read-only apart from evidence. Missing captures or changed roster block a pass. Never update the approved baseline.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
