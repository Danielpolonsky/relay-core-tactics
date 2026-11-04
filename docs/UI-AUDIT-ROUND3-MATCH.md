# RELAY match UI audit, round three

> Evidence links point to screenshots kept outside git (about 180 MB) in `artifacts/ui-audit-evidence/` on the audit machine. The findings data is in `docs/audit-findings/`.

Baseline: `storybook-v4` **4466192**, November 4, 2026; existing `http://127.0.0.1:4179/` server serving `dist/`. Report only. No edits to `dist/`, `tests/` or `release/`; no commits, pushes, server restarts or preview tools.

## Outcome

New findings: **P1 0, P2 3, P3 1**. Requested re-checks: **Fixed 3, Partly 5, Not fixed 0**. Existing issues retain their UI IDs; the new M3 IDs below are distinct symptoms.

## Re-check status

| ID | Priority | Status | Evidence and result |
|---|---|---|---|
| UI-052 | P1 | **Fixed** | 51 Assault hexes and all five hand cards fit at both requested short portrait sizes. At 320×568, hex paths are 25.39×27.98 px, board bounds x60.45–259.93/y145.76–402.91, and hand y462–562 (100 px tall). At 360×640, hexes are 30.51×33.62 px and the complete hand remains visible. Enlarge is available. Accepted as usable with zoom under the owner’s explicit short-phone constraint; no 44 px requirement is imposed. Landscape sizing is separately M3-002. [match-320x568.png](screenshots/ui-audit-round3-match/match-320x568.png), [match-320x568.json](screenshots/ui-audit-round3-match/match-320x568.json), [match-360x640.png](screenshots/ui-audit-round3-match/match-360x640.png), [zoom-320x568.png](screenshots/ui-audit-round3-match/zoom-320x568.png) |
| UI-057 | P2 | **Partly** | Actually deployed Architect for the opening 2 energy, reaching 0 while retaining a five-card hand. Ordinary card selection says “Not enough energy. Tap Cycle to swap this card.” Cycle is visible and successfully replaces a card for 0 energy (cyclesUsed becomes 1). However, selecting Arc Network with Volt still in reserve instead says “Volt is in reserve. Ready to deploy · 2 energy. Open Reserves to deploy it.” It omits Cycle and directs an unaffordable deployment; Cycle remains visible and works. [zerocard-320x568.png](screenshots/ui-audit-round3-match/zerocard-320x568.png), [zerocard-320x568.json](screenshots/ui-audit-round3-match/zerocard-320x568.json), [zero-reserve-360x640.png](screenshots/ui-audit-round3-match/zero-reserve-360x640.png), [zero-reserve-360x640.json](screenshots/ui-audit-round3-match/zero-reserve-360x640.json) |
| UI-064 | P3 | **Partly** | Compact boards now reduce the two dark tile-path outlines to 2 SVG px (verified computed styles); a noncompact 768 px board retains 3 SVG px. The extruded dark edge plus inner/outer rings still creates more repeated contrast than the small unit identities, particularly on the empty desktop board. Improvement is real, but the original contrast-hierarchy judgement is only partly resolved; this does not reject the approved storybook art direction. [match-320x568.png](screenshots/ui-audit-round3-match/match-320x568.png), [match-1365x950.png](screenshots/ui-audit-round3-match/match-1365x950.png), [exercise-320x568.json](screenshots/ui-audit-round3-match/exercise-320x568.json), [exercise-768x1024.json](screenshots/ui-audit-round3-match/exercise-768x1024.json) |
| UI-065 | P2 | **Partly** | Health/name scaling improves phone markers, but rendered SVG text at 320×568 is still approximately 6.52 px for names and 8.07 px for HP; at 360×640 it is about 6.53/8.09 px. Crowded fixture identities remain difficult to read without inspection/zoom. The tiny landscape default is tracked separately as M3-002. [frozen-320x568.png](screenshots/ui-audit-round3-match/frozen-320x568.png), [frozen-320x568.json](screenshots/ui-audit-round3-match/frozen-320x568.json), [statuses-360x640.png](screenshots/ui-audit-round3-match/statuses-360x640.png), [match-360x640.json](screenshots/ui-audit-round3-match/match-360x640.json) |
| UI-066 | P2 | **Partly** | All five cards fit, and holds open legible full details. On 320×568, card names are 6.5–7.5 CSS px (“Overcharge” 6.5 px); the 100 px hand makes the tiny effect chips and names hard to scan. 360 px names are about 8.1 px. Personal reserve “Deploy N energy” tags are accepted owner intent and are not reported as an issue. [match-320x568.png](screenshots/ui-audit-round3-match/match-320x568.png), [match-320x568.json](screenshots/ui-audit-round3-match/match-320x568.json), [cardhold-320x568.png](screenshots/ui-audit-round3-match/cardhold-320x568.png), [match-360x640.png](screenshots/ui-audit-round3-match/match-360x640.png) |
| UI-068 | P2 | **Partly** | The general-command cost now sits beside its label on phones. At 360, 390 and 430 px, Frozen Thaw, Cancel and War Protocol share a row. At 320×568, Thaw and Cancel are at y441 (38 px high), while War Protocol wraps to y490 (50 px high); the requested shared row is not achieved. Tablet/landscape horizontal overflow is separately M3-001. [frozen-320x568.png](screenshots/ui-audit-round3-match/frozen-320x568.png), [frozen-320x568.json](screenshots/ui-audit-round3-match/frozen-320x568.json), [frozen-360x640.png](screenshots/ui-audit-round3-match/frozen-360x640.png), [frozen-390x844.png](screenshots/ui-audit-round3-match/frozen-390x844.png) |
| UI-071 | P3 | **Fixed** | Captured the opening ribbon for both Assault and Core Heist at all seven viewports, 350 ms after Battle. The core is clear: at 320×568 the ribbon ends at y204.55 while the Heist core begins at y258.22 (53.67 px gap); at 844×390 the ribbon ends at y166.3 and the core begins at y183.42 (17.12 px gap). [banner-320x568.png](screenshots/ui-audit-round3-match/banner-320x568.png), [heistbanner-320x568.png](screenshots/ui-audit-round3-match/heistbanner-320x568.png), [heistbanner-320x568.json](screenshots/ui-audit-round3-match/heistbanner-320x568.json), [heistbanner-844x390.png](screenshots/ui-audit-round3-match/heistbanner-844x390.png), [heistbanner-844x390.json](screenshots/ui-audit-round3-match/heistbanner-844x390.json) |
| UI-079 | P3 | **Fixed** | All four checked pause preferences display recognizable two-segment ticks. Checked-state computed background uses the SVG path M5 12.5l4.5 4.5L19 7, rather than a diagonal slash. Verified phone, tablet, landscape and desktop captures. [checked-390x844.png](screenshots/ui-audit-round3-match/checked-390x844.png), [checked-320x568.png](screenshots/ui-audit-round3-match/checked-320x568.png), [checked-844x390.png](screenshots/ui-audit-round3-match/checked-844x390.png), [exercise-390x844.json](screenshots/ui-audit-round3-match/exercise-390x844.json) |

