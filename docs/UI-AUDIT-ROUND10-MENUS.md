# Round 10 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Evidence is local ignored output under `artifacts/ui-audit-evidence/round10-menus/`.

Reviewed November 5, 2026 against **storybook-v4 / 6b64137** in `C:\Users\danie\RELAY-v4-work`. Latest GitHub main fetched before report edits: `49446140f4d1909b2cf1aa89b8015cadef135615`. The existing server at `http://127.0.0.1:4179/` was preserved. The reviewer made no application fixes or protected-directory edits, commits or pushes. Concurrent round-ten match-audit reports and pre-existing `.playwright-cli/` were left untouched.

**Complete: 0 P1, 3 P2, 1 P3 new findings. Requested verification: 6 Fixed, 0 Partly, 0 Not fixed.**

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Owner decisions are excluded: the × close character, four showcase columns on phones ≥360px, the approved storybook direction, and normal tutorial-board size.

## New findings

### H10-001 · P2 · Reset tips in home Help exposes a match

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Fresh home > Learn > How to play > Reset tips.

The settings action closes home Help and exposes the underlying playable match, although Battle or Start match was not requested. The toast says “Beginner tips will show during your turns.”

**Measurements:** 7/7 reproductions leave 0 dialogs, no `.home-shell`, `#app.inert=false` and BODY focus. The setting `coach` changes to 0. Screenshots show the board, End turn, cards and unit controls.

**Suggested change:** apply the preference while retaining Help, or return through home navigation when Help was opened from home. Preserve its invoking control.

**Evidence:** [newflows10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/newflows10-320x568.json), [newflows10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/newflows10-844x390.json), [newflows10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/newflows10-1365x950.json), [reset-tips-result-320x568.png](../artifacts/ui-audit-evidence/round10-menus/reset-tips-result-320x568.png), [reset-tips-result-1365x950.png](../artifacts/ui-audit-evidence/round10-menus/reset-tips-result-1365x950.png). Read-only source corroboration: `dist/app.js:795`.

### H10-002 · P2 · Speech-bubble alternative text creates an invisible keyboard stop

**Observed-issue. Viewport/state:** 390x844, 430x932, 768x1024, 1365x950. Battle home with default Robot deck > Tab after the crew artwork.

The keyword enhancer makes “general” in the speech bubble’s screen-reader-only copy into an “Explain general” button. The visible SVG speech text has no matching interactive control. Focus disappears on this stop. Enter opens its keyword popup; Escape returns focus to the same invisible link.

**Measurements:** 4/4 affected-size reproductions reach the link with ordinary Tab, open the popup with Enter, and restore the hidden link with Escape. Each link has tabindex=0 inside an absolutely positioned 1×1px ancestor with `clip:rect(0px,0px,0px,0px)` and `overflow:hidden`. The span measures 60.89×16px; its left edge is -18.84px at 390x844 and -26.19px at 430x932. The bubble is display:none and absent from keyboard traversal at 320x568, 360x640 and 844x390.

**Suggested change:** keep this live speech alternative as plain text. Exclude `.sr-only` content from keyword enhancement or protect the speech copy with `data-user-text`; expose keyword help through visible controls.

**Evidence:** [speech10-390x844.json](../artifacts/ui-audit-evidence/round10-menus/speech10-390x844.json), [speech10-768x1024.json](../artifacts/ui-audit-evidence/round10-menus/speech10-768x1024.json), [speech10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/speech10-1365x950.json), [speech-invisible-focus-390x844.png](../artifacts/ui-audit-evidence/round10-menus/speech-invisible-focus-390x844.png), [speech-keyword-open-390x844.png](../artifacts/ui-audit-evidence/round10-menus/speech-keyword-open-390x844.png), [speech-invisible-focus-1365x950.png](../artifacts/ui-audit-evidence/round10-menus/speech-invisible-focus-1365x950.png). Read-only source corroboration: `dist/app.js:499`, `dist/keywords.js:118`, `dist/keywords.js:124`.

### H10-004 · P2 · Lesson Complete explanatory text has very low contrast

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Main guided tutorial and optional Robot buildings lesson > Lesson Complete, normal colours.

The summary paragraph retains the older dark grey-green text while the result modal uses the navy storybook background. The sentences explaining what was learned are difficult to read, even though the heading and action buttons remain clear.

