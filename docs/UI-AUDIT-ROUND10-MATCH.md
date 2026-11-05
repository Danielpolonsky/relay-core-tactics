# RELAY match UI audit, round ten

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

Completed November 5, 2026, against **storybook-v4 6b64137e6ce8d9840200458fd64d3f9489da13da**, using the existing **http://127.0.0.1:4179/** dist server. Latest GitHub main **49446140f4d1909b2cf1aa89b8015cadef135615** was fetched and compared read-only; the baseline is eight commits ahead. No game fixes, commits, pushes or server changes were made.

**New findings: P1 0, P2 0, P3 1. Requested verification: Fixed 2, Partly 0, Not fixed 0.** All seven requested viewports were covered: **320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950**. Fresh evidence is ignored by git under **artifacts/ui-audit-evidence/round10-match/**.

## New findings

### M10-001 · P3 · Mirror-match resource chips restore focus to the rival chip after help and online polling

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844 and 430x932; local Assault, both teams The Circuit, own resource/faction-help chip. Also an online Assault mirror match at 320x568.

Focus your resource chip and open faction help with Enter, Space or mouse click. Press Escape. The sheet closes, but focus moves from **#own-chip button** to **#rival-chip button**. Its accessible name changes from **Your general: 12 of 12 health. 1 Charge. Tap for faction help.** to **Rival general: 12 of 12 health. 1 Charge. Tap for faction help.** This reproduces in all **12/12** own-chip return probes; **12/12** rival-chip control probes return correctly. Both buttons share data-plaque="robots". The recreated-control lookup selects the first faction match rather than the exact owning chip.

In the connected online case, focusing the own chip and waiting **5000ms**, without either player taking an action, also moves focus to the rival chip. Opening/closing its help reproduces the same return error after **500ms**. The sheet contents are correct and play remains recoverable; the defect changes keyboard position and player perspective.

**Measurements** (x, y; width×height, CSS px):

| Viewport | Own opener | Actual returned rival chip | Centre displacement | Wrong own returns |
|---|---|---|---:|---:|
| 320x568 | 62.41, 418.5; 63.59×26 | 248.41, 149; 63.59×26 | 327.45px | 3 / 3 |
| 360x640 | 62.41, 475.5; 63.59×26 | 288.41, 149; 63.59×26 | 397.09px | 3 / 3 |
| 390x844 | 70.41, 643.5; 63.59×26 | 318.41, 153; 63.59×26 | 549.63px | 3 / 3 |
| 430x932 | 70.41, 731.5; 63.59×26 | 358.41, 153; 63.59×26 | 646.22px | 3 / 3 |

**Suggested change:** include team or containing chip host in the stable focus key, and restore only that exact chip for modal return and render/poll updates.

**Evidence:** [explore10-320x568.json](../artifacts/ui-audit-evidence/round10-match/explore10-320x568.json), [explore10-360x640.json](../artifacts/ui-audit-evidence/round10-match/explore10-360x640.json), [explore10-390x844.json](../artifacts/ui-audit-evidence/round10-match/explore10-390x844.json), [explore10-430x932.json](../artifacts/ui-audit-evidence/round10-match/explore10-430x932.json). Screenshots: [explore10-320x568-own-chip-Enter.png](../artifacts/ui-audit-evidence/round10-match/explore10-320x568-own-chip-Enter.png), [explore10-360x640-own-chip-Enter.png](../artifacts/ui-audit-evidence/round10-match/explore10-360x640-own-chip-Enter.png), [explore10-390x844-own-chip-Enter.png](../artifacts/ui-audit-evidence/round10-match/explore10-390x844-own-chip-Enter.png), [explore10-430x932-own-chip-Enter.png](../artifacts/ui-audit-evidence/round10-match/explore10-430x932-own-chip-Enter.png). Online: [online-explore10-320x568.json](../artifacts/ui-audit-evidence/round10-match/online-explore10-320x568.json), [online-explore10-own-chip-poll-320x568.png](../artifacts/ui-audit-evidence/round10-match/online-explore10-own-chip-poll-320x568.png), [online-explore10-own-chip-close-320x568.png](../artifacts/ui-audit-evidence/round10-match/online-explore10-own-chip-close-320x568.png).

Resource chips are hidden at 768x1024, 844x390 and 1365x950; these are not applicable for this finding. No design-judgement finding was added.

## Requested fix verification

| Item | Status | Evidence-backed result | Evidence |
|---|---|---|---|
| M9-001 | **Fixed** | All 42 activation probes pass: keyboard deploy selection focuses the first legal home hex; actor choice, Fire, Repair, repair actor and Dismantle retain their matching recreated control after 500ms. Dismantle exposes Confirm. All 7 deployment-card idle online polls retain the exact opener for 5 seconds; active-hand control probes also retain focus. | [verification-summary.json](../artifacts/ui-audit-evidence/round10-match/verification-summary.json); [fresh9-320x568.json](../artifacts/ui-audit-evidence/round10-match/fresh9-320x568.json), [fresh9-844x390.json](../artifacts/ui-audit-evidence/round10-match/fresh9-844x390.json), [fresh9-1365x950.json](../artifacts/ui-audit-evidence/round10-match/fresh9-1365x950.json); [online-fresh9-320x568.json](../artifacts/ui-audit-evidence/round10-match/online-fresh9-320x568.json), [online-fresh9-1365x950.json](../artifacts/ui-audit-evidence/round10-match/online-fresh9-1365x950.json) |
| M9-002 | **Fixed** | Focused enlarged-board hex rectangles are fully inside the viewport after settling: 231 hex stops across all five zoom-enabled layouts, zero partially offscreen focused hexes. 320x568 and 360x640 both pass, including prior edge targets 4,-3 and 3,0. Escape restores the fitted game. | [zoomkeys9-settled-320x568.json](../artifacts/ui-audit-evidence/round10-match/zoomkeys9-settled-320x568.json), [zoomkeys9-settled-360x640.json](../artifacts/ui-audit-evidence/round10-match/zoomkeys9-settled-360x640.json); [verification-summary.json](../artifacts/ui-audit-evidence/round10-match/verification-summary.json) |

| Viewport | Command focus probes | Online deployment polls | Enlarged-board hex stops / clipping |
|---|---:|---:|---|
| 320x568 | 6/6 | 1/1 | 47 / 0 clipped |
| 360x640 | 6/6 | 1/1 | 45 / 0 clipped |
| 390x844 | 6/6 | 1/1 | 45 / 0 clipped |
| 430x932 | 6/6 | 1/1 | 45 / 0 clipped |
| 768x1024 | 6/6 | 1/1 | Not exposed |
| 844x390 | 6/6 | 1/1 | 49 / 0 clipped |
| 1365x950 | 6/6 | 1/1 | Not exposed |

One-second edge rechecks: at 320x568, hex 4,-3 is x=257.68, width=48.08, right=305.77; at 360x640, hex 3,0 is x=306.15, width=48.08, right=354.23. Both have their entire 48.08px width visible without an Arrow-key correction. Evidence: [zoom-edge9-320x568.json](../artifacts/ui-audit-evidence/round10-match/zoom-edge9-320x568.json), [zoom-edge9-360x640.json](../artifacts/ui-audit-evidence/round10-match/zoom-edge9-360x640.json), [zoom-edge9-320x568-after1000.png](../artifacts/ui-audit-evidence/round10-match/zoom-edge9-320x568-after1000.png), [zoom-edge9-360x640-after1000.png](../artifacts/ui-audit-evidence/round10-match/zoom-edge9-360x640-after1000.png).

Backward Shift+Tab traversal also passes at all five zoom-enabled sizes; no newly focused hex is partly outside the viewport. Full reverse records are enumerated in the companion JSON.

All seven evidence-file pairs and all enlarged-board records are enumerated in the companion JSON. The new same-faction resource-chip issue is separate from M9-001’s deployment/actor/building scope.

## Fresh coverage and results

The final manifest contains **810 scenario/step records**. Recorded scenario errors: **0**; failed recorded action steps: **0**; recorded page errors: **0**; document-width overflow records: **0**. These are measurement/harness counts, not a claim that the UI has no defects. Superseded hidden-control attempts are retained separately and excluded from the final manifest.

- All seven: Assault and Heist openings and banners; reserves, deployment, pending Confirm, hand/actor selection, crowded board, buildings, Frozen/Thaw, zero-energy Cycle and Cancel, pause/preferences, concede/results, replay, resume, pass-and-play privacy/reveal and North home-zone names.
- All seven: actual keyboard Move/Thaw, turret Fire/Dismantle, mouse Repair, Phase Gate travel, enemy reach, unit/rival inspection, Help/journal, card/building/crew modal boundaries, keyword help, Abilities/Stats/About navigation, Heist core Pass/Confirm, contested/armed extraction and actual final bank/win.
- All seven: two independent online clients in both Assault and Heist create/join/ready/start, active/waiting Enter/Space/click/hold inspection, both pause sheets, actual deployment, turn handover, disconnect/reconnect, reload/resume, concede, both results and final board. Offline End turn is queued where the disconnected guest is active; the other first-turn ordering is explicitly skipped.
- All seven: touch-emulated card selection, actual deployment, held card inspection, and zoom pan where exposed; bot turn pause/resume. Mouse drag/wheel on all five zoom-enabled layouts; keyboard Tab/Shift+Tab focus and Escape on the enlarged board. Tablet/desktop zoom is intentionally hidden where the board fits.
- 844x390 touch: rotation dialog naming and focus containment, underlying app inert, Continue enables play, then choice survives a second rotation and reload/resume.
- Fresh exploration: same-faction own/rival resource-chip help return matrix, online unchanged-poll chip restoration, and a waiting-player card inspection sheet kept open across offline/reconnect at 320x568, 844x390 and 1365x950. The sheet stays open and returns to its original card.

Coverage manifest: [coverage-summary.json](../artifacts/ui-audit-evidence/round10-match/coverage-summary.json). Verification manifest: [verification-summary.json](../artifacts/ui-audit-evidence/round10-match/verification-summary.json). Touch landscape: [rotate8.json](../artifacts/ui-audit-evidence/round10-match/rotate8.json), [rotate8-continued.png](../artifacts/ui-audit-evidence/round10-match/rotate8-continued.png), [rotate8-deployed.png](../artifacts/ui-audit-evidence/round10-match/rotate8-deployed.png), [rotate8-resumed.png](../artifacts/ui-audit-evidence/round10-match/rotate8-resumed.png). All-view screenshots and visual contact sheets remain in the evidence directory.

## Scope and limits

- Node + Playwright using installed msedge, new contexts per viewport, serviceWorkers:block, coach:99 and motion:false before first load followed by reload; confirmActions:true for Confirm probes. No physical touch device, OS safe-area or separate screen-reader session.
- Review only. No changes to dist/, tests/ or release/, no commits or pushes, and no server start/stop/restart. SHA-256 comparison covers 126 protected files.
- Earlier-round harnesses were adapted, but every reported measurement and screenshot was freshly generated against the current dist server. Historical scenario names such as fresh9/buildactions8verified/rotate8 in round10 filenames denote harness lineage, not reused evidence.
- Concurrent round-ten menu-audit reports appeared during the run and were left untouched. The audit baseline and all protected application files remained unchanged.
- The first exploratory hidden-chip attempts waited on controls intentionally hidden in tablet/landscape/desktop layouts. Superseded JSON remains under superseded-hidden-*; visibility-aware reruns log these as not applicable. The initial combined exploration reached its hard deadline; the remaining sizes were rerun separately. One deeper-coverage batch runner was rescheduled from two to four workers; incomplete jobs were rerun and all required jobs completed.
- Accepted 51-hex board shape, × close character, reserve-owner Deploy tags, storybook/stump art and the 320px fitted-board/zoom tradeoff are not findings. Pre-existing arena, assault, balance, factions, fullscreen, infrastructure, input-shortcuts, mobile-panels and phase-gate suite failures were excluded; those suites were not used to create UI findings.
- A transient enlarged-board pan hint overlaps part of a top-row target during its initial display and fades after 4.5 seconds; it did not leave a persistent hidden target. No additional finding is raised for that transient hint. No additional layout defect was confirmed in the reviewed captures.

Protected-file changes detected: **0**; new protected files: **0**. Integrity records: [integrity-before.json](../artifacts/ui-audit-evidence/round10-match/integrity-before.json), [integrity-final.json](../artifacts/ui-audit-evidence/round10-match/integrity-final.json). Structured report: [ui-audit-round10-match.json](audit-findings/ui-audit-round10-match.json).
