# RELAY match UI audit, round six

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

Completed against **storybook-v4 871c3635fe4a76b47004095927a40146d5088a9e**, November 4, 2026. Existing dist server http://127.0.0.1:4179/. Report only; no game changes, commits, pushes or server restarts. Latest GitHub main was fetched read-only before writing: **49446140f4d1909b2cf1aa89b8015cadef135615**.

New findings: **P1 0, P2 4, P3 0**. M5-001: **Fixed**.

## New findings

### M6-001 · P2 · Legal board targets are not exposed to assistive technology

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; Deploy selection and unit Move targeting.

Legal targets are indicated by the CSS available class and teal glow only. Accessible hex names remain coordinates/home-zone names; legal and illegal targets both expose enabled, focusable button semantics. A screen-reader user receives the instruction to choose a glowing or teal hex but cannot determine which hexes qualify from the accessible tree.

**Measurements:** `{"deployLegalHexes":10,"legalHexExample":"Your general home zone -4, 3","ariaPressed":null,"ariaSelected":null,"ariaDisabled":null,"ariaDescribedby":null,"axProperties":["focusable=true"],"moveLegalHexes":3}`

**Suggested change:** Expose legal-target and chosen-target state in accessible names or descriptions, including relevant occupant information. Update it when the action changes; offer keyboard navigation among valid targets.

**Evidence:** [keyflow-320x568.json](../artifacts/ui-audit-evidence/round6-match/keyflow-320x568.json), [keyboard-deploy-pending-320x568.png](../artifacts/ui-audit-evidence/round6-match/keyboard-deploy-pending-320x568.png), [keyflow-844x390.json](../artifacts/ui-audit-evidence/round6-match/keyflow-844x390.json), [keyflow-1365x950.json](../artifacts/ui-audit-evidence/round6-match/keyflow-1365x950.json), [modalkeys-844x390.json](../artifacts/ui-audit-evidence/round6-match/modalkeys-844x390.json).

### M6-002 · P2 · Waiting-turn hand-card inspection has no keyboard action

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; Online match, Friend’s turn, own hand card focused.

Cards announce “Hold for full card info”, but Enter and Space open no card sheet and provide no selected-card details while waiting. A pointer hold opens the full rules sheet on the same card. The pointer-only hold gesture therefore prevents keyboard users from reading full card rules during their planning time.

**Measurements:** `{"keys":["Enter","Space"],"dialogsAfterEachKey":0,"selectedDetailsAfterEachKey":"","pointerHoldMs":700,"pointerHoldOpensCardInspection":true}`

**Suggested change:** Provide a keyboard-accessible Inspect card action, such as a named Info button or documented key. On the waiting turn, Enter/Space can open inspection because playing is unavailable. Keep focus in the sheet and return it to the invoking card.

**Evidence:** [online-key-actions-320x568.json](../artifacts/ui-audit-evidence/round6-match/online-key-actions-320x568.json), [online-key-keys-1-320x568.png](../artifacts/ui-audit-evidence/round6-match/online-key-keys-1-320x568.png), [online-key-hold-1-320x568.png](../artifacts/ui-audit-evidence/round6-match/online-key-hold-1-320x568.png), [online-key-actions-1365x950.json](../artifacts/ui-audit-evidence/round6-match/online-key-actions-1365x950.json).

### M6-003 · P2 · Card selection and Cycle discard keyboard focus

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; Local match, keyboard card selection/Cycle; pause close also loses its invoker.

Enter on a focused hand card removes the focused element during rendering and leaves focus on BODY. At phone sizes the next Tab starts at Enlarge in the top toolbar, then traverses crew and board controls before reaching Cancel. Cycle also leaves focus on BODY, and closing Pause with Escape does not return focus to Match menu. Repeated tactical actions require finding the action controls again. Tab counts are the recorded forward routes for the captured first card and map; Escape remains available to cancel the selection.

**Measurements:** `{"afterCardEnter":"BODY","afterCycle":"BODY","afterPauseEscape":"BODY","tabsToCancelByViewport":{"320x568":64,"360x640":57,"390x844":65,"430x932":60,"768x1024":78,"844x390":63,"1365x950":119}}`

**Suggested change:** Preserve or intentionally transfer focus across match rendering: retain the selected hand card or focus the next action/target, focus the replacement card after Cycle, and restore the invoking control when a sheet closes.

**Evidence:** [keyfocus-320x568.json](../artifacts/ui-audit-evidence/round6-match/keyfocus-320x568.json), [keyboard-cancel-reached-320x568.png](../artifacts/ui-audit-evidence/round6-match/keyboard-cancel-reached-320x568.png), [keyfocus-768x1024.json](../artifacts/ui-audit-evidence/round6-match/keyfocus-768x1024.json), [keyfocus-844x390.json](../artifacts/ui-audit-evidence/round6-match/keyfocus-844x390.json).

### M6-004 · P2 · Inspection sheets mismanage keyboard focus around keyword controls

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950; Arc Turret building sheet at all sizes; Architect crew sheet at 768x1024, 844x390 and 1365x950.

The building sheet contains 19 focusable keyword explanation controls, but forward Tab repeatedly returns to Close. The modal focus handler treats Close as its last button and wraps before any role=button keyword span can be reached. The sheet text remains readable, but its keyboard explanation actions are unreachable by forward navigation. The crew sheet has the inverse boundary failure: after Tab through its keyword controls, the 51st Tab moves to BODY and the next Tab reaches the covered app while the inspection remains open. This was verified at tablet, landscape and desktop sizes.

