# Round 8 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Evidence is local ignored output under `artifacts/ui-audit-evidence/round8-menus/`.

Reviewed November 4, 2026 against **storybook-v4 / b9837b2**, working copy `C:\Users\danie\RELAY-v4-work`. Latest GitHub main fetched before report edits: `49446140f4d1909b2cf1aa89b8015cadef135615`. The existing server at `http://127.0.0.1:4179/` was preserved. No application fixes, protected-directory edits, commits or pushes. Concurrent match-audit files were left untouched.

**New findings: 0 P1, 2 P2, 1 P3. Requested verification: 4 Fixed, 1 Partly, 0 Not fixed.**

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. The approved × character, four Decks columns on phones ≥360px, storybook direction and normal tutorial-board size are excluded from defects.

## New findings

### H8-001 · P2 · Difficulty-sheet Tab boundary uses unselected radios and lets focus leave the page

**Observed-issue. Viewport/state:** All seven sizes. Battle > Bot difficulty (Normal selected) > Close > Tab > Tab; also Shift+Tab from Close.

Forward Tab reaches Normal, then leaves the document instead of wrapping to Close. The page reports BODY active and document.hasFocus() false. Reverse Tab from Close focuses the unselected Nightmare option with tabindex=-1 rather than the selected Normal option.

**Measurements:** 7/7 forward samples leave the dialog: Close → selected Normal (`tabindex=0`) → BODY (`document.hasFocus()=false`). 7/7 reverse samples focus unselected Nightmare (`tabindex=-1`) while Normal remains checked.

**Suggested change:** Build modal boundaries from actual sequential Tab stops. Exclude tabindex=-1 controls and wrap from the selected difficulty radio to Close; Shift+Tab from Close should return to the selected radio.

**Evidence:** [edges8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/edges8-320x568.json), [edges8-844x390.json](../artifacts/ui-audit-evidence/round8-menus/edges8-844x390.json), [edges8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/edges8-1365x950.json), [difficulty-focus-gap-320x568.png](../artifacts/ui-audit-evidence/round8-menus/difficulty-focus-gap-320x568.png), [difficulty-focus-gap-844x390.png](../artifacts/ui-audit-evidence/round8-menus/difficulty-focus-gap-844x390.png), [difficulty-focus-gap-1365x950.png](../artifacts/ui-audit-evidence/round8-menus/difficulty-focus-gap-1365x950.png), [difficulty-reverse-320x568.png](../artifacts/ui-audit-evidence/round8-menus/difficulty-reverse-320x568.png). Full measurements for every size are in the JSON report.

**Read-only source corroboration:** dist/app.js:550, dist/app.js:816.

### H8-002 · P2 · Browsing the workshop removes Undo before its recovery window ends

**Observed-issue. Viewport/state:** All seven sizes. Workshop > Shared cards > Remove Overcharge > switch Robots to Neutral with ArrowRight; supplementary: toggle Fold or Details > Back to deck.

The removal offers Undo, but changing a library tab removes the Undo node immediately. The removed card remains absent. Folding and returning from crew Details also discard the recovery action without another deck edit.

**Measurements:** 7/7 tab changes remove the Undo node, 254–579ms after removal in the automated sequence; shared slots remain 10 versus 11 before removal. At 320px, 844px landscape and desktop, all 9 supplementary tab/fold/Details-return cases lose Undo. This differs from stationary focused Undo, which passes H7-002.

**Suggested change:** Keep pending undo data and its remaining lifetime independently of workshop DOM redraws, then render the recovery action inside the current dialog after tab, fold and Details-return redraws.

