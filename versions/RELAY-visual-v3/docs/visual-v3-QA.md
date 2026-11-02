# Version 3 visual verification

All review contexts use disposable browser storage. No screenshots or test runs write to the original local project or the preserved Claude source.

## Before captures — November 1, 2026

The reference screens are in [screenshots/visual-v3](screenshots/visual-v3/README.md). Both sources are captured at **320×568, 390×844, 768×1024 and 1365×950**.

- **before-main:** exact preserved GitHub source at `df70bc68d9f15335bbb3b837b0af49d87c561347` (`backup/claude-before-visual-v3`).
- **before-local:** exact original local Codex files, preserved by `backup/codex-local-before-visual-v3` at `dd8d8f2e71c5e86738a466bf4dbfc78eacf3a4dc` plus the complete disk backup described in `VERSION-RECOVERY.md`.
- Both use seed `314159` and the same legal Circuit midgame: four crew on South's side, Pylon under construction, one reserve per side, six available energy and exactly five cards. Their content fingerprint is `1542e9d7`.
- Each source's own engine creates and validates the fixture. The runner serves the exact source bytes through a read-only browser route, including that source's CSS and art. It does not combine runtime files between versions.
- Baselines record actual viewport and dialog geometry without asserting that earlier designs meet Version 3's visual criteria.

### Established baseline

- `npm test` on preserved GitHub main: **265 passed, 0 failed**.
- `ui-layout-browser.cjs` against exact preserved GitHub main bytes: **all six sizes pass** (320×568, 360×640, 390×844, 768×1024, 844×390, 1365×950).
- Both four-size baseline screenshot runs: **no JavaScript page errors**.
- Baseline logs are in the ignored `artifacts/baseline-main-node.log` and `artifacts/baseline-main-layout-immutable.log`.

### Running the review

Use PowerShell from the Version 3 directory:

```powershell
$env:RELAY_TEST_BROWSER = 'chrome'
node tests/visual-v3-browser.cjs --label=after
```

The installed Chrome browser works in this environment. Edge fails before page load because its first-run COM service is unavailable to the sandbox; this is a launcher limitation, not a game failure. Other machines can use the browsers described in `TESTING.md`.

The script captures 24 screens at each size: home, match, selected card, confirm, reserves, crew abilities/stats/about, general, building, card inspection, pause, four help views, keyword explanation, factions, faction crew, faction inspection, decks, deck builder, custom match and results. It records geometry in JSON and checks reachable controls, viewport bounds, five-card hand, separate energy/End turn, exact save preservation during inspection, bold-only keyword styling and browser errors. Actual rendered images must also be visually inspected.

To repeat immutable baseline captures:

```powershell
node tests/visual-v3-browser.cjs --label=before-main --baseline --source=../RELAY-claude-v1/dist
node tests/visual-v3-browser.cjs --label=before-local --baseline --source=C:/Users/danie/OneDrive/Documents/RELAY-Core-Tactics/dist
```

For an iterative single-size review, append `--sizes=390x844`. For generated standalone verification, append `--offline`; the runner then asserts that no HTTP requests occur. The static route only supplies actual files; account and online integration tests must use the real local server.

For motion verification, run `node tests/visual-v3-browser.cjs --label=motion --motion-check --sizes=390x844`. This performs a real Move, pauses the actual Web Animation at its lifted midpoint for inspection, verifies the landing and exact engine result, then undoes it and repeats with Smooth animations disabled. The disabled run must have the same command/payment result and no movement animation.

## Final visual results

- **96 final screenshots**, covering all 24 screens at each requested size: no JavaScript page errors or geometry failures. Reports and final screenshots are in the gallery.
- **Motion at 390×844:** real lifted Move midpoint, landing, exact energy/state result, Undo and disabled-motion repeat all pass. The disabled preference creates no movement animation.
- **Standalone visual review at 390×844:** all 24 screens pass, with no HTTP requests. Screenshots/report are in ignored `artifacts/visual-v3-offline/`.
- **Hosted static browser regressions:** `ui-layout`, `card-controls`, `crew-info`, `keywords`, `hold-inspect`, `deploy-tray` and `spotlight` all pass. Layout covers six sizes and eight-card overflow; spotlight completes both tracks at four sizes; hold tests include native mouse/touch, drag cancellation and release-tap safety.
- **Offline browser regressions:** the same seven suites all pass against the final generated standalone. This includes both complete spotlight tracks at all four sizes, native phone holds, full keyword help, reserve deployment, card cycling and the six-size layout matrix.
- During iteration, the layout suite caught an eight-card hand shrinking below its established 50px minimum. The responsive hand rule was corrected to retain readable widths and horizontal scrolling; the full six-size rerun passes. This was a new regression found and fixed before delivery.
- Actual images were inspected across phone/tablet/desktop matches and representative home, card, crew, pause, result and workshop screens. The second visual pass reduced the short-phone deployment tray and recovered battlefield space; selecting a card on the shortest phone gives its complete effect and caster controls the reading area.

Per-suite logs use `artifacts/v3-<suite>.log` and `artifacts/v3-<suite>-offline.log`. Broader engine, server, PWA and standalone bot results are recorded in the project's main testing notes.

## Scope and limits

Browser QA uses desktop Chromium with simulated touch viewports. It supplements engine, tutorial, online and other existing regression suites. Physical iPhone/Android testing and Safari performance require real devices. The script deliberately selects confirmation-on in its disposable context to review the preview controls; it does not change the shipped first-tap default or user preferences.
