# Testing

## November 17 — v0.15 pacing, record, arenas and daily battle

- `npm test`: 286 pass. New `tests/extras.test.mjs` covers record settling (once per match, streaks, titles, fastest Assault win, saved-record cleanup), the match story replayed from a real bot match, the rival-turn recap, concession ownership, three-arena progression and the daily battle (same matchup for everyone on a day, legal decks, varied days, daily streak and lapse). `arena.test.mjs` expects three clears to earn the first badge and open Arena 2.
- `tests/arena-browser.cjs` now passes hosted and `--offline` at 1365, 390 and 320. It had been failing before this work on a stale loss-text check, its finishing-blow fixture assumed crew start on the board (paid deployment starts them in reserve), and it looked for Leave replay without opening the replay menu. It also checks the "Open The Tool Shed" step after the first arena.
- Full browser run: the same 24 of 34 suites pass as on the v0.14 baseline (arena-browser now also passes). The other failures were all present before this work: assault, balance, factions, fullscreen, infrastructure, input-shortcuts, mobile-panels, pacing (old fixtures and wording) and phase-gate (expects a second server on port 4182). `hold-inspect-browser.cjs --offline` passes.
- Screens checked at 390×844, 844×390, 1365×768 and 1440×900: result summary and rematch, account record card, home arena row, three-arena page with a folded finished arena, daily battle card and match, selected-card panel, desktop deploy tray, pause preferences with Music.

## November 8 — v0.14 simplification

- npm test: 279 pass, including 14 new simplification tests. Coverage includes actual-health Drain, Counterfire loop/range/knockout safety, Contagion spread/caps, Advance/core pickup/Root/traps, enemy swaps, printed shield sharing, retired resource/family side effects, saved-deck completion and exact replay. Existing all-card tests verify reachable legal actions and invariants for every card in both modes.
- Hosted: simplification, ui-layout, keywords, crew-info, hold-inspect, deployment, deploy-tray, spotlight, workshop, home/account sync, rimebound, online and multiplayer-layout pass. Multiplayer uses real two-browser rooms, both seats/objectives and six screen sizes; holds do not deploy, Crew/Cards switching keeps the frame stable, authoritative turns and North reconnect work.
- Standalone: simplification, keywords, spotlight and offline-browser pass. The offline bot suite verifies no HTTP requests or page errors; both release files are identical. Browser checks use Edge with phone emulation, not a physical installed phone.
- Eight Very Easy paid-deployment selfplay matches, across all four factions in both objectives, preserve invariants and replay exactly. This is an integration sample, not evidence of faction balance or strong Heist play. See docs/simplification-selfplay-results.json for the content fingerprint, commands and outcomes.
- Older historical browser-suite failures are documented below; this entry claims only the named checks. The delegated visual pass also checked pacing, cycle, returns, tutorial, cards-crosses, friend-entry, bot and action-confirmation before the rules migration. Cache relay-v4-storybook-20.

## November 5 - Multiplayer frame and shared deployment/card tray

- `npm test`: 265 passed.
- `multiplayer-layout-browser`: real rooms, both seats in Assault and Heist at 320x568, 390x664, 390x844, 430x932, 844x390 and 1365x950. Every playable hex stays within the frame, Crew/Actions toggling preserves board geometry, Cycle retains a 44px target, and mouse/native-touch reserve holds do not deploy. Drag cancellation, selection cancellation, one authoritative deployment, turn changes, North reconnect, all-deployed status, preserving a selected board unit and per-side pass/play panel memory pass.
- `online-browser`: authoritative moves from both seats, private hands, perspective, reconnect, offline retry and concession pass.
- `deployment-browser` and offline `deploy-tray-browser`: prices, lives, chosen hexes, paid deployment/returns, permanent loss, save/reload, hold info and bottom-tray clearance pass.
- `ui-layout-browser`: all six phone/tablet/landscape/desktop sizes pass, including horizontally scrolling extra draws.
- `spotlight-browser` hosted and offline: all four sizes pass, including holding the highlighted reserve without advancing the lesson. `hold-inspect-browser`, `keywords-browser` and `rimebound-browser` also pass at desktop, 390px and 320px.
- Final standalone checks: `offline-browser` runs a real bot reply with no network requests; `hold-inspect-browser --offline` and `deploy-tray-browser --offline` pass at all three widths. Cache `relay-v4-storybook-16`; both release copies are identical.
- Captures are in ignored `artifacts/multiplayer-*.png`. Desktop browser mobile emulation is used; a physical installed phone was not available.


## UI audit loop (November 5, 2026)

- `npm test` 265 pass. Browser suites passing: ui-layout, cards-crosses, keywords, deployment, deploy-tray, rimebound, ui-audit-fixes (now including its tablet Confirm check), hold-inspect, action-confirmation, spotlight, tutorial, workshop, cycle, returns, crew-info, pacing, bot, pwa, offline, home, online, friend-entry.
- Tests updated for new behaviour: concede confirmation (`#confirm-concede`), Reserves Deploy then choose a hex, rival reserves show status instead of a Deploy button, deck slots open a sheet before Remove, blocked + buttons use aria-disabled, faction rules folded behind `.faction-rules summary`, account username error under the field, online waiting-player card hold.
- Unchanged pre-existing failures: arena, assault, balance, factions, fullscreen, infrastructure, input-shortcuts, mobile-panels, phase-gate (fullscreen confirmed failing on the earlier v4 snapshot too).

## Version 4 follow-up: theatre home and deck showcase (November 3, 2026)

- `npm test`: 265 pass. Hosted-static and offline: `keywords-browser`, `ui-layout-browser` (includes the 320×568 check that the whole home fits above navigation), `spotlight-browser`. Hosted: `hold-inspect`, `rimebound`, `cards-crosses`, `crew-info`; `home-browser` against a real server.
- Pre-existing failures are unchanged (see the Version 4 entry below).

## Version 4: Storybook backyard (November 3, 2026)

- Built on production `e37bdd2`; presentation only. `npm test`: 265 pass.
- Pass hosted-static and offline: `spotlight-browser`, `keywords-browser`, `rimebound-browser`, `hold-inspect-browser`, `ui-layout-browser` (320×568 to 1365×950). Hosted: `cycle`, `deploy-tray`, `crew-info`, `action-confirmation`, `tutorial`, `workshop`, `deployment`, `returns`, `pacing`, `cards-crosses` (all nine sizes), `bot`. `home-browser` passes against a real v4 server (`RELAY_TEST_URL=http://127.0.0.1:4178/`, needed for account sync).
- `ui-audit-fixes-browser` passes 320×568 and 390×844, then fails on the tablet Confirm border check, the same pre-existing failure as production.
- `arena`, `assault`, `board-input`, `factions`, `infrastructure`, `input-shortcuts`, `mobile-panels`, `phase-gate` and `balance` browser suites fail identically on unchanged production `e37bdd2`. These are pre-existing, not introduced by v4.
- Both standalone copies rebuilt and byte-identical. Cache `relay-v4-storybook-1`. Screenshots: `docs/screenshots/storybook-v4/`.