**Evidence:** [edges8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/edges8-320x568.json), [edges8-844x390.json](../artifacts/ui-audit-evidence/round8-menus/edges8-844x390.json), [edges8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/edges8-1365x950.json), [undo-tab-loss-320x568.png](../artifacts/ui-audit-evidence/round8-menus/undo-tab-loss-320x568.png), [undo-tab-loss-844x390.png](../artifacts/ui-audit-evidence/round8-menus/undo-tab-loss-844x390.png), [undo-tab-loss-1365x950.png](../artifacts/ui-audit-evidence/round8-menus/undo-tab-loss-1365x950.png), [new-probes-320x568.json](../artifacts/ui-audit-evidence/round8-menus/new-probes-320x568.json). Full measurements for every size are in the JSON report.

**Read-only source corroboration:** dist/app.js:548, dist/app.js:709, dist/app.js:712, dist/app.js:718.

### H8-003 · P3 · Password-reset guidance opens an unrelated combat glossary explanation

**Observed-issue. Viewport/state:** All seven sizes. Account > Sign in > expand Forgot your password? > activate reset; also Create account > password-reset warning > reset.

The word reset in password guidance becomes an Explain reset button with data-kw=ready. It opens Ready · reset, which explains basic Move/Jab readiness and energy rather than account recovery. In the expanded sign-in form it also inserts this irrelevant control before Sign in.

**Measurements:** 7/7 sign-in samples expose `data-kw="ready"`, accessible name “Explain reset”, in “There is no password reset yet.” Activating it opens “Ready · reset” and Move/Jab/energy rules. Both sign-in and Create account warnings reproduce at 320px, 844px landscape and desktop.

**Suggested change:** Exclude account recovery and password-warning prose from automatic combat keyword linking, or link terms only in game-rule contexts.

**Evidence:** [edges8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/edges8-320x568.json), [edges8-844x390.json](../artifacts/ui-audit-evidence/round8-menus/edges8-844x390.json), [edges8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/edges8-1365x950.json), [password-reset-mismatch-320x568.png](../artifacts/ui-audit-evidence/round8-menus/password-reset-mismatch-320x568.png), [password-reset-mismatch-844x390.png](../artifacts/ui-audit-evidence/round8-menus/password-reset-mismatch-844x390.png), [password-reset-mismatch-1365x950.png](../artifacts/ui-audit-evidence/round8-menus/password-reset-mismatch-1365x950.png), [account-reset-create-320x568.png](../artifacts/ui-audit-evidence/round8-menus/account-reset-create-320x568.png). Full measurements for every size are in the JSON report.

**Read-only source corroboration:** dist/app.js:540, dist/keywords.js:53, dist/keywords.js:82.

## Requested-fix verification

| ID | Status | Runtime evidence |
|---|---|---|
| H7-001 | **Partly** | Home objective, Decks objective, starter filter, Account mode and sound restore the activating replacement; difficulty selection returns to home-difficulty. Workshop Fold still resets focus to Back. Direct library Add/Remove preserve focus while the replacement remains enabled; removing the final copy disables Remove and falls back to Back. [verify8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify8-320x568.json); [verify8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/verify8-1365x950.json) |
| H7-002 | **Fixed** | Undo is inside the workshop dialog, reachable with Shift+Tab from Back and by forward Tab at the end of the collection, and wraps back to Back. It remains focused and usable beyond 10.5 seconds; without focus it is visible at 8.7 seconds and hidden by 10.4 seconds. Undo restores 10 to 11 shared slots. Separate browsing regression: H8-002. [verify8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify8-320x568.json); [verify8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/verify8-1365x950.json) |
| H7-003 | **Fixed** | Both Back to deck and Close restore the exact Architect Details button and unchanged workshop scroll at every viewport. [verify8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify8-320x568.json); [verify8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/verify8-1365x950.json) |
| H7-004 | **Fixed** | Collapsed sign-in form follows Password → Show → Forgot your password? → Sign in at every viewport. Expanded disclosure remains traversable; its misleading reset keyword is H8-003. [verify8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify8-320x568.json); [verify8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/verify8-1365x950.json) |
| H7-005 | **Fixed** | At 320px, the four navigation buttons fit. Learn x=239.5px, width=70.5px, right=310px; 3px focus outline with -2px offset remains inside the 320px viewport. All other requested widths fit. [verify8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify8-320x568.json); [verify8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/verify8-1365x950.json) |

