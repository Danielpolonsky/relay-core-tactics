# Round 7 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Scripts, screenshots and raw JSON are local ignored evidence under artifacts/ui-audit-evidence/round7-menus/.

Reviewed November 4, 2026 against commit **4836515**, branch **storybook-v4**, working copy C:\Users\danie\RELAY-v4-work. Latest GitHub main was fetched before report edits: 49446140f4d1909b2cf1aa89b8015cadef135615. The supplied runtime and existing server at http://127.0.0.1:4179/ were preserved. No application fixes, protected-directory edits, commits or pushes.

**New findings: 0 P1, 3 P2, 2 P3. Requested verification: 6 Fixed, 0 Partly, 0 Not fixed.**

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. The approved × character, four deck-card columns on phones ≥360px, storybook art direction and normal tutorial-board size are excluded from defects. All five findings are observed issues.

## New findings

### H7-001 · P2 · Redraw controls discard keyboard position

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Battle/Decks mode, starter faction, Account mode or sound control > Enter; workshop fold or library Remove > Enter.

Home redraws leave BODY focused and the next Tab restarts at Account. Workshop fold and direct library removal instead focus Back, then Deck name. The activating control still has a replacement. Selecting a difficulty also returns with BODY focused.

**Measurements:** 35/35 home-control samples end on BODY; 14/14 workshop samples end on Back. Next Tab focuses Account or Deck name respectively. Enter on currently selected, sequentially reachable mode/filter radios also resets focus at every size. Difficulty selection returns to BODY in 7/7 cases. The 320px library Remove sample keeps scrollTop 2241 but moves focus to the header.

**Suggested change:** Carry the activating control through each redraw and focus its replacement. Return from difficulty selection to the difficulty control. Preserve collection scroll.

**Evidence:** [probes-320x568.json](../artifacts/ui-audit-evidence/round7-menus/probes-320x568.json), [probes-844x390.json](../artifacts/ui-audit-evidence/round7-menus/probes-844x390.json), [probes-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/probes-1365x950.json), [radio-enter-320x568.json](../artifacts/ui-audit-evidence/round7-menus/radio-enter-320x568.json), [radio-enter-844x390.json](../artifacts/ui-audit-evidence/round7-menus/radio-enter-844x390.json), [radio-enter-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/radio-enter-1365x950.json), [difficulty-return-320x568.json](../artifacts/ui-audit-evidence/round7-menus/difficulty-return-320x568.json), [difficulty-return-844x390.json](../artifacts/ui-audit-evidence/round7-menus/difficulty-return-844x390.json), [difficulty-return-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/difficulty-return-1365x950.json), [redraw-starter-filter-320x568.png](../artifacts/ui-audit-evidence/round7-menus/redraw-starter-filter-320x568.png), [redraw-fold-844x390.png](../artifacts/ui-audit-evidence/round7-menus/redraw-fold-844x390.png), [redraw-library-minus-1365x950.png](../artifacts/ui-audit-evidence/round7-menus/redraw-library-minus-1365x950.png). Full seven-size measurements are in the JSON report.

**Read-only source corroboration:** dist/app.js:552, dist/app.js:560, dist/app.js:564, dist/app.js:566, dist/app.js:600, dist/app.js:710, dist/app.js:712.

### H7-002 · P2 · Workshop Undo is skipped by the modal Tab loop

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Workshop > Shared cards > remove Overcharge with Enter > Shift+Tab from Back > Tab.

Undo is visible outside the modal root. Shift+Tab from Back wraps to the last library Add; Tab wraps straight back to Back. Undo is excluded from both directions and expires after six seconds.

**Measurements:** Undo is visible in 7/7 cases and inside the modal in 0/7. It receives focus in 0/42 boundary-key observations. The wrap is last library Add ↔ Back. Undo timeout: 6000ms (read-only source). Pointer Undo separately restores the removed slot.

**Suggested change:** Place the recovery action inside the active dialog and its keyboard boundary. Keep Undo available long enough to reach and use, including while focused.