## Cross rollback and complete hand (October 31, 2026)

- Scope is only the owner's requested original crosses and hand-card clipping correction. No further general UI repairs. The previous all-50-resolved claim below is historical and was rejected by the owner.
- `cards-crosses-browser.cjs` passes hosted-static and offline at 320×568, 360×640, 390×664, 390×844, 430×932, 768×1024, 844×390, 1365×768 and 1365×950. Every normal hand card fits both the hand and viewport, with no card-face content overflow. Phone checks include beginner tips on/off. Original pause/help/keyword crosses close and reopen successfully; an emulated iPhone checks the original installation-tip cross.
- `npm test`: 265 pass. Hosted `action-confirmation-browser` passes both sizes for first-tap behavior, confirmation, pending-order safety and persisted settings. Both standalone files are rebuilt and byte-identical; cache is `relay-v41-restore-crosses-hand-fit`.
- The broader `ui-audit-fixes-browser` passes its 320px and 390px cases but still reports tablet Confirm summary overflow. This remains outside the requested cards/crosses scope; the broader UI is not claimed fixed. No physical-device verification.
- [Phone hand](docs/screenshots/cards-crosses/hand-390.png), [small phone hand](docs/screenshots/cards-crosses/hand-320.png), [landscape hand](docs/screenshots/cards-crosses/hand-landscape.png), [restored pause cross](docs/screenshots/cards-crosses/pause-390.png).

## Complete UI audit repairs (October 31, 2026)

- All 50 original observations are resolved in [the repair checklist](docs/UI-AUDIT-FIXES.md), with after screenshots. The original audit below records the earlier state.
- `npm test`: all 265 pass. `ui-audit-fixes-browser.cjs` passes hosted-static and offline at 320×568, 390×844, 768×1024, 844×390 and 1365×950. It checks text/viewport geometry, 44px inset close controls, whole crew names, card/quantity/tool sizing, explicit cancellable deck deletion, paid home rules, effective personal spell costs, construction status, enlarged-board focus/targeting and both result actions. An emulated iPhone checks the installation-tip cross.
- Spotlight passes hosted and offline at four sizes. Hosted native mouse/touch hold, crew inspection, keyword navigation, Rimebound, workshop, cycle, deploy tray and six-size layout suites pass. Hold tests wait for the target to enter view before pressing. Home checks use the new explicit delete/cancel flow. Actual-gesture dismissal prevents delayed focus scrolling from closing nested keyword explanations or unrelated pane movement from cancelling holds.
- Home browser checks pass, including deck deletion, chosen-deck persistence, custom setup and local account/deck sync. A disposable local friend server verifies create/join/readiness, current-home-deck defaults, long player names, North reserves, room-code display, pause and results. No production room/account changes. Physical phones and real software keyboards were not available.
- Atomic PWA update/reload/offline/failed-install rollback checks preserve exact saves. Cache: `relay-v40-ui-audit-fixes`, including `ui-layout.css`. Both standalone files are rebuilt and byte-identical. Hosted browser suites use the existing exact-byte local route; offline suites use the standalone file with networking disabled.

## Pause heading and UI audit (October 31, 2026)

- Visually verified the heading fix at 320×568, 390×844 and 1365×950. Negative margins had placed its glyphs above the modal's scrollport; the separate close-icon clipping is recorded as UI-01 and remains unchanged.
- The audit inspected 89 screenshots across five viewports, local friend-room flows, both match objectives, menus, deck building, inspections, lessons, replays and results. [The report](docs/UI-AUDIT-2026-10-31.md) keeps 50 open findings separate from the single implemented heading fix. Physical-device and soft-keyboard behaviour were not tested.
- `npm test`: all 265 pass. `action-confirmation-browser` passes hosted-static and offline at 390×844 and 1365×950. Heading geometry and screenshots pass at 320×568, 390×844 and 1365×950. Both standalone copies are rebuilt and byte-identical; cache is `relay-v39-pause-heading`.

## First-tap default (October 31, 2026)

- Applied on latest GitHub main `060927a`, preserving the newer cycle control, settings and button styling. `npm test`: all **265 tests pass**; app syntax validation passes.
- `action-confirmation-browser` passes hosted-static and offline at 390×844 and 1365×950. Missing preferences default off; first target taps commit once and spend energy; undo restores the state; pending orders remain safe when toggling; both saved choices survive reloads. Preview-focused fixtures now enable confirmation explicitly.
- Both standalone builds are rebuilt and byte-identical. Cache: `relay-v38-first-tap-default`. Browser checks use installed Chrome and the existing exact-byte static route.

## Optional action confirmation (October 30, 2026)

- `npm test`: all **264 tests pass**, including eight new actual UI-source / real-engine cases in `tests/action-confirmation.test.mjs` for default previews, immediate movement, invalid targets, tutorial confirmation, pending-order safety, chosen-hex paid deployment, paired Phase Gates and target-free self spells. App syntax validation passed.
- The five requested browser suites pass in hosted static UI **and offline**: `spotlight-browser`, `keywords-browser`, `hold-inspect-browser`, `deployment-browser` and `ui-layout-browser`. Spotlight completes both tracks at all four sizes; keywords and hold/deployment cover desktop and phones; layout covers all six sizes through 320×568 and 844×390.
- New `node tests/action-confirmation-browser.cjs` and `--offline` pass at **390×844 and 1365×950**, checking the default preview, saved toggle, pending-order safety, hidden Confirm, first-target movement/payment, persistence after reload and re-enabled confirmation. [Before/after screenshots](docs/screenshots/optional-confirmation/README.md) cover play and pause/Preferences at both sizes, with additional offline captures. No page errors.
- Both standalone copies were rebuilt with the actual project builder from current source, including Claude's latest all-faction art, and are byte-identical (Git blob `fbe9fa8ac6c0f0b794ac5217e69b8da1b637f1ae`). Cache: `relay-v29-optional-confirmation`. No engine, content, bot, art or stylesheet changes.
- Verification used an isolated copy checked against every non-screenshot blob on latest GitHub parent `8c87d29`; no unexpected source differences remained. The shell launcher had an invalid sandbox-path configuration, so the recovered JavaScript runtime launched the real Node/npm commands. Browser tests used the existing opt-in exact-byte local route and the installed system Chrome executable via a temporary launcher preload; assertions and published browser runtime were unchanged. Cloudflare deployment is checked separately after publication.
## Integrated redesign and latest Claude source (October 30, 2026)

