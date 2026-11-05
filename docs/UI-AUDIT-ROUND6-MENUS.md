# Round 6 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

> Evidence images and raw measurements are local, ignored artifacts under `artifacts/ui-audit-evidence/round6-menus/`.

Reviewed November 4, 2026. Working copy `C:\Users\danie\RELAY-v4-work`, branch `storybook-v4`, commit `871c363`. Latest GitHub `main` was fetched for comparison before report edits: `49446140f4d1909b2cf1aa89b8015cadef135615`. The supplied runtime and existing server at `http://127.0.0.1:4179/` were preserved. Reports only: no application fixes, protected-directory edits, commits or pushes.

**New findings: 0 P1, 3 P2, 1 P3. Requested items: 3 Fixed, 2 Partly, 0 Not fixed.**

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. The approved × close text, four deck-card columns on phones at least 360px, storybook direction and normal tutorial-board size are excluded from defects.

## New findings

### H6-001 · P2 · Editing a library card resets its sheet return target

**Observed-issue. Viewport/state:** All seven requested sizes. Battle > New deck / workshop > Shared cards down-arrow > Overcharge library card > Remove > Add > Escape.

A direct open/close restores the exact library button. After an in-sheet edit redraws the workshop, closing resolves the card definition against deck slots again. Folded views focus the offscreen deck summary; expanded views scroll back to deck slot 10. The invoking library card still exists and is visible before close. Focus stays inside the workshop, but the source and reading position are lost.

**Measurements:**

| Viewport | Return target | Focus y (px) | Exact library origin |
|---|---|---|---|
| 320x568 | `.wb-collapse` | -2107.56 | false |
| 360x640 | `.wb-collapse` | -2091.56 | false |
| 390x844 | `[data-slot="10"]` | 416.03 | false |
| 430x932 | `[data-slot="10"]` | 456.66 | false |
| 768x1024 | `[data-slot="10"]` | 338.7 | false |
| 844x390 | `.wb-collapse` | -803.36 | false |
| 1365x950 | `[data-slot="10"]` | 338.7 | false |

**Suggested change:** Carry the exact origin selector and region through openCardAfter and every Add/Remove redraw. Resolve the library-specific origin first; use the workshop fallback only if that origin is actually unavailable. Keep a fallback focus target visible.

**Evidence:** [edge-cases-320x568.json](../artifacts/ui-audit-evidence/round6-menus/edge-cases-320x568.json), [library-remove-add-return-320x568.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-320x568.json), [library-remove-add-return-320x568.png](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-320x568.png), [library-remove-add-nexttab-320x568.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-nexttab-320x568.json), [library-remove-add-return-390x844.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-390x844.json), [library-remove-add-return-390x844.png](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-390x844.png), [library-remove-add-return-844x390.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-844x390.json), [library-remove-add-return-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-1365x950.json). Source corroboration: `dist/app.js:716-726` (read only).

### H6-003 · P2 · Home navigation drops focus and reverse-Tab reaches behind the menu

**Observed-issue. Viewport/state:** All seven requested sizes. Focus Decks, Factions, Learn or Battle in the home navigation (or the Account profile button) > Enter > wait 120 ms > Shift+Tab.

All 35 transitions leave document.body focused after the redraw. The next Shift+Tab focuses a command card in #app behind the still-open aria-modal home menu. The background app is not inert. Forward Tab instead starts at the sound button, so the selected home destination also loses its keyboard position. This reproduces through keyboard activation without DOM mutation.

**Measurements:**

35/35 keyboard transitions: focus after Enter = `BODY`; after one Shift+Tab = `.command-card` outside the home modal; `#app.inert = false`. Four bottom-navigation destinations plus Account/profile were exercised at each viewport.

**Suggested change:** Restore focus to the newly rendered navigation control or a deliberate destination heading after keyboard activation. Remove the unconditional delayed profile blur for keyboard navigation. Make the background app inert while an out-of-match modal is active, and handle focus outside the modal in its boundary logic.

