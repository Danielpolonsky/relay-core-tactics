# RELAY match UI audit, round eight

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

Completed November 4, 2026 (America/Los_Angeles), against **storybook-v4 b9837b221c8e32f49b9ddd771ec19250b9e0246a**. Existing dist server: http://127.0.0.1:4179/. Latest GitHub main **49446140f4d1909b2cf1aa89b8015cadef135615** was fetched and compared read-only before report work. No application changes, commits, pushes, or server restarts.

Evidence is local and ignored by git under **artifacts/ui-audit-evidence/round8-match/**.

New findings: **P1 0, P2 3, P3 0**; all Observed-issue. Requested fix verification: **Fixed 5, Partly 1, Not fixed 0**.

## New findings

### M8-001 · P2 · Owned buildings have no keyboard action for full inspection

**Observed-issue. Viewport/state:** 1365x950, 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390; Own turn, active owned Arc Turret focused or selected for a building command.

Enter and Space select the building command panel; i and I open no dialog. No Info/Inspect control is present in that panel. A pointer hold on the same turret opens its full building inspection with health, power, ability, building rules and keyword controls. The new unit Inspect shortcut does not extend to buildings, leaving the full building sheet unavailable by keyboard on the owner’s turn.

**Measurements:** `{"keys":["Enter","Space","i","I"],"dialogsAfterEachKey":0,"buildingAriaKeyshortcuts":null,"buildingAriaDescription":null,"commandControls":["Cancel","Fire","Repair","Dismantle"],"pointerHoldMs":650,"pointerHoldOpensBuildingInspection":true,"reproducedViewports":7}`

**Suggested change:** Give focused buildings the same announced I inspection action as units, or add a keyboard-reachable Info button to the building command panel, and return focus to its opener on close.

**Evidence:** [building8-1365x950.json](../artifacts/ui-audit-evidence/round8-match/building8-1365x950.json), [building8-command-1365x950.png](../artifacts/ui-audit-evidence/round8-match/building8-command-1365x950.png), [building8-pointer-sheet-1365x950.png](../artifacts/ui-audit-evidence/round8-match/building8-pointer-sheet-1365x950.png), [building8-320x568.json](../artifacts/ui-audit-evidence/round8-match/building8-320x568.json), [building8-command-320x568.png](../artifacts/ui-audit-evidence/round8-match/building8-command-320x568.png), [building8-pointer-sheet-320x568.png](../artifacts/ui-audit-evidence/round8-match/building8-pointer-sheet-320x568.png), [building8-844x390.json](../artifacts/ui-audit-evidence/round8-match/building8-844x390.json), [building8-command-844x390.png](../artifacts/ui-audit-evidence/round8-match/building8-command-844x390.png), [building8-pointer-sheet-844x390.png](../artifacts/ui-audit-evidence/round8-match/building8-pointer-sheet-844x390.png). All seven viewport records are listed in the companion JSON.

### M8-002 · P2 · Building buttons omit legal-target and chosen announcements

**Observed-issue. Viewport/state:** 1365x950, 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390; Confirm actions enabled; owned Arc Turret selected for Dismantle, before Confirm.

The turret is visually targetable and its underlying hex announces legal target and chosen. The separate focusable turret button still announces only “Arc Turret, 5 health, active”. Assistive technology users focusing the named structure do not receive its target or selection state, although the equivalent unit names now include both. This is the structure-specific counterpart of the repaired unit announcement gap.

**Measurements:** `{"buildingName":"Arc Turret, 5 health, active","buildingTargetable":true,"buildingTabindex":"0","underlyingHexName":"Hex 1, -1, legal target, chosen","confirmVisible":true,"reproducedViewports":7}`

**Suggested change:** Apply legal-target and chosen state to accessible building names or descriptions whenever highlights update, using the same state as their hexes and the unit buttons.

**Evidence:** [building8-1365x950.json](../artifacts/ui-audit-evidence/round8-match/building8-1365x950.json), [building8-dismantle-1365x950.png](../artifacts/ui-audit-evidence/round8-match/building8-dismantle-1365x950.png), [building8-320x568.json](../artifacts/ui-audit-evidence/round8-match/building8-320x568.json), [building8-dismantle-320x568.png](../artifacts/ui-audit-evidence/round8-match/building8-dismantle-320x568.png), [building8-844x390.json](../artifacts/ui-audit-evidence/round8-match/building8-844x390.json), [building8-dismantle-844x390.png](../artifacts/ui-audit-evidence/round8-match/building8-dismantle-844x390.png). All seven viewport records are listed in the companion JSON.

### M8-003 · P2 · Unchanged online polls clear keyboard focus from the hand

**Observed-issue. Viewport/state:** 1365x950, 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390; Connected online match, waiting player’s own hand; no opponent command or turn change.

Focusing a hand card and waiting for the next successful room poll moves focus to BODY even though the hand and turn are unchanged. Closing a waiting-card sheet initially restores the correct card, but the next poll removes that restored focus too. Keyboard users lose their place during normal planning and cannot rely on Enter/Space acting on the card they just focused.

**Measurements:** `{"pollIntervalMs":1500,"probeWaitMs":1500,"focusedBefore":"BUTTON with data-card","focusedAfter":"BODY","handAndPhaseUnchanged":true,"reproducedViewports":7,"byViewport":[{"viewport":[1365,950],"opener":"N:c7","immediate":{"tag":"BUTTON","card":"N:c7"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["N:c7","N:c10","N:c0","N:c2","N:c3"],"handAfter":["N:c7","N:c10","N:c0","N:c2","N:c3"]},{"viewport":[320,568],"opener":"N:c2","immediate":{"tag":"BUTTON","card":"N:c2"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["N:c2","N:c9","N:c12","N:c5","N:c8"],"handAfter":["N:c2","N:c9","N:c12","N:c5","N:c8"]},{"viewport":[360,640],"opener":"N:c0","immediate":{"tag":"BUTTON","card":"N:c0"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["N:c0","N:c7","N:c9","N:c11","N:c10"],"handAfter":["N:c0","N:c7","N:c9","N:c11","N:c10"]},{"viewport":[390,844],"opener":"N:c6","immediate":{"tag":"BUTTON","card":"N:c6"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["N:c6","N:c4","N:c0","N:c13","N:c1"],"handAfter":["N:c6","N:c4","N:c0","N:c13","N:c1"]},{"viewport":[430,932],"opener":"S:c2","immediate":{"tag":"BUTTON","card":"S:c2"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["S:c2","S:c4","S:c12","S:c0","S:c10"],"handAfter":["S:c2","S:c4","S:c12","S:c0","S:c10"]},{"viewport":[768,1024],"opener":"N:c10","immediate":{"tag":"BUTTON","card":"N:c10"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["N:c10","N:c2","N:c3","N:c4","N:c6"],"handAfter":["N:c10","N:c2","N:c3","N:c4","N:c6"]},{"viewport":[844,390],"opener":"S:c3","immediate":{"tag":"BUTTON","card":"S:c3"},"after":{"tag":"BODY"},"phaseBefore":"Friend’s turn","phaseAfter":"Friend’s turn","handBefore":["S:c3","S:c12","S:c6","S:c1","S:c10"],"handAfter":["S:c3","S:c12","S:c6","S:c1","S:c10"]}]}`

**Suggested change:** Avoid redrawing the hand for an unchanged connected status, or preserve and resolve focused card identity across the redraw. Preserve returned modal focus through subsequent polls.

**Evidence:** [online-focus8-1365x950.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-1365x950.json), [online-idle-focus8-1365x950.png](../artifacts/ui-audit-evidence/round8-match/online-idle-focus8-1365x950.png), [online-focus8-320x568.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-320x568.json), [online-idle-focus8-320x568.png](../artifacts/ui-audit-evidence/round8-match/online-idle-focus8-320x568.png), [online-focus8-844x390.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-844x390.json), [online-idle-focus8-844x390.png](../artifacts/ui-audit-evidence/round8-match/online-idle-focus8-844x390.png). All seven viewport records are listed in the companion JSON.

## Verification of the six requested fixes

| Item | Status | Verified behavior and remaining gap | Evidence |
|---|---|---|---|
| M7-001 | **Fixed** | Keyboard Cycle focuses the newly drawn card instance at all seven sizes; each focused data-card matches the set difference of the hand before and after Cycle. | [verify-320x568.json](../artifacts/ui-audit-evidence/round8-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round8-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round8-match/verify-1365x950.json) |
| M7-002 | **Fixed** | Lowercase i and uppercase I open full deployed-unit details at all seven sizes. Unit buttons expose aria-keyshortcuts="I" and the description "Press I for full details". Owned-building inspection is separately reported as M8-001. | [unitkeys-320x568.json](../artifacts/ui-audit-evidence/round8-match/unitkeys-320x568.json), [unitkeys-844x390.json](../artifacts/ui-audit-evidence/round8-match/unitkeys-844x390.json), [unitkeys-1365x950.json](../artifacts/ui-audit-evidence/round8-match/unitkeys-1365x950.json) |
| M7-003 | **Fixed** | Touch+mobile 844x390 exposes a named dialog and Play in landscape button. The app is inert while it is shown; covered End turn cannot take focus and is absent from the accessibility tree. Continue enables touch selection/deployment and zoom/pan. A second rotation and reload/resume retain the session choice. | [touch-844x390.json](../artifacts/ui-audit-evidence/round8-match/touch-844x390.json) |
| M7-004 | **Fixed** | After South hands over and North reveals, North’s general hex and all ten legal North deployment hexes read Your general home zone at every viewport. | [zonekeys-320x568.json](../artifacts/ui-audit-evidence/round8-match/zonekeys-320x568.json), [zonekeys-844x390.json](../artifacts/ui-audit-evidence/round8-match/zonekeys-844x390.json), [zonekeys-1365x950.json](../artifacts/ui-audit-evidence/round8-match/zonekeys-1365x950.json) |
| M6-001 | **Fixed** | The requested chosen-unit gap is repaired: the pending Thaw target announces “Your Volt. 4 health, 0 shield. Frozen, legal target, chosen” in DOM names and the accessibility tree at all seven sizes. Structure buttons still lack target/chosen state; that separate occupant type is M8-002. | [verify-320x568.json](../artifacts/ui-audit-evidence/round8-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round8-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round8-match/verify-1365x950.json) |
| M6-003 | **Partly** | Offline Card info and Reserves return to their matching hand-card/Reserves opener at all seven sizes. Selected-unit Info returns to inspect-selected at 768x1024, 844x390 and 1365x950, where that control is visible; compact layouts return I-opened details to the board unit. Reserves passed 42 repeated Escape/Close checks after settling. Online waiting-card close initially restores the opener, but unchanged polling redraws it and drops focus to BODY at every viewport (M8-003). | [verify-320x568.json](../artifacts/ui-audit-evidence/round8-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round8-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round8-match/verify-1365x950.json) |

**M6-003 remaining evidence:** [online-focus8-320x568.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-320x568.json), [online-focus8-360x640.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-360x640.json), [online-focus8-390x844.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-390x844.json), [online-focus8-430x932.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-430x932.json), [online-focus8-768x1024.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-768x1024.json), [online-focus8-844x390.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-844x390.json), [online-focus8-1365x950.json](../artifacts/ui-audit-evidence/round8-match/online-focus8-1365x950.json). All 21 online Enter/Space/click closure probes initially restore their hand-card opener, then lose it on polling. The same failure occurs without opening a sheet, so the broader redraw problem is recorded once as M8-003. The requested chosen-unit portion of M6-001 is Fixed; buildings remain separately covered by M8-002.

## Coverage and outcome

All seven requested sizes were exercised: **320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950**. The final manifest has **336 canonical scenario records**, including **175 base states**, **140 online action-chain step records**, and **70 online focus/setup step records**. Canonical scenario errors: **0**; failed canonical action steps: **0**; recorded page errors: **0**. These counts describe harness completion; the three observed UI defects above remain.

The base pass covers Assault/Heist openings, reserves/deployment and pending Confirm, hand/card/unit selection, Freeze/Thaw, crowded units and buildings, inspection, zoom, opening banners, pause/preferences, concede/results, replay, zero energy, resume-home and pass-and-play privacy/reveal. Supplemental checks cover enemy reach, friendly/rival details, Help, journal, keyword focus boundaries, selected command scrolling, actual Move/Thaw, zero-energy Cycle/Cancel, replay forward/back, mouse drag/wheel, and unit-detail Abilities/Stats/About navigation with Arrow keys, Home and End.

At every size, Heist probes execute Pass/Confirm, inspect carried/contested/armed-extraction states, and end the actual winning turn to bank the second core and show results. Building probes execute Fire (energy 6→5, Charge 5→4), Repair (health 2→4, energy 5→4), Dismantle (structure removed, energy 4→3), and paired Phase Gate travel through keyboard target/Confirm controls. Fixtures provide the starting positions; these are not claims of naturally played full matches.

At every size, online pairs create/join/lock/start, inspect waiting cards with Enter/Space/click/hold, open both pause menus, deploy, hand over, disconnect/reconnect, reload/resume, concede and inspect the final board. Offline queued End turn is exercised when the guest is active; the other-seat case is logged as inapplicable. The online focus defect reproduces at all seven sizes with unchanged hands and phases.

Touch contexts use **hasTouch:true + isMobile:true** at all seven sizes. Card taps, real deployment (+1 deployed unit, energy 2→0), held-card inspection, and fit/zoom/pan pass. At 844x390, Continue first dismisses the named rotation dialog; the session remains playable after another rotation and resume. Tablet/desktop zoom is intentionally hidden when the board fits. Separate bot probes open/close Card info, end turn, pause/resume the bot, and return to South turn 3 at all seven sizes.

Geometry records show no document-level horizontal overflow in canonical samples. Native screenshots and contact sheets across the seven sizes were reviewed for clipping, overlap and readable execution; long sheets, landscape command panels, hand rows and reserve trays use intentional scrolling. No additional visual layout finding was confirmed under the owner’s accepted art/board/320px constraints. [coverage-summary.json](../artifacts/ui-audit-evidence/round8-match/coverage-summary.json).

## Method and limits

- Existing http://127.0.0.1:4179/ dist server; not stopped or restarted.
- Node + Playwright; chromium.launch({channel:"msedge"}).
- C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules.
- New isolated context per viewport/scenario or online seat, serviceWorkers:block; touch probes also hasTouch:true,isMobile:true.
- Before first load: relay.settings.v1={coach:99,motion:false}; confirmActions:true for Confirm probes; first load followed by reload.
- 180-second script/watchdog limits, 7-second actions and 10-second navigation/connection waits; contexts closed in finally.
- Engine-generated saved matches for crowded/building/Frozen/Thaw, pass-and-play, gate travel and Heist endgame states; actions then executed through UI.

- Edge touch emulation, not a physical phone or separate screen-reader session; accessible names and CDP accessibility trees were checked.
- An early Reserves sample at 90 ms saw BODY before requestAnimationFrame restoration. The settled 500 ms repeat probe passed 42/42; no offline focus-return defect is asserted from the early sample.
- Initial repair probes attempted to click the underlying occupied hex and timed out because the building receives pointer events. The verified probe targets the structure and passes Fire/Repair/Dismantle. Initial gate probes used b1 instead of the paired-gate ID b1:0. Corrected gate probes pass. Original skip/error records remain as superseded harness evidence.
- The own-turn Formation full-sheet probe finds no separate keyboard sheet action, but its complete rule and keyword controls are already available in the selected-card panel; this is not promoted to a finding.
- The approved 51-hex board, × close glyph, reserve-owner Deploy tags, storybook/stump direction, and 320x568 fit-plus-zoom usability criterion were respected.
- The listed pre-existing suite failures were not used as UI findings. No claim is made about every card/faction/map permutation or production-host/network conditions.
- A concurrent app.js change appeared after the last browser evidence. It was preserved; this audit describes the requested b9837b2 baseline, not the later uncommitted edit.
- A copied bootstrap initially addressed the previous round’s Markdown report. Its initially clean HEAD content was restored and the bootstrap path corrected; the correction is logged in the evidence directory.

## Integrity

SHA-256 fingerprints were compared for **126 protected files** across dist/, tests/ and release/; **125 remain unchanged**. Concurrent changes: `[{"file":"dist/app.js","mtime":"2026-11-05T05:57:18.969Z","afterLastBrowserEvidence":true}]`. Last browser screenshot: **2026-11-05T05:56:40.982Z**. The app.js edit occurred after all browser evidence and was preserved untouched. Tests, release, and all other dist fingerprints match. HEAD remains **b9837b221c8e32f49b9ddd771ec19250b9e0246a**. The auditor made no application edits, commits, pushes, checkout switches or server changes; final net writes are the round8 evidence and the two requested reports. The previous report was restored after correcting the bootstrap path. Existing .playwright-cli state and concurrent menu reports were preserved. [integrity-before.json](../artifacts/ui-audit-evidence/round8-match/integrity-before.json), [integrity-after.json](../artifacts/ui-audit-evidence/round8-match/integrity-after.json), [concurrent-runtime.diff](../artifacts/ui-audit-evidence/round8-match/concurrent-runtime.diff).
