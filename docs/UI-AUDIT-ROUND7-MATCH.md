# RELAY match UI audit, round seven

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Evidence is local and ignored by git under `artifacts/ui-audit-evidence/round7-match/`.

Completed November 4, 2026 (America/Los_Angeles), against **storybook-v4 483651585516b2636f42c03a5b30b73dbe777b59** using the existing dist server http://127.0.0.1:4179/. Latest GitHub main **49446140f4d1909b2cf1aa89b8015cadef135615** was fetched and compared before report work. Report only; the auditor made no application edits, commits, pushes or server restarts.

**Baseline limit:** concurrent app.js/storybook.css edits appeared after the final browser evidence. They were preserved untouched; see Integrity. Findings and statuses below describe the requested 4836515 build.

New findings: **P1 0, P2 4, P3 0** — three Observed-issue findings and one Design-judgement. Round-six verification: **Fixed 2, Partly 2, Not fixed 0**.

## New findings

### M7-001 · P2 · Cycle focuses the next existing card instead of the newly drawn card

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; Own turn, keyboard Cycle of the first hand card.

Cycling removes the selected hand card and appends a newly drawn card. Focus is restored by the old index, which now refers to a different existing card. Pressing Enter acts on that neighbour; the player has to find the new card separately.

**Measurements:** `{"perViewport":{"320x568":{"cycled":"S:c5","before":["S:c5","S:c0","S:c6","S:c4","S:c2"],"after":["S:c0","S:c6","S:c4","S:c2","S:c8"],"drawn":["S:c8"],"focused":"S:c0"},"360x640":{"cycled":"S:c13","before":["S:c13","S:c12","S:c9","S:c10","S:c7"],"after":["S:c12","S:c9","S:c10","S:c7","S:c1"],"drawn":["S:c1"],"focused":"S:c12"},"390x844":{"cycled":"S:c8","before":["S:c8","S:c7","S:c3","S:c0","S:c1"],"after":["S:c7","S:c3","S:c0","S:c1","S:c6"],"drawn":["S:c6"],"focused":"S:c7"},"430x932":{"cycled":"S:c3","before":["S:c3","S:c4","S:c13","S:c7","S:c12"],"after":["S:c4","S:c13","S:c7","S:c12","S:c0"],"drawn":["S:c0"],"focused":"S:c4"},"768x1024":{"cycled":"S:c8","before":["S:c8","S:c9","S:c5","S:c7","S:c2"],"after":["S:c9","S:c5","S:c7","S:c2","S:c4"],"drawn":["S:c4"],"focused":"S:c9"},"844x390":{"cycled":"S:c13","before":["S:c13","S:c2","S:c9","S:c7","S:c10"],"after":["S:c2","S:c9","S:c7","S:c10","S:c4"],"drawn":["S:c4"],"focused":"S:c2"},"1365x950":{"cycled":"S:c11","before":["S:c11","S:c3","S:c0","S:c2","S:c7"],"after":["S:c3","S:c0","S:c2","S:c7","S:c12"],"drawn":["S:c12"],"focused":"S:c3"}}}`

**Suggested change:** Resolve and focus the newly drawn card by its instance ID after Cycle; if no new card exists, use a documented stable fallback.

**Evidence:** [verify-320x568.json](../artifacts/ui-audit-evidence/round7-match/verify-320x568.json), [verify-360x640.json](../artifacts/ui-audit-evidence/round7-match/verify-360x640.json), [verify-390x844.json](../artifacts/ui-audit-evidence/round7-match/verify-390x844.json), [verify-430x932.json](../artifacts/ui-audit-evidence/round7-match/verify-430x932.json), [verify-768x1024.json](../artifacts/ui-audit-evidence/round7-match/verify-768x1024.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round7-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round7-match/verify-1365x950.json).

### M7-002 · P2 · Phone basic-action layouts leave own-unit inspection without a keyboard action

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932; Own turn, deployed Architect selected for Basic Move.