**Evidence:** [navigation-320x568.json](../artifacts/ui-audit-evidence/round6-menus/navigation-320x568.json), [navigation-backward-decks-320x568.json](../artifacts/ui-audit-evidence/round6-menus/navigation-backward-decks-320x568.json), [navigation-backward-decks-320x568.png](../artifacts/ui-audit-evidence/round6-menus/navigation-backward-decks-320x568.png), [navigation-backward-profile-320x568.json](../artifacts/ui-audit-evidence/round6-menus/navigation-backward-profile-320x568.json), [navigation-844x390.json](../artifacts/ui-audit-evidence/round6-menus/navigation-844x390.json), [navigation-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/navigation-1365x950.json), [navigation-backward-decks-1365x950.png](../artifacts/ui-audit-evidence/round6-menus/navigation-backward-decks-1365x950.png). Source corroboration: `dist/app.js:436,551,812` (read only).

### H6-004 · P2 · Custom Match radio groups lack names and every option is a Tab stop

**Observed-issue. Viewport/state:** All seven requested sizes. Battle > Custom > initial solo setup; inspect group names and keyboard order.

The visible Game mode, Opponent, Bot level, Arena and First turn segments expose five unnamed radiogroups. All 14 radio buttons have tabindex=0, including nine unchecked options. The separately named native selects do not give the radio groups an accessible name. Generic labels such as You / Rival therefore lack programmatic group context, and Tab traverses each option instead of entering each group once.

**Measurements:**

| Viewport | Unnamed groups | Selected radios | Radio Tab stops |
|---|---|---|---|
| 320x568 | 5 | 5 | 14 / 14 |
| 360x640 | 5 | 5 | 14 / 14 |
| 390x844 | 5 | 5 | 14 / 14 |
| 430x932 | 5 | 5 | 14 / 14 |
| 768x1024 | 5 | 5 | 14 / 14 |
| 844x390 | 5 | 5 | 14 / 14 |
| 1365x950 | 5 | 5 | 14 / 14 |

**Suggested change:** Give each segment group an aria-label or aria-labelledby tied to its visible setting label. In syncSeg, update tabindex with aria-checked so only the selected enabled radio is a Tab stop, including after changes and redraws. Preserve the working arrow-key selection behavior.

**Evidence:** [custom-radio-semantics.json](../artifacts/ui-audit-evidence/round6-menus/custom-radio-semantics.json), [custom-320x568.json](../artifacts/ui-audit-evidence/round6-menus/custom-320x568.json), [custom-320x568.png](../artifacts/ui-audit-evidence/round6-menus/custom-320x568.png), [custom-844x390.json](../artifacts/ui-audit-evidence/round6-menus/custom-844x390.json), [custom-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/custom-1365x950.json), [modal-boundaries-320x568.json](../artifacts/ui-audit-evidence/round6-menus/modal-boundaries-320x568.json). Source corroboration: `dist/app.js:620,644` (read only).

### H6-002 · P3 · Following a family link discards the faction roster return position

**Observed-issue. Viewport/state:** All seven requested sizes. Factions > expand Robots > scroll to Architect > About > open the Sentinel family link > Back to factions.

Following the related-unit link replaces the saved home return context while no .home-view exists. Returning to Factions resets its scrollTop to 0 at all seven sizes and focuses the Sentinel tile below the visible roster. Direct roster > unit > Back still preserves scroll correctly. The defect is specific to following a family link before returning.

**Measurements:**

| Viewport | Scroll before → after (px) | Focused Sentinel y (px) |
|---|---|---|
| 320x568 | 1064 → 0 | 1055.03 |
| 360x640 | 1028 → 0 | 1055.03 |
| 390x844 | 897 → 0 | 1026.09 |
| 430x932 | 849 → 0 | 1026.09 |
| 768x1024 | 763 → 0 | 1026.09 |
| 844x390 | 1107 → 0 | 1008.55 |
| 1365x950 | 820 → 0 | 1008.55 |

**Suggested change:** Keep the originating roster return context while navigating between related units. On return, restore the saved list position and a visible appropriate unit; if focusing the newly inspected relative, scroll that tile into view.

**Evidence:** [related-roster-before-320x568.json](../artifacts/ui-audit-evidence/round6-menus/related-roster-before-320x568.json), [related-roster-before-320x568.png](../artifacts/ui-audit-evidence/round6-menus/related-roster-before-320x568.png), [related-roster-return-320x568.json](../artifacts/ui-audit-evidence/round6-menus/related-roster-return-320x568.json), [related-roster-return-320x568.png](../artifacts/ui-audit-evidence/round6-menus/related-roster-return-320x568.png), [related-roster-return-844x390.json](../artifacts/ui-audit-evidence/round6-menus/related-roster-return-844x390.json), [related-roster-return-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/related-roster-return-1365x950.json), [edge-cases-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/edge-cases-1365x950.json). Source corroboration: `dist/app.js:593-594` (read only).