**Measurements:** 14/14 measured completion states use rgb(85,103,106) text at 13.5px, weight 600, with a transparent paragraph background. Against the navy gradient stops rgb(34,56,94), rgb(26,44,76) and rgb(22,38,74), the contrast ratios are 1.97:1, 2.34:1 and 2.51:1. These figures use the linear background gradient; sparse decorative star dots are excluded. Both primary and buildings completion screenshots show the same problem.

**Suggested change:** use a light foreground suitable for the navy result panel, or an opaque paper explanation panel with dark ink. Override the inherited .modal>p colour for tutorial results.

**Evidence:** [contrast10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/contrast10-320x568.json), [contrast10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/contrast10-844x390.json), [contrast10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/contrast10-1365x950.json), [tutorial-complete-contrast-primary-320x568.png](../artifacts/ui-audit-evidence/round10-menus/tutorial-complete-contrast-primary-320x568.png), [tutorial-complete-contrast-buildings-1365x950.png](../artifacts/ui-audit-evidence/round10-menus/tutorial-complete-contrast-buildings-1365x950.png). Read-only source corroboration: dist/style.css:351, dist/storybook.css:247 and dist/app.js:907.

### H10-003 · P3 · Forced colours removes the tutorial card reading surface

**Design-judgement. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Guided first match > introductory spotlight with forced colours active.

The paper gradient disappears without a solid background fallback. The board and match controls show through the tutorial panel and its main action. Browser text backplates keep the words legible, but the competing board content weakens the grouping of the lesson and its controls. This concerns the reading surface, independent of the approved tutorial-board size.

**Measurements:** 7/7 sampled forced-colour cards have background-color rgba(255,255,255,0) and background-image none. The matching normal/reduced-motion cards have an opaque gradient from rgb(247,232,200) to rgb(243,224,187). At 320x568 the transparent card spans x=14, y=197.94, width=292, height=204.73; the board and End turn are visible behind its text/action. The forced-colour opaque-surface rule covers modal descendants while this card is under #tutorial-guide.

**Suggested change:** give #tutorial-guide .spotlight-card an explicit Canvas background with CanvasText foreground/border in forced colours, and maintain an opaque ButtonFace surface for the actions.

**Evidence:** [forced-tutorial-surfaces.json](../artifacts/ui-audit-evidence/round10-menus/forced-tutorial-surfaces.json), [forced-tutorialintro-320x568.json](../artifacts/ui-audit-evidence/round10-menus/forced-tutorialintro-320x568.json), [forced-tutorialintro-844x390.json](../artifacts/ui-audit-evidence/round10-menus/forced-tutorialintro-844x390.json), [forced-tutorialintro-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/forced-tutorialintro-1365x950.json), [forced-tutorialintro-320x568.png](../artifacts/ui-audit-evidence/round10-menus/forced-tutorialintro-320x568.png), [forced-tutorialintro-1365x950.png](../artifacts/ui-audit-evidence/round10-menus/forced-tutorialintro-1365x950.png). Read-only source corroboration: dist/storybook.css:357 and dist/storybook.css:1001.

## Requested-fix verification

| ID | Status | Runtime evidence |
|---|---|---|
| H9-001 | **Fixed** | Later Add and faction-switch cases remove the stale recovery action; another removal replaces it. Tab, Fold and Details return preserve recovery and restore the original 11 shared slots. Rename followed by Undo also preserves the new name in supplementary checks. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |
| H9-002 | **Fixed** | All 35 hidden implementation selects have tabindex=-1 and aria-hidden=true. None receives the 175 sampled Tab stops. Setup exposes only the two native deck comboboxes alongside its visible radio groups. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |
| H9-003 | **Fixed** | 70/70 cancellations restore the exact invoking home control: five sheets × Escape/Close × seven viewports. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |
| H9-004 | **Fixed** | 28/28 Basics, Board, Factions and Keywords primary-return cases show the home shell again, preserving Learn and the How to play origin. The separate Reset tips control is H10-001. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |
| H9-005 | **Fixed** | 7/7 Back cases retain all seven measured setup values. In 7/7 Save cases, only Your deck changes to the newly saved deck; rival, objective, opponent, difficulty, map and first turn remain unchanged. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |
| H9-006 | **Fixed** | 189/189 sampled starter-deck/Copy & edit keyboard stops show no clipped focused control or horizontally clipped deck. Samples settle for 300ms after each Tab. [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json), [verify10-844x390.json](../artifacts/ui-audit-evidence/round10-menus/verify10-844x390.json), [verify10-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/verify10-1365x950.json) |