H7-001 remains the existing finding; it is not duplicated under an H8 ID. Home controls pass 35/35 replacement-focus checks and difficulty passes 7/7. Workshop Fold fails 7/7. The supplementary enabled-button test removes one of two Dash copies, leaving Remove enabled, then adds it back; direct Remove and Add preserve the replacement in 14/14 cases. The Overcharge last-copy sample disables Remove, so its Back fallback is not counted as a failure to focus an enabled replacement. Suggested remaining change: retain a stable identity for the Fold control across its expanded/collapsed label change and restore that replacement with scroll preserved. [redraw-enabled-320x568.json](../artifacts/ui-audit-evidence/round8-menus/redraw-enabled-320x568.json), [fold8-after-1365x950.png](../artifacts/ui-audit-evidence/round8-menus/fold8-after-1365x950.png).

| Viewport | Architect scroll before → after (Back / Close) | Undo focus >10.5s / restoration |
|---|---|---|
| 320x568 | 2011 → 2011 / 2011 → 2011 | Pass / 10 → 11 |
| 360x640 | 1951 → 1951 / 1951 → 1951 | Pass / 10 → 11 |
| 390x844 | 2258 → 2258 / 2258 → 2258 | Pass / 10 → 11 |
| 430x932 | 2229 → 2229 / 2229 → 2229 | Pass / 10 → 11 |
| 768x1024 | 685 → 685 / 685 → 685 | Pass / 10 → 11 |
| 844x390 | 778 → 778 / 778 → 778 | Pass / 10 → 11 |
| 1365x950 | 731 → 731 / 731 → 731 | Pass / 10 → 11 |

## Fresh-pass coverage

| Area | Checked at all seven sizes | Evidence |
|---|---|---|
| Home and difficulty | Four home tabs, profile, selected-mode/filter Enter, navigation forward/reverse, difficulty selection/Escape and both focus boundaries; Resume layout. | [home-reverse-boundary-320x568.json](../artifacts/ui-audit-evidence/round8-menus/home-reverse-boundary-320x568.json), [edges8-844x390.json](../artifacts/ui-audit-evidence/round8-menus/edges8-844x390.json) |
| Deck showcase and starters | Assault/Heist, card and crew sheets, five starter filters and keyboard shortcuts; approved phone card grids. | [starter-filters-320x568.json](../artifacts/ui-audit-evidence/round8-menus/starter-filters-320x568.json), [related-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/related-1365x950.json) |
| Workshop | Fold/jump; faction/shared tabs; personal, shared, duplicate and general sheets; Tab/Shift+Tab/Escape; exact library return; blocked reason via keyboard/pointer; Save; direct edit focus; Undo timing and browsing. | [verify-320x568.json](../artifacts/ui-audit-evidence/round8-menus/verify-320x568.json), [followups-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/followups-1365x950.json), [edges8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/edges8-320x568.json) |
| Factions and crew | Four expanded faction rosters, roster inspection/return, Abilities/Stats/About keys and family links. | [all-factions-320x568.json](../artifacts/ui-audit-evidence/round8-menus/all-factions-320x568.json), [rosterreturn-844x390.json](../artifacts/ui-audit-evidence/round8-menus/rosterreturn-844x390.json), [crewaboutcheck-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/crewaboutcheck-1365x950.json) |
| Help and glossary | Four help tabs, keyword focus containment/return, Frozen / nonsensezzzzz / Pulse / cleared searches. | [helptabs-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/helptabs-1365x950.json), [help-keyword-320x568.json](../artifacts/ui-audit-evidence/round8-menus/help-keyword-320x568.json), [search-844x390.json](../artifacts/ui-audit-evidence/round8-menus/search-844x390.json) |
| Puzzles and tutorial | Six puzzle entries, final entry/pause, tutorial pause/return, all ten spotlight steps and Lesson Complete; spotlight bounds. | [puzzle-menu-320x568.json](../artifacts/ui-audit-evidence/round8-menus/puzzle-menu-320x568.json), [tutorial-finish-844x390.json](../artifacts/ui-audit-evidence/round8-menus/tutorial-finish-844x390.json) |
| Custom setup and friend room | Named radio groups/one enabled stop, arrows, pass-and-play/solo, mode, level, first turn, map, deck swap; invalid room code, anonymous lobby, Ready and disabled Start explanation. | [custom-radio8-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/custom-radio8-1365x950.json), [friend-lobby-844x390.json](../artifacts/ui-audit-evidence/round8-menus/friend-lobby-844x390.json), [friend-ready-320x568.json](../artifacts/ui-audit-evidence/round8-menus/friend-ready-320x568.json) |
| Account forms | Sign-in/create labels, empty/short validation, password reveal, disclosure traversal and meaning of linked help. | [account-signin-validation-320x568.json](../artifacts/ui-audit-evidence/round8-menus/account-signin-validation-320x568.json), [account-create-validation-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/account-create-validation-1365x950.json), [edges8-320x568.json](../artifacts/ui-audit-evidence/round8-menus/edges8-320x568.json) |
| Media and execution | Forced colours and reduced motion: workshop, blocked reasons, help, crew and Account. Selection, text, surfaces and focus reviewed in contact sheets and full-size captures. | [forcedaccount-320x568.png](../artifacts/ui-audit-evidence/round8-menus/forcedaccount-320x568.png), [reducedcrew-844x390.png](../artifacts/ui-audit-evidence/round8-menus/reducedcrew-844x390.png) |

