---
name: relay-screen
description: Create editable Relay screen layouts based on an approved style.
---

# Relay screen

Read design/studio/STUDIO.md and run `node design/studio/control.mjs status`. Follow the current decision and preserve existing character identities.

For battle use the selected direction. For any other screen require a rendered battle lock via node design/studio/control.mjs gate. Inspect real copy from the game, long names, legal actions and empty states. Draft at 393 × 852 with 375 × 667 and 430 × 932 variants. If Pen is connected, create named layers and shared variables in an editable .pen document. Otherwise create an editable local SVG or DOM prototype with live text. Align cards, energy, health, navigation, disabled and pressed states to shared components. Deliver a local preview and a list of reusable parts.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