- Merged all six remote commits through `932b9ff730128fd04dc0de58d4ac641cd66baeee`, retaining Claude's deploy tray and chosen-hex deployment, crew hero/lives, bold-only keyword deduplication and compact-label exclusions, paid tutorial and bot deployment-search calibration. No additional rule changes were introduced by the redesign.
- `npm test`: all 252 cases pass. Hosted static UI and standalone checks pass for `spotlight-browser`, `keywords-browser`, `hold-inspect-browser`, `deployment-browser`, `ui-layout-browser`, `crew-info-browser`, `deploy-tray-browser` and `rimebound-browser`. The layout suite passes all six sizes, including 320x568 and short landscape 844x390. Spotlight completes both tracks, including the new paid-deployment lesson, at all four sizes.
- Extended `deploy-tray-browser --offline` with a real standalone file URL, offline browser context and zero-HTTP assertion; all existing price, lives, glow, chosen-hex, cancellation and reserve-info assertions remain. `bot-browser --offline` passes both sizes with every difficulty, both objectives and actual worker replies.
- Both offline copies are rebuilt and byte-identical (SHA-256 `BE62672624A0DD7286ADC5A1006704FA1924CAD94CE754DD5AF5FE6478818166`); active cache is `relay-v23-match-redesign-bold-keywords`. The existing exact-byte localhost routing is only a transport workaround for this restricted runner; no API is emulated or assertions weakened. Logs are in ignored `artifacts/merge-verify-*.log`.
- The GitHub integration is now connected and the latest remote source has been retrieved and merged. Terminal Git metadata/DNS restrictions still apply, so publication uses the connected Git data API with a non-forced expected-head update. These test notes do not claim that the branch update or Cloudflare deployment has already completed.

## Bold-only keyword help (October 30, 2026)

- Preserved the owner's requested Claude styling: interactive keyword text stays bold, without dotted borders or underlines. Tap, keyboard activation, nested explanations, focus outlines and complete ability descriptions remain available. UI prompts now refer to bold keywords.
- `npm test`: 252 pass. `keywords-browser.cjs` and `--offline` pass at 1365x950, 390x844 and 320x568. Added computed-style checks for bold text with no border/underline in the home screen and crew details, alongside the existing interaction and exact-save checks.
- Both offline copies rebuilt and byte-identical. Release cache is `relay-v19-bold-keywords`. All 38 after screenshots in the match comparison were refreshed, retaining the 38 original before screenshots; capture geometry checks pass for Assault and Heist at both requested sizes.
- Initial verification history, before the GitHub connection: terminal publication was blocked by `.git/index.lock` permissions and unavailable GitHub DNS. The integration verification above supersedes that earlier connection state.

## Match screen and mobile sheets (October 30, 2026)

- Presentation only: the engine, content fingerprint, deck rules, save keys, board art, deployment prices and turn rules are unchanged. The match uses quieter night surfaces, the existing display face for titles, DM Sans labels/body, a single guidance line, gold End turn/Confirm actions and workshop-style personal-card gold bands.
- Portrait phones retain one screen, including 320x568. Energy and End turn now live in the bottom dock, clear of board tiles. Desktop keeps the complete hand visible; short desktop windows can scroll. Existing spotlight geometry, hold inspection, keyword focus/navigation, return trays and North-seat board projection remain intact.
- Pause/results/card details are bottom sheets on phones. How to play, unit/general/building info and Reserves are full-screen pages. Full-screen overlay clipping prevents focus-induced background scrolling from dismissing keyword explanations; reading content still scrolls normally. Delayed modal autofocus respects a keyword or control the user has already focused, and cannot focus a replacement dialog.
- `npm test`: all 252 cases pass. Hosted and standalone checks pass for `spotlight-browser`, `keywords-browser`, `hold-inspect-browser`, `deployment-browser`, `ui-layout-browser`, `crew-info-browser` and `returns-browser`; hosted `rimebound-browser` also passes. The layout suite covers 320x568, 360x640, 390x844, 768x1024, 844x390 and 1365x950. Standalone `bot-browser` verifies real replies from all five profiles in both modes, persistence and zero HTTP requests.
- [Before/after screenshot index](docs/screenshots/match-redesign/README.md): 76 captures, covering 19 views at both 390x844 and 1365x950 before and after. Includes both objectives, Confirm, pause, all four help tabs, crew/general/building/card inspection, reserves, tutorial/lesson pause and results. `node tests/match-design-captures.cjs after` and `--heist` reproduce the final set with viewport, sheet-anchor, hand and action geometry assertions.
- Both standalone copies are rebuilt and byte-identical. `dist/sw.js` caches both new stylesheets as part of release `relay-v18-match-sheets`.
- Environment: headless Chrome with touch simulation. This restricted runner cannot connect to localhost, so hosted static UI suites use opt-in `RELAY_TEST_LOCAL_ROUTE=1` to serve exact `dist/` bytes at the normal origin; no API is emulated and assertions are unchanged. The capture tool accepts `RELAY_CAPTURE_LOCAL_ROUTE=1`. Offline tests use the real standalone file with networking disabled. Physical phone testing and live production verification remain unverified.
- Initial verification history, before the GitHub connection: the original checkout's `.git` was read-only and fetching/pulling using a writable metadata copy could not resolve `github.com`. The integration verification above records the later connected publication workflow.

## Tutorial deployment and paid-mode bot calibration (October 29, 2026)

- `npm test` 252 pass. `tests/tutorial.test.mjs` follows the core track under paid deployment (Volt in reserve, deploy step 14 to (−2,3), real energy each step) and the prepared buildings track.
- `spotlight-browser` (+`--offline`) completes both lessons at four sizes through the new deploy step. `bot-browser` (+`--offline`), `deployment-browser`, `deploy-tray-browser`, `pacing-browser`, `pwa-browser` pass. `deployment-browser --offline` failed once at a reload step in a pass-and-play match and passed on rerun (timing flake; no bot involved).
- Bot calibration in paid matches: see AI.md (`tests/deployment-calibration.mjs`).

## Deploy cards and crew info (October 29, 2026)

- New `node tests/deploy-tray-browser.cjs` at 390×844, 320×568 and 1365×950: every reserve is a deploy card with the right price and two lives, affordable cards glow, the tray stays clear of the board and fits the width, unaffordable taps explain why, a tap lights exactly the free home hexes, choosing the last (non-default) hex deploys there with the right energy, a second tap cancels, and a reserve's crew info shows "In reserve · 2 lives" with full health.
- `deployment`, `crew-info`, `returns`, `workshop`, `ui-layout`, `hold-inspect`, `keywords`, `rimebound`, `home`, `spotlight`, `tutorial`, `pacing`, `board-input`, `friend-view`, `bot`, `pwa`, `offline` browser suites pass; `npm test` 252 pass.
- Failing on the v0.13 commit before this change, not caused by it: `assault-browser` and `infrastructure-browser` (expect old crew-info text such as "3 HEALTH · MOVE 1" / "Far Seer · EVOLVED"), `online-browser` (waits for `#online-invite`), `arena-browser` (fixture sets `jabUsedTurn` on a unit that now starts in reserve).

## Paid crew deployment and inspection (October 29, 2026, v0.13.0)

