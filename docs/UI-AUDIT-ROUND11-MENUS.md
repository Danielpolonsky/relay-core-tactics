# Round 11 menu UI audit

> Evidence links point to screenshots kept outside git in `artifacts/ui-audit-evidence/` on the audit machine.

**Complete: 0 P1, 6 P2, 0 P3 new findings. Requested verification: 4 Fixed, 0 Partly, 0 Not fixed.**

Reviewed November 5, 2026 against `storybook-v4 / e4d41ff`. Latest GitHub `main` fetched and compared before report editing: `49446140f4d1909b2cf1aa89b8015cadef135615`. The four runtime resources served by the existing server match the working copy and committed runtime; `storybook.css` is last. The server was preserved. No application fixes, `dist/`, `tests/` or `release/` edits, commits or pushes. Concurrent match-audit files and pre-existing `.playwright-cli/` were preserved.

All seven viewports: 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950. Owner decisions are excluded: the × close character, four showcase columns on phones ≥360px, the approved art direction, and normal tutorial-board size.

Evidence is local ignored output under `artifacts/ui-audit-evidence/round11-menus/`. Existing in-progress round-11 captures and checkpoints were inspected, then supplemented with fresh Edge reproductions across all seven sizes.

## New findings

### H11-001 | P2 | Workshop Details labels fall below AA text contrast

**Observed-issue. Viewport/state:** Home > Build a deck > crew library > Details; reproduced at 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950.

Enabled crew Details buttons use teal text on a pale green surface at 3.79:1. These are normal-size labels, so the large-text 3:1 threshold does not apply.

**Measurements:**

Enabled `Details` text: rgb(38,126,125) on rgb(216,232,222), **3.79:1**. Font 12px, weight 700, no text shadow. Required normal-text ratio: 4.5:1. Reproduced at 7/7 sizes.

**Suggested change:** Darken the .wb-info label foreground, or change its surface, until normal-size text reaches at least 4.5:1. Retain the visible Details action and its accessible name.

**Evidence:** [fresh11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-320x568.json), [workshop-details-contrast-320x568.json](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-320x568.json), [workshop-details-contrast-320x568.png](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-320x568.png), [fresh11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-844x390.json), [workshop-details-contrast-844x390.json](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-844x390.json), [workshop-details-contrast-844x390.png](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-844x390.png), [fresh11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-1365x950.json), [workshop-details-contrast-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-1365x950.json), [workshop-details-contrast-1365x950.png](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-1365x950.png). Fresh reproduction: [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json). JSON report indexes all seven sizes.

### H11-002 | P2 | Form placeholder guidance falls below AA text contrast

**Observed-issue. Viewport/state:** Account > Sign in / Create account; friend-room entry; Learn > glossary; reproduced at 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950.

Account placeholder instructions use muted teal at 3.49:1. Friend-name, room-code and glossary placeholders use default grey at 4.43:1. All are 15px bold text, below the large-text cutoff. Field labels remain readable; the issue concerns the guidance inside empty fields.

**Measurements:**

Account placeholder text: rgb(111,140,136) on rgb(255,250,240), **3.49:1**; examples: "Letters, numbers, - or _", "What rivals see", "At least 8 characters". Friend-name, room-code and glossary placeholders: rgb(117,117,117) on the same cream surface, **4.43:1**. Opacity 1; 15px, weight 700; required ratio 4.5:1. Reproduced at 7/7 sizes.

**Suggested change:** Set an explicit darker ::placeholder foreground with opacity:1 on these cream inputs and verify at least 4.5:1, including account, friend-room and glossary states.

**Evidence:** [fresh11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-320x568.json), [account-placeholders-320x568.png](../artifacts/ui-audit-evidence/round11-menus/account-placeholders-320x568.png), [friend-placeholders-320x568.png](../artifacts/ui-audit-evidence/round11-menus/friend-placeholders-320x568.png), [glossary-placeholder-320x568.png](../artifacts/ui-audit-evidence/round11-menus/glossary-placeholder-320x568.png), [fresh11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-844x390.json), [account-placeholders-844x390.png](../artifacts/ui-audit-evidence/round11-menus/account-placeholders-844x390.png), [friend-placeholders-844x390.png](../artifacts/ui-audit-evidence/round11-menus/friend-placeholders-844x390.png), [glossary-placeholder-844x390.png](../artifacts/ui-audit-evidence/round11-menus/glossary-placeholder-844x390.png), [fresh11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-1365x950.json), [account-placeholders-1365x950.png](../artifacts/ui-audit-evidence/round11-menus/account-placeholders-1365x950.png). Fresh reproduction: [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json). JSON report indexes all seven sizes.

