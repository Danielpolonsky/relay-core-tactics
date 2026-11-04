# Round 3 menu UI audit

> Evidence links point to screenshots kept outside git (about 180 MB) in `artifacts/ui-audit-evidence/` on the audit machine. The findings data is in `docs/audit-findings/`.

Reviewed November 4, 2026. Working copy: `C:\Users\danie\RELAY-v4-work`, branch `storybook-v4`, commit `4466192`. Runtime: the existing `dist/` server at http://127.0.0.1:4179/. GitHub main was fetched for comparison (`4944614`); the supplied review baseline was preserved. No runtime, test or release edits, commits or pushes.

35 requested findings verified: **28 Fixed, 6 Partly fixed, 1 Not fixed**. All requested IDs have a verified status. UI-002, UI-003 and UI-035 are closed as Fixed under the owner's approved storybook direction, rather than a claim that every original stylistic preference was implemented. Accepted × glyph, four-column phones ≥360px and normal tutorial-board size are excluded from defects.

## Previous findings

| ID | Status | Verification / remaining issue |
|---|---|---|
| UI-001 | Partly fixed | Reading paragraphs declare Relay Body 500, but keyword processing wraps their ordinary text in .kw-flow spans computed as Grandstander 500; keywords also remain Grandstander 700. The first rule still reads in the decorative face. Make generated spans inherit the surrounding reading font. [evidence](screenshots/ui-audit-round3-menus/priorchecks-390x844-deploy-rule.png); [measurements](screenshots/ui-audit-round3-menus/priorchecks-390x844-deploy-rule.json). |
| UI-002 | Fixed | Closed under the owner-approved storybook direction. Supporting explanations use flatter paper/reading surfaces and the main Battle action remains visually distinct; no execution defect found. This does not assert that borders or ribbons were removed. [evidence](screenshots/ui-audit-round3-menus/home-320x568.png); [measurements](screenshots/ui-audit-round3-menus/home-320x568.json). |
| UI-003 | Fixed | Closed under the owner-approved storybook direction: gold primary actions, paper secondary actions and utility coins have distinguishable roles in the inspected menus. No redesign of the approved visual language is requested. [evidence](screenshots/ui-audit-round3-menus/custom-320x568.png); [measurements](screenshots/ui-audit-round3-menus/custom-320x568.json). |
| UI-004 | Fixed | The retained × is legible, computed at 26px in Arial Rounded/Arial with no text shadow, inside a 44px close control. [evidence](screenshots/ui-audit-round3-menus/defsheet-320x568.png); [measurements](screenshots/ui-audit-round3-menus/defsheet-320x568.json). |
| UI-005 | Partly fixed | Home is named RELAY home, and standard help/detail/difficulty sheets resolve their heading. However the outer deck-workshop dialog falls back to aria-label="RELAY", rather than its visible THE DECK WORKSHOP task. Give this shell a contextual name; its nested card sheets already have card names. [evidence](screenshots/ui-audit-round3-menus/workshop-320x568.png); [measurements](screenshots/ui-audit-round3-menus/workshop-320x568.json). |
| UI-006 | Fixed | With reducedMotion:reduce the live #turn-who computes animation-name:none, duration 0.000001s and one iteration. The turn-pulse defect is resolved. [evidence](screenshots/ui-audit-round3-menus/reduced-320x568-turn.png); [measurements](screenshots/ui-audit-round3-menus/reduced-320x568-turn.json). |
| UI-008 | Fixed | ArrowRight changes Assault from checked to false and Heist to true, with tabindex -1/0 respectively. Directly repeated at 320, 390, 844 and 1365px. [evidence](screenshots/ui-audit-round3-menus/homechecks-320x568-arrow.png); [measurements](screenshots/ui-audit-round3-menus/homechecks-320x568-arrow.json). |
| UI-011 | Partly fixed | The plaque target stays 156×44px, but with Resume present at 320×568 the scene is only 140px high. The plaque spans y116.7–160.7 while its stage ends at y140; the 12px deck-name line spans y131.5–145.3 and is cut at the stage edge. Reserve plaque space outside the shrinking decoration. [evidence](screenshots/ui-audit-round3-menus/homeinspect-320x568.png); [measurements](screenshots/ui-audit-round3-menus/homeinspect-320x568.json). |
| UI-013 | Fixed | The cast is a named button listing all selected crew, and clicking the visible lead figure opens Decks with named inspectable crew. Verified both Assault and Heist routing. [evidence](screenshots/ui-audit-round3-menus/homechecks-320x568.png); [measurements](screenshots/ui-audit-round3-menus/homechecks-320x568.json). |
| UI-015 | Fixed | Both mode medallions retain colored artwork; selection has a separate gold tick/outline. Both remain operable, including by arrow keys. [evidence](screenshots/ui-audit-round3-menus/homechecks-320x568-arrow.png); [measurements](screenshots/ui-audit-round3-menus/homechecks-320x568-arrow.json). |
| UI-018 | Fixed | Scrolled collection screenshots show an opaque brown header band masking content beneath the utility row, keeping profile/sound/help distinct. [evidence](screenshots/ui-audit-round3-menus/decksbottom-320x568.png); [measurements](screenshots/ui-audit-round3-menus/decksbottom-320x568.json). |
| UI-019 | Fixed | At 1365×950 Decks/Factions/Learn use a 1060px shell instead of 520px; the current deck uses seven columns and two compact rows. Battle home is 600px wide and retains its approved portrait theatre composition, with readable controls. [evidence](screenshots/ui-audit-round3-menus/decks-1365x950.png); [measurements](screenshots/ui-audit-round3-menus/decks-1365x950.json). |
| UI-020 | Partly fixed | 320px now uses three columns and full names can wrap; ≥360px retains the owner-approved four columns. Labels are still only 10px, including the long Charge Generator label. Full-card inspection is available, but overview type remains miniature. Increase label readability within the approved column count. [evidence](screenshots/ui-audit-round3-menus/homechecks-390x844.png); [measurements](screenshots/ui-audit-round3-menus/homechecks-390x844.json). |
| UI-025 | Fixed | Personal cards retain one small owner indicator at the lower right; the redundant upper-right coin is absent. [evidence](screenshots/ui-audit-round3-menus/decks-320x568.png); [measurements](screenshots/ui-audit-round3-menus/decks-320x568.json). |
| UI-026 | Fixed | Switch deck and + New deck appear above the lineup/cards, near y194 at 320px. Creation and selection no longer require scrolling through the showcase. [evidence](screenshots/ui-audit-round3-menus/decks-320x568.png); [measurements](screenshots/ui-audit-round3-menus/decks-320x568.json). |
| UI-027 | Fixed | The last row is centered, copy badges are shown, and the ending explains “14 cards: 13 different · ×2 marks a card carried twice.” [evidence](screenshots/ui-audit-round3-menus/decks-1365x950.png); [measurements](screenshots/ui-audit-round3-menus/decks-1365x950.json). |
| UI-030 | Fixed | Opening a shared slot leaves all 11 shared slots intact. − Remove changes 11→10; the local Undo bar restores 11. Repeated at 320, 390, 844 and 1365px. Crew removal is visibly signaled by × and has Undo. [evidence](screenshots/ui-audit-round3-menus/workshopchecks-320x568-removed.png); [measurements](screenshots/ui-audit-round3-menus/workshopchecks-320x568-removed.json). |
| UI-031 | Not fixed | At 320×568 the .wb-view spans y122.4–450.8, selected-deck section is 527.9px high, and library starts at y670.3: 219.5px below the visible scrolling region. Save footer starts at y450.8 and cuts through the selected-card strip. Compact/collapse the summary enough to expose the library initially. [evidence](screenshots/ui-audit-round3-menus/workshopchecks-320x568-initial.png); [measurements](screenshots/ui-audit-round3-menus/workshopchecks-320x568-initial.json). |
| UI-032 | Fixed | Selected crew use a teal circular check, separate from yellow numeric deployment-cost gems; the extra order number is gone. [evidence](screenshots/ui-audit-round3-menus/workshop-1365x950.png); [measurements](screenshots/ui-audit-round3-menus/workshop-1365x950.json). |
| UI-033 | Fixed | A real pointer tap on aria-disabled full-deck + shows “Your deck is full at 14 cards. Remove a card first.” The button also includes the reason in its accessible name; the card sheet explains its blocked Add state. [evidence](screenshots/ui-audit-round3-menus/workshopchecks-320x568.png); [measurements](screenshots/ui-audit-round3-menus/workshopchecks-320x568.json). |
| UI-035 | Fixed | Closed under the approved storybook direction. The same spell illustration and energy identity remain recognizable in Decks and the workshop/detail presentations; frame adaptations are accepted art direction. [evidence](screenshots/ui-audit-round3-menus/workshopchecks-320x568-sheet.png); [measurements](screenshots/ui-audit-round3-menus/workshopchecks-320x568-sheet.json). |
| UI-036 | Fixed | Opening last Rimebound crew Meltwick and closing restores scrollTop 1174→1174 at 320px, 763→763 at 390px and 1206→1206 in landscape. Focus returns to the originating tile. [evidence](screenshots/ui-audit-round3-menus/scrollroster-320x568.png); [measurements](screenshots/ui-audit-round3-menus/scrollroster-320x568.json). |
| UI-037 | Fixed | The Circuit has an explicit named General tile; activating it opens Mechanarch abilities/stats rather than toggling the faction accordion. [evidence](screenshots/ui-audit-round3-menus/general-320x568.png); [measurements](screenshots/ui-audit-round3-menus/general-320x568.json). |
| UI-041 | Fixed | Related names wrap instead of ellipsis, and named buttons open the selected unit. Sentinel navigation was activated at 320, 390 and 844px. [evidence](screenshots/ui-audit-round3-menus/related-320x568-before.png); [measurements](screenshots/ui-audit-round3-menus/related-320x568-before.json). |
| UI-043 | Fixed | Frozen search returns nine matching entries, nonsense search produces the empty message, clearing restores all 120 entries. Search is visibly labeled. [evidence](screenshots/ui-audit-round3-menus/search-320x568-empty.png); [measurements](screenshots/ui-audit-round3-menus/search-320x568-empty.json). |
| UI-044 | Partly fixed | At 320px the links now fit one 34px row and the reading body is 262.6px high. However at 844×390, header/tabs/footer leave .help-body only 16.8px (17px clientHeight) for 925px of rules or 11547px of glossary. The initial rules view contains no readable rule text and glossary exposes only “Find a term”. Compact the short-height shell and secondary actions. [evidence](screenshots/ui-audit-round3-menus/rules-844x390.png); [measurements](screenshots/ui-audit-round3-menus/rules-844x390.json). |
| UI-045 | Fixed | The deployment rule now explicitly introduces the glowing Deploy tray above the board, then explains Reserves ↗ as the equivalent alternate route. [evidence](screenshots/ui-audit-round3-menus/priorchecks-390x844-deploy-rule.png); [measurements](screenshots/ui-audit-round3-menus/priorchecks-390x844-deploy-rule.json). |
| UI-046 | Fixed | The normal-size tutorial board remains as requested; Zip has a distinct readable name tag, tight approximately 28px ring, and 44px action hit region. Guided lesson completed through all ten steps. [evidence](screenshots/ui-audit-round3-menus/tutorial-320x568-step1.png); [measurements](screenshots/ui-audit-round3-menus/tutorial-320x568-step1.json). |
| UI-047 | Fixed | A bordered “× Exit tutorial” action replaces the minor underlined word, with accessible name “Pause or exit tutorial”, minimum height 36px. [evidence](screenshots/ui-audit-round3-menus/tutorial-320x568-step1.png); [measurements](screenshots/ui-audit-round3-menus/tutorial-320x568-step1.json). |
| UI-049 | Fixed | Descriptions are 13px with 18.85px line height and generous row spacing; content continues in a clearly scrollable list. [evidence](screenshots/ui-audit-round3-menus/puzzles-320x568.png); [measurements](screenshots/ui-audit-round3-menus/puzzles-320x568.json). |
| UI-050 | Fixed | Custom setup → local pass-and-play → End turn opens the North handover. PASS & PLAY heading and “Hand the device over” message contain zero data-kw controls. Repeated at 320 and desktop. [evidence](screenshots/ui-audit-round3-menus/handover-320x568.png); [measurements](screenshots/ui-audit-round3-menus/handover-320x568.json). |
| UI-051 | Partly fixed | About now explains Pulse with “main hit” and “The echo can’t echo again”, but searching the glossary for Pulse family still displays “first positive primary hit” and “each global turn”. Apply the plainer About wording to the glossary override as well. [evidence](screenshots/ui-audit-round3-menus/pulsegloss-320x568.png); [measurements](screenshots/ui-audit-round3-menus/pulsegloss-320x568.json). |
| UI-085 | Fixed | Named Show/Hide buttons change password→text in both sign-in and signup at 320, 390 and 844px; aria-controls and aria-pressed are supplied. [evidence](screenshots/ui-audit-round3-menus/accountchecks-320x568-show.png); [measurements](screenshots/ui-audit-round3-menus/accountchecks-320x568-show.json). |
| UI-086 | Fixed | Submitting empty sign-in shows the error immediately under Username, sets aria-invalid=true and aria-describedby=acct-user-err, and focuses Username. [evidence](screenshots/ui-audit-round3-menus/accountchecks-320x568-error.png); [measurements](screenshots/ui-audit-round3-menus/accountchecks-320x568-error.json). |
| UI-087 | Fixed | Forgot your password? is directly below Password and opens the no-reset guidance. Signup has a framed no-email/no-reset warning visible before the bottom navigation at 320×568. [evidence](screenshots/ui-audit-round3-menus/accountchecks-320x568-signup.png); [measurements](screenshots/ui-audit-round3-menus/accountchecks-320x568-signup.json). |