| Viewport | Undo Add/faction and navigation | Hidden selects | Cancel focus | Help return | Setup Back/Save | Starter shelf samples |
|---|---|---|---|---|---|---|
| 320x568 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 360x640 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 390x844 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 430x932 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 768x1024 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 844x390 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |
| 1365x950 | Pass | Pass | 10/10 | 4/4 | Pass | 27/27 |

## Fresh-pass coverage

| Area | Checked at all seven sizes | Evidence family |
|---|---|---|
| Home and difficulty | Battle, Decks, Factions, Learn and Account/profile; Assault/Heist, Resume, sound redraw, forward/reverse navigation, difficulty radio keys and both focus boundaries. | [matrix-320x568.json](../artifacts/ui-audit-evidence/round10-menus/matrix-320x568.json), [deep-320x568.json](../artifacts/ui-audit-evidence/round10-menus/deep-320x568.json), [accessibility-320x568.json](../artifacts/ui-audit-evidence/round10-menus/accessibility-320x568.json), [verify9-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify9-320x568.json) |
| Deck showcase and starter shelf | Assault/Heist cards and crew sheets, all faction filters and filter keys, shelf focus, local save/delete/cancel/confirm. | [flows-320x568.json](../artifacts/ui-audit-evidence/round10-menus/flows-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round10-menus/fresh-pass-320x568.json), [extras-320x568.json](../artifacts/ui-audit-evidence/round10-menus/extras-320x568.json), [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json) |
| Workshop | Fold Enter/Space and focus; shared jump; faction/library keys; personal/shared/duplicate/general sheets; Add/Remove; blocked reasons by pointer/keyboard; sheet boundaries, Escape and origin restoration; Details; Undo edits, redraws, expiry and focused persistence. | [deep-320x568.json](../artifacts/ui-audit-evidence/round10-menus/deep-320x568.json), [followups-320x568.json](../artifacts/ui-audit-evidence/round10-menus/followups-320x568.json), [extras-320x568.json](../artifacts/ui-audit-evidence/round10-menus/extras-320x568.json), [verify9-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify9-320x568.json) |
| Factions and crew | Four faction accordion entries, roster inspection/return, Abilities/Stats/About keys and family-related links. | [extras-320x568.json](../artifacts/ui-audit-evidence/round10-menus/extras-320x568.json), [deep-320x568.json](../artifacts/ui-audit-evidence/round10-menus/deep-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round10-menus/fresh-pass-320x568.json) |
| Help and glossary | All four help tabs, primary return and Reset tips, keyword popup forward/reverse/Escape/return, Frozen/nonsensezzzzz/Pulse/cleared searches. | [deep-320x568.json](../artifacts/ui-audit-evidence/round10-menus/deep-320x568.json), [flows-320x568.json](../artifacts/ui-audit-evidence/round10-menus/flows-320x568.json), [newflows10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/newflows10-320x568.json) |
| Puzzles and tutorial | All six puzzle entries by keyboard, pause and home return. Main ten-step tutorial, pause/resume and Lesson Complete. Additional keyboard-only main and optional buildings lessons, forward/reverse spotlight boundaries and measured card bounds. | [flows-320x568.json](../artifacts/ui-audit-evidence/round10-menus/flows-320x568.json), [tutorial-keys10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/tutorial-keys10-320x568.json) |
| Custom and friend | Setup groups and arrows, both deck selectors and swap, workshop Back/Save, invalid friend-room entry, anonymous room, waiting reason, Ready and leave. | [accessibility-320x568.json](../artifacts/ui-audit-evidence/round10-menus/accessibility-320x568.json), [flows-320x568.json](../artifacts/ui-audit-evidence/round10-menus/flows-320x568.json), [extras-320x568.json](../artifacts/ui-audit-evidence/round10-menus/extras-320x568.json), [verify10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify10-320x568.json) |
| Account forms | Sign-in/create labels, empty/short validation, focus/error associations, password reveal, password-help disclosure and keyboard order. No valid credentials submitted. | [deep-320x568.json](../artifacts/ui-audit-evidence/round10-menus/deep-320x568.json), [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round10-menus/fresh-pass-320x568.json), [accessibility-320x568.json](../artifacts/ui-audit-evidence/round10-menus/accessibility-320x568.json), [verify9-320x568.json](../artifacts/ui-audit-evidence/round10-menus/verify9-320x568.json) |
| Keyboard and media | Full forward walks across 13 outside-match states, reverse boundaries and ARIA names. Forced colours/reduced motion across home, decks, custom, friend, workshop/reasons, Help/glossary, crew, Account and tutorial spotlight. | [keyboard10-320x568.json](../artifacts/ui-audit-evidence/round10-menus/keyboard10-320x568.json), [media-rerun-320x568.json](../artifacts/ui-audit-evidence/round10-menus/media-rerun-320x568.json), [media-extra-320x568.json](../artifacts/ui-audit-evidence/round10-menus/media-extra-320x568.json) |