## New findings

### M3-001 · P2 · Narrow desktop command column clips Confirm, Jab and the general command

**Observed-issue**. **Viewport/state:** 768×1024 and 844×390; pending deployment and selected unit/card/Frozen commands.

**Observed, with measurements:** At 768×1024 the command panel ends at x752, while Confirm ends at x778.64: 26.64 px outside its visible panel (10.64 px beyond the viewport). Selected-unit Jab and War Protocol end at x770.83, 18.83 px past the panel. At 844×390 the panel ends at x834; Confirm ends at x868.64 (34.64 px past the panel and 24.64 past the viewport); Jab/general end at x860.83. The right end cap and parts of the caption/cost are visibly cut. The panel has horizontal overflow (scrollWidth 299/clientWidth 280 at 768; 291/264 at 844), so vertical scrolling does not solve the width budget. Commands can still execute from the visible portion.

**Suggested change:** Constrain each row and its flex children to the command column’s inner width; allow labels to wrap and remove intrinsic minimum widths. Keep the full Confirm caption, cost and right edge inside the panel.

**Evidence:** [confirm-768x1024.png](screenshots/ui-audit-round3-match/confirm-768x1024.png), [confirm-768x1024.json](screenshots/ui-audit-round3-match/confirm-768x1024.json), [confirm-844x390.png](screenshots/ui-audit-round3-match/confirm-844x390.png), [confirm-844x390.json](screenshots/ui-audit-round3-match/confirm-844x390.json), [fixture-orders-844x390.png](screenshots/ui-audit-round3-match/fixture-orders-844x390.png), [fixtureexercise-768x1024.json](screenshots/ui-audit-round3-match/fixtureexercise-768x1024.json), [fixtureexercise-844x390.json](screenshots/ui-audit-round3-match/fixtureexercise-844x390.json).

### M3-002 · P2 · Landscape fit makes the battlefield a miniature despite unused horizontal space

**Observed-issue**. **Viewport/state:** 844×390; opening Assault, Heist, unit selection and online matches.

