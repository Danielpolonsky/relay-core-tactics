# RELAY match UI audit, round nine

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

Completed November 5, 2026, against **storybook-v4 24bfdcfa1cf851901d1d8daa3376b5cf9c201800**, using the existing **http://127.0.0.1:4179/** dist server. Latest GitHub main **49446140f4d1909b2cf1aa89b8015cadef135615** was fetched and compared read-only. Concurrent menu/setup work was preserved; see scope notes below. No game fixes, commits, pushes or server changes were made by this audit.

**New findings: P1 0, P2 1, P3 1. Requested verification: Fixed 4, Partly 0, Not fixed 0.** Evidence is local and ignored by git under **artifacts/ui-audit-evidence/round9-match/**. All seven requested sizes were covered: **320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950**.

## New findings

### M9-001 · P2 · Deployment and building command redraws discard keyboard focus

**Observed-issue. Viewport/state:** all seven sizes; own turn, Confirm actions enabled; deployment tray, actor choice and owned Arc Turret Repair/Dismantle. Also the active player's deployment tray in a connected online match with no opponent action.

Enter on each tested control replaces the active element and leaves focus on **BODY** after **500ms**. The action still exposes legal actors/targets or Confirm, but the user loses their position. At 320/360/390/430 widths, Repair and repair-actor choice each require **11 Tabs** to reach the next actionable actor/target; Dismantle requires **16 Tabs** to reach Confirm. At 1365x950, Dismantle requires **63 Tabs**, traversing the board and other controls. These are actual sequential Tab counts in the saved crowded-board fixture, without manually refocusing an action.

Online adds an idle variant: focus a deployment card and wait **five seconds**, without activating anything or having the other client act. Focus becomes BODY at every viewport. The hand card retains focus through the same window. The repaired M8-003 hand behavior therefore does not cover deployment cards.

**Measurements:** every one of the **35 command-activation probes** ends on BODY. Every one of the **7 online deployment-poll probes** loses focus; all **7 active-hand poll probes** retain it. Tabs to the next legal action are:

| Viewport | Deploy | Actor choice | Repair | Repair actor | Dismantle → Confirm |
|---|---:|---:|---:|---:|---:|
| 320x568 | 6 | 1 | 11 | 11 | 16 |
| 360x640 | 6 | 1 | 11 | 11 | 16 |
| 390x844 | 6 | 1 | 11 | 11 | 16 |
| 430x932 | 6 | 1 | 11 | 11 | 16 |
| 768x1024 | 7 | 12 | 13 | 13 | 32 |
| 844x390 | 8 | 12 | 13 | 13 | 20 |
| 1365x950 | 7 | 12 | 13 | 13 | 63 |

**Suggested change:** preserve the matching recreated deployment/actor/building control, or deliberately focus the next legal actor/target or Confirm. Extend unchanged-poll focus preservation to deployment cards.

**Evidence:** [fresh9-320x568.json](../artifacts/ui-audit-evidence/round9-match/fresh9-320x568.json), [fresh9-360x640.json](../artifacts/ui-audit-evidence/round9-match/fresh9-360x640.json), [fresh9-390x844.json](../artifacts/ui-audit-evidence/round9-match/fresh9-390x844.json), [fresh9-430x932.json](../artifacts/ui-audit-evidence/round9-match/fresh9-430x932.json), [fresh9-768x1024.json](../artifacts/ui-audit-evidence/round9-match/fresh9-768x1024.json), [fresh9-844x390.json](../artifacts/ui-audit-evidence/round9-match/fresh9-844x390.json), [fresh9-1365x950.json](../artifacts/ui-audit-evidence/round9-match/fresh9-1365x950.json). Online records: [online-fresh9-320x568.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-320x568.json), [online-fresh9-360x640.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-360x640.json), [online-fresh9-390x844.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-390x844.json), [online-fresh9-430x932.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-430x932.json), [online-fresh9-768x1024.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-768x1024.json), [online-fresh9-844x390.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-844x390.json), [online-fresh9-1365x950.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-1365x950.json). Representative screenshots: [fresh-focus-building-dismantle-320x568.png](../artifacts/ui-audit-evidence/round9-match/fresh-focus-building-dismantle-320x568.png), [fresh-focus-building-dismantle-1365x950.png](../artifacts/ui-audit-evidence/round9-match/fresh-focus-building-dismantle-1365x950.png), [online-fresh9-deploy-idle-320x568.png](../artifacts/ui-audit-evidence/round9-match/online-fresh9-deploy-idle-320x568.png).

### M9-002 · P3 · Enlarged-board Tab navigation leaves edge hexes mostly outside the viewport

**Observed-issue. Viewport/state:** **320x568 and 360x640**, enlarged board, keyboard Tab traversal from the zoom close control.

At 320x568, the eleventh Tab focuses hex **4,-3** at **x=308.68, width=48.08, right=356.77**. Only **11.32px (23.5%)** of its width is inside the viewport. At 360x640, the twenty-sixth Tab focuses hex **3,0** at **x=336.15, width=48.08, right=384.23**; only **23.85px (49.6%)** is visible. Both target centers are outside the viewport, and both rectangles remain unchanged after another **1000ms**. This affects seeing the keyboard target while using the zoom mode intended to make small boards usable.

This is recoverable: **Arrow Right** pans 40px/30px and brings the whole target into view; Escape returns to the fitted game. No fully offscreen target was observed. Settled traversal at 390x844, 430x932 and 844x390 did not reproduce the center clipping; zoom is intentionally hidden at 768x1024 and 1365x950.

**Suggested change:** scroll the full bounding rectangle of each newly focused board target into the board viewport with a small margin.

**Evidence:** [zoom-edge9-320x568.json](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-320x568.json), [zoom-edge9-360x640.json](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-360x640.json); [zoom-edge9-320x568-after1000.png](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-320x568-after1000.png), [zoom-edge9-360x640-after1000.png](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-360x640-after1000.png), [zoom-edge9-320x568-arrow.png](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-320x568-arrow.png), [zoom-edge9-360x640-arrow.png](../artifacts/ui-audit-evidence/round9-match/zoom-edge9-360x640-arrow.png). All-view traversal: [zoomkeys9-settled-320x568.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-320x568.json), [zoomkeys9-settled-360x640.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-360x640.json), [zoomkeys9-settled-390x844.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-390x844.json), [zoomkeys9-settled-430x932.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-430x932.json), [zoomkeys9-settled-768x1024.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-768x1024.json), [zoomkeys9-settled-844x390.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-844x390.json), [zoomkeys9-settled-1365x950.json](../artifacts/ui-audit-evidence/round9-match/zoomkeys9-settled-1365x950.json).

## Requested fix verification

| Item | Status | Evidence-backed result | Evidence |
|---|---|---|---|
| M8-001 | **Fixed** | Lowercase i and uppercase I both open the full Arc Turret sheet. Building buttons expose aria-keyshortcuts="I" and "Press I for full details". Escape returns to building-S:b1. Pointer-hold inspection still opens the same full details. | [building8-320x568.json](../artifacts/ui-audit-evidence/round9-match/building8-320x568.json), [building8-844x390.json](../artifacts/ui-audit-evidence/round9-match/building8-844x390.json), [building8-1365x950.json](../artifacts/ui-audit-evidence/round9-match/building8-1365x950.json) |
| M8-002 | **Fixed** | Dismantle pending Confirm announces "Arc Turret, 5 health, active, legal target, chosen" on the focusable building button, matching the chosen legal hex. Confirm is visible and the accessibility tree contains the updated name. | [building8-320x568.json](../artifacts/ui-audit-evidence/round9-match/building8-320x568.json), [building8-844x390.json](../artifacts/ui-audit-evidence/round9-match/building8-844x390.json), [building8-1365x950.json](../artifacts/ui-audit-evidence/round9-match/building8-1365x950.json) |
| M8-003 | **Fixed** | Waiting-player hand focus survives a five-second unchanged poll window. After Enter, Space or click opens a waiting-card sheet, Escape restores the exact data-card opener and it remains focused after 500ms and five seconds. Hand IDs and phase are unchanged in all 28 probes. Active-player hand focus also survives the five-second window. Deployment cards are a different control and are covered by M9-001. | [online-focus9-320x568.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-320x568.json), [online-focus9-844x390.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-844x390.json), [online-focus9-1365x950.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-1365x950.json), [online-fresh9-320x568.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-320x568.json), [online-fresh9-844x390.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-844x390.json), [online-fresh9-1365x950.json](../artifacts/ui-audit-evidence/round9-match/online-fresh9-1365x950.json) |
| M6-003 | **Fixed** | Card info, Reserves, Pause, Help and board-unit inspection return to matching openers; selected-unit Info returns to inspect-selected at 768x1024, 844x390 and 1365x950 where it is visible. Compact layouts use board-unit inspection. Reserves passes 42 repeated Escape/Close return checks. Online waiting-card return now persists through polls. New command activation losses in M9-001 are outside this modal-close finding. | [verify-320x568.json](../artifacts/ui-audit-evidence/round9-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round9-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round9-match/verify-1365x950.json), [focus8-320x568.json](../artifacts/ui-audit-evidence/round9-match/focus8-320x568.json), [focus8-844x390.json](../artifacts/ui-audit-evidence/round9-match/focus8-844x390.json), [focus8-1365x950.json](../artifacts/ui-audit-evidence/round9-match/focus8-1365x950.json), [online-focus9-320x568.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-320x568.json), [online-focus9-844x390.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-844x390.json), [online-focus9-1365x950.json](../artifacts/ui-audit-evidence/round9-match/online-focus9-1365x950.json), [building8-320x568.json](../artifacts/ui-audit-evidence/round9-match/building8-320x568.json), [building8-844x390.json](../artifacts/ui-audit-evidence/round9-match/building8-844x390.json), [building8-1365x950.json](../artifacts/ui-audit-evidence/round9-match/building8-1365x950.json) |

All seven viewport evidence files for each item are enumerated in the companion JSON. M6-003's modal-return scope is Fixed; M9-001 covers separate command activation and idle deployment focus losses.

## Coverage and checks

The final manifest contains **654 scenario/step records**. Recorded scenario errors: **0**; failed recorded action steps: **0**; recorded page errors: **0**; document-width overflow records: **0**. These are harness/measurement counts, not a claim that the UI is defect-free. The manifest includes exploratory and supplemental zoom records; the settled and one-second probes are authoritative for M9-002.

- All seven viewports: Assault and Heist opening/banner; reserve/deploy/pending Confirm; hand and actor selection; occupied board with buildings; Frozen/Thaw; zero-energy Cycle/Cancel; pause/preferences; concede/results; replay and resume; pass-and-play privacy/reveal and North home-zone names.
- All seven: real keyboard Move/Thaw, turret Fire/Dismantle, mouse Repair, Phase Gate travel, enemy reach, own/rival inspection, Help/journal, keyword and crew-sheet focus boundaries, Abilities/Stats/About navigation; Heist carried core, Pass/Confirm, contested and armed extraction, final bank and win.
- All seven: two independent online clients create/join/ready/start, active/waiting hand Enter/Space/click/hold, both pause sheets, actual deployment and turn handover, disconnect/reconnect, reload/resume, concession, both results and final board. Queued offline End turn is exercised only when the guest seat is active; the other seat order is explicitly skipped.
- All seven: Edge touch emulation selects cards and deploys, long-holds card info, and pans the enlarged board where available. Mouse drag and wheel tested at 320/360/390/430/844 widths. Tablet/desktop zoom is intentionally hidden when the board fits. Keyboard enlarged-board checks cover every viewport where zoom is available.
- Touch landscape 844x390: rotate dialog named and app inert, covered End turn cannot receive focus, Continue enables card selection/deployment, second rotation and reload/resume retain the choice. Rotation evidence: rotate8.json and rotate8-*.png (historical script name, current round-nine output).
- Fresh live rechecks in this continuation: building shortcuts/announcements all seven; offline modal returns all seven; online hand retention and deployment polling at 320x568 and 1365x950; command activation at 320x568 and 1365x950; zoom Tab traversal all available sizes and one-second edge-target probes at 320/360; touch landscape rotation/continue.

Coverage/record manifest: [coverage-summary.json](../artifacts/ui-audit-evidence/round9-match/coverage-summary.json). Verification summary: [verification-summary.json](../artifacts/ui-audit-evidence/round9-match/verification-summary.json). Touch evidence: [rotate8.json](../artifacts/ui-audit-evidence/round9-match/rotate8.json), [touch-844x390.json](../artifacts/ui-audit-evidence/round9-match/touch-844x390.json). Visual contact sheets and full-size source screenshots remain in the evidence directory.

## Scope and limits

- Review only: no application, tests or release edits by this audit; no server start/stop/restart, commit or push. Existing dist server on port 4179 retained.
- The unfinished round-nine artifacts found in the workspace were retained and validated; fresh rechecks above supplement them. All artifacts stay under round9-match. Earlier-round scripts were adapted without changing application code.
- Concurrent owner work changed menu/setup/workshop paths in dist/app.js and a home-deck CSS rule during the review. It was inspected read-only and preserved. Shared modal-return checks were rerun across all seven sizes after that change. Baseline remains storybook-v4 24bfdcf; integrity-final9.json records the final working-tree state.
- Node/Playwright Edge emulation and Chromium accessibility-tree inspection; no physical touch device, OS keyboard/safe-area test, or separate screen-reader session. Runtime loaded with serviceWorkers:block, coach:99 and motion:false, with confirmActions:true for Confirm probes.
- Accepted 51-hex board shape, × close character, reserve-owner Deploy tags, storybook/stump art and 320px fit-plus-zoom constraints are not findings. Listed pre-existing failed suites were not treated as UI regressions.
- One early 90ms Reserves-return sample at 320x568 recorded BODY. It is retained as superseded-verify-90ms-320x568.json; the complete modal-return matrix was rerun at 500ms, and 42 repeated Reserves checks passed after 500ms. The final modal-return assessment uses those settled probes.
- No new layout defect was confirmed outside the two findings. Zero harness errors does not mean zero UI defects. Enlarged-board partial clipping is distinct from document overflow; the recorded document-width checks pass.

Final working-tree record: [integrity-final9.json](../artifacts/ui-audit-evidence/round9-match/integrity-final9.json). Structured report: [ui-audit-round9-match.json](audit-findings/ui-audit-round9-match.json).