Enter and Space select the own unit for an order. The basic-action layout hides the card containing its Info button. No visible Info/Inspect control remains; holding the same unit with the pointer opens the full crew sheet. Keyboard users cannot directly inspect that unit's passive and personal spells in this state.

**Measurements:** `{"perViewport":{"320x568":{"infoRect":{"w":0,"h":0},"dialogsAfterKeys":[{"key":"Enter","dialogs":0},{"key":"Space","dialogs":0}],"visibleInfoControls":0,"pointerSheetTitle":["×","2","Link"]},"360x640":{"infoRect":{"w":0,"h":0},"dialogsAfterKeys":[{"key":"Enter","dialogs":0},{"key":"Space","dialogs":0}],"visibleInfoControls":0,"pointerSheetTitle":["×","2","Link"]},"390x844":{"infoRect":{"w":0,"h":0},"dialogsAfterKeys":[{"key":"Enter","dialogs":0},{"key":"Space","dialogs":0}],"visibleInfoControls":0,"pointerSheetTitle":["×","2","Link"]},"430x932":{"infoRect":{"w":0,"h":0},"dialogsAfterKeys":[{"key":"Enter","dialogs":0},{"key":"Space","dialogs":0}],"visibleInfoControls":0,"pointerSheetTitle":["×","2","Link"]}},"comparison":"The Info button is visible at 768x1024, 844x390 and 1365x950."}`

**Suggested change:** Keep a named, keyboard-reachable unit Info action in the compact basic-action layout, or provide and announce a consistent Inspect key for focused units.

**Evidence:** [unitkeys-320x568.json](../artifacts/ui-audit-evidence/round7-match/unitkeys-320x568.json), [unitkeys-360x640.json](../artifacts/ui-audit-evidence/round7-match/unitkeys-360x640.json), [unitkeys-390x844.json](../artifacts/ui-audit-evidence/round7-match/unitkeys-390x844.json), [unitkeys-430x932.json](../artifacts/ui-audit-evidence/round7-match/unitkeys-430x932.json), [unitkeys-selected-320x568.png](../artifacts/ui-audit-evidence/round7-match/unitkeys-selected-320x568.png), [unitkeys-pointer-sheet-320x568.png](../artifacts/ui-audit-evidence/round7-match/unitkeys-pointer-sheet-320x568.png).

### M7-003 · P2 · Touch landscape is blocked by an undismissable, accessibility-hidden rotation screen

**Design-judgement. Viewport/state:** 844x390; Touch context, active match rotated from 390x844 to 844x390.

The usable mouse landscape layout is covered completely on touch devices by “TURN YOUR PHONE UPRIGHT”. There is no Continue/Dismiss control and Escape does not remove it. The blocker is aria-hidden while covered game controls remain keyboard focusable. Landscape touch play is unavailable, including for a device fixed in that orientation.

**Measurements:** `{"overlay":{"x":0,"y":0,"width":844,"height":390},"ariaHidden":"true","focusableOverlayControls":0,"escapeDismisses":false,"keyboardCanFocusUnderlyingEndTurn":true,"portraitRemovesOverlay":true}`

**Suggested change:** Allow users to continue into the existing landscape layout. If portrait-only play is an intentional product constraint, expose the orientation requirement to assistive technology and prevent keyboard interaction with the covered match.

**Evidence:** [touch-rotation-844x390.json](../artifacts/ui-audit-evidence/round7-match/touch-rotation-844x390.json), [touch-rotation-844x390.png](../artifacts/ui-audit-evidence/round7-match/touch-rotation-844x390.png), [touch-844x390.json](../artifacts/ui-audit-evidence/round7-match/touch-844x390.json).

### M7-004 · P2 · Pass-and-play home-zone names keep the previous player’s perspective

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; General Assault pass-and-play, South ends turn, North reveals hand and selects an affordable deployment.

After handover, North’s general correctly announces “Your Matriarch”, but its own hex still announces “Rival general home zone”. All ten legal North deployment hexes likewise announce the rival’s home zone. Relative zone names were captured for South when the board was drawn and do not follow the new player. This gives contradictory ownership information during keyboard/screen-reader deployment.