## Requested-fix verification

| ID | Status | Evidence and remaining issue |
|---|---|---|
| H5-001 | Partly | Direct selected-library close restores the exact invoking button and the next Tab stays in the workshop at all seven sizes. Supplementary hiding of that origin (display:none while its sheet is open) also keeps fallback and subsequent Tab inside the workshop at all seven sizes. However, Remove then Add redraws lose the still-visible library origin at all seven sizes (H6-001). [followups-320x568.json](../artifacts/ui-audit-evidence/round6-menus/followups-320x568.json), [followups-360x640.json](../artifacts/ui-audit-evidence/round6-menus/followups-360x640.json), [followups-390x844.json](../artifacts/ui-audit-evidence/round6-menus/followups-390x844.json), [followups-430x932.json](../artifacts/ui-audit-evidence/round6-menus/followups-430x932.json), [followups-768x1024.json](../artifacts/ui-audit-evidence/round6-menus/followups-768x1024.json), [followups-844x390.json](../artifacts/ui-audit-evidence/round6-menus/followups-844x390.json), [followups-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/followups-1365x950.json), [hidden-origin-fallback-320x568.json](../artifacts/ui-audit-evidence/round6-menus/hidden-origin-fallback-320x568.json), [hidden-origin-fallback-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/hidden-origin-fallback-1365x950.json), [library-remove-add-return-320x568.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-320x568.json) |
| H5-002 | Fixed | Personal sheets advance forward from Close through keyword controls at all seven sizes. General sheets traverse all eight keyword controls and wrap in both directions at every size. Longer 29-key sequences for personal, duplicate shared and general sheets at 320/360/844px remain inside. Keyword Enter/Escape leaves the parent sheet open. [personal-check-320x568.json](../artifacts/ui-audit-evidence/round6-menus/personal-check-320x568.json), [personal-check-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/personal-check-1365x950.json), [general-full-cycle-320x568.json](../artifacts/ui-audit-evidence/round6-menus/general-full-cycle-320x568.json), [general-full-cycle-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/general-full-cycle-1365x950.json), [focus-personal-320x568.json](../artifacts/ui-audit-evidence/round6-menus/focus-personal-320x568.json), [focus-general-844x390.json](../artifacts/ui-audit-evidence/round6-menus/focus-general-844x390.json), [sheet-keyword-escape-320x568.json](../artifacts/ui-audit-evidence/round6-menus/sheet-keyword-escape-320x568.json) |
| H5-003 | Fixed | At every viewport, ArrowRight moves Abilities to Stats once; Home selects/focuses Abilities; End selects/focuses About; ArrowLeft returns to Stats once. Focus and selection stay synchronized and exactly one tab has tabindex=0. [crew-shortcuts-320x568.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-320x568.json), [crew-shortcuts-360x640.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-360x640.json), [crew-shortcuts-390x844.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-390x844.json), [crew-shortcuts-430x932.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-430x932.json), [crew-shortcuts-768x1024.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-768x1024.json), [crew-shortcuts-844x390.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-844x390.json), [crew-shortcuts-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-1365x950.json) |
| H5-004 | Fixed | At all seven sizes the two-copy explanation occupies its own full-width line below the actions. At 320px it is 260px wide and 15.59px high (one 15.6px line), versus 37.34px wide/eight lines in round 5. Action flex-wrap is wrap; widths are 260/300/330/370/482/482/482px in viewport order. [limit-layout-320x568.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-320x568.json), [limit-layout-320x568.png](../artifacts/ui-audit-evidence/round6-menus/limit-layout-320x568.png), [limit-layout-360x640.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-360x640.json), [limit-layout-390x844.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-390x844.json), [limit-layout-430x932.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-430x932.json), [limit-layout-768x1024.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-768x1024.json), [limit-layout-844x390.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-844x390.json), [limit-layout-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/limit-layout-1365x950.json) |
| H3-001 | Partly | The tested nested workshop sheets keep Tab within the active sheet; editor regions and #app are inert while the sheet is open; keyword Escape preserves the sheet; closing it preserves the workshop. Exact unedited personal, shared, duplicate-slot and general return works. The remaining in-sheet-edit origin loss is H6-001, also keeping H5-001 Partly. The broader home-navigation leak H6-003 is reported separately. [focus-return-320x568.json](../artifacts/ui-audit-evidence/round6-menus/focus-return-320x568.json), [focus-return-360x640.json](../artifacts/ui-audit-evidence/round6-menus/focus-return-360x640.json), [focus-return-844x390.json](../artifacts/ui-audit-evidence/round6-menus/focus-return-844x390.json), [duplicatefocus-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/duplicatefocus-1365x950.json), [sheet-keyword-escape-844x390.json](../artifacts/ui-audit-evidence/round6-menus/sheet-keyword-escape-844x390.json), [library-remove-add-return-320x568.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-320x568.json), [library-remove-add-return-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-1365x950.json) |

