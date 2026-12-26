# Relay Design Studio

Work only on the design branch. The owner is choosing the battle aesthetic. Keep production, main, accounts, saves, deploys and the original working directory untouched. Use existing plan access only, without billable APIs, paid tools, top-ups, or overages. Never instruct other agents to exceed these limits.

## Visual brief

Target college-age strategy players. Explore original, restrained silhouettes, deliberate value contrast, sharp readable type and a strong sense of place. Retire inflated controls, candy highlights, toy plastic and oversized eyes. Inspirational references guide mood only. The characters remain Relay’s own. See dist/lagoon/overhead.webp and dist/regal-detail-assets for the actual source. Top row of the atlas is Patch, Vesper, Pip and Rimeguard. The hand order is Patch, Pip, Rimeguard, Vesper. Matriarch is the purple crowned bloom. Mechanarch is the pale crowned machine with staff and teal cloak. Verify actual stats and legal moves in the engine. Paintings never dictate board geometry, words or stats.

## Start

Open the project’s Review concepts action, or run `node design/studio/review.mjs`. The local reviewer serves only the concept images and the review page on port 4179. Open the Test battle action or run `node server.mjs` and open http://127.0.0.1:4173/?board-test=1 for the existing test scene. Run `node design/studio/control.mjs status` before working. Use one editor at a time and read-only reviewers. No background spending.

## Decision sequence

1. Compare 01 through 08. A star is a shortlist. The owner may combine board, roster and typography from different candidates.
2. After an explicit selection record it with `node design/studio/control.mjs select 01 "owner feedback"`, replacing the example ID and note. This permits static mockups only.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.

Show the actual image in design/studio/drafts/<screen>.png. Run `node design/studio/control.mjs mockup <screen>` and show its link and digest. Only after Daniel explicitly approves that exact mockup, run `node design/studio/control.mjs approve-mockup <screen> <shown-hash> "approval details"`. Run build-gate immediately before implementing that screen. Approval of a mockup permits local implementation of that screen alone. After implementation, review the rendered result with Daniel.
3. Capture the revised build with `node design/studio/capture.cjs`. After explicit approval of the actual rendered battle, record `node design/studio/control.mjs lock artifacts/studio/393-crew.png "owner approval"`. Keep the dated decision history. No other screen is eligible before this.
4. Use `node design/studio/control.mjs gate` to verify the approved snapshot. Show deck and inspector mockups for separate approval before implementation. Compare phone captures, request a decision on unresolved art issues and limit revisions to three passes.
5. Use `node design/studio/control.mjs audit` to report active CSS and card paths. Run targeted existing tests for hold inspection, spotlight, keyword explanations and installed battle layout before broader rollout. Simulated phone viewports do not verify a real iPhone.

## Working roles

Read roles.json for six T3 thread briefs. Codex handles direction, asset creation, implementation and coordination. Claude handles layout and independent visual checks. Where unavailable keep the independent review pending. The built-in provider skill directories are .agents/skills and .claude/skills. Each Relay skill has the same instructions for both providers. The original relay-art-direction skill remains for history. This brief supersedes its aesthetic. Third-party tool configuration is optional. Never automatically send artwork to an external provider.

## Battle composition

Use the 51 actual Atrium cells and two blocked cells from the engine. Ten pieces occupy distinct legal hexes. The preview shows the same four crew on each team in mirrored positions for comparison. The camera defaults to 50 degrees above horizontal with orthographic projection. North faces down toward the player and south faces away toward the opponent. Match the ten atlas slots, pivots, facing and placement even when changing illustration techniques. The angle slider changes board projection. Sprites are fixed-angle art. Keep this reference layout separate from match state. Use the original-units toggle for comparison.

These screens are concept studies. The frame contains illustrated type and cards. Rebuild those as live UI after selection. The lower hand is a portrait comparison strip and does not model undeployed reserves.

Run node design/studio/qa.cjs for a local QA pass. The two workflow definitions live in relay-battle.ts. Use node design/studio/t3.mjs workflow in an installation supporting T3 Workflows. No external endpoints are activated.