**Observed, with measurements:** The normal Assault board occupies only x236.52–333.66/y125.5–250.72 (97.14×125.22 px), with 51 hex paths measuring 12.36×13.63 px. General name text renders at about 3.50 px and HP at 4.34 px. The deploy tray and hand remain large while most of the central board column is empty horizontally. Heist hexes are 15.4×16.97 px. Selected fixture hexes grow to 17.76×19.57 px but remain hard to target/read. The same layout occurs online. Enlarge is available, but the default tactical view is substantially less usable than the accepted 320 px portrait compromise.

**Suggested change:** Give short landscape a dedicated space budget: reduce or collapse the deploy tray/hand when appropriate, or default to a readable pannable board with compact hand access. Use the available width instead of scaling the tall board to a small leftover-height slot.

**Evidence:** [match-844x390.png](screenshots/ui-audit-round3-match/match-844x390.png), [match-844x390.json](screenshots/ui-audit-round3-match/match-844x390.json), [heist-844x390.png](screenshots/ui-audit-round3-match/heist-844x390.png), [unitsel-844x390.png](screenshots/ui-audit-round3-match/unitsel-844x390.png), [online-match-host-844x390.png](screenshots/ui-audit-round3-match/online-match-host-844x390.png), [online-match-guest-844x390.png](screenshots/ui-audit-round3-match/online-match-guest-844x390.png).

### M3-004 · P2 · Enlarged-board hint promises dragging, but mouse dragging does not pan

**Observed-issue**. **Viewport/state:** 320×568 and 844×390; enlarged board, mouse input.

**Observed, with measurements:** The hint says “Drag to look around the board. Tap × to fit it again.” A 100×100 px mouse drag leaves the board wrapper at scrollLeft=0/scrollTop=0 at both sizes. At 320 px the enlarged content is 390×582 inside a 320×568 wrapper; at 844 px it is 844×1157 inside 844×390. As a positive control, a wheel event immediately moves the same wrapper to (70,14) at 320 and (0,180) at 844. Offscreen content is scrollable, but the advertised mouse interaction does nothing. Source inspection confirms board pointer handlers suppress accidental clicks after dragging but do not adjust scroll offsets. Touch dragging was not certified by this mouse-input probe.

**Suggested change:** Implement pointer dragging for mouse input, or give input-appropriate scrolling instructions alongside a working pan affordance. Preserve the fit button and avoid treating a pan as a board target tap.

**Evidence:** [pan-before-320x568.png](screenshots/ui-audit-round3-match/pan-before-320x568.png), [pan-after-drag-320x568.png](screenshots/ui-audit-round3-match/pan-after-drag-320x568.png), [pan-after-wheel-320x568.png](screenshots/ui-audit-round3-match/pan-after-wheel-320x568.png), [panprobe-320x568.json](screenshots/ui-audit-round3-match/panprobe-320x568.json), [pan-before-844x390.png](screenshots/ui-audit-round3-match/pan-before-844x390.png), [pan-after-drag-844x390.png](screenshots/ui-audit-round3-match/pan-after-drag-844x390.png), [pan-after-wheel-844x390.png](screenshots/ui-audit-round3-match/pan-after-wheel-844x390.png), [panprobe-844x390.json](screenshots/ui-audit-round3-match/panprobe-844x390.json).

### M3-003 · P3 · Replay calls the first deployment a redeployment

**Observed-issue**. **Viewport/state:** All seven viewports; replay after one first-time Architect deployment followed by a cycle.

**Observed, with measurements:** Started a fresh paid-deployment match, confirmed Architect’s first placement for 2 energy, and cycled one card. Replay toolbar sequence is Command 0 of 2 / Start of match, Command 1 of 2 / “Redeploy Architect · 2 energy”, Command 2 of 2 / Cycle a card. Stepping back repeats the incorrect redeployment caption. Navigation and board playback work. The original command was the first life/first placement, not a return after knockout. replayWhat delegates to describe, whose deployment wording reads the already-applied live unit deployments count.

**Suggested change:** Describe the recorded deployment from its before-command state or recorded redeployment metadata, so first placement says Deploy and only a second-life return says Redeploy.

**Evidence:** [exercise-320x568.json](screenshots/ui-audit-round3-match/exercise-320x568.json), [exercise-360x640.json](screenshots/ui-audit-round3-match/exercise-360x640.json), [exercise-768x1024.json](screenshots/ui-audit-round3-match/exercise-768x1024.json), [exercise-replay-first-320x568.png](screenshots/ui-audit-round3-match/exercise-replay-first-320x568.png).

## Remaining suggestions for existing IDs