## Fresh-pass coverage

| Area | Checked | Evidence |
|---|---|---|
| Home, difficulty and Resume | Battle, Decks, Factions, Learn and Account/profile at all seven sizes; objective keys, difficulty selection/Escape, Resume layout. Keyboard home activation/reverse-Tab is H6-003. | [homekeys-320x568.json](../artifacts/ui-audit-evidence/round6-menus/homekeys-320x568.json), [difficultykeys-844x390.json](../artifacts/ui-audit-evidence/round6-menus/difficultykeys-844x390.json), [resumehome-320x568.json](../artifacts/ui-audit-evidence/round6-menus/resumehome-320x568.json), [navigation-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/navigation-1365x950.json) |
| Deck showcase and starters | Assault/Heist switching; card and crew sheets; all five faction filters, counts 16/6/4/4/2; filter arrows/Home/End; approved four columns on phones >=360px retained. | [starter-filters-320x568.json](../artifacts/ui-audit-evidence/round6-menus/starter-filters-320x568.json), [starter-filters-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/starter-filters-1365x950.json), [related-390x844.json](../artifacts/ui-audit-evidence/round6-menus/related-390x844.json), [decks-360x640.json](../artifacts/ui-audit-evidence/round6-menus/decks-360x640.json) |
| Workshop | Fold/jump; named faction/shared tablists; arrows/Home/End; remove/Undo 11->10->11 shared slots; disabled Add/full-deck reasons; local deck save; personal/shared/general sheets; direct and edited return paths. | [verify-320x568.json](../artifacts/ui-audit-evidence/round6-menus/verify-320x568.json), [removeundo-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/removeundo-1365x950.json), [forcedblocked-320x568.json](../artifacts/ui-audit-evidence/round6-menus/forcedblocked-320x568.json), [saveddeck-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/saveddeck-1365x950.json), [library-remove-add-return-844x390.json](../artifacts/ui-audit-evidence/round6-menus/library-remove-add-return-844x390.json) |
| Factions and crew | Expanded rosters, direct last-Frost-unit return preserving scroll at every size, Abilities/Stats/About, family links. The family-link return failure is H6-002. | [rosterreturn-320x568.json](../artifacts/ui-audit-evidence/round6-menus/rosterreturn-320x568.json), [rosterreturn-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/rosterreturn-1365x950.json), [crew-shortcuts-844x390.json](../artifacts/ui-audit-evidence/round6-menus/crew-shortcuts-844x390.json), [related-roster-return-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/related-roster-return-1365x950.json) |
| Help and glossary | All four help tabs; keyword Enter/Tab/Escape and return; Frozen, nonsensezzzzz, Pulse and cleared searches at every size. Bounded keyboard traversal also sampled long keyword lists. | [helptabs-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/helptabs-1365x950.json), [keywordkeys-320x568.json](../artifacts/ui-audit-evidence/round6-menus/keywordkeys-320x568.json), [search-844x390.json](../artifacts/ui-audit-evidence/round6-menus/search-844x390.json), [modal-boundaries-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/modal-boundaries-1365x950.json) |
| Puzzles and guided tutorial | All six entries listed, last puzzle entered and pause menu reached at every size. Tutorial pause/return and all ten steps reach Lesson Complete at every size. Spotlight card/controls measured inside viewport; approved board size retained. | [puzzle-menu-320x568.json](../artifacts/ui-audit-evidence/round6-menus/puzzle-menu-320x568.json), [tutorial-pause-844x390.json](../artifacts/ui-audit-evidence/round6-menus/tutorial-pause-844x390.json), [tutorial-finish-320x568.json](../artifacts/ui-audit-evidence/round6-menus/tutorial-finish-320x568.json), [tutorial-finish-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/tutorial-finish-1365x950.json) |
| Custom setup and friend room | Solo/pass-and-play, bot level, first turn, deck swap; invalid room-code feedback; anonymous room creation, disabled Start explanation, Ready and Back at every size. No invitations sent. Custom radio semantics are H6-004. | [custom-controls-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/custom-controls-1365x950.json), [friend-invalid-768x1024.json](../artifacts/ui-audit-evidence/round6-menus/friend-invalid-768x1024.json), [friend-ready-320x568.json](../artifacts/ui-audit-evidence/round6-menus/friend-ready-320x568.json), [revisit-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/revisit-1365x950.json), [custom-radio-semantics.json](../artifacts/ui-audit-evidence/round6-menus/custom-radio-semantics.json) |
| Account forms | Named fields; empty-submit focus/aria-invalid; invalid short username/password; password reveal; forgot-password guidance; create-account disclosures at every size. No valid credentials submitted or account created. | [account-validation-320x568.json](../artifacts/ui-audit-evidence/round6-menus/account-validation-320x568.json), [account-signup-844x390.json](../artifacts/ui-audit-evidence/round6-menus/account-signup-844x390.json), [account-short-validation-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/account-short-validation-1365x950.json), [account-password-short-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/account-password-short-1365x950.json), [account-extra-320x568.json](../artifacts/ui-audit-evidence/round6-menus/account-extra-320x568.json) |
| Media modes and visual execution | Forced colours and reduced motion: workshop, blocked reason, help, crew and Account at every size (70 captures). Active controls/outlines, Canvas surfaces and readable text visually inspected; runtime styles/scripts and motion settings recorded. | [contact-home.png](../artifacts/ui-audit-evidence/round6-menus/contact-home.png), [contact-library.png](../artifacts/ui-audit-evidence/round6-menus/contact-library.png), [contact-learn.png](../artifacts/ui-audit-evidence/round6-menus/contact-learn.png), [contact-workshop.png](../artifacts/ui-audit-evidence/round6-menus/contact-workshop.png), [contact-media.png](../artifacts/ui-audit-evidence/round6-menus/contact-media.png), [contact-reduced.png](../artifacts/ui-audit-evidence/round6-menus/contact-reduced.png), [runtime-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/runtime-1365x950.json), [runtime-resources-1365x950.json](../artifacts/ui-audit-evidence/round6-menus/runtime-resources-1365x950.json) |