## Method, validation and limits

924 measured screenshot states and 941 PNGs, including visual-review contact sheets. Missing final checkpoints: 0. Unresolved skipped steps: 0. Horizontal document-overflow captures: 0. Captured page errors: 0. Spotlight-card bounds outside viewport: 0. Sampled unnamed button/textbox/combobox/radiogroup/tablist entries: 0. These general checks do not negate the invisible-focus finding. Full results: [evidence-summary.json](../artifacts/ui-audit-evidence/round10-menus/evidence-summary.json).

Node + Playwright only: `NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules`, `chromium.launch({channel:'msedge'})`, isolated contexts with `serviceWorkers:'block'`. An init script sets `relay.settings.v1={coach:99,motion:false}` before first load, followed by reload. Browser scripts run under the evidence-local `timeout.cjs 180 node …` process-tree wrapper. Actions use 6.5s timeouts, ARIA snapshots 6s, navigation/screenshots 10s; contexts close in finally and stalls log SKIP.

The initial 320px navigation check used an incorrect Details selector; it was corrected and rerun successfully. One supplementary 360px Undo attempt expired during a near-deadline screenshot; the corrected harness records the late visible sample, focuses Undo to hold it during capture, then activates it. The separate expiry case still tests the original deadline without focus. Both reruns pass; original runner logs retain the first attempts. No product finding is inferred from these harness problems.

A concurrent external edit at 10:49:04 UTC added only a data-team attribute to match faction plaques in dist/app.js. It was preserved. Earlier served captures match the clean 6b64137 checkout (SHA-256 616567226946d50081c5a18a3a96f8b50b08efda435df591d8f676e7e402028a); later captures match the working file including that unrelated attribute (442f1c7e4ee5c820c29a669b6606783f9652ed3abecb469063c1abc8a62591ad). The content diff does not touch the menu paths reviewed here. Git blob versus checkout hash differences from LF/CRLF are recorded in [runtime-integrity10.json](../artifacts/ui-audit-evidence/round10-menus/runtime-integrity10.json), with the preserved diff in [concurrent-runtime.diff](../artifacts/ui-audit-evidence/round10-menus/concurrent-runtime.diff).

Runtime captures confirm app.js, spotlight.js and keywords.js with storybook.css last; served/local app.js SHA-256 comparisons match. See [forced-home-1365x950.json](../artifacts/ui-audit-evidence/round10-menus/forced-home-1365x950.json). The shared preview reported unavailable, so the prescribed Playwright environment was used.

- Accessibility uses ARIA snapshots and keyboard, without a separate screen-reader session.
- Forced colours and OS reduced motion are emulated; app motion is disabled as requested.
- Local audit decks exist only in isolated contexts. Anonymous friend rooms were left without invitations.
- Hidden-origin fault injection is supplementary and is not treated as a natural-flow finding.
- The large home-artwork focus rectangle can extend above the viewport at some sizes; its visible outline and working action were reviewed, and it is not assigned a separate issue. H10-002 concerns a fully clipped interactive speech alternative.
- Match mechanics are outside scope; puzzle entry and tutorial guidance are included.

The reviewer made no changes to `dist/`, `tests/` or `release/`; no commit or push. The concurrent match-plaque edit above remains untouched.

**Machine-readable report:** [ui-audit-round10-menus.json](audit-findings/ui-audit-round10-menus.json).