## New findings

### H3-001 · P2 · Workshop card sheet leaks keyboard focus and Escape closes the whole editor

**Observed-issue.** **Viewport/state:** 320×568 and 844×390; Workshop → tap a shared deck slot → card detail sheet.

The sheet focuses its Close card button. Shift+Tab moves to the underlying Save deck action (at 320px: x15, y500, 290×48px), outside .wb-sheet-card. The visible overlay therefore does not contain keyboard focus. Escape closes the entire workshop and returns home instead of closing this sheet. This lets keyboard users reach covered editor actions and unexpectedly leave the draft while inspecting a card.

**Suggested change:** Treat the card sheet as the active modal: contain Tab/Shift+Tab, make the covered editor inert, close only the card sheet on Escape, and restore focus to the originating slot.

**Evidence:** [evidence](screenshots/ui-audit-round3-menus/sheetkeys-320x568-backward.png), [evidence](screenshots/ui-audit-round3-menus/sheetkeys-320x568.json), [evidence](screenshots/ui-audit-round3-menus/sheetkeys-844x390.json).

### H3-002 · P2 · Workshop tablists do not support their keyboard semantics

**Observed-issue.** **Viewport/state:** 320×568 and 844×390; Workshop faction tabs and Shared cards tabs.

After focusing Robots and pressing ArrowRight, focus and aria-selected stay on Robots; Aliens remains false. The same action on Robots · 10 leaves Neutral · 10 unselected. Every tab omits tabindex, leaving all four faction tabs and both shared-card tabs in the sequential tab order. The controls expose role=tab/tablist but only implement click activation.