**Evidence:** [undo-keyboard-320x568.json](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-320x568.json), [undo-keyboard-844x390.json](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-844x390.json), [undo-keyboard-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-1365x950.json), [undo-keyboard-320x568.png](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-320x568.png), [undo-keyboard-844x390.png](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-844x390.png), [undo-keyboard-1365x950.png](../artifacts/ui-audit-evidence/round7-menus/undo-keyboard-1365x950.png). Full seven-size measurements are in the JSON report.

**Read-only source corroboration:** dist/app.js:545, dist/app.js:813.

### H7-004 · P2 · Sign-in forward Tab skips submit after the password disclosure

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Account > Sign in > Password > Tab to Show > Tab to Forgot your password? > Tab.

The next Tab focuses the Account profile chip. The same reset occurs with the disclosure expanded. Repeated forward traversal loops through the form prefix without reaching the Sign in submit button. The focus list omits native summary elements.

**Measurements:** All seven sizes produce Password → Show → SUMMARY → Account/profile → sound → help → selected Sign in radio → Username → Password. Expanded disclosure: next focus is Account/profile in 7/7 cases. The submit control is absent from this forward cycle.

**Suggested change:** Include native disclosure controls in the dialog focus model. Let interior controls follow browser sequential order; wrap at the actual boundary.

**Evidence:** [account-summary-tab-320x568.json](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-320x568.json), [account-summary-tab-844x390.json](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-844x390.json), [account-summary-tab-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-1365x950.json), [account-summary-tab-320x568.png](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-320x568.png), [account-summary-tab-844x390.png](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-844x390.png), [account-summary-tab-1365x950.png](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-1365x950.png). Full seven-size measurements are in the JSON report.

**Read-only source corroboration:** dist/app.js:813.

### H7-003 · P3 · Workshop crew Details return loses collection position and focus

**Observed-issue. Viewport/state:** 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Workshop > scroll to Architect > Details > Back to deck (keyboard activation).

Returning rebuilds the workshop at scrollTop 0 and focuses Back instead of the invoking Architect Details button.

**Measurements:**

| Viewport | Workshop scroll before → after (px) | Return focus |
|---|---:|---|
| 320x568 | 2011 → 0 | Back |
| 360x640 | 1951 → 0 | Back |
| 390x844 | 2258 → 0 | Back |
| 430x932 | 2229 → 0 | Back |
| 768x1024 | 685 → 0 | Back |
| 844x390 | 778 → 0 | Back |
| 1365x950 | 731 → 0 | Back |

**Suggested change:** Retain the workshop scroll and invoking Details selector while inspecting crew. Restore them on Back to deck and Close, with a visible fallback if the crew list changes.

**Evidence:** [crew-peek-return-320x568.json](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-320x568.json), [crew-peek-return-844x390.json](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-844x390.json), [crew-peek-return-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-1365x950.json), [crew-peek-return-320x568.png](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-320x568.png), [crew-peek-return-844x390.png](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-844x390.png), [crew-peek-return-1365x950.png](../artifacts/ui-audit-evidence/round7-menus/crew-peek-return-1365x950.png). Full seven-size measurements are in the JSON report.

**Read-only source corroboration:** dist/app.js:707.

### H7-005 · P3 · The 320px home navigation clips the Learn focus outline

**Observed-issue. Viewport/state:** 320x568. Any home tab, including Account > keyboard focus Learn in the bottom navigation.

The Learn button extends beyond the right edge and its focus outline is visibly cut off. Document scrollWidth stays 320px because the excess is clipped.

**Measurements:** Learn x=256px, width=76px, right=332px in a 320px viewport: 12px outside. Its focused 3px outline with 2px offset reaches approximately x337px. Four 76px icons, three 6px gaps and 20px horizontal padding require 342px. The other requested widths keep Learn inside the viewport.

**Suggested change:** Allow the four navigation cells and icons to shrink at the narrowest supported width, retaining room for the focus outline.