## Execution and limits

133 normal matrix captures and 70 media captures are present, with 643 total measured state captures. Normal matrix page errors: 0. Horizontal document overflow in measured captures: 0. No additional unnamed button, textbox, combobox or tablist was found in the sampled trees; the five unnamed Custom Match radiogroups are H6-004. This is browser accessibility-tree evidence, not a separate screen-reader audit.

Each viewport/run used a new Edge context with service workers blocked. An init script set `relay.settings.v1={"coach":99,"motion":false}` before first load, followed by reload. Browser children ran through the evidence-local `timeout.cjs 180 node ...` hard process-tree wrapper; action timeouts were 6.5 seconds and navigation/screenshots 10 seconds. Contexts close in finally blocks, and failed steps are saved as SKIP. No server was stopped or restarted. All scripts, screenshots and raw JSON are in the round-6 evidence directory.

The hidden-origin fallback probe deliberately hides the library origin with `display:none`; it is supplementary verification, not a finding. All four findings reproduce with UI input alone. Two early navigation probes used a nonexistent Account-tab selector; corrected profile-button activation and reverse-Tab ran at every size. The initial Frost family-link probe had no links, so the final reproducible case uses Robots > Architect > Sentinel at every size. Four late desktop flow steps hit `net::ERR_NETWORK_IO_SUSPENDED`; the first attempt was retained in `flows-first-attempt-1365x950.json`, and all desktop flow steps passed when rerun in a new browser/context. No remaining flow is blocked by these harness corrections. Long glossary traversal was bounded at 140 forward Tabs per viewport; individual keyword entry, trapping and Escape were tested separately.

Account forms were checked without submitting valid credentials. Anonymous friend rooms were created for lobby UI checks, then left; no invitations were sent. Tutorial completion is UI/spotlight coverage, not a general match-mechanics audit. Reduced motion and forced colours were emulated. Protected runtime directories and unrelated local files remain untouched.

Evidence validation: [evidence-validation.json](../artifacts/ui-audit-evidence/round6-menus/evidence-validation.json). Machine-readable report: [ui-audit-round6-menus.json](audit-findings/ui-audit-round6-menus.json).