**Suggested change:** Implement Left/Right and Home/End with roving tabindex and synchronized selection/panels, or use control semantics that match the intended behavior.

**Evidence:** [evidence](screenshots/ui-audit-round3-menus/tabkeys-320x568-faction.png), [evidence](screenshots/ui-audit-round3-menus/tabkeys-320x568.json), [evidence](screenshots/ui-audit-round3-menus/tabkeys-844x390.json).

### H3-004 · P2 · Forced colours makes menu and card surfaces transparent

**Observed-issue.** **Viewport/state:** forcedColors:active; 320×568 and 844×390; Workshop library after a blocked + tap, also How to play.

The workshop's underlying match board, instruction strip and hand remain plainly visible through the dialog and library cards. At 320px the battlefield hexes cross the card effects and controls; at 844px the board and background instruction are visible through multiple library cards. The measured modal, scrolling region and 139×190.6px library cards all compute background rgba(255,255,255,0), with background-image:none; the outer overlay is only 0.72 opaque. Help likewise shows the blurred underlying screen through its reading surface. The forced-colours mode removes gradient backgrounds without supplying opaque system-colour surfaces, so foreground instructions compete with unrelated game content.

**Suggested change:** Give modal, editor, card and reading surfaces explicit opaque Canvas backgrounds and CanvasText foregrounds under forced colours; retain a clear active-tab treatment.

