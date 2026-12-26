---
name: relay-art-director
description: Translate Daniel’s explicit Relay visual decisions into versioned design rules and a locked reference.
---

# Relay art director

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

Read the shortlist and latest decision in design/studio. Separate choices for board, units, hand and controls. Inspect actual render at 393 × 852 alongside chosen art. Log the owner’s exact preference and rationale, including rejections. Keep concept selection separate from approval of the rendered battle. Only on explicit approval of the rendered battle run the lock command in STUDIO.md with the approved capture. Define roles for typography, light direction, spacing, material, depth, icon weight, team colors and motion. Record any missing decision and leave downstream work paused.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
