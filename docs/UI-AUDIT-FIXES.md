# UI audit repair pass — historical

The owner reported regressions after this pass and rejected the claim that all 50 findings were fixed. The follow-up restores the original crosses and corrects the five-card hand only; see [current verification](../TESTING.md). The resolutions and screenshots below record the earlier attempted repair, rather than the current state or a claim that the general UI is fixed. The [original audit](UI-AUDIT-2026-10-31.md) and before screenshots remain available for comparison.

## What changed

Close controls now use inset SVG crosses and 44px targets. Pause closes stay in a sticky header; other sheet closes remain reachable while content scrolls. The repair also covers card/removal crosses, keyword explanations, the installation tip and selection cancellation.

`dist/ui-layout.css` contains the scoped layout corrections and is included in the hosted page, atomic service-worker cache and both standalone builds. Runtime cache: `relay-v40-ui-audit-fixes`. No engine rules, content fingerprints or save schemas changed.

On small screens, the regular view keeps cards and turn controls available. The Enlarge control provides full-sized hex targets in a pannable board view, with keyboard focus containment and automatic return to confirmation after a target tap. Phone sound preferences remain available in the pause menu.

## Resolution checklist

| Finding | Resolution | After |
| --- | --- | --- |
| UI-01 | Inset SVG crosses with 44px controls, positioned inside each sheet; sticky pause header keeps its close usable after scrolling. | [Screenshot](screenshots/ui-audit-fixes/pause.png) |
| UI-02 | Visible scrollbars and an overflow-aware Scroll for more cue on short sheets. | [Screenshot](screenshots/ui-audit-fixes/scroll.png) |
| UI-03 | Shortened the action to Show hint and corrected gem-button padding and line height. | [Screenshot](screenshots/ui-audit-fixes/hint.png) |
| UI-04 | Start Match uses a single fitted label row, a separate summary row, and a correctly sized gem face. | [Screenshot](screenshots/ui-audit-fixes/setup.png) |
| UI-05 | Confirm and its checkmark stay together; Cancel is a separate 44px cross and the action summary has its own line. | [Screenshot](screenshots/ui-audit-fixes/confirm.png) |
| UI-06 | Room codes have a labelled monospace field grouped into four-character chunks instead of an oversized heading. | [Screenshot](screenshots/ui-audit-fixes/room.png) |
| UI-07 | Home rules describe paid reserves and deployment; prepared classic puzzles retain their own correct explanation. | [Screenshot](screenshots/ui-audit-fixes/rules.png) |
| UI-08 | Home rules teach the paid return and permanent second knockout instead of free countdown returns. | [Screenshot](screenshots/ui-audit-fixes/rules.png) |
| UI-09 | Both custom-match summaries describe paid deployment, one paid return, and permanent second knockout. | [Screenshot](screenshots/ui-audit-fixes/setup-desktop.png) |
| UI-10 | The home Battle button shares the deck/arena centre line on desktop. | [Screenshot](screenshots/ui-audit-fixes/home-desktop.png) |
| UI-11 | The chosen deck name uses readable type and wraps whole words instead of ellipsizing. | [Screenshot](screenshots/ui-audit-fixes/home.png) |
| UI-12 | The small home arena row keeps Moonlit Garden visible; decorative progress pips step aside when space is tight. | [Screenshot](screenshots/ui-audit-fixes/home.png) |
| UI-13 | Friend match has a people icon; Learn to play has an information icon. | [Screenshot](screenshots/ui-audit-fixes/home.png) |
| UI-14 | Short landscape home uses a compact two-column arrangement with Battle visible on arrival. | [Screenshot](screenshots/ui-audit-fixes/home-landscape.png) |
| UI-15 | Friend entry, an unconfigured guest lobby, and arena briefing prefer the current home deck when valid for the objective. | [Screenshot](screenshots/ui-audit-fixes/arena.png) |
| UI-16 | Difficulty labels use fitted sans-serif type and do not split Nightmare. | [Screenshot](screenshots/ui-audit-fixes/setup.png) |
| UI-17 | Arena selector labels keep Crosscut on one line. | [Screenshot](screenshots/ui-audit-fixes/setup.png) |
| UI-18 | Phone friend forms use full-width rows with space for the complete selected mode. | [Screenshot](screenshots/ui-audit-fixes/friend-entry.png) |
| UI-19 | Lobby and arena selects share padded, rounded navy styling and 44px height. | [Screenshot](screenshots/ui-audit-fixes/lobby.png) |
| UI-20 | Player roles, names and readiness occupy separate readable rows with explicit high-contrast text. | [Screenshot](screenshots/ui-audit-fixes/guest-lobby.png) |
| UI-21 | Inset lobby sheets have visible scroll affordances; readiness actions remain reachable without clipped controls. | [Screenshot](screenshots/ui-audit-fixes/guest-lobby.png) |
| UI-22 | Own deployment cards and rival reserves occupy separate grid columns; all four standard reserve cards fit on a 320px phone. | [Screenshot](screenshots/ui-audit-fixes/friend-board.png) |
| UI-23 | Selected crew use a three-column phone grid and complete names; desktop retains its wider row. | [Screenshot](screenshots/ui-audit-fixes/builder.png) |
| UI-24 | Stats are labelled two-by-two cells with readable values and spacing. | [Screenshot](screenshots/ui-audit-fixes/stats.png) |
| UI-25 | Crew Details is a 44px footer action; removal acts through the full slot, with an inset SVG cross mark. | [Screenshot](screenshots/ui-audit-fixes/stats.png) |
| UI-26 | Shared-card quantity controls are 44px and separated from the copy-count dots. | [Screenshot](screenshots/ui-audit-fixes/quantities.png) |
| UI-27 | The small builder footer gives its summary the full width and places Save underneath instead of squeezing the counts. | [Screenshot](screenshots/ui-audit-fixes/builder.png) |
| UI-28 | The In use badge has a reserved header lane above the crew artwork. | [Screenshot](screenshots/ui-audit-fixes/saved-decks.png) |
| UI-29 | Deck Edit, Copy, Delete and starter-copy actions have 44px height and a 44px minimum width. | [Screenshot](screenshots/ui-audit-fixes/saved-decks.png) |
| UI-30 | Deletion has a named warning, a separate Delete deck action, and a Keep deck cancel action. | [Screenshot](screenshots/ui-audit-fixes/delete.png) |
| UI-31 | Family ribbons use fitted sans-serif text and allow complete names such as Rimebound and Bramblefolk. | [Screenshot](screenshots/ui-audit-fixes/ribbon.png) |
| UI-32 | In-match personal cards use the effective engine cost and explicitly show the printed cost and Prefabrication discount. | [Screenshot](screenshots/ui-audit-fixes/cost.png) |
| UI-33 | Building power/status displays Under construction, Powered Circuit or Disconnected as applicable, in a fitted readable style. | [Screenshot](screenshots/ui-audit-fixes/building.png) |
| UI-34 | Selected spell panels show full rules by default, with readable type and scrolling for unusually long text rather than ellipsis. | [Screenshot](screenshots/ui-audit-fixes/spell.png) |
| UI-35 | Hand cards have a real minimum width, whole-word names, larger effect/owner text and horizontal scrolling instead of shrinking type. | [Screenshot](screenshots/ui-audit-fixes/hand.png) |
| UI-36 | Enlarge opens a pannable board with touch-sized hexes (about 50 by 56px at 320px). Focus stays within that view; Escape fits the board and a target tap returns to the normal confirmation controls. | [Screenshot](screenshots/ui-audit-fixes/enlarged.png) |
| UI-37 | Tablet hand spans the full layout width, and cards keep whole words at a minimum readable width. | [Screenshot](screenshots/ui-audit-fixes/tablet.png) |
| UI-38 | Tablet card faces fit the hand height; lower card details stay within the viewport. | [Screenshot](screenshots/ui-audit-fixes/tablet.png) |
| UI-39 | Short landscape keeps the complete board, turn controls and a horizontally scrollable hand in one viewport; Enlarge is available for precise targeting. | [Screenshot](screenshots/ui-audit-fixes/landscape.png) |
| UI-40 | Ready reserves show their full deployment health in the sidebar; permanently lost crew still show zero. | [Screenshot](screenshots/ui-audit-fixes/confirm.png) |
| UI-41 | Lessons and beginner guidance allocate a readable hand height instead of flattening cards into strips. | [Screenshot](screenshots/ui-audit-fixes/lesson.png) |
| UI-42 | Puzzle guidance wraps onto complete lines, preserving the entire teaching sentence. | [Screenshot](screenshots/ui-audit-fixes/lesson.png) |
| UI-43 | Help has one return action and a compact row of three shorter learning actions, freeing reading space. | [Screenshot](screenshots/ui-audit-fixes/rules.png) |
| UI-44 | Home-opened rules say Back to home; match-opened rules say Back to game. | [Screenshot](screenshots/ui-audit-fixes/rules.png) |
| UI-45 | Replay, journal, friend and puzzle chooser dialogs use the shared navy reading surface. | [Screenshot](screenshots/ui-audit-fixes/replay.png) |
| UI-46 | Modal, card-sheet, keyword, selection-cancel, enlarged-board and installation-tip closes use the same inset SVG and safe target geometry. | [Screenshot](screenshots/ui-audit-fixes/keyword.png) |
| UI-47 | Empty journals say No orders recorded yet in readable text for either objective. | [Screenshot](screenshots/ui-audit-fixes/journal.png) |
| UI-48 | Confetti is hidden when animations or system reduced-motion preferences are off, preventing frozen dashes. | [Screenshot](screenshots/ui-audit-fixes/result.png) |
| UI-49 | Compact result layouts keep both Another match and Watch replay visible, including short portrait and landscape screens. | [Screenshot](screenshots/ui-audit-fixes/result-landscape.png) |
| UI-50 | Username guidance consistently states the 3–20 limit and allowed letters, numbers, hyphens and underscores. | [Screenshot](screenshots/ui-audit-fixes/account.png) |