**Evidence:** [evidence](screenshots/ui-audit-round3-menus/forcedworkshop-320x568.png), [evidence](screenshots/ui-audit-round3-menus/forcedworkshop-844x390.png), [evidence](screenshots/ui-audit-round3-menus/forcedhelp-320x568.png), [evidence](screenshots/ui-audit-round3-menus/forcedinspect-320x568.json).

### H3-005 · P2 · Landscape crew pages leave only 22px for abilities and stats

**Observed-issue.** **Viewport/state:** 844×390; Decks → Architect → Abilities, Stats or About. This is a remaining landscape form of the earlier short-screen crew-layout concern UI-039 (outside the requested 35-ID status set).

The 342px-high dialog reserves 168px for the hero, 46px for the tab strip and 72px for Back. Each crew-page reading region is only 22px high (Abilities has 316px of content, Stats 346px, About 505px). The initial Abilities screen displays only the ABILITY section label, with its actual ability panel below the tiny reading window. A real 180px wheel scroll changes scrollTop to 180 while the window remains 22px, confirming this is a constrained reading viewport rather than missing data.

**Suggested change:** Use a much shorter landscape hero or move the hero/tabs into the same scrolling flow, preserving space for several complete lines and a usable ability card above the Back action.

**Evidence:** [evidence](screenshots/ui-audit-round3-menus/readinglandscape-844x390-crew.png), [evidence](screenshots/ui-audit-round3-menus/readinglandscape-844x390.json), [evidence](screenshots/ui-audit-round3-menus/crewpage-844x390.png).