- **UI-057:** When a card is selected at zero energy and the free cycle is available, include the Cycle remedy even when the owner is in reserve.
- **UI-064:** Within the approved style, reduce secondary resting-edge/inner-ring contrast and keep stronger contrast for units and legal-target highlights.
- **UI-065:** Keep essential identity/health larger on the fitted board, or expose a clear selected-unit identity/health summary without needing a precise miniature-art hold.
- **UI-066:** Improve the small-hand name/effect hierarchy or offer a readable focused-card peek while keeping the approved reserve tags and the full five-card hand.
- **UI-068:** Budget the 320 px Frozen action row explicitly (shorter button content, tighter spacing or a compact general-command variant) while keeping the cost attached to the name.

## Coverage and method

Node + Playwright, `chromium.launch({channel:"msedge"})`, with `NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules`. A fresh context per scenario/viewport, service workers blocked; settings injected before first navigation and page reloaded (`coach:99`, `motion:false`; confirmation enabled for pending-action states). Every script has a 180 s hard process deadline and actions use 5–10 s timeouts/defaults. Contexts close in finally blocks. The supplied snap harness was copied and extended only under [artifacts](../artifacts/ui-audit-round3-match/). Each capture has DOM geometry/text and console-error records in adjacent JSON; online runs have one JSON log per viewport.

All seven requested viewports have the same 24 base scenarios: match/deploy tray, Heist/resource row/hand, deployment selection, five-card hand/card hold, card selection/Cancel/Cycle, confirmation versus End turn, Reserves and Reserves-to-deploy, unit orders, Frozen, pending Thaw, crowded statuses, building commands and inspection, Enlarge where offered, Assault and Heist opening ribbons, pause and all checked preferences, concede confirmation, results, replay toolbar and pass-and-play handover. 168 base scenario captures were completed. Prepared engine save fixtures supply crowded units, Frozen/Thaw and buildings; these are UI fixtures, not naturally played matches.

Supplemental interaction checks confirm actual first deployment spends 2→0 energy without ending the turn; zero-energy Cycle changes the hand and increments cyclesUsed without spending energy; Cancel restores the hand; replay forward/back/Leave work over two recorded commands; basic Move changes position and spends 1 energy; Thaw clears Frozen, grants Warm and spends 1 energy. At 844×390 the selected-command panel is vertically scrollable (811 px content / 204 px viewport; a tested scroll reached 470 px), so content below the hand is not reported as permanently unreachable. Its separate horizontal clipping is M3-001. Enlarge is intentionally hidden at 768 and 1365 px, not a harness timeout or a finding.

Online: **two isolated contexts at every viewport** create/join a friend room, lock decks and start; capture both seat orientations/private hands; hold a card for 700 ms in both the active and waiting seat; open both pause menus; set the guest context offline, wait for visible red Reconnecting status, restore networking and wait for Connected; then reload and reconnect through Play together → Reconnect to my room. All 14 online steps per viewport completed in the final logs, including one active and one waiting hold per pair. The initial reload probe wrongly assumed automatic room re-entry; it was corrected to the actual menu path and re-run. This was harness behavior, not a product defect.

No inference is made from the pre-existing failing arena, assault, balance, factions, fullscreen, infrastructure, input-shortcuts, mobile-panels or phase-gate suites; no tests were changed or run to manufacture UI findings. Owner-approved 51-hex shape, × close glyph, reserve deployment tags and storybook direction are preserved as review constraints. Measurements are CSS-pixel bounding boxes; SVG “screen font” equals computed font size × screen transform scale (an estimate of rendered type size). Screenshot judgments use the actual saved images. Browser desktop/mobile viewport emulation does not certify physical-device touch, safe-area or OS keyboard behavior.

## Integrity and artifacts

Latest GitHub main observed read-only: `49446140f4d1909b2cf1aa89b8015cadef135615`; the review deliberately tests the explicitly requested working-copy build instead of updating it. Runtime hashes remained unchanged during the review:

- `dist/app.js`: `ac032ac6878ec4393887f6face8a7523b6eeed05d090c67b966ce6a334ddad78`
- `dist/storybook.css`: `ffa5f24bb29e84ce0b2ff64f9c0eee9eb007875865fadd44b91d2cd621bfcc9e`
- `dist/engine.js`: `880d57bd436f86fed8cc21835011c5b49bfa23948a3d137be5584ba7a56044ce`

Unrelated existing `.playwright-cli/` and another reviewer’s round-three menu report/evidence were left alone. Full [machine-readable findings](screenshots/ui-audit-round3-match/findings.json), [evidence directory](screenshots/ui-audit-round3-match/) and [harness/inspection sheets](../artifacts/ui-audit-round3-match/) are saved locally.