### H11-003 | P2 | Action accessible names omit their visible labels

**Observed-issue. Viewport/state:** Home action tiles; Help > Reset tips; Workshop > crew Details; reproduced at 320x568, 360x640, 390x844, 430x932, 768x1024, 844x390, 1365x950.

The aria-label replaces visible action wording with different wording. Examples include Details, Tutorial, New deck and Reset tips. Their accessible names omit those visible labels, which can prevent voice-control commands based on the text shown on screen from matching the intended action. ARIA snapshots and DOM attributes confirm the name differences; a voice-control application was not run.

**Measurements:**

| Visible label | Accessible name |
|---|---|
| Details | Patch: abilities and spells |
| Tutorial | Learn to play: guided first match |
| New deck | Build a deck |
| Reset tips | Show beginner tips again |

Each example omits its visible label from the name, at 7/7 sizes (WCAG 2.5.3, Label in Name).

**Suggested change:** Include each visible action label in its accessible name, for example Details for Patch: abilities and spells, Tutorial: guided first match, New deck: build a deck, and Reset tips: show beginner tips again.

**Evidence:** [semantics11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-320x568.json), [home-action-names-320x568.png](../artifacts/ui-audit-evidence/round11-menus/home-action-names-320x568.png), [help-selection-basics-320x568.json](../artifacts/ui-audit-evidence/round11-menus/help-selection-basics-320x568.json), [workshop-details-contrast-320x568.json](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-320x568.json), [semantics11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-844x390.json), [home-action-names-844x390.png](../artifacts/ui-audit-evidence/round11-menus/home-action-names-844x390.png), [help-selection-basics-844x390.json](../artifacts/ui-audit-evidence/round11-menus/help-selection-basics-844x390.json), [workshop-details-contrast-844x390.json](../artifacts/ui-audit-evidence/round11-menus/workshop-details-contrast-844x390.json), [semantics11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-1365x950.json), [home-action-names-1365x950.png](../artifacts/ui-audit-evidence/round11-menus/home-action-names-1365x950.png). Fresh reproduction: [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json). JSON report indexes all seven sizes.

### H11-004 | P2 | Help section selection is exposed only through styling

**Observed-issue. Viewport/state:** Learn > How to play > Basics, Board, Factions and Keywords; reproduced at all seven requested viewports.

The four Help section controls visually highlight the current section, but remain plain buttons without any programmatic current, selected or pressed state. In particular, both Basics and Board keep the same How to play heading, leaving assistive technology without an equivalent indication of the highlighted section. Keyboard activation works; the missing information is the current section.

**Measurements:**

4 section buttons × 7 sizes: visual selection is `class=active`; `role`, `aria-current`, `aria-selected`, `aria-pressed` and `aria-controls` are absent. Basics and Board both retain the heading "How to play". Enter activation changes the content successfully.

**Suggested change:** Expose the active section with aria-current, or implement the complete tab pattern with a labelled tablist, aria-selected, panel relationships and matching keyboard behavior.

**Evidence:** [semantics11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-320x568.json), [help-selection-board-320x568.json](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-320x568.json), [help-selection-board-320x568.png](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-320x568.png), [semantics11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-844x390.json), [help-selection-board-844x390.json](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-844x390.json), [help-selection-board-844x390.png](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-844x390.png), [semantics11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-1365x950.json), [help-selection-board-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-1365x950.json), [help-selection-board-1365x950.png](../artifacts/ui-audit-evidence/round11-menus/help-selection-board-1365x950.png). Fresh reproduction: [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json). JSON report indexes all seven sizes.

### H11-005 | P2 | Glossary no-results message has no live status semantics

**Observed-issue. Viewport/state:** Learn > Keyword glossary > type no-match-round-eleven while focus remains in Find a term; reproduced at all seven requested viewports.

Filtering to zero matches displays No term matches. Try a shorter word. without moving focus, but the message is an ordinary paragraph outside any live region. It has no status role or aria-live, and no other live region receives the result message. Thus the visual search-status update has no equivalent programmatic announcement mechanism. This was checked through DOM and ARIA inspection, not a separate screen-reader session.

**Measurements:**

7/7 sizes: query `no-match-round-eleven`, 0 shown results, focus remains on `glossary-filter`. The visible message "No term matches. Try a shorter word." has no `role`, `aria-live` or live ancestor. Other live regions do not receive the result message. Recovery to matching results works. WCAG 4.1.3, Status Messages.

**Suggested change:** Expose a concise search-status region with role=status or aria-live=polite and update it when the query changes, including zero matches and recovery to results. Keep input focus in place.