### H3-003 · P3 · Copy-count explanation turns an ordinary verb into the Mark status

**Observed-issue.** **Viewport/state:** 320×568 and 844×390; Decks → bottom of current-deck showcase.

The added sentence “14 cards: 13 different · ×2 marks a card carried twice” enhances the verb marks into an Explain marks button. Clicking it opens the combat Mark definition about Pulse damage and expiry, unrelated to duplicate-card counts. The original pass-and-play occurrence (UI-050) is fixed; this is a distinct newly added explanation.

**Suggested change:** Exclude this explanatory sentence from automatic keyword enhancement, or rewrite the copy as “×2 = two copies”.

**Evidence:** [evidence](screenshots/ui-audit-round3-menus/falsemark-320x568-before.png), [evidence](screenshots/ui-audit-round3-menus/falsemark-320x568.png), [evidence](screenshots/ui-audit-round3-menus/falsemark-320x568.json), [evidence](screenshots/ui-audit-round3-menus/falsemark-844x390.json).

## Method and evidence

Node + Playwright only; Edge channel, fresh isolated contexts, service workers blocked. Settings `relay.settings.v1={"coach":99,"motion":false}` are installed before first load and followed by a reload. The copied reusable harness is in `artifacts/ui-audit-round3-menus/snap.cjs`; its extension `audit.cjs` sets 5–10-second action/navigation limits, a per-scenario deadline, a 180-second process deadline and closes contexts in finally blocks. Screenshots, computed styles/geometry, accessible snapshots and `runs.jsonl` are saved incrementally beside [findings.json](screenshots/ui-audit-round3-menus/findings.json). Selector-only harness failures were corrected and rerun; they are not findings.

