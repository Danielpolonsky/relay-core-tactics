# Round 2 menu UI audit ? work in progress

> Evidence links point to screenshots kept outside git (about 180 MB) in `artifacts/ui-audit-evidence/` on the audit machine. The findings data is in `docs/audit-findings/`.

Review-only audit of the supplied local runtime on port 4179. Node Playwright uses Edge, a fresh context per viewport and blocked service workers. No runtime, tests or release files changed. No commits or pushes.

## Coverage saved so far

Capture pass: home, Decks (top/bottom), Factions, open faction, crew abilities/about, card details, Learn, rules, glossary, puzzles and workshop at 320?568, 360?640, 390?844, 430?932, 768?1024, 844?390 and 1365?950. Raw screenshots are in artifacts/ui-audit-round2-menus. Capture is not equivalent to interaction verification.

Visually inspected: home at 320?568 and 844?390; Decks, workshop, glossary and crew page at 320?568. Home landscape now fits its principal actions in a two-column composition. The 320px Decks grid uses three columns, consistent with the owner?s four-column requirement applying from 360px. Workshop slot names and glossary search are present. Ordinary inspected glossary dialog has aria-labelledby=modal-title-3.

## Findings

No new findings confirmed yet. Existing issues and owner-approved choices must not be counted as new findings.

## Re-check status

Pending rows are explicitly unverified; they do not assert Fixed, Partly fixed or Not fixed. Status totals will count only completed checks. A screenshot capture alone does not establish keyboard, accessible-name, scroll-restoration or tutorial behavior.