**Evidence:** [home-320x568.json](../artifacts/ui-audit-evidence/round7-menus/home-320x568.json), [home-reverse-boundary-320x568.json](../artifacts/ui-audit-evidence/round7-menus/home-reverse-boundary-320x568.json), [home-reverse-boundary-320x568.png](../artifacts/ui-audit-evidence/round7-menus/home-reverse-boundary-320x568.png), [learn-nav-focus-320x568.json](../artifacts/ui-audit-evidence/round7-menus/learn-nav-focus-320x568.json), [learn-nav-focus-320x568.png](../artifacts/ui-audit-evidence/round7-menus/learn-nav-focus-320x568.png). Full seven-size measurements are in the JSON report.

**Read-only source corroboration:** dist/storybook.css:113, dist/storybook.css:118.

## Requested-fix verification

| ID | Status | Runtime evidence |
|---|---|---|
| H6-001 | **Fixed** | Remove then Add redraws return to the exact Overcharge library button at every size; the next Tab stays in the workshop. [edge-cases-320x568.json](../artifacts/ui-audit-evidence/round7-menus/edge-cases-320x568.json), [edge-cases-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/edge-cases-1365x950.json) |
| H6-002 | **Fixed** | Architect > About > Sentinel family link > Back preserves the roster scroll and focuses the visible originating Architect tile at every size. [related-roster-return-320x568.json](../artifacts/ui-audit-evidence/round7-menus/related-roster-return-320x568.json), [related-roster-return-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/related-roster-return-1365x950.json) |
| H6-003 | **Fixed** | All 35 keyboard tab/profile activations focus the chosen replacement; all 35 reverse-Tab checks remain inside the home dialog. [home-reverse-boundary-320x568.json](../artifacts/ui-audit-evidence/round7-menus/home-reverse-boundary-320x568.json), [home-reverse-boundary-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/home-reverse-boundary-1365x950.json) |
| H6-004 | **Fixed** | All five Custom Match groups have names and one enabled radio Tab stop each: 5 rather than 14. Disabled bot difficulty has no enabled stop in pass-and-play. Changes retain the pattern; repeated objective arrows focus the newly selected radio. [custom-radio-verified-320x568.json](../artifacts/ui-audit-evidence/round7-menus/custom-radio-verified-320x568.json), [custom-radio-verified-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/custom-radio-verified-1365x950.json), [custom-arrow-repeat-320x568.json](../artifacts/ui-audit-evidence/round7-menus/custom-arrow-repeat-320x568.json), [custom-arrow-repeat-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/custom-arrow-repeat-1365x950.json) |
| H5-001 | **Fixed** | Selected-library direct close, Remove-only close and Remove/Add close restore the exact library origin at every size; subsequent Tab stays inside the workshop. [extras-320x568.json](../artifacts/ui-audit-evidence/round7-menus/extras-320x568.json), [extras-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/extras-1365x950.json), [edge-cases-320x568.json](../artifacts/ui-audit-evidence/round7-menus/edge-cases-320x568.json), [edge-cases-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/edge-cases-1365x950.json) |
| H3-001 | **Fixed** | Actual personal, shared, duplicate-slot and general sheets contain Tab/Shift+Tab, preserve the workshop on Escape and return to their origins. Covered app/editor regions are inert while the sheet is active. Keyword Escape dismisses only keyword help. [verify-320x568.json](../artifacts/ui-audit-evidence/round7-menus/verify-320x568.json), [verify-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/verify-1365x950.json), [followups-320x568.json](../artifacts/ui-audit-evidence/round7-menus/followups-320x568.json), [followups-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/followups-1365x950.json) |

| Viewport | Edited library exact | Family scroll before → after | Home focus / reverse checks | Named groups / enabled Tab stops |
|---|---|---:|---|---|
| 320x568 | Yes | 1064 → 1064 | 5/5; 5/5 contained | 5 / 5 |
| 360x640 | Yes | 1028 → 1028 | 5/5; 5/5 contained | 5 / 5 |
| 390x844 | Yes | 897 → 897 | 5/5; 5/5 contained | 5 / 5 |
| 430x932 | Yes | 849 → 849 | 5/5; 5/5 contained | 5 / 5 |
| 768x1024 | Yes | 763 → 763 | 5/5; 5/5 contained | 5 / 5 |
| 844x390 | Yes | 1107 → 1107 | 5/5; 5/5 contained | 5 / 5 |
| 1365x950 | Yes | 820 → 820 | 5/5; 5/5 contained | 5 / 5 |

