# Round 9 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Evidence is local ignored output under `artifacts/ui-audit-evidence/round9-menus/`.

Reviewed November 4–5, 2026 against **storybook-v4 / 24bfdcf** in `C:\Users\danie\RELAY-v4-work`. Latest GitHub main fetched before report edits: `49446140f4d1909b2cf1aa89b8015cadef135615`. The existing server at `http://127.0.0.1:4179/` was preserved. No application fixes, protected-directory edits, commits or pushes. Concurrent match-audit files and pre-existing `.playwright-cli/` were left untouched.

**New findings: 0 P1, 4 P2, 2 P3. Requested verification: 4 Fixed, 0 Partly, 0 Not fixed.**

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Owner decisions are excluded: the × close character, four showcase columns on phones ≥360px, approved storybook direction and normal tutorial-board size.

## New findings

### H9-001 · P2 · Pending removal Undo silently discards later deck edits

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Workshop > Shared cards > Remove Overcharge > Neutral > Add Strike > Undo; also Remove Overcharge > switch to Aliens > Undo.

The recovery action still says “Removed Overcharge” after another deck mutation. Activating it restores an earlier whole-draft snapshot and silently removes the subsequent edit. The old recovery action also crosses a faction/draft change.

**Measurements:** 7/7 add sequences: Strike copies rise from 1 to 2, then fall from 2 to 1 when “Removed Overcharge” is undone. In 7/7 faction sequences the empty alien crew is replaced by Architect, Volt, Ram and Sentinel plus the previous robot cards.

**Suggested change:** Invalidate or replace pending Undo on deck mutations and faction/draft changes. Preserve it for navigation and redraws. Alternatively, apply an inverse removal to the current draft with capacity and faction validation.