**Evidence:** [semantics11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-320x568.json), [glossary-status-semantics-320x568.json](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-320x568.json), [glossary-status-semantics-320x568.png](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-320x568.png), [semantics11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-844x390.json), [glossary-status-semantics-844x390.json](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-844x390.json), [glossary-status-semantics-844x390.png](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-844x390.png), [semantics11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-1365x950.json), [glossary-status-semantics-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-1365x950.json), [glossary-status-semantics-1365x950.png](../artifacts/ui-audit-evidence/round11-menus/glossary-status-semantics-1365x950.png). Fresh reproduction: [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json). JSON report indexes all seven sizes.

### H11-006 | P2 | Tutorial focus trap skips visible keyword help

**Observed-issue. Viewport/state:** Home > Tutorial / Learn > Guided first match > The goal introductory spotlight; reproduced at all seven requested viewports.

The spotlight prompt presents general as an interactive keyword with a button role and tabindex=0. Its explanation opens by pointer, but the tutorial intercepts every Tab and Shift+Tab and cycles only through the primary action and Exit tutorial. A keyboard-only user cannot reach this visible help control from the normal tutorial focus sequence. The lesson itself remains operable.

**Measurements:**

7/7 sizes: visible `general` has role=button, tabindex=0 and accessible name "Explain general". Six Tab and six Shift+Tab presses alternate only `tutorial-next` and `tutorial-pause`, reaching zero keyword controls. Pointer activation opens the General explanation and focuses `kw-close`; Escape returns to the keyword. This is a keyboard access failure (WCAG 2.1.1). Read-only source corroboration: `dist/spotlight.js:12` hard-codes a two-item focus cycle; `dist/keywords.js` enhances the prompt independently.

**Suggested change:** Include visible enabled keyword controls in the spotlight focus cycle, ordered with the card content and tutorial actions. Preserve the keyword popup focus trap, Escape restoration and confinement of focus to the active tutorial.

**Evidence:** [tutorial-keywords11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords11-320x568.json), [tutorial-keywords-skipped-320x568.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords-skipped-320x568.json), [tutorial-keywords-skipped-320x568.png](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords-skipped-320x568.png), [tutorial-keyword-pointer-open-320x568.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keyword-pointer-open-320x568.json), [tutorial-keyword-pointer-open-320x568.png](../artifacts/ui-audit-evidence/round11-menus/tutorial-keyword-pointer-open-320x568.png), [tutorial-keywords11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords11-844x390.json), [tutorial-keywords-skipped-844x390.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords-skipped-844x390.json), [tutorial-keywords-skipped-844x390.png](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords-skipped-844x390.png), [tutorial-keyword-pointer-open-844x390.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keyword-pointer-open-844x390.json), [tutorial-keyword-pointer-open-844x390.png](../artifacts/ui-audit-evidence/round11-menus/tutorial-keyword-pointer-open-844x390.png). Fresh reproduction: [tutorial-keywords11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords11-320x568.json), [tutorial-keywords11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords11-844x390.json), [tutorial-keywords11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keywords11-1365x950.json). JSON report indexes all seven sizes.

## Requested-fix verification

| ID | Status | Runtime measurements and evidence |
|---|---|---|
| H10-001 | **Fixed** | 7/7 Help panels retained; coach=0; Reset tips retains focus; visible toast at opacity 1. [reset-feedback-fresh11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reset-feedback-fresh11-320x568.json), [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json) |
| H10-002 | **Fixed** | 7/7 speech alternatives have zero keyword/focusable descendants; no speech/sr-only stop in Tab traversal. [speech10-320x568.json](../artifacts/ui-audit-evidence/round11-menus/speech10-320x568.json), [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json) |
| H10-003 | **Fixed** | 7/7 forced-colour spotlight cards use opaque rgb(255,255,255) Canvas with background-image:none. [forced-tutorialintro-320x568.json](../artifacts/ui-audit-evidence/round11-menus/forced-tutorialintro-320x568.json), [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json) |
| H10-004 | **Fixed** | 14/14 primary/buildings completion paragraphs use rgb(247,232,200). Navy-stop contrast ratios 9.65:1, 11.49:1 and 12.29:1 (minimum 9.65:1). Sparse decorative star dots excluded. [contrast10-320x568.json](../artifacts/ui-audit-evidence/round11-menus/contrast10-320x568.json), [reviewer11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-320x568.json), [reviewer11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-844x390.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json) |

## Fresh-pass coverage and limits

The same state families were checked at every requested viewport. Every original completed round-11 checkpoint remains available; harness names retaining "10" were copied and run into the round-11 evidence directory against this runtime.