## Method, validation and limits

790 measured screenshot states saved. Horizontal document-overflow captures: 0. Sampled unnamed button/textbox/combobox/radiogroup/tablist entries: 0. Spotlight-card bounds outside viewport: 0. Page errors in captures that record errors: 0. 0 logged skipped action steps. Complete coverage and validation details: [evidence-summary.json](../artifacts/ui-audit-evidence/round8-menus/evidence-summary.json).

Node + Playwright only: `NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules`, `chromium.launch({channel:"msedge"})`, new viewport contexts with `serviceWorkers:"block"`. Before first load, an init script sets `relay.settings.v1={"coach":99,"motion":false}`, followed by reload. Default actions 6.5s, accessibility snapshots 6s, navigation/screenshots 10s; every browser script is run through the evidence-local `timeout.cjs 180 node …` process-tree wrapper. Contexts close in `finally`; stalls are skipped and logged. Two oversized initial batches hit the hard timeout; missing cases were resumed in smaller runs. The server was not stopped or restarted.

Runtime entries confirm app.js, spotlight.js and keywords.js; storybook.css is the last external stylesheet. Settings and sampled home animations are recorded in [extras-320x568.json](../artifacts/ui-audit-evidence/round8-menus/extras-320x568.json) and [extras-1365x950.json](../artifacts/ui-audit-evidence/round8-menus/extras-1365x950.json).

- Playwright accessibility snapshots and keyboard actions; no separate screen-reader session.
- Forced colours and reduced motion are emulated.
- No valid account credentials submitted; anonymous friend rooms created for lobby/Ready checks and left, with no invitations.
- Tutorial completion covers spotlight and surrounding UI, not general match mechanics.
- Supplementary hidden-origin probes are explicitly marked fault injection and are not treated as natural UI defects.

No changes to `dist/`, `tests/` or `release/`; no commit or push. Pre-existing `.playwright-cli/` and concurrent match-audit changes were preserved.

**Machine-readable report:** [ui-audit-round8-menus.json](audit-findings/ui-audit-round8-menus.json).