The new redraw, Undo and disclosure findings have separate triggers from the six requested failures.

## Fresh-pass coverage

| Area | Checked | Evidence |
|---|---|---|
| Home and difficulty | All four tabs and profile; objective keys, selected-radio Enter, forward/reverse focus, difficulty choice/Escape and Resume at every size. | [homekeys-320x568.json](../artifacts/ui-audit-evidence/round7-menus/homekeys-320x568.json), [home-reverse-boundary-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/home-reverse-boundary-1365x950.json), [difficulty-return-844x390.json](../artifacts/ui-audit-evidence/round7-menus/difficulty-return-844x390.json) |
| Decks and starters | Assault/Heist, card/crew detail, five filters (16/6/4/4/2 decks), arrows/Home/End and approved phone grid. | [starter-filters-320x568.json](../artifacts/ui-audit-evidence/round7-menus/starter-filters-320x568.json), [starter-filters-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/starter-filters-1365x950.json), [related-390x844.json](../artifacts/ui-audit-evidence/round7-menus/related-390x844.json) |
| Workshop | Fold/jump; faction/shared tabs and keyboard; personal/shared/duplicate/general sheets; direct/edited return; blocked Add by keyboard/pointer; removal and pointer Undo (11 → 10 → 11 shared slots); local save; Details return; keyboard Undo. | [verify-320x568.json](../artifacts/ui-audit-evidence/round7-menus/verify-320x568.json), [followups-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/followups-1365x950.json), [removeundo-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/removeundo-1365x950.json), [blocked-add-keyboard-844x390.json](../artifacts/ui-audit-evidence/round7-menus/blocked-add-keyboard-844x390.json), [saveddeck-390x844.json](../artifacts/ui-audit-evidence/round7-menus/saveddeck-390x844.json) |
| Factions and crew | All four rosters expanded, direct Frost return, Architect→Sentinel family return, Abilities/Stats/About keys and reading layout. | [all-factions-320x568.json](../artifacts/ui-audit-evidence/round7-menus/all-factions-320x568.json), [rosterreturn-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/rosterreturn-1365x950.json), [related-roster-return-844x390.json](../artifacts/ui-audit-evidence/round7-menus/related-roster-return-844x390.json), [crewstats-844x390.json](../artifacts/ui-audit-evidence/round7-menus/crewstats-844x390.json) |
| Help and glossary | Four help tabs; keyword Enter, trapping, Escape and exact return; Frozen, nonsensezzzzz, Pulse and cleared searches at every size. | [helptabs-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/helptabs-1365x950.json), [help-keyword-320x568.json](../artifacts/ui-audit-evidence/round7-menus/help-keyword-320x568.json), [search-844x390.json](../artifacts/ui-audit-evidence/round7-menus/search-844x390.json) |
| Puzzles and tutorial | Six puzzle entries; final entry/pause; tutorial keyboard pause/return, all ten spotlight steps and Lesson Complete at every size. Spotlight bounds captured; approved board retained. | [puzzle-menu-320x568.json](../artifacts/ui-audit-evidence/round7-menus/puzzle-menu-320x568.json), [tutorial-pause-844x390.json](../artifacts/ui-audit-evidence/round7-menus/tutorial-pause-844x390.json), [tutorial-finish-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/tutorial-finish-1365x950.json) |
| Custom and friend room | Solo/pass-and-play, game mode, bot level, arena/first-turn arrows, named one-stop groups, deck swap; invalid code, anonymous lobby, disabled Start explanation, Ready and Back at every size. | [custom-radio-verified-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/custom-radio-verified-1365x950.json), [custom-arrow-repeat-320x568.json](../artifacts/ui-audit-evidence/round7-menus/custom-arrow-repeat-320x568.json), [friend-lobby-844x390.json](../artifacts/ui-audit-evidence/round7-menus/friend-lobby-844x390.json), [friend-ready-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/friend-ready-1365x950.json) |
| Account | Sign-in/create forms, labels, empty username/short-password validation, reveal, forgot-password guidance and forward keyboard order at every size. | [account-signin-validation-320x568.json](../artifacts/ui-audit-evidence/round7-menus/account-signin-validation-320x568.json), [account-create-validation-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/account-create-validation-1365x950.json), [account-summary-tab-844x390.json](../artifacts/ui-audit-evidence/round7-menus/account-summary-tab-844x390.json) |
| Media and visual execution | Forced colours/reduced motion: workshop, blocked reason, help, crew and Account at every size (70 captures). Opaque surfaces, selection/focus and text reviewed. Normal and finding contact sheets reviewed. | [contact-home.png](../artifacts/ui-audit-evidence/round7-menus/contact-home.png), [contact-library.png](../artifacts/ui-audit-evidence/round7-menus/contact-library.png), [contact-learn.png](../artifacts/ui-audit-evidence/round7-menus/contact-learn.png), [contact-workshop.png](../artifacts/ui-audit-evidence/round7-menus/contact-workshop.png), [contact-media.png](../artifacts/ui-audit-evidence/round7-menus/contact-media.png), [contact-reduced.png](../artifacts/ui-audit-evidence/round7-menus/contact-reduced.png), [contact-newfindings.png](../artifacts/ui-audit-evidence/round7-menus/contact-newfindings.png) |