**Measurements:** `{"activeTeam":"N","ownGeneral":"N:matriarch","unitName":"Your Matriarch. 12 health, 0 shield","ownGeneralHex":"Rival general home zone 2, -4","legalDeploymentHexes":10,"mislabelledLegalHexes":10,"legalExample":"Rival general home zone 0, -4, legal target","reproducedViewports":7}`

**Suggested change:** Refresh relative home-zone names when the viewing team changes, including the base text reused by target highlighting, or use stable South/North zone names.

**Evidence:** [zonekeys-320x568.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-320x568.json), [zonekeys-360x640.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-360x640.json), [zonekeys-390x844.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-390x844.json), [zonekeys-430x932.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-430x932.json), [zonekeys-768x1024.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-768x1024.json), [zonekeys-844x390.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-844x390.json), [zonekeys-1365x950.json](../artifacts/ui-audit-evidence/round7-match/zonekeys-1365x950.json), [zonekeys-north-deploy-320x568.png](../artifacts/ui-audit-evidence/round7-match/zonekeys-north-deploy-320x568.png), [zonekeys-north-deploy-1365x950.png](../artifacts/ui-audit-evidence/round7-match/zonekeys-north-deploy-1365x950.png).

## Round-six fix verification

All seven requested viewports were tested for each item.

| Item | Status | Verified behavior and remaining gap | Evidence |
|---|---|---|---|
| M6-001 | **Partly** | Deploy and Move legal hexes now announce “, legal target”; chosen hexes also announce “, chosen”. Illegal hexes have tabindex=-1 while legal targets exist. Legal units announce legal target, but the chosen unit itself never announces chosen: pending Thaw leaves Volt named “Your Volt. 4 health, 0 shield. Frozen, legal target” while its underlying hex announces chosen. The pass-and-play ownership error is separately recorded as M7-004. | [verify-320x568.json](../artifacts/ui-audit-evidence/round7-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round7-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round7-match/verify-1365x950.json) |
| M6-002 | **Fixed** | In each online pair, Enter, Space and a short mouse click on the waiting player’s own hand card open one full card-inspection sheet. The active player’s same actions select an order without opening a sheet. Solo bot turns expose no hand-card controls: the hand is replaced by the existing opponent-private message. A card sheet opened and closed before ending the solo turn does not stall the bot; pausing during the bot turn and closing Pause resumes it to South turn 3 at every size. Sheet focus return remains under M6-003. | [online-actions-320x568.json](../artifacts/ui-audit-evidence/round7-match/online-actions-320x568.json), [online-actions-844x390.json](../artifacts/ui-audit-evidence/round7-match/online-actions-844x390.json), [online-actions-1365x950.json](../artifacts/ui-audit-evidence/round7-match/online-actions-1365x950.json) |
| M6-003 | **Partly** | Keyboard hand-card selection now transfers focus to a legal target/actor or Cancel. Escape from Pause returns to Match menu; Help returns to Help, and board-unit inspection returns to its unit. Closing Card info or Reserves still leaves focus on BODY at all seven sizes; closing the selected-unit Info sheet does so at tablet/landscape/desktop sizes where that opener is visible. Online waiting-card sheets likewise return to BODY. Cycle restores focus, but to the existing card shifted into the old index rather than the newly drawn card (M7-001). | [verify-320x568.json](../artifacts/ui-audit-evidence/round7-match/verify-320x568.json), [verify-768x1024.json](../artifacts/ui-audit-evidence/round7-match/verify-768x1024.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round7-match/verify-844x390.json) |
| M6-004 | **Fixed** | Forward Tab reaches keyword explanation controls in building, crew and card sheets and wraps at the complete dialog boundary. Reverse Tab from Close reaches the final keyword control. No forward trace leaves an open sheet. After focus is deliberately placed on covered Match menu, the next Tab pulls it back into the sheet. This verifies Tab recovery; immediate programmatic focus containment is not asserted. | [modal7-320x568.json](../artifacts/ui-audit-evidence/round7-match/modal7-320x568.json), [modal7-844x390.json](../artifacts/ui-audit-evidence/round7-match/modal7-844x390.json), [modal7-1365x950.json](../artifacts/ui-audit-evidence/round7-match/modal7-1365x950.json) |