**Evidence:** [newchecks-320x568.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-320x568.json), [newchecks-844x390.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-844x390.json), [newchecks-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-1365x950.json), [undo-after-add-before-320x568.png](../artifacts/ui-audit-evidence/round9-menus/undo-after-add-before-320x568.png), [undo-after-add-after-320x568.png](../artifacts/ui-audit-evidence/round9-menus/undo-after-add-after-320x568.png), [undo-after-faction-before-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/undo-after-faction-before-1365x950.png), [undo-after-faction-after-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/undo-after-faction-after-1365x950.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/app.js:438`, `dist/app.js:548`, `dist/app.js:709`, `dist/app.js:713`, `dist/app.js:716`.

### H9-002 · P2 · Custom Match has five invisible keyboard stops

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Battle > Custom > Tab through Game mode, Opponent, Bot level, Arena and First turn.

Five clipped, transparent implementation selects remain in the sequential keyboard order alongside their visible radio groups. Focus disappears at each of these stops; the accessibility tree also exposes duplicate combobox/radio representations.

**Measurements:** 35/35 .sr-select samples have tabindex=0, opacity=0, clip=rect(0px,0px,0px,0px) and a measured 4×4px box. Each of the five selects receives Tab focus at all seven viewports. The transparent, full-size deck selectors are separate visible interaction surfaces and are excluded from this finding.

**Suggested change:** Remove implementation selects from sequential focus and accessibility exposure when the equivalent labelled radio group is the interaction surface, or expose a single visible native control.

**Evidence:** [primary-320x568.json](../artifacts/ui-audit-evidence/round9-menus/primary-320x568.json), [primary-844x390.json](../artifacts/ui-audit-evidence/round9-menus/primary-844x390.json), [primary-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/primary-1365x950.json), [custom-invisible-select-focus-320x568.png](../artifacts/ui-audit-evidence/round9-menus/custom-invisible-select-focus-320x568.png), [custom-invisible-select-focus-844x390.png](../artifacts/ui-audit-evidence/round9-menus/custom-invisible-select-focus-844x390.png), [custom-invisible-select-focus-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/custom-invisible-select-focus-1365x950.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/app.js:629`, `dist/app.js:636`, `dist/app.js:637`, `dist/app.js:638`, `dist/app.js:639`, `dist/style.css:1405`.

### H9-003 · P3 · Cancelling home sheets loses the invoking keyboard position

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Battle > difficulty/custom/friend, or Learn > rules/puzzles > Escape or Close.

The sheet closes to home, but the available invoking button is not restored. Keyboard traversal restarts at the Account/profile header.

**Measurements:** 70/70 cancellation cases leave BODY focused: five entry paths × Escape/Close × seven sizes. In 35/35 supplementary Escape sequences the next Tab focuses #profile. The 14 deck-card Escape/Close return cases preserve their origin and serve as passing comparisons.

**Suggested change:** Save the invoking home control and scroll position before entering these sheets; restore its replacement on every cancellation path, including Escape and Close.

**Evidence:** [newchecks-320x568.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-320x568.json), [newchecks-844x390.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-844x390.json), [newchecks-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-1365x950.json), [primary-320x568.json](../artifacts/ui-audit-evidence/round9-menus/primary-320x568.json), [primary-844x390.json](../artifacts/ui-audit-evidence/round9-menus/primary-844x390.json), [primary-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/primary-1365x950.json), [cancel-home-nexttab-320x568.png](../artifacts/ui-audit-evidence/round9-menus/cancel-home-nexttab-320x568.png), [cancel-home-nexttab-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/cancel-home-nexttab-1365x950.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/app.js:441`, `dist/app.js:550`, `dist/app.js:551`, `dist/app.js:816`.

### H9-004 · P2 · Help’s “Back to home” opens the match screen

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Learn > How to play > Back to home; repeat from Board, Factions and Keywords help tabs.

The primary button labelled “Back to home” closes the home/help UI and exposes the underlying match. No Battle or Start action was requested.

**Measurements:** 28/28 cases (four help tabs × seven sizes) leave zero dialogs, no visible home Battle button and a visible match End turn control.

**Suggested change:** Route the at-home primary return through the home navigation path, preserving its origin. Use closeModal only when help was opened from a match.

**Evidence:** [primary-320x568.json](../artifacts/ui-audit-evidence/round9-menus/primary-320x568.json), [primary-844x390.json](../artifacts/ui-audit-evidence/round9-menus/primary-844x390.json), [primary-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/primary-1365x950.json), [rules-320x568.png](../artifacts/ui-audit-evidence/round9-menus/rules-320x568.png), [help-back-home-result-320x568.png](../artifacts/ui-audit-evidence/round9-menus/help-back-home-result-320x568.png), [help-back-home-result-844x390.png](../artifacts/ui-audit-evidence/round9-menus/help-back-home-result-844x390.png), [help-back-home-result-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/help-back-home-result-1365x950.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/app.js:783`, `dist/app.js:791`.

### H9-005 · P2 · Returning from the workshop resets Custom Match choices

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Custom Match > configure both decks, opponent, arena and first turn > Edit deck > Back, without editing.

Returning to setup discards the existing match choices. It can change a planned pass-and-play match into a bot match.

**Measurements:** 7/7 cases reset five choices: your deck assault_rime_shatter → assault_circuit_foundry; rival assault_first_crew → assault_bloom_colony; local/pass-and-play → solo/bot; Crosscut → Atrium; Rival starts → You start. Objective and difficulty remain unchanged in this sample.

**Suggested change:** Keep the complete setup draft while entering the workshop and restore it on Back. On Save, update only the edited deck selection while retaining the other match choices.

**Evidence:** [deepstate-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deepstate-320x568.json), [deepstate-844x390.json](../artifacts/ui-audit-evidence/round9-menus/deepstate-844x390.json), [deepstate-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/deepstate-1365x950.json), [setup-before-workshop-320x568.png](../artifacts/ui-audit-evidence/round9-menus/setup-before-workshop-320x568.png), [setup-after-workshop-320x568.png](../artifacts/ui-audit-evidence/round9-menus/setup-after-workshop-320x568.png), [setup-before-workshop-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/setup-before-workshop-1365x950.png), [setup-after-workshop-1365x950.png](../artifacts/ui-audit-evidence/round9-menus/setup-after-workshop-1365x950.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/app.js:624`, `dist/app.js:659`, `dist/app.js:662`, `dist/app.js:707`.

### H9-006 · P3 · Starter-deck shelf leaves the keyboard target clipped

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 844x390. Decks > Starter decks > Tab through deck choices and Copy & edit, with 300ms settling after each key.

The shelf scroll/snap position keeps a preceding card in view while the keyboard target remains partially or almost entirely clipped. This concerns the starter shelf, separate from the approved four-column phone showcase.

**Measurements:** Focused right edges reach 335px at 320px, 509px at 360/390/430px, and 869px at 844px. At 360px the focused Signal Chain choice begins at x351px, leaving only 9px visible. The first ten Tab samples contain 5/4/4/4/0/2/0 clipped controls at the seven sizes respectively. Tablet and desktop pass this sample.

**Suggested change:** Scroll the complete focused control into view within the shelf, including focus-outline clearance. Adjust scroll snapping and padding so they cannot retain a preceding card while focus moves to a clipped one.

**Evidence:** [shelf-320x568.json](../artifacts/ui-audit-evidence/round9-menus/shelf-320x568.json), [shelf-844x390.json](../artifacts/ui-audit-evidence/round9-menus/shelf-844x390.json), [shelf-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/shelf-1365x950.json), [shelf-clipped-1-320x568.png](../artifacts/ui-audit-evidence/round9-menus/shelf-clipped-1-320x568.png), [shelf-clipped-1-360x640.png](../artifacts/ui-audit-evidence/round9-menus/shelf-clipped-1-360x640.png), [shelf-clipped-1-430x932.png](../artifacts/ui-audit-evidence/round9-menus/shelf-clipped-1-430x932.png), [shelf-clipped-1-844x390.png](../artifacts/ui-audit-evidence/round9-menus/shelf-clipped-1-844x390.png). All seven-size measurements are included in the JSON report.

**Read-only source corroboration:** `dist/storybook.css:525`, `dist/storybook.css:526`.

## Requested-fix verification

| ID | Status | Runtime evidence |
|---|---|---|
| H8-001 | **Fixed** | 84/84 forward/reverse Tab observations alternate only Close and selected Normal; tabIndex=0, focus remains inside the dialog and document.hasFocus() stays true at every size. [verify9-320x568.json](../artifacts/ui-audit-evidence/round9-menus/verify9-320x568.json), [verify9-844x390.json](../artifacts/ui-audit-evidence/round9-menus/verify9-844x390.json), [verify9-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/verify9-1365x950.json) |
| H8-002 | **Fixed** | 21/21 navigation/redraw sequences keep Undo visible at 8.701–8.740s and restore shared slots 10 → 11. A redraw at about 7.4s does not restart the lifetime: Undo is hidden at the later 10.8–11.7s sample. Focused Undo persists beyond a deliberate 10.6s wait and restores the card at every size. Subsequent deck mutations expose the separate H9-001 defect. [verify9-320x568.json](../artifacts/ui-audit-evidence/round9-menus/verify9-320x568.json), [verify9-844x390.json](../artifacts/ui-audit-evidence/round9-menus/verify9-844x390.json), [verify9-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/verify9-1365x950.json) |
| H8-003 | **Fixed** | 14/14 sign-in/create guidance states contain zero #account-form [data-kw] controls. Expanded sign-in follows Password → Show → Forgot your password? → Sign in. [verify9-320x568.json](../artifacts/ui-audit-evidence/round9-menus/verify9-320x568.json), [verify9-844x390.json](../artifacts/ui-audit-evidence/round9-menus/verify9-844x390.json), [verify9-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/verify9-1365x950.json) |
| H7-001 | **Fixed** | 28/28 Enter/Space fold toggles preserve focus on #wb-collapse while aria-expanded changes. This verifies the remaining Fold portion of the prior finding; other uncovered cancellation paths are H9-003. [verify9-320x568.json](../artifacts/ui-audit-evidence/round9-menus/verify9-320x568.json), [verify9-844x390.json](../artifacts/ui-audit-evidence/round9-menus/verify9-844x390.json), [verify9-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/verify9-1365x950.json) |

H8-002 is Fixed for the explicitly requested non-editing redraw/lifetime paths. H9-001 separately records stale recovery after later mutations. H7-001 is Fixed for the requested remaining Fold behavior; cancellation from other sheets is H9-003.

| Viewport | Undo visible after tab/fold/Details at (ms) | Recovery | Expired at later sample (ms) | Fold / difficulty / account |
|---|---|---|---|---|
| 320x568 | 8709 / 8709 / 8707 | 3/3: 10 → 11 | 10878 | Pass / Pass / Pass |
| 360x640 | 8707 / 8701 / 8716 | 3/3: 10 → 11 | 10806 | Pass / Pass / Pass |
| 390x844 | 8740 / 8714 / 8737 | 3/3: 10 → 11 | 11702 | Pass / Pass / Pass |
| 430x932 | 8714 / 8708 / 8715 | 3/3: 10 → 11 | 10853 | Pass / Pass / Pass |
| 768x1024 | 8715 / 8704 / 8702 | 3/3: 10 → 11 | 10913 | Pass / Pass / Pass |
| 844x390 | 8713 / 8701 / 8708 | 3/3: 10 → 11 | 10979 | Pass / Pass / Pass |
| 1365x950 | 8711 / 8706 / 8702 | 3/3: 10 → 11 | 11043 | Pass / Pass / Pass |

## Fresh-pass coverage

| Area | Checked at all seven sizes | Evidence |
|---|---|---|
| Home and difficulty | Battle, Decks, Factions, Learn and Account/profile; objective keys, navigation forward/reverse, sound redraw, Resume, selected difficulty arrows and both sheet boundaries. | [matrix-320x568.json](../artifacts/ui-audit-evidence/round9-menus/matrix-320x568.json), [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [accessibility-320x568.json](../artifacts/ui-audit-evidence/round9-menus/accessibility-320x568.json) |
| Deck showcase and starter shelf | Assault/Heist; card and crew sheets; five faction filters and Home/End/arrows; local save, Delete/cancel/confirm; keyboard shelf traversal and clipping. | [flows-320x568.json](../artifacts/ui-audit-evidence/round9-menus/flows-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round9-menus/fresh-pass-320x568.json), [extras-320x568.json](../artifacts/ui-audit-evidence/round9-menus/extras-320x568.json) |
| Workshop | Fold, shared jump, faction/library tabs, personal/shared/duplicate/general sheets, Add/Remove, blocked reasons by pointer/keyboard, sheet Tab/Escape/return, Details return, Undo late lifetime and subsequent mutations. | [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [followups-320x568.json](../artifacts/ui-audit-evidence/round9-menus/followups-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round9-menus/fresh-pass-320x568.json) |
| Factions and crew | Four faction accordion entries; roster inspection/return; Abilities/Stats/About keys; family-related links and workshop Details. | [extras-320x568.json](../artifacts/ui-audit-evidence/round9-menus/extras-320x568.json), [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round9-menus/fresh-pass-320x568.json) |
| Help and glossary | Four help tabs; keyword popup Enter/Tab/Shift+Tab/Escape and origin restoration; Frozen, nonsensezzzzz, Pulse and cleared searches; primary Back to home. | [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [flows-320x568.json](../artifacts/ui-audit-evidence/round9-menus/flows-320x568.json), [extras-320x568.json](../artifacts/ui-audit-evidence/round9-menus/extras-320x568.json) |
| Puzzles and guided tutorial | Six puzzle entries and last puzzle pause; tutorial pause/return, all ten spotlight steps and Lesson Complete; measured spotlight bounds. General match mechanics remain outside this review. | [matrix-320x568.json](../artifacts/ui-audit-evidence/round9-menus/matrix-320x568.json), [flows-320x568.json](../artifacts/ui-audit-evidence/round9-menus/flows-320x568.json) |
| Custom setup and friend entry | Game mode/opponent/difficulty/map/first-turn groups and arrows; native deck choices, swap and workshop round trip; invalid room entry, anonymous room, waiting reason, Ready, leave. | [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [flows-320x568.json](../artifacts/ui-audit-evidence/round9-menus/flows-320x568.json), [accessibility-320x568.json](../artifacts/ui-audit-evidence/round9-menus/accessibility-320x568.json) |
| Account forms | Sign-in/create fields and labels, empty/short validation, focus/error associations, password reveal, disclosure keyboard order, password guidance prose. No valid credentials submitted. | [deep-320x568.json](../artifacts/ui-audit-evidence/round9-menus/deep-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round9-menus/fresh-pass-320x568.json), [verify9-320x568.json](../artifacts/ui-audit-evidence/round9-menus/verify9-320x568.json) |
| Keyboard and media | Full forward keyboard walks across 13 outside-match states at all sizes; accessibility snapshots/names. Forced colours and reduced motion across home, decks, custom, friend, workshop/blocked reasons, help/glossary, crew, Account and tutorial spotlight. | [newchecks-320x568.json](../artifacts/ui-audit-evidence/round9-menus/newchecks-320x568.json), [accessibility-320x568.json](../artifacts/ui-audit-evidence/round9-menus/accessibility-320x568.json), [media-rerun-320x568.json](../artifacts/ui-audit-evidence/round9-menus/media-rerun-320x568.json) |

## Method, validation and limits

916 measured screenshot states and 930 PNG files saved. Missing coverage checkpoints: 0. Logged skipped action steps: 0. Horizontal document-overflow captures: 0. Captured page errors: 0. Spotlight-card bounds outside viewport: 0. Sampled unnamed button/textbox/combobox/radiogroup/tablist entries: 0. These checks do not negate the invisible-focus and clipped-focus findings. Full validation: [evidence-summary.json](../artifacts/ui-audit-evidence/round9-menus/evidence-summary.json).

Node + Playwright only for audit automation: `NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules`, `chromium.launch({channel:"msedge"})`, new viewport/media contexts with `serviceWorkers:"block"`. Before first navigation an init script sets `relay.settings.v1={"coach":99,"motion":false}`; reload precedes scenarios. Actions have 6.5s timeouts, accessibility snapshots 6s, navigation/screenshots 10s. Browser scripts run through the evidence-local `timeout.cjs 180 node …` hard process-tree wrapper; contexts close in `finally`, and stalled steps log SKIP. Successful checkpoints were reused when the broad batches met; no final steps were skipped.

Runtime entries confirm app.js, spotlight.js and keywords.js, with storybook.css last. Served app.js SHA-256 matches the audited local file: `dd3b8b68b1e7a521e252692f3539a5fefd3a75f60e155d294dab61f864515cb3`. See [forced-home-1365x950.json](../artifacts/ui-audit-evidence/round9-menus/forced-home-1365x950.json). Fourteen supplementary home media captures were replaced after visual review found they had run before startup; the replacements wait for visible Battle and are not reported as application defects.

- Playwright accessibility snapshots and keyboard actions; no separate screen-reader session.
- Forced colours/reduced motion are emulated, with app motion disabled as requested.
- No valid account credentials submitted; local audit decks created and deleted inside isolated browser contexts. Anonymous friend rooms were left without sending invitations.
- Hidden-origin fault-injection supplements inherited from the prior harness are labelled and not treated as natural UI findings.

Visual review used contact sheets and full-size captures across phone, tablet, landscape and desktop. No additional art-direction issue is assigned. No changes to `dist/`, `tests/` or `release/`; no commit or push.

**Machine-readable report:** [ui-audit-round9-menus.json](audit-findings/ui-audit-round9-menus.json).