Coverage is viewport emulation in desktop Edge, not physical mobile devices or an actual screen reader. No real account authentication or friend-room backend transactions were performed. Focus checks use actual keyboard presses and DOM activeElement; accessible names use Playwright snapshots and DOM associations. Reduced motion uses `page.emulateMedia({reducedMotion:"reduce"})`; forced colours uses `forcedColors:"active"`. Only the requested tutorial, handover and turn-pulse checks enter match UI; broad exploration concerns menus outside a match.

## Completed coverage

All **119/119** primary scenario/viewport captures completed and were visually inspected, using contact sheets plus individual full-size evidence for findings. Each capture retains a screenshot, geometry/computed-style JSON and Playwright accessibility snapshot.

| Viewport | Primary states | Guided lesson |
|---|---|---|
| 320x568 | 17/17 | All 10 steps completed |
| 360x640 | 17/17 | All 10 steps completed |
| 390x844 | 17/17 | All 10 steps completed |
| 430x932 | 17/17 | All 10 steps completed |
| 768x1024 | 17/17 | All 10 steps completed |
| 844x390 | 17/17 | All 10 steps completed |
| 1365x950 | 17/17 | All 10 steps completed |

The 17 primary states are Home, Decks, Decks bottom, Factions, expanded Circuit, crew Abilities, crew About, card details, Learn, rules, glossary, puzzles, workshop, sign-in, custom setup, friend entry and difficulty. Additional direct checks exercise roster scroll/focus restoration; related and general navigation; reveal/validation/recovery/signup; glossary hits/empty/clear; workshop inspect/remove/Undo/blocked-add; custom deck swap/objective/mode/back; invalid friend-code guidance and preservation of name/code when changing objective; tutorial completion; handover keyword exclusion; dialog focus wrapping; nested-sheet keys; and workshop tab keys.

Reduced-motion home/workshop checks retained zero active animations at 320, 360, 430, 768 and 844px. The requested turn indicator was separately measured at 320px. Forced-colours home was inspected at those five sizes; detailed workshop transparency was measured at 320, 390, 844 and 1365px. Standard dialog focus wrapping was exercised at 320, 360, 430 and 768px. Workshop keyboard defects reproduced at 320, 360, 430, 768 and 844px. These are targeted accessibility-mode checks, not a claim that every combination of screen, preference and viewport was exhausted.

There were **0 page errors in successful runs**. Early selector/actionability harness failures and two screenshot-heavy tutorial scenario deadlines were logged, skipped, and successfully rerun; all their final scenario outcomes are successful. The aria-disabled + is exercised with an actual mouse click, since Playwright's semantic click intentionally waits for aria-disabled controls to become enabled. Contact sheets were generated only from retained evidence, with Node/Playwright, and are in the audit artifact directory. [Coverage ledger](screenshots/ui-audit-round3-menus/coverage.json).

The H3-005 landscape crew finding is explicitly linked to prior UI-039 rather than presented as an unrelated cause. UI-044's landscape reading failure is retained in its previous-finding status, not duplicated as a new finding. No P1 findings were confirmed. All five H3 findings are Observed-issue; none critiques the owner's accepted art direction.