**M6-001 remaining measurements:** `{"deployLegalHexes":10,"illegalHexTabStops":0,"thawChosenUnit":"Your Volt. 4 health, 0 shield. Frozen, legal target","thawChosenHex":"Your general home zone -4, 4, legal target, chosen"}`. **Suggested change:** Apply chosen state to unit accessible names as well as their underlying hex; update relative zone names on handover. **Evidence:** [verify-320x568.json](../artifacts/ui-audit-evidence/round7-match/verify-320x568.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round7-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round7-match/verify-1365x950.json), [verify-thaw-chosen-320x568.png](../artifacts/ui-audit-evidence/round7-match/verify-thaw-chosen-320x568.png).

**M6-003 remaining measurements:** `{"pauseReturn":"menu","helpReturn":"help","boardCrewReturn":"unit-S:architect","cardInfoReturn":"BODY","reservesReturn":"BODY","selectedInfoReturn":"BODY","cycleWrongCardViewports":7}`. **Suggested change:** Save an opener identity/selector and resolve the replacement DOM element after redraw; focus the newly drawn card by ID after Cycle. **Evidence:** [verify-320x568.json](../artifacts/ui-audit-evidence/round7-match/verify-320x568.json), [verify-768x1024.json](../artifacts/ui-audit-evidence/round7-match/verify-768x1024.json), [verify-844x390.json](../artifacts/ui-audit-evidence/round7-match/verify-844x390.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round7-match/verify-1365x950.json), [online-actions-320x568.json](../artifacts/ui-audit-evidence/round7-match/online-actions-320x568.json), [verify-card-sheet-closed-320x568.png](../artifacts/ui-audit-evidence/round7-match/verify-card-sheet-closed-320x568.png), [verify-crew-sheet-closed-1365x950.png](../artifacts/ui-audit-evidence/round7-match/verify-crew-sheet-closed-1365x950.png).

## Coverage

Viewports: **320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950**. The final manifest contains **301 successful scenario records**, including all **175 base states**, plus **140 online step records**. There are no final scenario errors, missing base records or failed action-chain steps. The separate touch-landscape blocker is reported as M7-003. Native captures and contact sheets were reviewed for overlap, clipping and readable execution. Long sheets, trays, hand rows and landscape command panels retain intentional scrolling.

Base coverage includes Assault/Heist openings, Deploy/Reserves, card/unit selection, Confirm, buildings and inspection, Frozen/Thaw, zero energy, both opening banners, pause/preferences, concede/results, replay, resume and pass-and-play privacy/reveal. Supplemental checks cover friendly/rival crew inspection, enemy reach, help, journal, actual deployment and zero-energy Cycle/Cancel, replay forward/back, Move and Thaw, mouse pan/scroll, zero-reserve behavior and reduced motion.

All seven: actual Pass/Confirm, carried core, contested extraction pad, armed extraction and a real final-turn bank to the result screen. All seven: create/join/lock/start, active/waiting cards with Enter/Space/click/hold, both pause menus, deployment, handover, disconnect, restore, reload/resume, concession/results/final board. Offline queued End turn was also exercised where the guest seat was active. All seven: close own-card sheet, end turn, pause bot, close Pause, bot completes and returns five cards on South turn 3. Edge touch emulation at all seven viewports. Own-turn card taps, deployment, held-card inspection and fit/zoom pan pass in six viewports; 844x390 is blocked by M7-003. Tablet and desktop zoom controls are intentionally hidden because the board fits.

Solo bot turns have no hand cards to activate; the existing private-hand placeholder is observed, so the waiting-card activation check is performed in online pairs. Bot continuation is tested separately. The audit does not claim a visible solo planning hand.