## Method, validation and limits

133/133 normal matrix captures, 70/70 media captures, 770 measured state captures. Page errors: 0. Horizontal document-overflow captures: 0. The sampled accessibility-tree scan found no unnamed button, textbox, combobox, radiogroup or tablist. That scan does not detect H7-005; element bounds and the focus screenshot do.

Node + Playwright evidence uses NODE_PATH=C:/Users/danie/RELAY-v4-work/versions/RELAY-storybook-v4/node_modules and chromium.launch({channel:"msedge"}). Each viewport/run has a new context with serviceWorkers:"block". An init script sets relay.settings.v1={"coach":99,"motion":false} before first load, followed by reload. Actions: 6.5s; accessibility snapshots: 6s; navigation/screenshots: 10s. Browser runs use the evidence-local timeout.cjs 180 node hard process-tree wrapper. Steps skip-and-log stalls; contexts close in finally blocks. The existing server was neither stopped nor restarted.

Runtime resource entries confirm app.js, spotlight.js and keywords.js. storybook.css is the last external stylesheet. Motion false produces no live animations in sampled home runtime. [extras-320x568.json](../artifacts/ui-audit-evidence/round7-menus/extras-320x568.json), [extras-1365x950.json](../artifacts/ui-audit-evidence/round7-menus/extras-1365x950.json).

No action step remains skipped. Expected captures and report evidence paths were checked. Legacy verify.cjs labels its first shared-slot case “personal”; actual personal coverage explicitly uses .wb-slot.personal in followups.cjs. The report distinguishes these cases.

- Accessibility snapshots and keyboard automation; no separate screen-reader session.
- Reduced motion and forced colours were emulated.
- No valid account credentials were submitted. Anonymous friend rooms were created for lobby/Ready checks and left; no invitations sent.
- Tutorial completion covers spotlight/menu UI, not general match mechanics.
- Supplementary display:none origin fault injection remains contained in the workshop; its fallback summary can be offscreen. Normal user flows return to the exact visible origin.
- An initial 100ms objective-arrow sample at 320px captured Back during redraw. Four repeated 180ms samples per viewport preserved selected-radio focus; no separate defect is assigned.

No changes were made to dist/, tests/ or release/. No commit or push was made. The pre-existing untracked .playwright-cli/ directory was preserved. Concurrent round-7 match reports appeared during this audit and were left untouched.

**Evidence index:** [evidence-summary.json](../artifacts/ui-audit-evidence/round7-menus/evidence-summary.json). **Machine-readable report:** [ui-audit-round7-menus.json](audit-findings/ui-audit-round7-menus.json).