## Verification

- All 265 Node tests pass.
- `ui-audit-fixes-browser` passes hosted-static and offline at 320×568, 390×844, 768×1024, 844×390 and 1365×950. Checks include label/viewport geometry, 44px inset crosses, whole names, card sizing, explicit deck deletion, paid home rules, effective spell costs, construction status, board focus/targeting and result actions.
- Spotlight, native mouse/touch hold inspection, keyword help, Rimebound controls, workshop, crew inspection, cycle, deploy tray and six-size layout checks pass.
- Home browser checks pass for deck management, chosen-deck persistence, custom setup and local account/deck sync.
- Local friend rooms verify create/join/readiness, home-deck defaults, long names, the North reserve tray, room-code display, pause and results. Only disposable local rooms were used.
- Atomic PWA update/reload/offline/failed-install rollback preserves exact saves. Both standalone files are rebuilt and byte-identical.
- An emulated iPhone user agent verifies the installation-tip cross. Physical phone safe areas and real software keyboards were not available for direct inspection.

The keyword popup and hold handler also avoid cancelling useful interactions because an unrelated pane or a delayed focus scroll moved. Real outside scroll/drag gestures still dismiss or cancel as appropriate.

## Additional cross examples

[Installation tip](screenshots/ui-audit-fixes/install.png) · [Crew inspection](screenshots/ui-audit-fixes/ribbon.png) · [Pause after scrolling](screenshots/ui-audit-fixes/scroll.png) · [Keyword explanation](screenshots/ui-audit-fixes/keyword.png)