| Area | Checks and representative evidence |
|---|---|
| Home | Battle, Decks, Factions, Learn and account; resume banner; objective/difficulty selection; keyboard traversal. [deep-320x568.json](../artifacts/ui-audit-evidence/round11-menus/deep-320x568.json), [home-844x390.json](../artifacts/ui-audit-evidence/round11-menus/home-844x390.json) |
| Deck showcase and sheets | Assault/Heist, card and crew details, crew Abilities/Stats/About, family links, starter filters, horizontal shelf, Copy & edit and return focus. [fresh-pass-320x568.json](../artifacts/ui-audit-evidence/round11-menus/fresh-pass-320x568.json), [flows-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/flows-1365x950.json) |
| Workshop | Fold/unfold, crew/shared jump, faction and card tabs, personal/general/card sheets, plus/minus, blocked reasons with keyboard, Undo preservation/invalidation, save, return focus and setup return values. [verify10-320x568.json](../artifacts/ui-audit-evidence/round11-menus/verify10-320x568.json), [followups-844x390.json](../artifacts/ui-audit-evidence/round11-menus/followups-844x390.json), [extras-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/extras-1365x950.json) |
| Factions and crew | All faction expanders, roster return/scroll, crew pages and keyboard tab pattern. [extras-320x568.json](../artifacts/ui-audit-evidence/round11-menus/extras-320x568.json), [deep-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/deep-1365x950.json) |
| Help and glossary | All sections, home return, Reset tips, keyword popups, matching/empty/recovered search, names, state and status semantics. [semantics11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/semantics11-320x568.json), [reviewer11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/reviewer11-1365x950.json) |
| Puzzles and tutorial | All six puzzle entries; first-puzzle completion, next/return; full primary and optional buildings tutorial, keyboard confinement, pause and both completion states. [tutorial-keys10-320x568.json](../artifacts/ui-audit-evidence/round11-menus/tutorial-keys10-320x568.json), [boundary-puzzle11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/boundary-puzzle11-844x390.json), [contrast10-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/contrast10-1365x950.json) |
| Setup, friend and account | Setup radio/native deck controls, swap, workshop round trip, local/solo states; friend entry validation and lobby/ready/back; sign-in/create-account forms, invalid/short inputs, password visibility and recovery disclosure. [flows-320x568.json](../artifacts/ui-audit-evidence/round11-menus/flows-320x568.json), [extras-844x390.json](../artifacts/ui-audit-evidence/round11-menus/extras-844x390.json), [fresh11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/fresh11-1365x950.json) |
| Keyboard and accessibility | 5398 sampled stops across 98 scene/viewport combinations; reverse traversal, focus traps, accessible names and return focus. [keyboard11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/keyboard11-320x568.json), [keyboard11-844x390.json](../artifacts/ui-audit-evidence/round11-menus/keyboard11-844x390.json), [keyboard11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/keyboard11-1365x950.json) |
| Reduced motion / forced colours | Home, decks, setup, friend, glossary, workshop/blocked reasons, Help, crew, account and tutorial. [media-extra-320x568.json](../artifacts/ui-audit-evidence/round11-menus/media-extra-320x568.json), [media-rerun-844x390.json](../artifacts/ui-audit-evidence/round11-menus/media-rerun-844x390.json), [media-extra-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/media-extra-1365x950.json) |

The glossary contains 702 focusable controls. The sequential walk was capped at 400 forward stops per size; separate boundary tests confirmed wrap from Back to home to Close and reverse wrap at all seven sizes. The crew-art geometry flag was reviewed visually: its hit-region bounds extend about 10px above the viewport at some sizes, while the focus outline remains visible and Enter opens Decks. It is not reported as an invisible keyboard stop. [focus-final11-320x568.json](../artifacts/ui-audit-evidence/round11-menus/focus-final11-320x568.json), [focus-final-crew-320x568.png](../artifacts/ui-audit-evidence/round11-menus/focus-final-crew-320x568.png), [focus-final11-1365x950.json](../artifacts/ui-audit-evidence/round11-menus/focus-final11-1365x950.json).

Computed-style/DOM/ARIA evidence was used for semantics and contrast; no separate screen-reader or voice-control session was run. Account checks did not register a persistent account. The initial supplemental crew-art check expected a dialog and timed out on an obsolete selector after navigation; all seven corrected navigation checks passed. No unresolved product-flow stalls remain.

Evidence totals: 1116 state captures, 1125 PNG files (including contact sheets); 0 captured page errors; 0 document-width overflow captures. These are audit samples, not a claim of complete WCAG conformance. Runtime/source integrity: [runtime-integrity11.json](../artifacts/ui-audit-evidence/round11-menus/runtime-integrity11.json) and per-viewport `reviewer11` logs.