[coverage-summary.json](../artifacts/ui-audit-evidence/round7-match/coverage-summary.json). Representative visual review: [contact-base-320x568-0.jpg](../artifacts/ui-audit-evidence/round7-match/contact-base-320x568-0.jpg), [contact-base-844x390-1.jpg](../artifacts/ui-audit-evidence/round7-match/contact-base-844x390-1.jpg), [contact-extra-768x1024-1.jpg](../artifacts/ui-audit-evidence/round7-match/contact-extra-768x1024-1.jpg), [contact-online-320x568-0.jpg](../artifacts/ui-audit-evidence/round7-match/contact-online-320x568-0.jpg).

## Method and limits

Node + Playwright with NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules; chromium.launch({channel:msedge}); new isolated context per viewport/scenario or online seat with serviceWorkers:block; settings coach:99,motion:false seeded before first load and followed by reload; confirmActions:true for confirmation probes. Action timeouts 7 seconds, navigation/connection waits 10 seconds, browser scripts/batches hard-limited to 180 seconds. Contexts close in finally blocks. Failed/stalled harness attempts are logged and skipped; corrected final records replace them.

- Edge mouse, keyboard and touch emulation; no physical touch device, safe-area/OS keyboard or separate screen-reader user session.
- Accessible names were checked in DOM and CDP accessibility trees with actual Enter/Space/Tab/Shift+Tab/Escape actions.
- Crowded, building, Frozen/Thaw, Heist and deterministic pass-and-play states use saved engine fixtures; actions and final banking are then performed in the UI.
- Early concurrent loads hit 10-second navigation limits and two broad phone batches hit the 180-second watchdog after saving states. The final 175 base records and 301 scenario records have no missing/error result. Logs retain the interrupted and retried attempts.
- Initial keyboard probes tried to focus the phone’s hidden Info control; corrected probes record that absence as M7-002 and use board holds to inspect crew sheets for the focus-boundary check.
- A fixture loaded after an already active match could be overwritten during unload; the corrected verification installs the fixture before initialization. Early evidence from that harness attempt is superseded.
- Online lobby runs now wait for each player to observe the other lock before locking the guest, respecting revision synchronization. Earlier start/lock stalls were rerun; all final online records contain 20 successful steps.
- The first pass-and-play deploy probe hit a poor card; the final probe selects an affordable .ready card and records ten legal but incorrectly named North deployment hexes.
- M7-003 prevents touch-landscape action testing. The same viewport is fully exercised with mouse and keyboard. Portrait-only behavior is a Design-judgement because it may be intentional; no owner decision approving it was supplied.
- Accepted board shape, × close marks, reserve-owner Deploy tags, storybook/stump art and the 320x568 fit-plus-zoom criterion are respected. No finding is inferred from the listed pre-existing failed suites.

## Integrity

SHA-256 fingerprints were compared for **126 files** in dist/, tests/ and release/. HEAD remains 483651585516b2636f42c03a5b30b73dbe777b59. The auditor wrote only round7-match evidence and the two requested match reports. Concurrent edits to dist/app.js and dist/storybook.css appeared after the final browser evidence; their file timestamps and diff are recorded, and they are preserved untouched. This report covers the requested 4836515 runtime baseline, not those later edits. Tests, release and other dist fingerprints remain unchanged. Existing .playwright-cli and concurrent round-seven menu reports were preserved. Last browser-evidence write: **2026-11-05T05:23:19.153Z**. Concurrent changes: `[{"file":"dist/app.js","mtime":"2026-11-05T05:25:10.215Z","afterLastEvidence":true},{"file":"dist/storybook.css","mtime":"2026-11-05T05:25:11.029Z","afterLastEvidence":true}]`. No auditor checkout switches, commits, pushes, server restarts or new port use. [integrity-before.json](../artifacts/ui-audit-evidence/round7-match/integrity-before.json), [integrity-final.json](../artifacts/ui-audit-evidence/round7-match/integrity-final.json), [concurrent-runtime.diff](../artifacts/ui-audit-evidence/round7-match/concurrent-runtime.diff).