**Measurements:** `{"focusableKeywordControls":19,"forwardTabPresses":12,"focusedControlAfterEveryPress":"Close","crewFirstOutsideTab":51,"crewDialogStillOpen":true}`

**Suggested change:** Build the modal focus boundary from every currently reachable focusable control, including keyword buttons. Wrap only after the actual final control, and keep covered match controls inert.

**Evidence:** [modalkeys-320x568.json](../artifacts/ui-audit-evidence/round6-match/modalkeys-320x568.json), [keyboard-building-modal-320x568.png](../artifacts/ui-audit-evidence/round6-match/keyboard-building-modal-320x568.png), [modalkeys-844x390.json](../artifacts/ui-audit-evidence/round6-match/modalkeys-844x390.json), [modalkeys-1365x950.json](../artifacts/ui-audit-evidence/round6-match/modalkeys-1365x950.json), [keyboard-crew-modal-844x390.png](../artifacts/ui-audit-evidence/round6-match/keyboard-crew-modal-844x390.png).

## M5-001 verification

**Fixed.** The action caption now has dark #1e1620 text on an opaque cream #f7e8c8 backing, preventing the decorative plank seam from crossing its glyph background. It is readable at native 320×568 size. Caption box: x87.95–148.91/y531.81–548.00; 11px/800 text, 16.19px backing height. [replayprobe-320x568.png](../artifacts/ui-audit-evidence/round6-match/replayprobe-320x568.png), [replayprobe-320x568.json](../artifacts/ui-audit-evidence/round6-match/replayprobe-320x568.json).

## Coverage and limits

All seven requested viewports were checked. 175 base states cover Assault/Heist, deploy tray/Reserves, card/unit selection, Confirm/End turn, Frozen/Thaw, buildings, zoom, both opening banners, pause/preferences, concede/results, replay, zero energy, resume and pass-and-play. 42 supplemental states cover hand privacy/reveal, friendly/rival inspection, enemy reach, help and journal. Actual action chains verify deploy 2→0 energy without ending the turn, zero-energy Cycle, Cancel, replay forward/back, Move for 1 energy and Thaw for 1 energy. Keyboard activation of deploy, Move, Thaw and buildings was exercised at every size; the findings above describe the remaining keyboard limitations. Reduced-motion probes find no running animations at rest or immediately after deployment at all seven sizes with motion:false and the OS reduce preference. Online pairs create/join/lock/start, inspect active/waiting cards, open both pause menus, deploy, hand over, go offline with context.setOffline(true), restore and reload/reconnect. Separate keyboard-vs-hold tests cover the waiting hand at every size. Core Heist adds carried-core Pass/Confirm, contested pad, armed extraction and an actual final-turn bank/result at every size. Pan probes use mouse drag at the five sizes offering Enlarge; tablet/desktop use the fitted board. Native captures and contact sheets were reviewed for clipping, overlap and readability. Intentional scrolling in trays, hand cards, long sheets and landscape command details is retained. The accepted 51-hex Assault shape, × close marks, personal-card Deploy tags, storybook/stump execution and short-phone fit-plus-zoom criterion are respected. No findings are inferred from the named pre-existing failing suites.

- Mouse/desktop Edge viewport emulation; no physical touch, safe-area or OS keyboard certification.
- Accessible names and focus were inspected with the browser accessibility tree, DOM and actual key presses; no separate assistive-technology user session.
- Crowded/building/Frozen, zero-reserve and Heist carrier/contested/extraction states use saved engine fixtures. Heist Pass and final banking are then executed in the UI.
- One broad tablet batch reached its cleanup watchdog after all 25 scenarios saved; no missing base record resulted.
- An exploratory Heist fixture run initially seeded confirmActions incorrectly; it was corrected and rerun. A pre-ended save does not automatically open results, so the fixture was changed to end the actual final turn through the UI. These harness assumptions are not product findings.
- An online keyboard evidence run was interrupted to assign distinct screenshot names. The final keyboard run uses online-key-* screenshots; the first three base online runs were repeated to preserve matching screenshots.

[Coverage manifest](../artifacts/ui-audit-evidence/round6-match/coverage-summary.json).

## Method

Node + Playwright, Chromium channel `msedge`; a new isolated context per viewport/scenario or per online seat, with `serviceWorkers: block`. Settings `relay.settings.v1={coach:99,motion:false}` are seeded before first load and followed by a reload; confirmation probes add `confirmActions:true`. Actions have 7-second limits, navigation/connection checks 10-second limits, browser batches a 180-second hard watchdog, and contexts close in finally blocks. Stalls are skipped and logged. Final records replace corrected harness-only attempts. The Heist fixtures are reinstalled before app initialization so unloading a prior match cannot overwrite them.

## Integrity

All audit scripts, screenshots and measurement JSON are in ignored `artifacts/ui-audit-evidence/round6-match/`. This auditor writes only that evidence and the two requested reports. Existing `.playwright-cli/` and the concurrent round-six menu reports are preserved. Runtime app.js, storybook.css and engine.js fingerprints remain unchanged; [before](../artifacts/ui-audit-evidence/round6-match/integrity-before.json) and [after](../artifacts/ui-audit-evidence/round6-match/integrity-final.json). No edits to dist/, tests/ or release/; no checkout changes, commits, pushes, server restarts or new port use.