| Previous ID | Status | Reason / evidence |
|---|---|---|
| UI-001 | Unverified | Pending direct verification. |
| UI-002 | Unverified | Pending direct verification. |
| UI-003 | Unverified | Pending direct verification. |
| UI-004 | Unverified | Pending direct verification. |
| UI-005 | Unverified | Pending direct verification. |
| UI-006 | Unverified | Pending direct verification. |
| UI-007 | Fixed | Forced colors shows utility glyphs against light surfaces and an explicit active-tab outline. [Evidence](screenshots/ui-audit-round2-menus/forced-320x568.png) |
| UI-008 | Fixed | ArrowRight changes Assault aria-checked to false and Heist to true at 320, 390 and 844px. [Evidence](screenshots/ui-audit-round2-menus/radio-arrow-320x568.png) |
| UI-009 | Fixed | Landscape now uses two columns; Battle, arena and all four shortcuts fit above the bottom navigation. [Evidence](screenshots/ui-audit-round2-menus/home-844x390.png) |
| UI-010 | Fixed | Short helper now reads Sign in to sync without ellipsis. [Evidence](screenshots/ui-audit-round2-menus/home-320x568.png) |
| UI-011 | Unverified | Pending direct verification. |
| UI-012 | Fixed | Deck plaque target measures 156?44px at 320px; prior target was 148?30px. [Evidence](screenshots/ui-audit-round2-menus/home-320x568.png) |
| UI-013 | Unverified | Pending direct verification. |
| UI-014 | Fixed | Separate Bot badge opens a Bot difficulty sheet rather than starting a match. [Evidence](screenshots/ui-audit-round2-menus/difficulty-320x568.png) |
| UI-015 | Unverified | Pending direct verification. |
| UI-016 | Fixed | Arena explicitly says 0 of 3 rivals beaten. [Evidence](screenshots/ui-audit-round2-menus/home-320x568.png) |
| UI-017 | Fixed | Coasters now read Friend, Tutorial, Custom, New deck; the Learn tab remains distinct. [Evidence](screenshots/ui-audit-round2-menus/home-320x568.png) |
| UI-018 | Unverified | Pending direct verification. |
| UI-019 | Unverified | Pending direct verification. |
| UI-020 | Unverified | Pending direct verification. |
| UI-021 | Fixed | Forward Foundry wraps to two complete lines at 320px. [Evidence](screenshots/ui-audit-round2-menus/decks-320x568.png) |
| UI-022 | Fixed | All five lineup figures fit within the showcase frame at 320px. [Evidence](screenshots/ui-audit-round2-menus/decks-320x568.png) |
| UI-023 | Fixed | Lineup now carries names and the harness opens Architect details by tapping data-lineup-info. [Evidence](screenshots/ui-audit-round2-menus/crewpage-320x568.png) |
| UI-024 | Fixed | The first showcase card opens a full Siege Cannon detail sheet through data-def-info. [Evidence](screenshots/ui-audit-round2-menus/defsheet-320x568.png) |
| UI-025 | Unverified | Pending direct verification. |
| UI-026 | Unverified | Pending direct verification. |
| UI-027 | Unverified | Pending direct verification. |
| UI-028 | Fixed | Starter shelf now has faction chips and visible previous/next arrows. [Evidence](screenshots/ui-audit-round2-menus/decksbottom-320x568.png) |
| UI-029 | Fixed | Architect, Volt, Ram, Sentinel and Mechanarch names are visible in the selected slots. [Evidence](screenshots/ui-audit-round2-menus/workshop-320x568.png) |
| UI-030 | Unverified | Pending direct verification. |
| UI-031 | Unverified | Pending direct verification. |
| UI-032 | Unverified | Pending direct verification. |
| UI-033 | Unverified | Pending direct verification. |
| UI-034 | Fixed | What it does precedes the short ownership explanation; the effect is visible in the initial sheet. [Evidence](screenshots/ui-audit-round2-menus/defsheet-320x568.png) |
| UI-035 | Unverified | Pending direct verification. |
| UI-036 | Unverified | Pending direct verification. |
| UI-037 | Unverified | Pending direct verification. |
| UI-038 | Fixed | How the Circuit works is folded above the roster. [Evidence](screenshots/ui-audit-round2-menus/factionopen-320x568.png) |
| UI-039 | Fixed | Compact hero leaves ability content visible and the personal-card section starts in the first viewport. [Evidence](screenshots/ui-audit-round2-menus/crewpage-320x568.png) |
| UI-040 | Fixed | The card sheet supplies Scroll for more; crew content visibly continues beyond the bottom reading area. [Evidence](screenshots/ui-audit-round2-menus/defsheet-320x568.png) |
| UI-041 | Unverified | Pending direct verification. |
| UI-042 | Fixed | Visible heading is Keyword glossary. [Evidence](screenshots/ui-audit-round2-menus/glossary-320x568.png) |
| UI-043 | Unverified | Pending direct verification. |
| UI-044 | Partly fixed | Also links are compact, but at 320?568 they occupy two rows above the 48px Back to home action; Basics reading area remains roughly 240px high. Reduce footer wrapping on the shortest viewport. [Evidence](screenshots/ui-audit-round2-menus/rules-320x568.png) |
| UI-045 | Unverified | Pending direct verification. |
| UI-046 | Unverified | Pending direct verification. |
| UI-047 | Unverified | Pending direct verification. |
| UI-048 | Fixed | Intro explicitly explains Core Heist pickup, carry/pass and banking before puzzle selection. [Evidence](screenshots/ui-audit-round2-menus/puzzles-320x568.png) |
| UI-049 | Unverified | Pending direct verification. |
| UI-050 | Unverified | Pending direct verification. |
| UI-051 | Unverified | Pending direct verification. |
| UI-085 | Fixed | Show password is a named 64?44px button; activating it changes password type to text in sign-in and signup across the three tested viewports. [Evidence](screenshots/ui-audit-round2-menus/signup-show-320x568.png) |
| UI-086 | Fixed | Username error appears beneath Username; input exposes aria-invalid=true and aria-describedby=acct-user-err. [Evidence](screenshots/ui-audit-round2-menus/account-empty-320x568.png) |
| UI-087 | Partly fixed | Sign-in now states there is no reset yet, but guidance continues below the first 320?568 viewport; full signup recovery presentation remains unverified. [Evidence](screenshots/ui-audit-round2-menus/account-320x568.png) |

## Checkpoint limitations

This is an incomplete audit, not a release sign-off. 91 primary scenario/viewport screenshots were captured. Capture failures, custom/friend setup, tutorial steps, keyboard interactions, forced colors, reduced motion, scroll restoration, workshop Undo/blocked states and inline account validation still need verification. No new issue is asserted without verification. Accepted art direction, ? glyph and four-column grid from 360px are excluded from findings.

## Additional direct checks

Corrected custom/friend selectors successfully opened both setup screens. The first extra-log failures were harness selector errors, not product defects. Forced colors was visually inspected at 320px. Home radio ArrowRight and inline username validation were directly checked at 320?568, 390?844 and 844?390. Both sign-in and signup reveal controls were activated. Detailed evidence is in artifacts/ui-audit-round2-menus/interaction.json. Remaining unverified rows still require review; this checkpoint remains incomplete.