- `npm test`: all 252 cases pass. New deployment coverage verifies all 57 prices, affordable openings for all 29 starters, general-only Assault starts, empty Heist reserves, authoritative energy charges, home-space fallback and total blockage, invalid-action immutability, exact next-turn eligibility, no free returns, one paid return, permanent second KO, status clearing, replay/save fidelity, all five bot openings, and exhausted-crew endgames. Friend-room tests cover deployment authorization, server prices, private previews and duplicate-request safety.
- `deployment-selfplay.mjs`: four selected paid matches finish across both objectives and starting seats, using all four factions. All 791 commands preserve invariants and all four replays match exactly. The runs exercise 28 first deployments, 17 paid returns, 30 knockouts and 11 permanent losses. Results are in `artifacts/deployment-selfplay.json`; these are correctness examples, not broad balance evidence. Individual prices remain initial playtest values.
- Browser checks pass for paid deployment/redeployment, waiting and permanent states, separate unit/spell prices (including Architect's discount), save/reload and full-health/status reset at 1365px, 390px and 320px. Crew inspection checks verify labeled stats, complete spells, keyword help, long names and general layouts. The overall layout suite passes 320×568, 360×640, 390×844, 768×1024, 844×390 and 1365×950.
- Native mouse/touch hold checks pass for hand cards and selected-card previews, units, generals and buildings, including drag/cancel/release safety, normal keyword taps, pending orders, exact saves and tutorial veils. Keyword and Rimebound suites pass all three desktop/phone sizes. Guided lessons retain their prepared boards and pass hosted and standalone checks.
- Crowded classic return trays pass all 12 combinations of mode, viewer seat and desktop/phone size: all eight countdowns visible, complete roster, keyboard access, inspection and exact saves, with no board overlap. Normal matches use the same compact tray for paid reserves, costs and permanent losses.
- Both friend browser suites pass, including paid deployment and real movement from both seats, opposite perspectives, private hands, North reconnect, request retry, concession, Heist reserves and solo-save preservation. PWA update checks pass complete-release replacement, offline reload, failed-install rollback and exact save preservation.
- Both standalone copies are rebuilt and byte-identical. Offline deployment, crew-info, crowded-return, hold-inspection and spotlight suites pass with networking disabled; a separate standalone check verifies a real bot reply and five-card refill with zero HTTP requests. Installed-app release cache: `relay-v17-deployment-and-workshop`.

Browser checks use headless Edge with simulated phone sizes and touch. Physical phone testing remains unverified. The content fingerprint changed; start a new match after updating. Saved deck lists remain compatible.

## Deck workshop redesign (October 29, 2026)

- New `node tests/workshop-browser.cjs` at 390×844 and 1280×800: empty faction start, general fixed, crew picks add gold personal spells that are not removable slots, personal sheet names the owner, shared sheet adds copies and caps at two, + fills to 14, footer/average energy, removing shared and crew slots, save to Decks.
- `ui-layout-browser` (and `--offline`) now checks the workshop card grid, footer clearance and the card sheet instead of the old rows. `assault`, `rimebound`, `infrastructure`, `keywords`, `home`, `spotlight`, `hold-inspect`, `bot`, `pwa`, `offline`, `arena` and `online` browser suites pass. `npm test`: 239 pass.
- Pre-existing, not from this change: `factions-browser` (expects 12 crew per faction) and `fullscreen-browser` (expects "Rimebound" in the Battle tab text, hidden on short screens by the later overlap fix) fail identically on the previous commit.

## Friend match perspective (October 29, 2026)

- Each online seat now sees its own army and general/crew panel at the bottom. The North guest's hex-to-screen projection rotates by 180 degrees while unit art, text, hit targets, effects and buildings remain upright and aligned with canonical room coordinates. Solo/pass-and-play behavior and existing room records are unchanged.
- `online-browser` checks both starting armies and panels, opposite projections, upright units, desktop/390px/320px views, real moves from both seats, exact shared board positions, turn changes, guest refresh/reconnect, offline retry, concession and returning to the normal solo view.
- `friend-entry-browser` checks the same perspectives in Core Heist, including code-based guest reconnect and preserving the host's solo save. View assertions wait for the real movement transitions to settle.
- All 239 Node tests pass. Spotlight tutorial, hold inspection (hosted and offline), keywords, Rimebound controls and atomic PWA update/save-preservation checks pass. Both standalone copies are rebuilt; release cache: `relay-v15-friend-perspective`.

## Cloudflare migration (October 29, 2026)

- All 236 existing Node cases pass; three added SQL storage cases pass for independent namespaces, conditional insert, stale updates and monotonically increasing versions.
- `friend-entry-browser` and `home-browser` pass against Wrangler's local Worker with the real D1 adapter, including phone room-code entry, reconnect, account creation/sign-in, and deck sync.
- `online-browser` passes against the local Cloudflare runtime: two seats, private hands, move/turn sync, refresh/reconnect, offline request retry and concession. This caught a Cloudflare `index.html` redirect interfering with cached navigation; using the cached root response fixes it.
- `pwa-update-browser` passes with cache `relay-v14-cloudflare-refresh`, preserving exact saves through updates, offline reload and failed-install rollback.
- Live Cloudflare verification: `friend-entry-browser`, `online-browser` and `home-browser` pass against https://relay-core-tactics.daniel-polonsky22.workers.dev/. Both service health endpoints return 200 with the current rules fingerprint. Cloudflare built and published commit `4065348` successfully. The public Worker URL is enabled, with D1 and static asset bindings attached.
- Migrated all three legacy Netlify room records unchanged and verified the D1 record count. The legacy account store reports no files. Existing per-browser saves cannot move across origins automatically; the old site/data remain intact.

## UI layout fixes (October 29, 2026)

- Reserved close-button space in inspection/faction/workshop/help dialogs; moved held-unit/building faction labels above their portrait rows. Long names remain within the dialog.
- Scaled End turn's arrow to its circle; separated desktop energy from End turn; bounded turn banners, phone toolbar, card titles and effect chips.
- Fixed narrow arena encounter columns, faction/crew grids, friend-room form inputs, custom-match choices, workshop building descriptions and Save deck wrapping.
- Extra drawn cards keep a readable width and scroll horizontally on phones. Expanded order descriptions scroll within the dock while Confirm/Cancel stay outside it. Building descriptions now expand on tap, and building menus omit crew-only actions.
- `npm test`: all 236 cases pass. `ui-layout-browser.cjs` checks 320×568, 360×640, 390×844, 768×1024, 844×390 and 1365×950, including eight-card hands, dialog/arrow bounds and real navigation.
- `hold-inspect-browser.cjs`, `spotlight-browser.cjs`, `keywords-browser.cjs`, `rimebound-browser.cjs`, `arena-browser.cjs`, `friend-entry-browser.cjs` and `home-browser.cjs` pass. Home/accounts were checked with a fresh current server; the previously running server did not serve the current account API.
- Updated the stale `mobile-panels-browser.cjs` tutorial fixture to v2's buildings track and spotlight controls. All 11 building action menus, expanded descriptions, actor selection and inspection pass at 320×568, 360×640 and 390×844.
- Rebuilt both standalone copies. Installed-app cache: `relay-v12-ui-layout-fixes`. No rules, content fingerprints or save keys changed.
- Offline layout and native hold checks pass; the offline bot completes its reply with no network requests. `pwa-update-browser.cjs` verifies complete-release updates, the update notice, offline reload, failed-install rollback and save preservation.

## Friend-room release (0.12.1, October 29, 2026)

- `npm test`: all 236 cases pass.
- `node tests/friend-entry-browser.cjs`: visible friend entry at 320×568 and 390×844, Custom match entry, create/code join, invalid and lowercase codes, two-player Heist start, reconnect, and exact solo-save preservation pass.
- `node tests/pwa-update-browser.cjs`: complete release update, visible update notice, offline use, failed-install rollback and exact save preservation pass. Release cache: `relay-v11-friend-rooms-release`.
- Both standalone release copies were rebuilt from the current source and match the checked-in copies.
- Publication blocker observed in the Netlify dashboard: production deploys are paused because the team has exhausted its available deployment credits for this billing cycle. Auto publishing from GitHub `main` is enabled, but the published commit remains `044726d`, before the friend-room restoration. GitHub pushes do not clear this account limit.

## Home screen and accounts (0.12.0, October 29, 2026)

- `npm test`: 217 pass, including `tests/accounts.test.mjs` (sign up/in/out, sessions per device, wrong/forged tokens, lockout and recovery, sign-up rate limit, deck validation, revisions/conflicts, foreign origins).
- `node tests/home-browser.cjs` (needs `npm start`) at 390×844 and 1280×800: tab bar, Battle tab fits a phone screen, Core Heist switch, copy/rename/save a deck (becomes the deck in use, survives reload), use a starter, two-tap delete, faction crew details, Custom match × back to home, BATTLE starts a solo match with the chosen deck, in-game Main menu, resume prompt; then accounts against the local server: validation error, create account (decks upload), sign out, wrong password, sign in on a second browser (deck and chosen deck arrive), reload keeps the session.
- Custom match redesign: `home-browser` also checks the segmented choices drive the real selects, Bot level disables for pass & play, Swap trades decks, mode switch keeps choices, and the page fits a 390×844 phone without scrolling. `bot-browser`, `rimebound-browser`, `keywords-browser`, `assault-browser` and the other setup-driven suites pass unchanged.
- Updated for the new home: `fullscreen-browser` (home controls inside the safe screen), `keywords-browser` and `assault-browser` (workshop now returns to Decks; setup reached through Custom match).
- Merged with the Moonlit Garden arena and five AI levels: `npm test` 235 pass; `arena-browser`, `bot-browser` (+`--offline`), hold-inspect (+`--offline`), spotlight, fullscreen, PWA, offline and the other browser suites pass. The Battle tab shows the arena row with progress and still fits one phone screen.
- `arena-browser --offline` is flaky on the arena commit itself (fails at different steps on reruns, with or without the home screen), and `spotlight-browser --offline` waits for a removed `#continue-tutorial` there too.
- Still failing exactly as before this change (pre-existing): `mobile-panels-browser` (waits for a removed `#continue-tutorial`), `input-shortcuts-browser`, `factions-browser` (expects 12 crew per faction; there are 15). `phase-gate-browser` passes with `RELAY_TEST_URL=http://127.0.0.1:4173/`.

## Arena 1 — Moonlit Garden (October 29, 2026)

- All 229 Node tests pass, including six arena cases for legal distinct decks, ordered unlocks, losses/draws, replay clears, once-only settlement, champion completion, malformed progress and real-command/replay metadata. Existing AI/rule checks remain included.
- `node tests/arena-browser.cjs` and `--offline` pass at 1365×950, 390×844 and 320×568. They start a real frost-versus-squirrel match, wait for a bot reply, reload/resume, concede/retry, finish all three rivals through legal attack fixtures, recover a win across immediate reload before the result opens, verify the champion path and once-only result, watch replay, keep a pending battle when replacement is cancelled, and preserve the exact normal match save. Offline runs issue zero HTTP requests.
- `node tests/arena-selfplay.mjs` completes three selected full matches, 136 invariant-checked commands, and exact replays. The Normal player bot defeats the Very Easy squirrel, Easy alien and Normal frost rival in 4/5/6 rounds on the chosen seeds. These are correctness examples, not human difficulty or broad balance evidence. Fingerprinted reports live in artifacts/arena-selfplay.json.
- Spotlight tutorial, hold descriptions and keyword browser regressions pass. Fullscreen checks pass at four phone sizes; PWA checks cache all 28 runtime assets, resume offline with a bot reply, update a complete release, preserve saves and retain the last complete release after a failed install. Physical phone testing remains unverified.


## Five AI difficulties (October 29, 2026, v0.10.3)

- **223 Node tests pass**, including 12 new AI cases. Coverage includes an immediate general win, movement into a winning Jab, preventing a move-and-Jab counterattack, interrupting extraction, fair hypothetical decks, determinism, input immutability, worker-plan invalidation and exact validated successors for construction/infrastructure.
- Hidden-information tests alter enemy private definitions, swap cards between hidden hand/draw zones, reverse both players' unknown draws, replace RNG and inject history/events. All five decisions and sampled search states remain independent of those changes. Known own cards and public discards/attached buildings remain available to planning.
- `node tests/bot-browser.cjs` and `--offline` pass at 1365px and 390px: five options, descriptions, remembered choice, pass-and-play disabling, both game objectives and actual bot turns at every difficulty. The final standalone checks use the embedded classic worker with networking disabled and issue zero HTTP requests. Both offline release copies are rebuilt from the current modules.
- Spotlight tutorial checks pass at 1365/390/360/320px, including the Easy match and separate saves. Rimebound and keyword browser regressions pass at 1365/390/320px. Atomic PWA update/offline/failed-install rollback checks pass with the new release cache.
- Integrated the newer phone-layout commits from `origin/main` and rebuilt both offline files from the combined source. Fullscreen checks pass at 390/430/393/320px; PWA update checks and all five offline bot levels in both modes pass again. The merged release uses cache `relay-v6-five-difficulties`.
- `tests/bot-selfplay.mjs` runs identical-deck mirrored comparisons, invariant-checks every real command, and requires exact replay of every completed match. Reports and slow-position snapshots in `artifacts/` include content/source fingerprints, seeds and measured timings. See [AI.md](AI.md) for the current search budgets, reproduction commands and limitations.
- Four selected final-source Assault games preserve invariants and replay exactly across **614 commands**. Nightmare beats the previous revision's Standard bot in both robot/atrium seats. Hard and Normal split the squirrel/crosscut pair; the Normal win reaches the turn cap. These small samples do not establish a universal ranking. Reproduce with `node tests/bot-selfplay.mjs --pair=nightmare,standard --baseline=b0f8867507898646fed5d5d29fc249d24e524202` and `node tests/bot-selfplay.mjs --pair=hard,standard --faction=squirrels --map=crosscut --seed=4963`. Fingerprinted evidence is in `ai-selfplay-results.json`. Wall-clock measurements include shared-host contention and a roughly 650-second host suspension; they are not phone benchmarks.

These checks establish legal, fair, distinct planning profiles and selected tactical competence. They do not establish perfect play, human difficulty ratings, universal win rates or physical-phone thinking times. Nightmare may think noticeably longer. Rules/content fingerprints and existing match/deck save formats are unchanged; saved Standard matches use Normal.

## Phone fullscreen recovery (October 29, 2026)

The fullscreen commit had replaced `app.js` and `style.css` with older copies, removing newer interfaces while retaining newer rules/data. Restored the complete 0.10.1 interfaces and merged only the intended installed-app viewport sizing and safe-area CSS. Rebuilt both standalone files from the current modules. Saves and content fingerprint remain unchanged.

- All 211 rules tests pass. Hold inspection, global keywords, spotlight tutorial, Rimebound and paired Phase Gate browser regressions pass on desktop and phone sizes.
- `node tests/fullscreen-browser.cjs` passes at 390×844, 430×932, 393×852 and 320×568, including simulated notch/home-indicator insets. Checks viewport edges, safe controls/modals, restored tutorial/faction, and live resize. These are browser simulations; physical iOS remains unverified.
- `node tests/pwa-browser.cjs` passes: all 25 runtime assets cached, offline resume and bot reply.
- `node tests/pwa-update-browser.cjs` checks complete A → B installation, notices compatible with older pages, preserved saves, offline B, and failed C installation retaining the complete B version. The service worker now keeps release assets together rather than individually refreshing them. Bump `VERSION` in `dist/sw.js` for every runtime release.

## Hold-to-inspect restoration and integration (October 29, 2026)

`node tests/hold-inspect-browser.cjs` checks a 500 ms hold using native mouse and touch input at 1365×950, 390×844 and 320×568. Friendly/enemy units, generals and buildings open readable descriptions with working keywords. Release does not issue a tap. Dragging and touch cancellation abort inspection. Normal taps still select/target/open building actions. Descriptions preserve the exact match save and pending confirmation. Tutorial holds work through active targets and the faded result veil without advancing. `--offline` repeats the checks on the standalone.

The PWA installation additions are merged with the Rimebound, spotlight tutorial, global keyword help and paired-gate placement. The offline cache includes all three newer UI modules. Rules and browser regression scripts are rerun after the merge; prior version counts below are historical. Physical iOS/Android hardware remains unverified.

## v0.10 Rimebound and global keyword help (October 28, 2026)

- 208 Node tests pass. The 28 new frost checks cover all 32 spells in both modes, named ownership, all four 14-card decks, three-stack Freeze, exact Freeze/Warm expiry, one-stack decay, damage versus shield-only thawing, universal paid Thaw with all crew Frozen, Purge, group cleansing, cold passives, general/building immunity, line of sight, action restrictions, extraction interruption, knockout/respawn, lethal area spells, bot decisions, and exact replay.
- `node tests/rimebound-browser.cjs` passes at 1365×950, 390×844 and 320×568. Actual clicks/taps build and reload a custom frost deck, start Wintermere, cast Chill → Freeze → Shatter with correct preview/payment, reload the resulting Warm target, and use universal Thaw before moving again. No horizontal overflow or page errors. The same script supports `--offline`.
- `node tests/keywords-browser.cjs` passes at those three sizes: Bastion's full personal spell → Root explanation, related-term navigation, touch/keyboard/focus, tutorial, workshop, passives, stats, faction help, cards, rules, readable text colors and intact instruction layout. Opening help does not issue an order or alter a save.
- Six selected Easy-bot games pit frost against each established faction in both seats. All six finish by general defeat; 614 commands preserve invariants and replay exactly. They exercise 38 Chill events, nine freezes, 27 thaws, 18 constructions and one evolution. Frost wins one of these six selected games; this is limited correctness evidence, not a balance verdict. Authored tests verify Shatter, including a Standard-bot finishing decision; the natural Easy sample did not cast it. Reproduce with `node tests/rimebound-selfplay.mjs`; fingerprinted results are in rimebound-selfplay-results.json.
- Spotlight tutorial, normal match input, and standalone bot reply/refill remain covered separately below. The rebuilt offline release includes the faction and global glossary with zero HTTP requests.

Content fingerprint changed: begin a new match/tutorial after this update. Named decks remain available. These checks simulate phone viewports/touch in Edge; physical iOS/Android testing and human faction balance remain unverified.

## Spotlight tutorial restoration (October 28, 2026)

The v0.9 art and regular board layout are preserved. The first lesson contains nine real orders covering movement, Jab, energy, a shield card and a general defeat. Buildings and general support are a separate optional five-order lesson. Older 14-order fixtures remain available to rules tests.

- All 179 Node tests pass, including both tutorial tracks, engine legality, core victory, Pylon activation and general support.
- `node tests/spotlight-browser.cjs` completes both lessons at 1365×950, 390×844, 360×640 and 320×568 through actual highlighted controls. Phones use touch input; the 390-pixel run has animations enabled.
- At every prompt, the board has its normal dimensions, the instruction card stays inside the viewport without covering the highlighted target, and interactive targets measure at least 44 pixels. Faded controls are inactive. Keyboard focus stays in the guide.
- Reload resumes between orders; pause, save/exit and restart work; completion offers an Easy match. Tutorial saves do not replace an existing regular match.
- `node tests/spotlight-browser.cjs --offline` checks the same flow in the generated standalone with networking disabled. `node tests/offline-browser.cjs` additionally checks a real bot reply and five-card refill.

Browser checks use headless Edge with simulated phone viewports/touch. Real iOS/Android hardware remains unverified. Captures are in artifacts/; representative images are in docs/screenshots/.

## v0.9 art direction (October 28, 2026)

UI only; rules unchanged from the 51-hex board. npm test 154/154. Browser tests (infrastructure, assault, board-input, pacing) pass at 1365px and 390px with all animations on. Animation frames were captured mid-move and mid-attack to confirm hops, lunges, hit flashes and damage pop-ups play without page errors. Offline release verified with a real bot reply.

## v0.8 board reshape (October 28, 2026)

At the owner's request the Assault board lost the outer hex of each of its five middle rows (rows r=-2..2), going from 61 to 51 hexes so it is narrower and can be drawn larger on phones. This is a rules/content change: CONTENT_HASH changed, so matches saved before it cannot be resumed (named decks are unaffected). npm test: 154/154 (the 61-hex assertion became 51, plus a new regression test that the removed hexes are off the board, blocked and never legal destinations). infrastructure-selfplay: six complete mirrored bot matches on the new board, every command invariant-checked and replays exact; 5 general defeats + 1 turn cap, faction wins 2/2/2, first player won 2 of 6 (see infrastructure-selfplay-results.json). Browser tests pass at 1365px and 390px.

## v0.8 UI redesign (October 28, 2026)

Rules unchanged. npm test: 153/153 pass. Browser (Chromium, 1365px and 390px): infrastructure-browser, assault-browser, board-input, pacing-browser all pass against the new UI. offline-browser passes on the rebuilt release/RELAY.html (bot turn, refill, bundled fonts, no network). factions-browser and balance-browser were already failing on v0.7 (historical content expectations) and were not changed.


- All 153 rules tests pass: 128 prior cases adapted to fixed 14-card decks and the new roster, plus 25 infrastructure cases. Every one of the 111 cards has reachable legal plays in both modes. New checks cover owner locks, attached cards, construction timing, power graph disruption, paid once-per-turn fire, repair limits, faction caps, placement, paired travel and restrictions, range/sight, Surround, effective evolution/reset, combat passives, building turn effects, decoys, husk expiry, cached path updates and the general’s one-hex limit beside caches.
- Desktop and phone browser checks (1365px and 390px) pass for the 15-unit workshop, dynamic 14-card totals, overfilled-deck correction, named deck reload, owner-only personal cards, actual construction/payment/undo/resume/activation, powered fire, dismantle/undo, ranged basics, tunnels, evolution and responsive layout. No page errors. Assault controls/results, knockout input, five-card hands, 2→6 energy and three-turn KO cooldown regressions pass.
- Older 12-card saved crews are completed to 14 on load; an invalid sibling does not discard valid saved crews. Old match storage remains untouched.
- Six complete mirrored Standard bot matches use all three new starter teams on three arenas. All 513 commands pass invariants and exact replay. All end with a defeated general (9–36 completed player turns). Robots win 2, aliens 2, squirrels 2; the opening player wins 2 of six. This small selected sample does not establish faction parity or initiative balance. The matches exercise 29 constructions, 4 paid firing actions, 4 evolutions, 2 Surround bonuses and 21 ranged basics. No tunnel travel occurred in this bot sample; dedicated rules and browser scenarios verify travel. Mean decision times are 399–996ms, peak 4179ms on this machine with concurrent simulations. Fingerprinted results: infrastructure-selfplay-results.json.
- Standalone verified offline with a real bot reply, five-card refill, bundled fonts/art, zero HTTP requests and no page errors.
- Browser scripts use tests/browser-runtime.cjs for local Playwright discovery, Windows Edge defaults or bundled Chromium on other platforms. Captures go to artifacts/ inside this project. Set RELAY_TEST_BROWSER=chromium to use bundled Chromium explicitly.

Current match key: relay.match.v7. Named decks: relay.decks.v3. Previous match keys remain separately stored. Older sections below are historical and their counts/rules refer to those versions.

# v0.6 balance validation

- All 128 rules tests pass (116 prior checks plus 12 dedicated balance cases). Current card fixtures cover all 100 spells in both modes. New cases cover movement ranges and costs, carrier limits, blink/retreat, one bonus Move/Jab per unit across reset sources, no banked reset, Symbiosis allowance/range, distinct Forage gatherers, capped healing/Nova, cleansing and stash preservation.
- Twelve mirrored bot matches cover three arenas, two difficulties and both opening seats. All 1,199 commands pass invariants, and replay exactly reproduces every final state. All twelve finish by general defeat; the first player wins six. Robots win five, aliens two and squirrels five in these selected matchups. This is a limited deterministic sample, not statistical balance validation. Alien setup decks remain a human-playtesting priority. Results: balance-selfplay-results.json; initial tuning run: balance-initial-results.json.
- Balance browser checks pass at 1365px and 390px: real three-hex Dash, one-energy payment, basic Move preserved, undo, one reset allowance, accurate preview when a further reset does nothing, used-action explanation, faction counters and no horizontal overflow or page errors. Assault builder, commands, result screen and knockout input regressions also pass. The knockout regression now scrolls its raw-coordinate click target into view before tapping on phones.
- Offline standalone is rebuilt and checked with an actual bot turn, five-card refill, bundled assets, no external HTTP requests and no page errors.

Fresh match key: relay.match.v6. Deck storage remains relay.decks.v3. Earlier match saves are retained separately.

# v0.5 pacing validation

- All 116 rules tests pass, including all prior lessons/cards and seven dedicated pacing tests. Ramps are checked for both modes and both starting seats through 2,3,4,5,6,6,6. Five-card opening/refill, card-zone conservation, spending, cap, no banking, exact three-turn KO absence on either side’s turn, status reset and six-energy bot legality are checked.
- Pacing browser tests pass on desktop (1365px) and phone (390px) in both modes: 5→4→5 hand behavior, energy spent/allowance, both players through the cap, reload/resume, real knockout countdown and absence for three full team turns followed by return on the fourth. No page errors or horizontal overflow. Prior Assault builder/controls/results and knockout input regressions pass.
- Six full deterministic Assault matches pass invariants and exact replay: 731 commands, 297 movement commands, six general defeats and no turn-cap finishes in this sample (7–44 completed player turns). Standard mean 237–315ms, peak 1402ms on this machine. Sample play does not prove balance. Results: assault-selfplay-results.json.
- Standalone rebuilt and checked offline with a bot reply, five-card refill, bundled assets, no external network requests and no page errors.

Start a fresh match for new rules. Saved decks remain available; previous v2/v3/v4 match storage is retained separately.

# v0.4 General Assault validation

- 109 engine tests pass. Prior tests remain passing. New tests cover 4+general teams, 61-hex geometry, 14-card decks, authored stats, variable basic movement/damage, printed spell values, general home limits, displacement immunity, permanent damage, healing paths, anti-snipe targeting, all three commands, resource/card conservation, death/victory/respawn, alternate Snatch, turn caps and bot legality. All 100 cards have reachable legal plays in Assault and Heist authored fixtures, with state invariants checked.
- Browser checks at 1365px and 390px cover named 4-unit decks and persistence, stat/ability panels, 61-hex board and phone zoom, real speed-3 movement, undo, general command/payment/once-per-turn explanations, resume, correct victory screen, and switching to 37-hex Heist. No browser errors or horizontal overflow. Legacy Heist workshop and knockout input regressions pass.
- Six complete bot matches: 962 commands, 395 movement commands, four general knockouts and two turn-cap results, with exact deterministic replay and invariant checks. Results in assault-selfplay-results.json. Standard mean 182–245ms, peak 948ms on this machine. This is sample play, not statistical balance validation; defensive lineups still need human playtesting.
- Original art for all three generals renders in both team palettes.
- Standalone is rebuilt and checked offline with a bot reply, hand refill, bundled assets, no external network requests and no page errors.

Start a new match for new stats and generals. Previous v2/v3 data remains separately stored. See GENERALS.md.

# RELAY v0.2 implementation verification

## v0.2.1 input and guidance fix

Reproduced the reported Patch/Siphon knockout at the center tile before changing the renderer: the rules engine correctly freed the tile, but the invisible defeated robot retained a child SVG hit area that intercepted the click.

The renderer now removes inactive robot groups entirely and recreates them when the robot returns. Robot clicks ignore inactive records defensively. Used Move and Jab actions show an explicit Used badge and a per-robot status line, and both empty-tile and occupied-robot clicks explain the used action instead of showing a generic target error.

The executable browser regression `tests/board-input.cjs` passed at desktop (1365 pixels) and phone (390 pixels): knockout, move into the vacated center, undo, reload/resume, and move again. It also verified separate Move/Jab availability, precise used-action messages on both tile and robot clicks, movement cards after a used basic Move, reset on a subsequent turn, and normal clicks after respawn. No JavaScript page errors occurred. The existing 72 rules tests also passed. Gameplay rules, save key, and content fingerprint were preserved, so existing v0.2 matches remain resumable.

Verified October 27, 2026. This report covers the actual game implementation, separately from the earlier design-package validation.

## Automated rules

**72 tests passed** with Node's built-in test runner. They cover the updated six tutorial fixtures, deck validation, opening handicap for either seat, atomic rejection, card-free basics (including with an empty hand), per-robot Move/Jab limits, extra actions granted by cards, cycle/shuffle conservation, turn-end draws, movement obstruction and ally crossing, shared two-hex core travel, pickup stopping further travel, Pass/Swap accounting, pushes/pulls, line-of-sight symmetry, shield absorption/sharing, Mark and Momentum, Pulse chains/retargeting, committed blast effects after actor death, all revised card interactions, exposed carriers, adjacent-enemy extraction interruption, core respawn, knockout returns, turn caps, replay determinism, all 28 cards' legal-action availability, and bot independence from opponent hands and future Tag draws.

## Complete matches

Six mixed-squad bot-versus-bot matches completed: Easy and Standard on each arena. Every command passed state invariants, each match ended by banking two cores, and command replay reproduced each final state. Matches lasted 16–47 completed player turns. Details are in `selfplay-results.json`.

Eight additional matches used identical squads and flipped the opening seat for each seed. The opening seat won **5**, the second seat won **3**, with **0 draws**. Matches could end at the 48-turn cap with a banked-score lead. Each command passed invariants and every replay reproduced the final state. Details are in `seat-balance-results.json`. This small, selected deterministic sample is not statistical proof of competitive balance.

Eight more matches pitted a deliberately greedy pickup-and-retreat policy against Standard, using identical squads and flipping the opening seat across four seeds. The rush policy lost **all eight**, including **all four in which it went first**. The same four first-seat rush cases won two matches under v0.1. This compares the combined rules and bot update, not the isolated contribution of any one change. Details for the final version are in `rush-balance-results.json`.

These are **22 complete matches of the final rules**. Experimental one-hex and pinned-carrier variants were rejected after testing and are not the shipped rules.

## Browser interaction

Checked in headless Microsoft Edge (Chromium), using the actual buttons, cards, tiles, and worker:

- All six updated practice puzzles completed through the UI, including multi-target Mark/draw, secondary/echo damage, Siphon recipient selection, forced extraction interruption and carrier bonus damage, card-free Pass, banking after a rival reply, and a Momentum/Crossfire knockout.
- Basic Move spent one energy while preserving the exact hand, draw pile, and discard. Undo restored the exact prior state. Card selection showed no fallback-mode controls.
- Clicking a robot selected its basic Move. The three independent basic buttons remained available separately from cards.
- Custom crew building retains its existing implementation; the prior version verified saving and playing a custom three-robot crew on Depot.
- Reload/resume restored the exact saved state.
- Undo restored the exact previous state and four-card hand.
- The browser worker opponent played and ended its turn, returning control to the player.
- Replay viewing preserved the saved match.
- Pass-and-play hid cards behind the handover screen and revealed four only after Ready.
- The North-first selection received one opening energy, then handed three energy to South on the next turn.
- The final responsive layout at 390 pixels had no horizontal page overflow; desktop interaction used 1365 pixels. The previous version additionally checked 360 and 1440 pixels. Phone cards now keep consistent heights and ready-to-confirm actions have a fixed confirmation bar.
- No JavaScript page errors in these interaction runs.

## Offline deliverable

The generated standalone `RELAY.html` was opened directly from disk with the browser's networking disabled. It loaded its bundled fonts, art, code and lessons, completed a bot turn, and returned a four-card player hand. It issued **zero HTTP requests** and produced no JavaScript page errors in that test. It includes a classic inline worker so file-origin browser restrictions do not prevent the opponent from loading.

## Limits

Human fun, balance, long-term retention, real-device touch ergonomics, Safari/iOS behavior, Android browser behavior, and app-store packaging are not validated by these tests. Online multiplayer and server-side hidden-information security are not implemented. The game is a complete local playtest version, with bot play and trusted pass-and-play.
# v0.3 faction expansion validation

- All 90 engine tests pass, including all prior rules and lessons. New checks cover faction/deck restrictions, all 100 cards with reachable legal commands, invariants for every enumerated command in authored fixtures, team resources, spores, consumption, healing, Root timing, blink/core limits, Power, action resets, public fields, lethal traps, and bot legality/hidden opponent hands.
- Desktop (1365 px) and phone (390 px) browser tests open every unit's two signature spells, switch all factions, build a legal 12-card deck, enforce copy/slot limits, save a named deck, reload it, and start a cross-faction match. No horizontal overflow or browser errors. A Vesper-to-Leech setup/payoff combo was executed with actual board clicks, confirmation previews and saves.
- Knockout input regression passes at both sizes, including undo, reload, moving into the vacated center, used-basic explanations, extra movement cards, turn resets and returned-unit clicks.
- Six deterministic full bot matches across all three arenas complete with invariant checks and exact replay reproduction: 704 commands total, four two-core finishes and two turn-cap draws. Standard bot sampled mean 46–54 ms per decision, maximum 283 ms on this machine. Results are in faction-selfplay-results.json. These are correctness checks, not statistical balance evidence.
- The standalone HTML passes offline in Edge with an alien-versus-squirrel bot reply, four-card refill, bundled fonts, no external network requests and no page errors.
- Original art for all 36 units renders in both team palettes (72 SVG variants).

The new rules use relay.match.v3. Prior v0.2 data is preserved separately; start a new match for the expansion. Named decks are stored on the current browser/device. Balance still requires human playtesting; two of six sampled matches reached the 48-turn cap.

Commands: `npm test`, `node tests/factions-browser.cjs`, `node tests/board-input.cjs`, `node tests/factions-selfplay.mjs`. Browser checks require Playwright and a supported browser (Edge by default).
