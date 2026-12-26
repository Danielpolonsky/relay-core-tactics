---
name: relay-consistency
description: Audit Relay for cross-screen UI drift, stale graphics and conflicting styles.
---

# Relay consistency

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

Run node design/studio/control.mjs audit. Compare hand, catalog, builder, inspector, tutorial, settings, campaign, chests, progression, lobby, victory and home. Trace each mismatch to a renderer and stylesheet. Explicitly mark which screens were actually opened. Verify energy, rarity, silhouettes, type, ink, selection and navigation use one source per role. Flag duplicated controls, old ornate chrome or board drift. Prioritize the smallest shared fix. Do not change source in an audit.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
