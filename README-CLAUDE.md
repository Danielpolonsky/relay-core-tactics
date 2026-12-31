# RELAY — Complete handoff for Claude

## December 31 — Animated board pieces

The 90 current crew, the 4 generals and the 11 buildings move as painted rigs that match their cards. Presentation only: `engine.js`, `content.json`, order timing data, replays and the bot are untouched. Legacy crew keep their older pieces.

- **Files:** `dist/rigs/<id>.js` (that unit's own data), `<id>.webp` (sheet), `<id>-front.webp` and `-back.webp` (stills), and `engine-*.js` (players several rigs share). They are generated: `SHARP_FROM=<package.json of a checkout with sharp> node tools/pack-rigs.mjs SOURCE` splits the rig sources, writes `ferry/crew/rig-list.js` and refreshes `RIG_FILES` in `sw.js`. Never edit them by hand.
- **Loading** (`ferry/crew/rigs.js`): a rig is fetched only when its unit is in the match, after a frame of the match has been seen. Until then, and whenever a file fails, the drawn piece stays. Rigs are not precached (the install budget is 56 MiB); the worker keeps each one after its first fetch, so a match played once also works offline. The single offline file has no rigs and keeps the drawn pieces.
- **Drawing:** `actor.js` puts a rig behind the same `Puppet` handles as a drawn figure, `buildings.js` does so for buildings. A step only moves the bones; the skin is laid once, in `drawPainted`. On a slow phone figures that only breathe share frames, as before.
- **Stills:** reduced motion and the SVG board use `crewStill` and `boardBuilding` in `field.js`. Portraits are the Style A faces of `crewPortrait`. The BUILDING tag stands above each roof by `buildingRise`.
- Tests: `board-rigs.test.mjs`.

## December 30 — Crew on show, and Cycle by dragging

Daniel picked this battle layout from six mockups. It replaces the Crew/Actions switch; `#hand-view-toggle`, `handView` and `body.deploy-hand` are gone, so older notes below about switching panels no longer apply.

- **Crew row** (`renderDeployTray`, `.crew-row`): every crew member keeps one round portrait, in deck order, beside the general's command and End turn. Gold ring: ready to deploy, with its price. Grey: can't yet (`Next` returns next turn, `Out` is permanent). Faded: on the board, and a tap selects them there. A small heart marks a last life. Holding a portrait opens the unit page.
- **Hand**: always visible, five cards across about 92% of the width. Keep that space for card art.
- **Cycle** (`cycleArea` in `ferry/print.js`, `#ferry-cycle`): a cloth banner on the right edge whose far half hangs off the screen, so it has no right border. It is drawn open and `hud.css` slides it back to a slim strip. It opens and turns gold only while the dragged card is on the strip (`body.cycle-over`) and closes at once when the card leaves. Picking a card up must never open it: the last slot has to stay clear so its card can go back. `#ferry-cycle-edge` carries the same cloth across the thin side margins a phone browser leaves. The drop commits an ordinary `cycle` command. Tapping Cycle and then a card, or a card and then Cycle, still works for keyboards and assistive tech. The drag lives in `dragPlan().tray` and `drag-orders.js`.
- **Energy** is the number alone at rest. The six lanterns appear beside an order to show what it will spend.
- **Training**: no step sends the player to another view. The Cycle lesson is one drag. Older checkpoints that waited for the switch complete themselves (`skipHandSwitch`).
- Tests: `cycle-browser` (drag, nudge, unplayable card, once per turn, tap), `short-training-browser`, `ferry-energy.test.mjs`, `training-flow-regression.test.mjs`.

## November 17 — Faster, livelier matches and reasons to come back (v0.15, branch fable/fun-pass)

Presentation and progression only: no card, crew, building or rule numbers changed. The one rules-level fix is who a concession belongs to (below).

- **Bot speed:** `apply()` copies state with a plain-data clone instead of `structuredClone`; `units()` caches its sorted id order; the bot worker turns off stack capture. Same results, several times faster bot turns.
- **Rival turns:** the worker thinks while the previous order animates. Rival orders animate at 0.8× (0.5× with the new **Quick rival turns** preference). A **Speed up** button sits over the disabled End turn button during the rival's turn. When your turn returns, a short recap chip (`#turn-recap`, built by `addRecap`/`recapItems` in `extras.js`) lists the rival's knockouts, hits, freezes and arrivals; tapping it opens the journal. Your hand stays visible on the rival's turn, and the tray switches to Cards after the last deploy.
- **Weight:** heavy hits and knockouts jolt the board, your screen edge flashes when your general is hurt, phones vibrate briefly, and low-health pills pulse. New synth sounds for heal, shield, chill, freeze, thaw, shatter, deploy and general hits, all through one compressed master bus. Optional generated **Music** (`settings.music`, off by default, no audio files).
- **Result screen:** summary table (general health or cores, damage, knockouts, cards played), standout crew, local record line and **Rematch** (same decks, map, bot level and first turn). Wide/short screens put the summary beside the podium. Arena results show the same summary through the `resultExtra` hook.
- **Local record** (`relay.record.v1`, `extras.js`): each solo match against the bot settles once into wins, streak, best streak, fastest Assault win, per-faction record and a cosmetic title (Seedling → Garden Legend). Shown on the result screen, the profile chip and the account page. Lessons, pass-and-play and friend rooms do not count.
- **Arenas:** three arenas of three rivals each (Moonlit Garden, The Tool Shed, The Old Oak), built from existing presets, maps and bot levels. See ARENA.md. Old progress loads unchanged.
- **Daily battle** (top of the arena page): one fixed General Assault matchup per calendar day from existing presets, maps and bot levels, with a day seed (`daily()` in `extras.js`). The first win each day adds to a daily streak in the record.
- **Look:** the selected card/unit panel is a storybook paper card; desktop deploy-tray cards are larger.
- **Concession fix:** `{type:'concede',team}` concedes for the named side. Solo games send `team:'S'`, so conceding from the menu during the rival's turn no longer awards you the win. Commands without `team` behave as before (replays unchanged); friend rooms already conceded for the requesting seat.
- New `dist/extras.js` and `dist/extras.css` (loaded last) are listed in `sw.js` and embedded by `build-standalone.mjs`. Cache `relay-v5-fun-1`. Tests: new `tests/extras.test.mjs`; `arena.test.mjs` and `arena-browser.cjs` updated for multiple arenas (the browser test also had a stale loss-text check that stopped it early).

## November 8 — Simpler rules and information hierarchy (v0.14)

- Each crew now has one explicit passive and at most one personal card. Former second personal cards are shared by their faction; all 57 crew/143 cards stay available. Patch uses Patch Up as its personal card.
- Shared Charge/Acorn economies, implicit Robot Link/Pulse/Drive bonuses, Momentum discounts and universal alien Symbiosis/Evolve are removed. Printed energy is the action budget. Robot networks remain; aliens use Spores/Consume; frost retains universal Thaw/Warm counterplay. Unit passives include Counterfire, Drain, Contagion, Advance and Quick cover. See SIMPLIFICATION.md and the rewritten FACTIONS/BUILDINGS/GENERALS/RIMEBOUND references.
- Claude Opus 5.5 high implemented all visual work: target/range tags, selected-unit readout on phones, current Jab reach, one ability/personal-card explanation, identity-first faction sheets and folded exact rules. The board dimensions, stationary action row and Crew/Cards deployment switch remain. No new action-preview system.
- New content fields: faction identity/points, character identity, preset recommended/description. One First Steps preset per faction/objective; the first recommended robot preset is the default. Workshop customization defaults to the active deck. Existing selected/saved decks remain available; completeDeck retains legal shared choices and fills extra slots with neutral cards first.
- Newcomer Battle shows the existing guided first match first; roster and deck editing stay unlocked. Updated tutorial wording and six practice-puzzle expected states for removed automatic bonuses. TUTORIAL_VERSION is 4; old matches/rooms/replays need a fresh start because the content fingerprint changed.
- 279 unit tests pass, including the new simplification suite; every card still has reachable legal plays in Assault and Heist. New simplification-browser checks defaults, one ability/card, folded rules, selected-unit stats/reach and stable board/save at 320, 390 and desktop, hosted and offline. See TESTING.md for the full checked set and limited selfplay sample.
- Cache relay-v4-storybook-20, package 0.14.0. Both offline files rebuilt and identical; v4 snapshot mirrors changed runtime, tests and references.

## November 7 - Short rules on paper cards, a garden that gets eaten, a steady order row

- **Copy pass (Codex, branch `text-pass`, merged):** player-facing text is shorter everywhere. Structured fields were added next to the old text fields; see `artifacts/copy-pass-report.md` in that worktree for the full list.
  - `factions[].points`; `families[].short` / `.points`; `.points` on character passives, evolutions, general abilities, cards and buildings.
  - `cards.sig_snatch.assaultPoints`; `help.basics|board|buildings`; `crewInfo.*`; glossary slot 2 `{short, points}`.
  - The old text fields remain because the engine, tests and card holds read them.
- **Info sheets render points, never paragraphs:**
  - `tidyPoints()` rejoins fragments; `ptsHTML()` draws rows with hex bullets inside a `<p class="sb-pts">`, which keeps the `.signature-box p [data-kw]` hooks; `sbHead()` draws the paper-ribbon heading.
  - `foldCard()` is a paper card with a one-line summary that unfolds to its points; `wireFolds()` wires it up.
  - **Faction sheet (`factionHelp`):** numbered "How it plays", family cards with that family's crew portraits, and key terms. `FAMILY_TERMS` skips terms the family cards already explain.
  - **Help:** Basics steps, Board legend (`boardLegend()`), Factions and the glossary all use these.
  - Glossary entries without points are split into a first sentence plus fold-out points.
  - Crew abilities, personal spells, deployment facts, General rules, About, and the building ability and building rules use points.
  - Card holds keep full text; `hold-inspect-browser` checks it.
- **Garden (`dist/garden.js`, a new module in `sw.js` and `build-standalone.mjs`):**
  - Grass, flowers and mushrooms on the ring of off-board hexes belong to the garden.
  - Bugs take turns: ladybug, beetle, then caterpillar. They walk the ring, clamped on screen, entering from the edge nearest their food. Each eats 1–3 plants (grass shrinks to stubble, flowers lose their petals, mushroom caps get bitten away), then leaves and the next bug arrives. When nothing is left to eat, they wander.
  - Eaten plants stay eaten for the whole match. The state is saved in `relay.garden.v1`, keyed by the starting seed, map, objective and deployment mode.
  - Simulation pauses on the home screen, in hidden tabs and when motion is off; the bug is hidden when motion is off.
- **Order row on phones:**
  - Choosing Move, Jab or the general command keeps the hand in view (`dock-hand` now covers `general` and needs no actor). Every button keeps its size and place; the chosen one lights up. Tapping it again cancels (`selectBasic`/`selectGeneral`). There is no ✕ and no details panel.
  - Row sizes are pinned in every state, and an empty `.commit-row` is always hidden.
  - A used general command dims; the white "Used" badge is hidden.
- **Deploy crew tray:** reserve cards stretch to fill the tray (up to 84px wide) with 54px portraits.
- **Tests:**
  - Wording updates in `bot`, `ui-audit-fixes`, `workshop` and `friend-entry`.
  - On phones, `pacing` taps the actor on the board and `multiplayer-layout` cancels with Escape, since the WHO ACTS panel and ✕ are gone there.
  - Avoid `data-seg` on anything outside the setup segment controls: the setup screen selects every `[data-seg]`.
- Cache `relay-v4-storybook-19`.

## November 6 - Name on top, one order row, bigger hand cards, a livelier garden

- **Card faces (deck tab everywhere, hand on portrait phones):** the name ribbon is at the top, the art is in the middle and the stats are at the bottom.
  - The cost hex hangs off the top-left corner, outside the frame.
  - A float (`.card-name>span::before` / `.sb-dc-name>span::before`, width `--nm-in`) keeps the first line of a name clear of the hex. The second line runs under it at full width.
  - `twoLineSize()` / `uniformNames()` read that indent, so names stay one uniform size.
  - In the hand, the ribbon overhangs the card by 3px a side and overlaps the top of the art window.
  - Desktop and landscape hand cards keep their earlier layout, which has a family bar beside the hex.
- **One order row on portrait phones:**
  - `placeRowTools()` (app.js, `rowToolsMQ`) moves `#hand-view-toggle` and `#cycle-side` into `.action-row` beside Move, Jab and a compact general command. That command has its name on up to two lines over the cost.
  - Wider screens or a rotation move both buttons back into `.hand-section`.
  - The switch reads "Crew" / "Cards" on phones; `.hv-long` hides the first word, and desktop still reads "Deploy crew" / "Action cards".
  - Both buttons hide whenever the hand is not showing: Cycle during any selection, the switch unless `dock-hand` / `deploy-mode`, and both while `confirm-ready`.
  - The hand and reserves tray now take the full dock width. On a 390px phone the cards are 68px wide instead of 57px. Seven or more cards scroll sideways at 60px each.
  - Short phones (700px tall or less) use a 44px row (touch targets) and a hand area 4px shorter, so the board keeps its size.
- **Garden motion (`#island`, drawn in `drawTiles()`):**
  - Grass tufts sway (CSS `.sb-sway`). Two fireflies drift (`.crit-fly`).
  - A ladybug walks in from the board edge to a mushroom in a lower side nook (`critterNook()`), nibbles a bite out of its cap (an SVG mask), turns and leaves. The cap regrows before the next visit, about half a minute later.
  - The ladybug uses SVG timing that starts from `#board.getCurrentTime()`, so a redraw restarts it cleanly.
  - `.reduced-motion` and `prefers-reduced-motion` hide the ladybug and fireflies and stop the sway. The mushroom stays.
- **Tests:**
  - Name uniformity and clearance, now including overlap with the hex, checked at 8 sizes from 320px to 1365px.
  - The board stays the same size in every state at 320, 360 and 390px.
- Cache `relay-v4-storybook-18`.

## November 6 - One name size and one ribbon size for every card

- **Deck tab and hand cards share one design.** Each name sits in an identical two-line ribbon with short tails and a wide flat middle; one-line names are centred.
  - All names in a view use one letter size, `--nm-fs` on `.sb-card-grid` / `#hand`.
  - `uniformNames()` (app.js) chooses the largest size at which every card name in the game fits the middle (85% of the ribbon) in two lines. It measures on a canvas with letter spacing in em and a 1.5px safety margin, so there are no layout passes. The result is cached per ribbon width and never changes between hands or decks.
  - Ribbon height and paddings are computed from that size (`--nm-h`), so text never meets the outline.
  - Do not reintroduce per-card shrinking (`.long` and `.two` are gone).
- **Hand ribbons** overhang the card face by 9px a side; `.card-face` allows the overflow.
- **Sizes:** 390px phones get about 8.5px in the hand and 11px on the deck tab; desktop gets 12.5px.
- **Tests:** checked uniform and clear at 8 sizes from 320px to 1365px. `cycle-browser` and `ui-audit-fixes-browser` now switch to Action cards before checking the hand; matches open on the Crew panel since the last update.
- Cache `relay-v4-storybook-17`.


## November 5 - Multiplayer board fit and shared Crew/Actions tray

Paid matches now place `#return-status` inside `.hand-section`, in the same bottom area as `#hand`. `#hand-view-toggle` switches between deployment crew and action cards; `body.paid-deployment` and `body.deploy-hand` expose the presentation state. The opening defaults to crew while reserves remain. Switching cancels pending card/deploy orders, preserves a selected board unit and never sends a command. Both panels use hidden/inert semantics; pass-and-play remembers each side's chosen panel. The completion panel remains until the player chooses Action cards. Classic recovery retains its original arena location. Guided tutorial steps automatically show their required panel.

Hold a reserve card/portrait or sidebar crew for 500 ms to open the existing crew info pages, including on the rival's turn. The delegated hold handler supports reserve IDs, re-finds a reserve after redraw, cancels on drag/scroll and consumes the release click. A short tap still selects deployment through the unchanged engine and online command paths. The empty friendly reserve panel shows a check medallion, ?Crew deployed? and ?Every crew member is in play.? Permanently lost reserves retain their OUT cards.

Regression: `node tests/multiplayer-layout-browser.cjs` uses real two-browser rooms for both objectives and seats, checks every playable hex against the board frame at six sizes, verifies panel toggling leaves board geometry unchanged, holds with mouse and native touch, cancels drags, deploys once, changes turns and reconnects North. Existing online/deployment/layout tests now explicitly switch panels where needed. Spotlight checks also hold the highlighted reserve through the veil.

The online status bar stays one fixed line, connection help floats, and phones reserve 24px above / 12px beside the board drawing. The switch and Cycle share a column with touch targets at least 44px. Short phones use a 94px hand area; extra draws scroll as 64px cards. These rules supersede the former separate reserve slot described below. Cache `relay-v4-storybook-16`; both offline files and the v4 snapshot are rebuilt.

## November 5 - Owner report 3: fixed-size phone battle screen, shorter cards, clean deck names

- **The phone battle board never changes size.** The last block of `storybook.css` sets phone-portrait slot heights from fixed variables. Reverting the earlier "dock holds exactly what it shows" rule is deliberate.
  - The bottom dock is `--bd-row` (one order row) + `--bd-area` (hand or details) + `--bd-slot` (lesson text only) + `--sab`.
  - The reserve tray is `--tray-h`. It keeps its slot when empty or during a selection.
  - Short phones (height ≤700px) use 40/88/76px.
  - Checked in 10 states at 390×844, 393×793, 430×873, 375×647 and 320×568: idle, unit, Jab, general command, deploy, deployed, card, Cycle and rival turn.
- **Board size:** on 390×844 it grows from about 388px to 485px tall; on 375×647 from 288px to 319px.
- **Cards:** hand cards are about 63×88 (playing-card shape). The tiny "Deploy" tag on cards whose caster is in reserve is hidden; the card is already dimmed with the caster's portrait.
- **No guidance text in normal matches.**
  - `#instruction` is visually hidden but still read by screen readers, and coach tips are hidden. Lessons keep a two-line slot. The spotlight tutorial needs none (its card has the prompts).
  - Warnings still show. With a card or deploy chosen they fill the free left side of the order row (Cycle and ✕ sit on the right). Otherwise `render()` puts a `.sel-warn` line at the top of the details.
- **Order row:**
  - Move and Jab show the label over the cost and are sized to their content; the general command takes the rest of the row.
  - Cancel is a round ✕ at the row's end; its accessible name stays Cancel.
  - The opponent's-turn hand placeholder is screen-reader only.
- **Details area:**
  - `fitSelected()` steps the text from 13px down to 10px on phone portrait.
  - With a unit chosen for Move, Jab or Thaw, body `dock-hand` keeps the hand in view instead of an almost empty details panel. Details return for a warning.
- **Deck tab names:** the ribbon is redrawn with a deeper body. Paddings keep every name at least 1px inside the outline; 357 names were checked across 7 widths and 4 decks.
- Cache `relay-v4-storybook-15`. These tests also fail on the previous main: fullscreen-browser (Help `.modal`), phase-gate-browser (`first of 2`), input-shortcuts-browser, arena-browser and mobile-panels-browser.

## November 5 - Owner phone report 2: installed-app edges, no-scroll home, deck names

- **Installed iPhone app (do not undo):**
  - `apple-mobile-web-app-status-bar-style` is **removed**. Apple's reply on WebKit 317153 says `black-translucent` is deprecated, drawing under the status bar is unsupported, and without the key the status bar takes the page colour.
  - iOS 27 blurs the top of a home-screen app unless a full-width fixed element taller than 10px sits at the top. `index.html` starts with `.ios-status-strip`, shown only in `html.standalone`. It is 11px tall, uses `background-clip:text` so it paints nothing, and its `--status-bar` colour follows the screen: home #3f2715, other tabs #2a1a10, match #0f1a31. iOS reads that colour for the status bar.
  - The card tray (`.bottom-dock`) holds the `--sab` home-indicator gap inside its own padding and runs to the bottom edge; `#app` has no bottom padding, so no green page band shows under it.
  - `html.sb.standalone` background is the tab-bar brown, for any band iOS still paints (WebKit 301994).
  - An icon added earlier with `black-translucent` keeps its old geometry until it is removed and re-added. When that state is detectable (top inset > 0 and a window shorter than the screen), `app.js` shows a re-add notice once per launch.
  - `tests/fullscreen-browser.cjs` checks the new contract.
- **Home Battle tab never scrolls.** It uses `overflow:hidden` and `touch-action:none`. The stage min-height is 170px, so the art shrinks first. `fitHomePorch()` scales the porch controls with `zoom` only when they would still overflow (short landscape, Resume card). It was checked at 11 sizes, with and without Resume.
- **Deck tab card names:**
  - The ribbon reaches over the card frame. Text sits in its flat middle (66%).
  - `fitDeckNames()` shrinks the name to 9px on one line, then uses two lines in a taller ribbon down to 7px.
  - Seven stacked older `.sb-dc-name` patches were removed.
  - `.sb-dc-art` is positioned, so the personal-card owner coin sits in the art corner instead of over the stat chips.
- Cache `relay-v4-storybook-14`. These failures also happen on the previous main: fullscreen-browser's Help `.modal` safe-screen check, arena-browser (`jabUsedTurn`) and mobile-panels-browser (`Select an active friendly unit`).

## November 5 - Owner phone report: home, installed app, Decks tab

- **Installed iPhone app:** superseded by the second owner report below (the meta key is now removed).
- **Home:** the Battle plank no longer shows the generic signature-button `::before/::after` slab from match-sheets.css. `SB.plank()` crops its viewBox to 80 units when there is no sub-label, and the Bot pill sits directly below it. The freed porch height goes to the backyard stage.
- **Decks/Factions/Learn/Account tabs:** the planks are painted on the non-scrolling `.home-shell`, not on the scroller with `background-attachment:local` (which lagged behind touch scrolling on iOS).
- **Cost hexes** (`.sb-dc-cost`, `.sb-lu i`) are one stroked SVG hexagon. The old `clip-path` plus inset `box-shadow` only outlined the two vertical sides.
- Cache `relay-v4-storybook-13`. Known failures, unchanged by this work: `tests/fullscreen-browser.cjs` (.modal safe-screen check) and `tests/arena-browser.cjs` (`jabUsedTurn`) also fail on the previous main.

## November 5 - UI audit loop (eleven rounds)

The owner asked for a full UI audit and fixes, iterated with GPT-6.1 Sol auditors until clean. Round 1 (`docs/UI-AUDIT-2026-11-03.md`, 97 findings) and rounds 2–11 (`docs/UI-AUDIT-ROUND*-MATCH.md` / `-MENUS.md`, data in `docs/audit-findings/`) are all addressed; raw screenshot evidence stays in the ignored `artifacts/ui-audit-evidence/`.

- **Match:** the phone dock sizes to its content and is re-placed whenever the board resizes; the Heist board fits its width; End turn never leaves the screen and steps back while Confirm is pending; Cancel/Cycle are whole buttons; Frozen crew show only usable orders; the deploy tray is one row with names and heart lives; Reserves Deploy uses the same choose-a-hex flow; unit labels scale on small boards; short landscape puts the board in the left column; the enlarged board pans by mouse drag; replay steps from a toolbar; concede asks first; results lead with the reason and offer Main menu.
- **Menus:** separate Bot difficulty control; inspectable deck cards and crew; workshop fold, Shared cards jump, undoable removals; glossary search; Help titles per tab; account password reveal, inline errors and recovery note; friend-room code, Lock in deck and Start reason.
- **Accessibility:** dialogs are named and keep a full Tab boundary (keyword buttons included); radios/tabs take arrow keys with roving tabindex; focus survives redraws and returns to openers; legal targets/chosen are announced; units and buildings open details on I; OS reduced motion and forced colours are honoured; body text uses DM Sans for reading.
- **Online:** unchanged polls only refresh the status bar (no redraw); the bar names the friend and turns red while reconnecting.
- **Behaviour changes to know:** Reserves Deploy no longer auto-places; tapping a hand card on the other player's turn opens its details; touch landscape offers "Play in landscape"; the Circuit Pulse text was reworded (content hash changed — restart local servers).
- Cache `relay-v4-storybook-12`.

## November 3 - Version 4 follow-up: theatre home, one-page home, deck showcase

- **Home art.** `yardScene()` is now a puppet theatre: wooden proscenium, red velvet drapes and valance, a painted night backdrop (moon, hanging stars, hedges with faction eyes), planked stage with footlights, and the hex stump pedestal where the deck's general and crew stand.
- **One page.** The "Lead four crew and a general…" intro paragraph is removed from the Battle tab, so the whole home fits above the navigation at 320×568 with no scrolling. The keyword test now checks home keywords in the Factions tab.
- **Cache.** Service worker cache bumped to `relay-v4-storybook-2` so installed copies pick up this round (cache-first; bump on every runtime change).
- **Decks tab.** `homeViews.decks` opens with `.sb-deckshow`: deck name plank, edit coin (`data-sb-edit`, opens the workshop), mode switch, the crew and general lineup with deploy-cost gems, then all of the deck's cards as framed tiles **four per row** (`.sb-card-grid`, faction frame, night art window, cost gem, owner coin on signature cards, ribbon name, chips, copy count). Your decks and starters follow as sideways wooden shelves; `#new-deck` and the deck-card test hooks are unchanged.

## November 3 - Version 4: Storybook backyard art direction (this folder)

The owner chose the "painted backyard" storybook direction (mockups in `docs/design-directions/home-storybook.html` and `storybook-screens.html`) and asked for it across the whole game as a fourth version. This folder is production `e37bdd2` plus a presentation layer; engine, content, saves, accounts, rooms, tutorial, keywords, hold inspection and arena hooks are unchanged.

- **Kit.** `dist/storybook.js` draws the SVG pieces: painted RELAY sign, night yard, gold Battle board, brass coins, enamel mode medallions, wooden coasters, ribbons, arena signpost, speech bubble and nav icons, all with ink outlines (#1e1620) and the `sb-wob` hand-drawn wobble filter. `dist/storybook.css` loads last and paints every other surface: gold boards (`.primary`, End turn), paper tags (`.secondary`), red enamel (danger), brass coins (`.icon-btn`), wooden plaques, planked porches/docks, night-window sheets in a wood frame, paper notes, ribbon names and hex cost gems. Its selectors are normalised to `html.sb:not(#_):not(#__):not(#___)` so they win over the older id-weighted rules without touching them.
- **Removed.** The pass-5 ornate chevron and Buttons v2 geometry blocks in `match-sheets.css` (they painted every button); the energy, hidden-state and layout rules there are kept.
- **Type.** Grandstander (SIL OFL, `fonts/grandstander-*.ttf`, static Bold and Black instances) replaces Relay Display and DM Sans everywhere.
- **Home.** `homeViews.battle` keeps `#battle`, `#change-deck`, `[data-objective]` radios, `data-open-arena`, `#play-friend`, `#learn-tutorial`, `#quick-play`, `#customize`, `#resume`, `.home-logo`, `.arena-stage` and `.home-battle>.intro`. The selected deck's general (or first crew in Heist) stands on the hex stump with the crew; its faction line is in `GENERAL_LINES`.
- **Board.** `drawTiles` paints hex tree stumps: rival clay, middle cut wood with rings, your moss, ink outlines and a dark lawn instead of the floating island. Phone padding is smaller so the board draws larger. The board shape (5-6-5-6-7-6-5-6-5, 51 hexes) is unchanged.
- **Shuffle.** The existing cycle tab (`#cycle-side`) is a wooden tab with brass arrows.
- Cache `relay-v4-storybook-1`; the service worker and standalone builder include `storybook.css`, `storybook.js` and both fonts. Run on port 4178 (`Start-RELAY-v4.cmd`).

## October 31 - Restore original crosses; fit the hand

The owner rejected the broad UI pass and explicitly limited this follow-up to crosses and hand cards. Original cross markup/styling is restored in pause/help/inspection, workshop, keyword explanations, tips, installation prompts, selection cancellation and reserve marks. The SVG replacement and fixed-position close observer are removed. Do not resume the general UI cleanup without an owner request.

The normal five-card hand fits the available width again instead of forcing every phone card to 112px. Original compact card typography/name fitting returns. Short landscape gives the hand a full-width bottom row. Both standalone files are rebuilt; cache is `relay-v41-restore-crosses-hand-fit`. The previous all-50-resolved claim is superseded by the owner's regression report. See TESTING.md for the narrow verification and the broader suite's remaining failure.

## October 31 - Complete UI audit repairs

The owner requested fixes for every close cross and all 50 findings in the preceding audit. All are addressed; [UI-AUDIT-FIXES.md](docs/UI-AUDIT-FIXES.md) maps each finding to its resolution and after screenshot. The original report and before evidence remain historical references, not an open backlog.

Close controls use inset SVG crosses with 44px targets and stay reachable while sheets scroll. `dist/ui-layout.css` contains the scoped layout/readability repairs, including phone deck controls, complete card text, tablet hands, short landscape play, friend lobbies and result actions. Enlarge supplies a pannable board with full-sized hex targets, keyboard focus containment and return to normal action controls after targeting. Sound remains available in pause preferences on small phones. Home rules now describe paid deployment; effective personal-card costs and construction status match the engine.

The new stylesheet is included by the hosted page, atomic service-worker cache and standalone builder. Both standalone copies are rebuilt; cache is `relay-v40-ui-audit-fixes`. Rules, content and save schemas are unchanged. Preserve authored tutorial confirmations, first-tap defaults, native hold inspection and keyword navigation. Hold/keyword dismissal now reacts to relevant user scrolling rather than unrelated delayed pane movement. See TESTING.md for the verification matrix.

## October 31 - Pause heading fix and UI audit

The owner's delegated pause-heading fix removes negative `.panel-band` top margins and increases its heading line height, keeping Paused inside the menu's scrollport at 320px, 390px and desktop sizes. No other audit finding is fixed. [UI-AUDIT-2026-10-31.md](docs/UI-AUDIT-2026-10-31.md) records 50 open layout, copy, readability and consistency findings with 43 evidence screenshots from the wider walkthrough. Preserve that backlog until the owner requests fixes. Both standalone copies are rebuilt; cache is `relay-v39-pause-heading`.

## October 31 - First-tap actions by default

New players now start with **Confirm before acting** off. The first legal target tap applies an action; existing saved on/off preferences still take precedence. Guided spotlight lessons keep their authored confirmation steps. Help text describes the new default. Both standalone copies are rebuilt; installed-app cache is `relay-v38-first-tap-default`. Browser fixtures that exercise previews now opt into confirmation explicitly.


## October 31 - Stormbound pass 6: buttons v2, energy shows only the number

Owner: "the buttons still look shitty … make them smooth and neat. All the text in them should be clean and well spaced and sized." Also: drop the "/ 2" from energy.

- **Why pass 5 looked rough.** Its SVG chevrons were scaled bitmaps-in-effect. Outlines came out uneven, the arrow points were long and spiky, the hex studs floated off the tips, and the text was not sized to the face.
- **Buttons v2 (end of `match-sheets.css`, "Buttons v2" block).** Pure CSS geometry drawn at screen resolution. The button element itself is the dark outline plus a 3px lip. It is clipped to a short-ended gem bar (`--k:.62` point slope) with a diamond stud fused to each tip; the gold dots are in its background. `::before` is the brass rim and `::after` is the face, with a gloss band over a gradient. Their insets use the 1.18× tip factor so every edge runs parallel and lines stay an even 2px on the slants.
- **Text scale.** One scale: Battle 32, Back to game 18, Confirm 17, default 16, End turn 15, red 14, menus 13 (11.5 under 380px). All uppercase display at .07em tracking; sub-labels in DM Sans 11–11.5px, sentence case. Text centres on the face; the lip is padding.
- **Layering.** The base rule is `:where(…)` plus 3 `:not(#…)` ids, which beats every older button rule. Colours (cream, red, slate for disabled or End turn during Confirm) and sizes use 5 ids, so they always win over the base. Set sizes with `--h`/`--fs` only and colours with the colour variables only. The pass-5 `--orn-gold/cream/red/slate` SVGs are unused now but left in the kit line.
- **Coverage.** The result sheet's "Watch replay" (`.start-row>.secondary`) is now a cream button.
- **Energy.** Only the crystal number shows. `.ec-max` stays in the DOM at `font-size:0`, so `innerText` is still "N / M" (pacing-browser) and assistive tech still reads the maximum. The `#energy` title keeps the full text.
- **Gotchas fixed.**
  - The base forces `display`, so a `[hidden]` rule (6 ids) keeps hidden buttons hidden.
  - Reserve-row Deploy/Redeploy (`.reserve-action .primary`) are compact and sentence case; deployment-browser reads "Redeploy" from `innerText`.
- **Tests.** npm test (264), cycle and 22 browser suites pass; the same 9 pre-existing suites fail the same way.
- **Cache.** `relay-v37-buttons-v2`; both offline copies rebuilt.

## October 31 - Stormbound pass 5: ornate kit (buttons, settings panel, energy, cards)

Owner request: "the cards and end turn button and the settings screen and energy counter all look crappy still. Take more inspiration from the complexity of Stormbound's buttons and settings screen." RELAY uses its own hex motif instead of Stormbound's diamonds.

- **Kit.** `tools/make-ornate-kit.py` generates SVGs as CSS custom properties on one `:root{--orn-…}` line in `match-sheets.css` (regenerate and replace that line):
  - chevron buttons in four fills (`--orn-gold/cream/red/slate`), layered as ink outline, brass rim, ink hairline and face, with hex studs at both tips;
  - a notched brass panel frame (`--orn-frame`);
  - hex toggles (`--orn-toggle-off/on`) and a hex close button (`--orn-close`);
  - a faceted energy crystal (`--orn-crystal`) and a faceted cost gem (`--orn-cost`).

  Data URIs must escape `"` and `#`; the button and frame SVGs need explicit `width`/`height` for 9-slice.
- **Buttons.** `.primary`, `.end-turn` and `.battle-btn` draw their face as a 9-slice `border-image` (`0 48 fill / 0 var(--cap)`), so the chevron ends keep their shape at any width. Size them with `--cap` (about 0.8 × height). The disabled state, and End turn while Confirm shows, use slate. The Section-2 clip-path layers are switched off.
- **Cream and red buttons.** Cream chevrons: pause-menu links, the arena button in pause, and match-sheet `.modal-actions>.secondary`. Red: Concede. Confirm is now two lines on one face (`.confirm-main` and `.confirm-what`).
- **Pause / settings.** The pause screen is a centred framed panel (border-image frame) instead of a bottom sheet:
  - a dark header band titled "Paused" with ruled hex ornaments, and the hex close button on the band;
  - a gold "Back to game";
  - cream chevrons in a 2-column grid. Labels shortened to **Rules** and **Replay**; their aria-labels keep "How to play" and "Watch replay";
  - a ruled "Preferences" label and hex checkbox rows, with all ids and inputs unchanged;
  - a red Concede.
- **Energy.** `.energy-count` is now `<span class="ec-now">` (on the faceted teal crystal) plus `<span class="ec-max"> / N</span>` (a brass-outlined dark tab). `innerText` is still "N / M", which pacing-browser relies on. The faction chip and cycle tab use the same brass-outline style.
- **Cards (phones).**
  - a thick faction-coloured frame (gold for personal cards);
  - a faceted gold cost gem breaking the corner, greyed when unaffordable;
  - a brass ring around the art and a cream name ribbon with notched ends across the bottom of the art;
  - cream stat studs.
- **Also.**
  - The hand stays hidden while an order is being chosen; a pass-4 rule had outranked that.
  - The result sheet says "1 ROUND" when the match lasted one round.
- **Tests.** npm test (264), cycle and 22 browser suites pass; the same 9 suites as before (failing since `59ab4be`) fail the same way. Constraints learned:
  - Nothing in the pause panel may stick past its padding edge (action-confirmation checks `scrollWidth`).
  - `.ec-now` and `.ec-max` must stay inline-block inside an inline-block `.energy-count`. Flex children are blockified and would add a newline to `innerText`.
- **Cache.** `relay-v36-ornate-kit`; both offline copies rebuilt.

## October 31 - Stormbound pass 4: installed-app edges, compact hand, cycle tab

Owner requests: the home-screen app showed blank bands at the top and bottom; the cards were too tall; the board should take that space; the deploy tray overlapped the top of the board and the End turn row overlapped its bottom; cycling should work like Stormbound.

- **Installed app edges.**
  - `apple-mobile-web-app-status-bar-style` is now `black-translucent`, so the night backdrop runs under the clock.
  - `theme-color` and the manifest colours match the backdrop.
  - `html,body` have a solid `background-color` (#102a24, the dark hill at the bottom of the backdrop). WebKit fills any band around a home-screen app, and overscroll, with that colour, so nothing shows as an unrelated blank strip.
  - The old v0.10.2 note chose `black` because iOS 26 blurred content under a translucent bar. The top bar already pads with `env(safe-area-inset-top)`, so only backdrop sits under the clock.
  - iOS may only pick up the new status-bar style after the app is removed and re-added to the Home Screen. If the bottom band still appears on a device, it is now the same colour as the backdrop.
- **Board clearance (phones).** `drawTiles()` adds more space above the board (under the deploy tray) and a deeper bottom lane. The phone cliff is shallower (three strata, no hanging rocks), so the energy/End turn row sits fully below the island.
- **Compact hand (phones).**
  - `--dock-h` is 136px (124px on short phones), down from about 194px, and the board takes the height.
  - Cards are about 3:4 with a new frame: a faction-coloured inner rim (gold for personal cards), a hexagonal cost gem on the corner, the art window, the name (`fitCardNames()` shrinks a long single word to fit) and the stat chips.
  - The owner's "Deploy N energy" tag is a small dark pill; on 320px phones it is one line under the gem.
- **Compact order panel (phones).**
  - It has the same height as the hand, so the board never moves.
  - It shows one guidance line, the card name and cost, two lines of rules (hold the card for the full text), then "who acts".
  - For basic Move/Jab/General with an actor chosen, the details step aside (tap another unit to switch).
  - In the Confirm state only Confirm and × show.
- **Cycle tab.** `#cycle-side` is in `index.html`, beside `#hand`. It is visible only while `canCycle()`: your turn, actions phase, not tutorial/lesson/replay, `cyclesUsed===0`. Tap it to arm `cycleMode` (cards wiggle, prompt "Tap a card to swap it for a new one"), then tap a card to cycle it. Tapping it with a card already selected cycles that card. Selecting a unit or card cancels it. It disappears after use and comes back next turn. The old "↻ Cycle selected card" text button stays in the DOM but is hidden. New test: `tests/cycle-browser.cjs` (390 and 1365).
- **Overfull hands** (6+ cards) show about 4½ cards and scroll.
- **Tests.** npm test (264), the new cycle test and 22 browser suites pass. The same 9 suites as before (failing since `59ab4be`) fail the same way.
- **Cache.** `relay-v35-compact-hand-cycle`; both offline copies rebuilt.

## October 31 - Stormbound pass 3: the board as a floating island

All of this is in `drawTiles()` and is presentation only.

- **Island cliff.** Stacked rounded-hex slabs under every cell (`slab(dy,…)` from +62 up to the grass lip) form a deep earth cliff. Each layer shows as one scalloped stratum, darker with depth. A soft ink shadow sits beneath.
- **Hanging rock.** Bottom-edge cells (an off-board ring cell sits directly below them on screen) get a hanging rock tip and sometimes a root (`drips`). This uses screen positions, so it also works for the flipped North view.
- **Props.** Garden props no longer spawn below the bottom edge, where the cliff now hangs.
- **Glow.** A moonlit glow (`#islandGlow`) sits behind the island. It is sized to the board's viewBox so it never shows a hard edge.
- **Lighting.** Each tile top gets one overlay path filled with `#boardLight`, a `userSpaceOnUse` gradient over the whole board: slightly lighter at the rival end, slightly darker at yours. It is under units, highlights and threat shading, and has no pointer events.
- **Unit shadows.** Units have a larger, darker contact shadow.
- **Cache.** `relay-v34-island-diorama`; both offline copies rebuilt.

## October 31 - Stormbound pass 2: signature button, one palette, quieter copy

- **Signature button.** Every `.primary`, `.end-turn` and `.battle-btn` now shares one shape: a gold bar with hexagonal end caps, an ink outline and a hard lip. The block is "Signature button" near the end of `match-sheets.css`. The shape is drawn by `::before` (ink) and `::after` (fill) clip-paths, so markup, ids and tests are unchanged. The selector suffix `:not(#_):not(#__)` only raises specificity above older rules, including `!important` ones and the arena styles injected at runtime. Use `--fill` to recolour it: disabled is slate, and End turn turns slate while Confirm is showing.
- **One palette.** Navy backdrop, cream for things you press or read, gold only on the signature button, teal and coral only for the two sides. Changes:
  - The home arena row is navy instead of purple, and its Play pill is cream.
  - The mode switch's active side is cream instead of teal.
  - The active home tab is a gold underline instead of a gold fill.
  - The arena page is the same night page as the rest of the app, instead of a cream paper sheet. These overrides are prefixed `#modal-root` so they win over `arena-style.js`.
- **Copy.** Removed:
  - the home tagline under the logo;
  - the "YOUR DECK · FACTION" eyebrow, now just the faction name;
  - the home tile subtitles. "Play with a friend" is now **Friend match**; its aria-label is unchanged.

  Battle reads "General Assault vs Normal bot". Other copy changes:
  - The arena row says "Arena 1" plus the name. Its aria-label carries the progress.
  - The arena header says "Arena 1". Encounters show their difficulty, "Cleared" or "Clear X to unlock".
  - The result sheet's eyebrow is just the mode name.

  Eyebrow tracking is tighter everywhere. The home `.intro` sentence stays, because it carries the tappable keywords that new players and `keywords-browser` use.
- Tests: `home-browser` and `fullscreen-browser` checked for the removed tagline and now check the logo. Same pass/fail picture as pass 1: npm test (264) and 22 browser suites pass. The 9 suites that already failed on `59ab4be` fail the same way: assault, arena, balance, factions, infrastructure, input-shortcuts, phase-gate, fullscreen and mobile-panels.
- Cache `relay-v33-signature-button`; both offline copies rebuilt.

## October 31 - Stormbound pass: quieter match HUD, bigger board

Owner request (after a Stormbound comparison): cut the match HUD and remove the general health plaques, since health already reads on the general's token, so the board can grow.

- **No general plaques.** `renderPlaques()` (name kept for its call sites) no longer draws the SVG plaques; `PLAQUE_H` is 0 and `#plaques` stays empty. Each side gets one small **faction chip** (`.side-chip`, keeps `data-plaque`, `top`/`bottom` and the "Your …/Rival …" aria-label, taps open `factionHelp`): resource count, plus cores banked in Heist. Rival chip: `#rival-chip`, top-right corner of `.board-wrap`. Yours: `#own-chip`, right after `#energy`. Desktop hides both chips because its faction meters already show the same thing.
- **Bottom lane (phones).** `.board-wrap` has a fixed `padding-bottom` lane; `placeDock()` centres the energy pill, your chip and End turn in it, so nothing covers a hex at any phone size. Phone tiles grew ≈ 8–10% (390×844: hex 46→50px; 375×667: 32→34px).
- **One gold button.** The whose-turn pill is now a dark pill with a teal (you) or coral (rival / North) ring and dot. The general's command is styled like Move/Jab, with the same small cost tag instead of "· 2 energy". End turn goes dark while Confirm is showing, so only one gold button is visible at a time.
- **Quiet dock (phones).** `body.quiet-dock` is set at the end of `render()` when nothing is selected and there is no lesson, replay, beginner tip or warning. In that state `#instruction`, `#steps` and the Move/Jab/General row are hidden, and the hand cards take the height (bigger art). Tapping a unit, card or deploy card brings everything back exactly as before. The tutorial and coach tips always keep the guidance line. The board size never changes between these states.
- Tests: `tests/friend-view.cjs` now checks the faction chips on phones (desktop has none), and `tests/online-browser.cjs` starts a move by tapping the unit. Passing: npm test (264), board-input, ui-layout, spotlight, keywords, rimebound, hold-inspect (+offline), deployment, deploy-tray, returns, online, friend-entry, crew-info, home, pacing, tutorial, workshop, action-confirmation, offline, bot, pwa. These already failed on `59ab4be` before this change and fail the same way after it: assault, arena, balance, factions, infrastructure, input-shortcuts, phase-gate, fullscreen, mobile-panels. Cache `relay-v32-stormbound-hud`; both offline copies rebuilt.

## October 30 - Turns, attacks, selected card, board size

- **Whose turn:** `#turn-pill` shows `#turn-who` (gold "Your turn", coral "Opponent's turn" with thinking dots, teal/coral South/North in pass & play) via `renderTurnPill()`; `body.rival-turn` dims your hand. On phones the pill replaces the wordmark and Enemy reach (`#threat-toggle`) moves into the top bar.
- **Attacks:** `aim()` telegraphs every damaging command (attacker hex glow, dashed aim line, red reticle) before the existing lunge/projectile; hits add a red ring and burst; damage numbers are larger. `actionCaption()` fills `#action-caption` over the board ("Ram jabs Mycel −3", KO tag) for both sides. The bot waits for animations (`animEndAt`).
- **Selected card (phones):** compact round × beside the instruction, no scrolling: `fitSelected()` shrinks the panel text until it fits; Confirm sits underneath when ready.
- **Board:** phones drop the old chip space and tighten plaque padding in `drawTiles()`, the top bar is 44px and the tray layers over the rival dome (tiles ~6% wider).

## October 30 - Crew info pages (Clash Royale-style)

Owner request: the crew info page should look like Clash Royale's unit page and swipe between abilities, stats and description. `crewInfoHeader()` now renders a `.crew-showcase`: a tilted card thumbnail (deploy-cost gem or crown, family ribbon), outlined name with a gold CREW/GENERAL subtitle, and the unit standing large on a faction-lit floor, with the deploy price and live status chips at its feet. `crewInfoSections()` renders a dot pill (`[data-crew-page]`, role=tab) and a `.crew-pager` with three scroll-snap pages: **Abilities** (command/passive/evolution as medallion bars, then personal cards), **Stats** (stat discs, live tags, deployment facts or general rules) and **About** (role, family trait with its other members when the family is a sub-group, and the faction). `modal()` calls `wireCrewPager()` whenever a dialog contains a pager: touch swipes natively, dots/arrow keys/mouse drag change page. Styles are the "Crew info, v3" block at the end of `match-sheets.css`, scoped to `.match-sheet:has(>.crew-showcase)`; the faction overview (`.faction-sheet`) still uses the older hero. Card inspection was left unchanged. All three entry points (Factions tab, workshop ⓘ, in-match tap/hold) share it; ids and test hooks are kept. Cache: `relay-v30-crew-info-pages`; both offline copies rebuilt. `tests/mobile-panels-browser.cjs` already failed in `applyTutorial` before this change.

## October 30 - Optional action confirmation

The pause menu's Preferences now includes **Confirm before acting**, off by default for new players (existing saved choices are preserved) and saved as `settings.confirmActions` in the existing settings storage. Turn it off to hide Confirm and apply an order on the first legal target tap. Actor/card selection alone does not submit a targeted order; target-free self orders apply on their action tap. Phase Gate still needs two distinct hexes. Invalid taps, keyword help and hold inspection do not submit an order. The existing engine commit, undo and online command paths are retained, with no rules changes. Switching the setting off never submits an already pending order. Spotlight lessons always retain their authored confirmation steps.

Built on Claude's latest `8c87d29` source, preserving all-faction card illustrations, floating phone controls, stat discs, inspection pages and bold-only keyword help. Both offline copies are rebuilt; installed-app cache is `relay-v29-optional-confirmation`.

## October 30 - Card art (all factions)

Every spell card (132: Circuit, Bloom, Bramblefolk, Rimebound and neutral) now has its own hand-drawn SVG in `dist/card-art.js` (`CARD_ART`, `cardIllustration`, `hasCardArt`), shown in the hand, workshop, card sheet, crew info and card hold. Personal cards add an owner portrait coin; faction art windows carry a faint motif. Cards without art would fall back to the old portrait/icon art. Read **CARD_ART.md** before drawing art for new cards; `tests/card-art.test.mjs` lists finished factions in `DONE`, and `tools/card-art-sheet.cjs <faction>` renders a review sheet. `card-art.js` is in the service-worker assets and the standalone builder. Also this session: crew info uses stat discs, tiles use `miniStats()`, the faction overview/help/reserves/pause/home Learn/sign-in lost their boxed panels, and phones float the dock with a bigger board. Cache now `relay-v31-turns-attacks-board`.

## October 30 - Integrated Claude updates

The match redesign is merged with all six GitHub commits through `932b9ff730128fd04dc0de58d4ac641cd66baeee`, rather than replacing that newer source with the earlier local checkout. Preserve Claude's deploy-card tray and chosen-home-hex flow, crew hero/lives display, bold-only keyword styling with per-block deduplication and compact-label exclusions, paid-deployment tutorial (`TUTORIAL_VERSION` 3), and bot deployment-search calibration. The corresponding engine, bot, tutorial and test updates remain authoritative; the redesign adds presentation without introducing additional rule changes.

The active installed-app cache is `relay-v23-match-redesign-bold-keywords`; both standalone copies are rebuilt and identical. The GitHub integration is connected, and publication can use its Git data API when the local terminal cannot resolve GitHub or write the checkout's Git metadata. Build the final commit on the latest remote parent and use an expected-head, non-forced branch update. This handoff records the tested source; publication and production deployment still require their own successful results.

## October 30 - Match UI and mobile sheets

`dist/match-style.css` and `dist/match-sheets.css`, loaded after the existing visual system, restyle matches to match the lobby/workshop. Preserve both in `index.html`, the service-worker asset list and `build-standalone.mjs`. These changes do not modify rules, content, save keys or the Backyard After Dark board art.

The phone dock now owns the energy count and a full-size End turn button, rather than floating them beside the general plaque. `placeDock()` clears the old positioning flags; responsive CSS owns its geometry. Keep the portrait board/dock/hand on one screen and Confirm reachable outside scrollable details. The old step list, repeated hints and coach panel stay out of the match presentation. Beginner tips still work through renderInstructionTip(), sharing the single guidance line; How to play retains the full rules, tip reset and optional spotlight lesson.

Match pause, tutorial pause, results and card inspection use `match-sheet` bottom sheets on phones. How to play, crew/general/building inspection and Reserves use `page-sheet` full-screen pages. Preserve their IDs, handlers, complete ability text, bold keyword links, hold-to-inspect and return/deployment semantics. Mobile overlays use `overflow:clip`, and full pages have no translating entrance animation: otherwise keyboard focus can scroll the backdrop and immediately close a keyword explanation. The inner reading surface remains scrollable.

Keyword help uses bold text without dotted borders or underlines, matching the owner's requested Claude styling. Keep click/touch/keyboard help and its visible focus outline. Both offline copies are rebuilt; cache version is `relay-v23-match-redesign-bold-keywords`. See the newest TESTING.md section for all checks and [the 76 before/after screenshots](docs/screenshots/match-redesign/README.md). The earlier terminal-only publication blocker is superseded by the connected GitHub workflow described above.

## v0.13 — Paid deployment, two lives, and readable inspection

**Tutorial teaches deployment (owner request):** lessons now use `deploymentMode:'paid'` like real matches. `makeTutorial()` marks crew on the board as deployed once and starts **Volt in reserve**; the core track is `[0,1,2,3,14,9…13]`, where new step 14 (“Deploy a teammate”, turn 2, 2 energy beside Formation’s 1) deploys Volt to (−2,3) through the Deploy tray: spotlight → Volt’s card → glowing home hex → Confirm. Steps were appended so existing indices stay stable. The Stalker knockout text now explains paid returns. The optional buildings track starts from a prepared team with Volt already deployed. `TUTORIAL_VERSION` is 3, so lesson progress saved under the old classic rules is discarded (the `relay.tutorial.v2` storage key is unchanged). In the tutorial the deploy hex is never auto-selected, so the player taps it.

**Keyword style (owner request):** game terms are plain **bold** (no dotted underline) and still tap/hold/Enter to explain. `keywords.html()` and the page scanner mark each term only once per text block (paragraph, card summary, instruction…); compact labels (`.unit-stats`, `.personal-count`, `.stat`, `.card-family`, `.card-bottom`, `.basic-label`, chips, tags, workshop headings) are never marked. Copy that mentioned "dotted words" now says bold terms.

**Deploy cards (Claude, after v0.13):** in paid matches the Reserves strip is a **deploy tray** (`renderDeployTray()`): your reserve crew are small cards with a cost gem, two life pips and a flag (NEXT TURN / LAST LIFE / OUT); affordable ones glow gold. Tap one → `selectDeploy()` sets `mode='deploy'`, `actorId` = that unit, and `E.legalActions({mode:'deploy',actorId})` gives one action per free home hex, which glow gold (`body.deploy-mode`). Tap a hex, check the preview, Confirm; `deployFx()` drops the unit in with a ring, burst and "DEPLOYED!" / "BACK IN!" (bots too). Tapping the card again cancels. The **Reserves ↗** button (`.return-summary`, rival faces with lives) still opens the detailed dialog, whose Deploy buttons place on the preferred hex as before. Classic countdown trays are unchanged. Crew info (`crewInfoHeader`) now has a faction-coloured hero with portrait, deploy-cost gem and a live status with lives (`livesLeft(u)` = current life + remaining paid returns); reserves show full health instead of 0. Personal spells appear as small gold cards with cost and kind. The workshop's crew cards, crew row, Decks tab and Custom match show deploy costs as gems, and the crew row totals the deploy cost.

The owner chose general-only Assault openings and individually priced crew. Normal matches now use `deploymentMode: 'paid'`: all crew begin in reserve, pay their authored `deploymentCost` (1–4 energy) from the normal shared energy budget to enter at full health on a free rear home hex. After a first KO, pay the same cost for one return, from the next own turn. The second KO is permanent; waiting never returns crew for free. Heist also starts with reserves and ends if a crew has no lives left. When both Assault crews are permanently exhausted, general health decides immediately. See [DEPLOYMENT.md](DEPLOYMENT.md) for all 57 prices and exact rules. These are first playtest prices. All 29 starters have an affordable opening. Deck construction was left for Claude; this change only adds price labels to its unit choices.

`engine.js` provides `deployCost`, `canDeploy`, `deploymentHexes` and `apply({type:'deploy',unitId,hex?})`. Units track `deployments` (0/1/2) and `deployAvailableOwnerTurn`. Normal `app.start()` and friend-room creation select paid mode explicitly. `createMatch()` defaults to classic for prepared tutorials/puzzles and existing authored rule fixtures; do not accidentally switch those to empty boards. Server deployments use authoritative prices/life counts and the same deterministic engine. Bots consider deployments and permanent losses. New matches are required because the content fingerprint changed; decks remain compatible.

The compact **Reserves** tray shows every offboard unit, deployment costs, remaining lives and permanent losses without covering board tiles, including North online perspective and 320px phones. Its roster explains unavailable actions. Classic training countdowns use the same tray with all countdown chips visible. Hold a hand card or its selected-card preview for full details; a hold preserves the pending order and cancels on dragging. Personal spell cards clearly separate **Deploy** owner price from the spell's cast cost, including Architect's effective discount. Crew info uses labeled stats, ability sections, full spell text and expandable family background. Preserve `tests/deployment.test.mjs`, `tests/deployment-browser.cjs`, `tests/crew-info-browser.cjs`, `tests/returns-browser.cjs` and the expanded hold tests.


**Code version:** 0.13.0 (home screen + player accounts + Moonlit Garden arena + five AI difficulties + phone fullscreen + Rimebound faction + Backyard After Dark art + spotlight tutorial + global keyword help). **Handoff date:** October 29, 2026.

This document describes the actual implementation. It does not assume every idea from the design conversation was built. The owner's next request defines the next task; the roadmap below is context, not blanket authorization to implement everything.

## Start here

This is an existing, working game. Continue it in place rather than replacing it with a new starter or framework.

- Product: original, approachable, turn-based hex tactics with substantial faction, team and card synergies.
- Main mode: **General Assault**, four crew plus one faction general per side on 51 hexes (a radius-4 hexagon with the outer hex of each of the five middle rows removed, so the board is narrower and taller).
- Secondary mode: **Core Heist**, three crew per side on 37 hexes.
- Both modes use **14-card decks**, five-card hands and an independent 2-to-6 energy curve.
- Roster: 57 crew (15 in each established faction, 12 Rimebound); four generals; 143 cards; 11 building types.
- Factions: robots/The Circuit, aliens/The Bloom, squirrels/The Bramblefolk, frost/The Rimebound.
- Current hosted URL: https://relay-core-tactics.daniel-polonsky22.workers.dev/
- Hosting: Cloudflare Workers with static assets and D1. GitHub main publishes automatically; see CLOUDFLARE.md. The earlier Netlify and owner-private OpenAI Sites deployments are retained as historical deployments; preserve their identities and data.
- Static browser game with deterministic rules and a local worker opponent. Optional Netlify Functions on Netlify Blobs provide **player accounts** (`server/accounts.mjs`) and private friend rooms (`server/rooms.mjs`). No other database, payments, analytics, matchmaking, external AI calls or runtime CDN dependencies. Everything except accounts/rooms works offline and signed out.

Read [README.md](README.md), then the current [FACTIONS.md](FACTIONS.md), [BUILDINGS.md](BUILDINGS.md), [GENERALS.md](GENERALS.md), and [TESTING.md](TESTING.md). The authoritative data and behavior are in **dist/content.json** and **dist/engine.js**. Older TESTING sections and BALANCE.md describe historical versions.

## What the owner wants

The owner wants a mobile strategy game they can half pay attention to while listening to an audiobook: untimed turns, clear actions, little mechanical execution, but interesting positioning, team composition, combos and choices. Stormbound was a reference for accessible strategic depth and faction/unit interactions. Its card leveling grind was specifically disliked.

The owner rejected generic games, exact copies of Stormbound, concepts that were difficult to understand, and gameplay that was too shallow. Adding nearly identical damage, heal and shield cards is not the desired solution. The factions should produce different decisions:

- Robots establish and defend powerful infrastructure and connected formations.
- Aliens spread infection, decide when to consume it, and evolve.
- Squirrels prepare efficient movement routes and coordinated ambushes.

Use original art, mechanics and names. Keep stats fixed and content unlocked.

### v0.12 — Home screen and player accounts

The owner asked for a neater home screen with deck building, multiple saved decks, play, and sign-in, inspired by Clash Royale and Stormbound (layout ideas only; the art stays RELAY's own).

- `welcome(tab)` in app.js renders a full-screen lobby as `.modal.welcome.home` (keeps keyword help, focus handling and tests). Tabs in a bottom bar: **Battle** (logo, the chosen deck's crew + general on a faction-coloured hill, deck pill, big **BATTLE** button, General Assault / Core Heist switch, Learn to play / Custom match / Build a deck tiles, resume card), **Decks** (your decks + starter decks; tap to use, Edit, Copy, two-tap Delete, + New deck), **Factions** (each faction's general, mechanic and full crew; tap a crew member for details), **Learn** (guided match, rules, faction guide, glossary, puzzles). The profile chip (top left) opens the **Account** view.
- **Deck workshop** (`crewBuilder()`) is a full-screen Clash Royale-style page: faction switch; the deck on top (crew row of 3–4 slots plus the fixed general, then a 14-slot card grid — 7 across on phones, 14 on wide screens — with average energy); the collection below (crew grid with HP, stats, personal-spell count and ⓘ details; shared cards as a card grid with Faction/Neutral tabs, cost gem, SPELL/BUILDING tag, effect chips, copy pips and −/+). **Gold frame = personal spell** (arrives with its unit, only it casts it, not separately removable); **teal = shared card** (your pick, any crew, max 2). Tapping any card opens a bottom sheet with the full text, a plain statement of its kind and Add/Remove. Tapping a filled deck/crew slot removes it. Test hooks kept: `[data-faction] [data-robot] [data-peek] [data-plus] [data-minus] [data-slot] [data-tab] #deck-name #save-crew .builder-footer .deck-warning .general-preview #back-setup`; the scroll container is `.wb-view`.
- **Custom match** (`setup()`) is a full-screen matchup page in the same style: General Assault / Core Heist switch, your deck VS the rival deck as faction cards with crew + general (tap a card to open the native deck picker; Edit deck, Swap), then segmented choices for Opponent (Bot / Pass & play), Bot level (five levels + description), Arena and First turn, and a gold START MATCH with a one-line summary. The original `<select>` ids (`#objective-select`, `#squad-select`, `#rival-select`, `#mode-select`, `#difficulty-select`, `#map-select`, `#first-select`) remain the source of truth: deck selects are invisible overlays on the cards, the others are visually hidden and driven by the `[data-seg]` buttons, so tests and keyboard use keep working. Switching mode keeps opponent/arena/first-turn choices. Its × returns home when opened from home. Note: phones hide every `footer` and `h1` element, so new full-screen pages must use other tags.
- BATTLE starts a solo match at once with the chosen deck against a random starter deck from another faction on a random arena (`quickBattle()`). Custom match (`#quick-play`) still opens the full setup (pass & play, arena, rival, bot, first turn). A saved unfinished match asks before it is replaced.
- The chosen deck per mode is `settings.activeDeck = {assault, heist}`. Saving a deck in the workshop makes it the chosen deck. When the workshop/setup/rules/unit details are opened from the home screen, their × (and Escape) returns to the home screen (`returnHome`); the in-game ☰ menu has **Main menu**.
- Keep these IDs, which tests use: `#battle`, `#quick-play`, `#customize`, `#learn-tutorial`, `#resume`, `#learn`, `#profile`, `[data-home-tab]`, `.welcome .intro` (keyword links), and the Rimebound mention on the Battle tab.
- On phones the Battle tab fits one screen without scrolling (checked at 390×797, 390×664, 375×647 and 320×568); the other tabs scroll inside `.home-view` while the tab bar stays put.

**Accounts** (`server/accounts.mjs`, `netlify/functions/relay-accounts.mjs`, `dist/account.js`): username + password (no email, no password reset yet). Passwords are hashed with scrypt (N=16384, r=8, p=1, 16-byte salt) and never stored or logged. Sessions are random 256-bit secrets (only their SHA-256 is stored), sent as `Bearer <username>.<secret>`, up to 10 per account, 180 days. Eight wrong passwords lock sign-in for 15 minutes; sign-ups are limited to 8 per network per hour (`x-nf-client-connection-ip`; the local dev server relaxes this). Requests from other origins are refused. The account stores the display name, the deck list (each deck re-validated with `E.validateDeck`, max 40) and the chosen decks, with a revision number: stale writes get 409 and the client merges and retries. Signing in merges decks made on the device into the account; afterwards every deck change uploads the full list. Offline or failed uploads keep `dirty` and retry on the next launch. Signed-out play is unchanged; the offline single-file copy shows that accounts need the online game. Netlify Blobs store: `relay-accounts-v1`. `package.json` again lists `@netlify/blobs` (an automated "Update Site source" commit had dropped it, which breaks function bundling).

**Private friend rooms restored (0.12.1):** `app.js` imports `dist/online.js`. The Battle tab has **Play with a friend**, and Custom match has **Friend room**. Create a room to share an invite link or the displayed code, or join using either. Preserve these controls during home-screen updates. `MULTIPLAYER.md` describes the flow and full Netlify deployment requirements. The phone update cache is `relay-v11-friend-rooms-release`; a GitHub push alone does not confirm that Netlify published it.

The Battle tab also shows the **Moonlit Garden arena** (built separately, see ARENA.md) as a `[data-open-arena]` row with cleared-stage pips from `window.RELAY_ARENA.summary()`; when opened from the home screen, the arena's × returns home. BATTLE uses the remembered AI difficulty (`difficultyProfile(settings.difficulty)`), which Custom match sets.

**Friend perspective:** both online players must see their own army and general/crew panel at the bottom. `boardDirection()` rotates the North guest's coordinate projection in `xy()` by 180 degrees; keep artwork/text upright and preserve canonical server coordinates and team IDs. The perspective stays fixed to the browser's seat through turn changes and reconnects, and resets on leaving online play. This applies to Assault and Heist. Verify `online-browser` and `friend-entry-browser`; do not restore a shared North-up board.

### v0.10 — The Rimebound and keyword help

The frost faction adds 12 original creature portraits, Wintermere, 24 personal spells, eight shared spells, and Winter Lock / Shatter Hunt decks for both modes. See [RIMEBOUND.md](RIMEBOUND.md) for the complete catalog and counterplay.

Three Chill freezes a crew member; lesser Chill loses one stack at the end of its own turn. Frozen blocks voluntary crew actions and Heist extraction through the end of its next own turn. Health damage, cleansing, or the universal one-energy `{type:'thaw',targetId}` action frees it. Thaw does not require an unfrozen caster, so an entirely Frozen crew can respond. Thawing grants Warm through the end of the target's next own turn; Warm blocks new Chill and repeat freezes. Generals and buildings are immune. Shatter consumes cold for damage. Frost has no extra currency or buildings. Rules and bot evaluation are shared across hosted and offline play.

Keep `frozen(s,u)`, `warmed(s,u)`, and `cold(s,u)` timing in engine.js authoritative. Cold is shown in board badges, unit tags, faction plaques, result previews, journal and keyword help. The Thaw button lives in the commit row so it remains reachable when the phone's card view hides basic controls. Bot search includes cold state in deduplication and values thawing/control.

`dist/keywords.js` now drives explanations throughout the UI, including Bastion's full spell descriptions. It enhances description text without stealing card-title selection, supports nested terms, touch, keyboard and focus return, and leaves user-written deck names alone. Instruction text must remain one flowing sentence beside its portrait; linked words inherit surrounding text color. Preserve the spotlight tutorial and both offline release copies.

### v0.9 art direction — "The Backyard After Dark" (UI only, no rule changes)

The owner wanted the UI to stop looking generic. Setting: robots, aliens and squirrels squabbling over a moonlit back garden.

- **Typeface:** `dist/fonts/relay-display.ttf` is an original chunky rounded display face drawn for RELAY (capitals, digits, punctuation; lower case maps to capitals). Source: `tools/make-display-font.py` (fontTools; strokes centre-line skeletons with a round pen; overlapping contours). Edit the skeletons and rerun it to change letters. Used for titles, numbers, buttons, card names and all board text (`--display`, `.disp`). Body text stays DM Sans. Space Grotesk is no longer referenced.
- **Icons:** `inkIcons` / `inkIcon(id,size)` in art.js — ink-outlined sticker icons (energy, heart, shield, jab, move, range, spore, acorn, charge, crown, build, card, info, root, power, mark, push, heal, draw, consume, ready, eye, ko, clock) plus line icons for the toolbar (menu, help, undo, cycle, x, next, mute, eye).
- **Scene:** night sky with moon, stars, hedge silhouette and fireflies behind the app; the board is a lawn slab with stepping-stone tiles, grass, flowers, mushrooms, pebbles and a lantern around the edge (drawTiles/propAt). Home-zone tiles carry the faction's motif (bolts, goo, leaves). The rival's general plaque sits on a faction base (factionBase).
- **Shapes:** candy buttons (lit top, dark lip, hard shadow), gem-cut numbers for energy and costs (`.energy-count`, `.cost-gem`, `.card-cost`), faction-framed cards (riveted robot plates, organic alien membrane, bark-and-leaf squirrel cards) that are art-first with effect icon chips computed from card data (`cardChips`), ribbon turn banner, ticket-style order card, stitched-paper modals, your general's portrait "speaking" the instruction line (`voiceFor`).
- **Motion (`animateCommand`, called from commit):** card flies from hand to its target, units hop hex-by-hex along their path, melee lunges, ranged/building shots fire a faction projectile, hits flash/shake with an impact star and a popping damage number, knockouts leave a fading ghost and a puff, heals/shields/spores/evolution sparkle, buildings rise out of the ground, new cards are dealt in, units idle-breathe and the selected unit bounces. Everything respects the "Smooth animations" setting. Buildings are now keyed DOM nodes (not rebuilt each render) so animations survive re-renders.
- **Personality:** generals speak short faction lines (`LINES`, `say`) at match start, sometimes at turn start, when hurt, and when their side knocks someone out. The result screen shows the winning team celebrating (or the loser slumped) with a quote and confetti (`celebrate`). Sounds are distinct procedural effects per action (step, jab, shot, card, build, KO, evolve, turn, win/lose); sound is still off by default.
- Desktop now also uses the on-board plaques (HTML scoreboard hidden); faction meters remain for the extra detail.

### v0.8 visual and clarity redesign (UI only — no rule or content changes)

The owner found the old beige UI generic and the many mechanics hard to follow. v0.8 restyles everything to match the ink-outlined sticker character art and adds explanation layers. CONTENT_HASH and save keys are unchanged, so v0.7 matches and decks still load.

- **Tabletop look:** dark table backdrop, cream card-stock panels with ink outlines and hard offset shadows (style.css tokens on :root). Board (v0.8 clean pass): rounded flat hex tiles with a soft slate plinth, gentle three-tone pattern, dashed team-tinted home zones, simple crates, no deco. Units are drawn to fit inside their own hex (no overlap): a single HP pill under the feet (team colour, gold outline for generals, blue ◆ shield segment, two dots for basic Move/Jab still ready on your turn), small status badges in the hex's upper corners (Spores/Root left, Power/Mark/Momentum right), name pill only on hover/selection. Selection, targets and Surround are rounded-hex outlines on the tile. Robot Circuits are thick ink-outlined links (bright yellow with a flowing highlight when powered, grey when not). Helpers: rhex(), hpPill(), badge() in app.js.
- **Turn flow:** the command dock shows energy, End turn, a 3-step guide (pick unit/card → tap glowing hex → confirm), a plain-language instruction (red when blocked), the result preview and Confirm (which names the order) near the top, then a unit plate (portrait, stats, status tags, Info) and the card/basic text.
- **Readiness pips** under your units show whether basic Move (teal) and Jab (coral) are still available; fully spent units desaturate. The roster shows the same as Move/Jab tags.
- **Keywords:** card, passive and building text is auto-linked (linkify + GLOSSARY in app.js); tapping a dotted word or a status tag opens a definition popover (#kw-pop).
- **◎ Enemy reach** toggle shades hexes rival units could hit next turn with basic Move + Jab (approximation, ignores line of sight).
- **Beginner tips:** five contextual coach tips during the first turns (settings.coach in relay.settings.v1; reset from How to play).
- **How to play** is tabbed: rules, board legend, factions, full keyword glossary. Tapping a faction meter explains that faction with its keywords.
- Cards show a cost gem, owner portrait/building art and a faction colour band.
- Phone layout (≤700px) is one non-scrolling screen built around the board (Stormbound-style). The board is drawn as a raised slab: tiles have a visible side face (rows spaced by KY=1.14 in xy()), sitting on a mossy terrain base; the viewBox is computed from the cells in drawTiles(). The HTML scoreboard and faction chips are hidden on phones; instead each side's general/score plaque (portrait, health, health bar, faction resource; tap for faction help) is drawn inside the SVG at the edge of its home zone (renderPlaques, #plaques layer, PLAQUE_H). Enemy reach floats top-left; energy / End turn float in the board's bottom corners; KO notices float over the board. Nothing that appears mid-match (buildings, KOs) changes the board's size — the old building HP strip above the board was removed (tests open buildings by tapping them). Below the board: one line of guidance or result chips, one row of action pills (Move / Jab / General, or ✕ + Confirm), then the whole hand (always fits). Choosing an order swaps the hand for a compact order card (actor portrait · name · cost · ⓘ, short effect with 'more', who-acts chips). .bottom-dock and .action-row are display:contents on desktop.

Existing ids/data-attributes used by browser tests were preserved. Fonts are still the bundled DM Sans / Space Grotesk (new font downloads were blocked in the build environment).

The owner prefers autonomous progress on authorized work and dislikes repeated routine confirmation questions. Make reasonable reversible decisions, complete/test work, and clearly explain genuine blockers.

A future commercial goal is to market gameplay with Reels, videos and tweets. No account creation, social posting, marketing automation or monetization was implemented. That historical goal does not authorize creating accounts or publishing posts.

## Run and edit

Node.js 22+ is sufficient. The game and rules tests have no npm dependencies.

~~~sh
npm start
# http://127.0.0.1:4173/
npm test
~~~

The static server serves **dist/**. There is no transpilation or framework build. Those files are the actual source; edit and refresh.

The included offline game is **[release/RELAY.html](release/RELAY.html)**. Rebuild it after runtime changes:

~~~sh
node build-standalone.mjs release/RELAY.html
~~~

Do not hand-edit the generated HTML as source. The builder embeds data, SVG art, fonts, lessons, modules and a classic Blob worker. It currently strips one-line imports/exports when combining engine/bot/worker code. Adding modules or multiline imports may require updating that builder. Verify a real offline bot reply, not just the opening screen.

This self-contained checkout was moved from a ChatGPT project mirror into the owner's actual Windows Documents folder. Do not depend on old Codex work/ scratch scripts; they are not part of the project. Relative paths are intentional so the folder can be transferred.

## Code and document map

| Path | Purpose |
| --- | --- |
| dist/index.html | App shell, SVG board layers, command panel, hand and modal hosts. |
| dist/style.css | Existing responsive visual system, mobile layout, board zoom, cards and infrastructure indicators. |
| dist/content.json | Rule constants, crew/general/building/card definitions, maps, presets and text. |
| dist/engine.js | State creation, deck validation, command application, effects, legal actions, geometry, buildings, power and invariants. |
| dist/app.js | UI selection, preview/confirmation, rendering, workshop, inspection, persistence, undo, journal, replay and worker scheduling. |
| dist/art.js | Original SVG art. Public APIs: robot(id, team, size), buildingArt(id, team, size), icon(). |
| dist/bot.js | Public-state evaluation and turn-planning beam search. |
| dist/bot-worker.js | Worker message adapter. |
| dist/lessons.js and lessons.json | Six original Heist practice puzzles; not a complete infrastructure tutorial. |
| dist/tutorial.js | Authored engine positions/orders: nine-order first match and five-order optional Robot buildings lesson. |
| dist/spotlight.js | Full-screen dimming, a single active target, arrow, short instructions, responsive placement and keyboard focus. App integration and separate progress storage live in app.js. |
| dist/keywords.js | Global glossary, text linking, related-term navigation, touch/keyboard popup positioning and focus return. |
| dist/fonts/ | Bundled fonts and licenses. |
| dist/manifest.webmanifest and icon.svg | Browser install metadata/icon. There is no service worker. |
| server.mjs | Local static server. |
| build-standalone.mjs | Offline single-file generator. |
| tests/*.test.mjs | Node rules/content/regression tests. |
| tests/*-browser.cjs and board-input.cjs | Real browser interactions. |
| tests/browser-runtime.cjs | Optional Playwright discovery and portable browser launch options. |
| tests/infrastructure-selfplay.mjs | Six mirrored complete bot games, replay/invariant checks, fingerprints. |
| infrastructure-selfplay-results.json | Current simulation evidence; other result JSON files are historical. |
| release/RELAY.html | Ready-to-open offline game. |
| docs/screenshots/ | Intentional desktop/phone handoff references. |
| artifacts/ | Generated browser captures, ignored by Git. |
| .openai/hosting.json | Existing Site identity and static deployment directory. Preserve it. |
| FACTIONS.md | Full current unit/card catalog, stats, personal counts, passives and evolved forms. |
| RIMEBOUND.md | Fourth faction's freezing rules, counterplay, complete roster, 32 spells and four decks. |
| BUILDINGS.md | Infrastructure rules, structure catalog, faction interactions and limitations. |
| GENERALS.md | Assault objective/restrictions and crew stats. |
| TESTING.md | Current evidence followed by historical checks. |
| TACTICS-UPDATE.md and BALANCE.md | Change history; BALANCE primarily records v0.6. |

There is no React, Phaser, bundler, database schema, authentication server or server-side AI to start.

## Team and deck rules — preserve these decisions

1. Choose four distinct crew in Assault or three in Heist, all from one faction. The general is added separately.
2. Each crew contributes its listed **0–2 personal cards**, usable only by that named unit.
3. Fill to exactly **14** with the faction's shared cards or neutral cards, at most two copies of each shared card.
4. Shared faction cards work for any crew member of that faction. Generals use their own command/basic actions and cannot cast crew cards.
5. Personal cards are unusable while their owner is knocked out. Another unit cannot spend them as generic actions.
6. A unit with no personal cards leaves more slots for flexible shared cards. A one-card specialist and a two-card caster therefore change deck construction.

The original 36 crew still have two personal cards each. Nine added specialists introduce the other counts:

| Faction | No personal cards | One personal card |
| --- | --- | --- |
| Robots | Ram, Sentinel | Architect: Siege Cannon |
| Aliens | Stalker, Carapace | Grafter: Living Husk |
| Squirrels | Scrapper, Dart | Waykeeper: Decoy Drey |

There are 75 personal and 36 shared cards. Buildings occupy those same slots, not a separate free construction menu.

Engine helpers: personalCards(deck), commonSlots(deck), completeDeck(deck), validateDeck(deck). Validation is strict about final count, faction, unique crew and copy caps. completeDeck pads/trims legacy/generated selections before loading/creating a match. The workshop shows overfilled-deck warnings when units change and lets the player remove selected shared cards.

Do not restore assumptions of two cards per character, six common slots, or twelve cards in Heist.

Three new preset IDs demonstrate the expansion:

- **assault_circuit_foundry — Circuit · Forward Foundry:** Architect, Volt, Ram, Sentinel. Focuses on foundry buildings. A gate pair was deliberately removed from this starter after its opening became too setup-heavy.
- **assault_bloom_evolution — Bloom · Evolving Colony:** Grafter, Stalker, Carapace, Oracle.
- **assault_bramble_paths — Bramblefolk · Hidden Paths:** Waykeeper, Scrapper, Dart, Burrow.

The earlier preset selection remains. Some tests/selfplay currently use indexes 11, 12, 13 for these new decks. Update them if reordering, or migrate those references to IDs.

## Shared turn, movement and combat rules

- Deterministic damage, no attack rolls.
- Each player independently gets 2 energy on its first own turn, then 3, 4, 5, 6. Cap 6; no banking. Both starting seats use the same curve.
- Five-card starting/refill target. Refill at turn end, not immediately after playing. Draw effects can exceed five; overfull hands remain.
- One free card cycle per team turn.
- Each unit has individual health, Move, attack damage and attack range. Base movement 1–3; attacks generally 1–3 damage at range 1 or 2. Some evolved forms reach range 3.
- Basic Move and basic attack each cost 1 energy, use no card, and each are available once per unit per global turn. Shorter moves are allowed.
- Across all reset sources, each unit can receive **one extra readied spent Move and one extra readied spent basic attack per turn**. Extra uses still cost energy. Resetting an unused basic does not bank a future use.
- Direct printed movement/attack spells follow their own values and are separate from that reset allowance.
- Crates block movement and line of sight. Units/buildings occupy hexes but do not block ranged sight. Some spells cross friendly crew, never buildings.
- Crew shields cap at 3; general shields at 2.
- Crew KO misses the next **three full own turns**, returning on the fourth: respawnAtOwnerTurn = turnsStarted + 4, including deaths during an own partial turn. Return at original slot/nearby free rear hex, with statuses/evolution reset. Generals/buildings never automatically respawn.

Coordinates are axial (q,r), with six neighbors. Distance is max(abs(dq), abs(dr), abs(dq+dr)). Assault uses radius 4 minus the ten hexes in content.json assaultBoard.removed (the leftmost and rightmost hex of rows r=-2..2), giving 51 hexes; engine offBoard() excludes them from cells() and blocked() treats them as off the board; Heist radius 3 gives 37. Three maps have fixed crate positions. Keep logical coordinates separate from the SVG projection.

### General Assault

Kill the rival general. It starts at 12 HP; health damage cannot heal through any direct/team/drain/Symbiosis route. Basic Move is one hex inside its shaded back two rows, even beside a squirrel cache. It can attack and use its faction command once per turn with shared energy.

Generals cannot be pushed, pulled, swapped or transported. Enemy effects must come from within two hexes regardless of printed range; area/chain/global infection cannot bypass this. Existing placed traps can hurt an entering general. Gun buildings never target generals, so crew infiltration is still required.

General death resolves at command end. At 64 completed player turns, remaining general HP decides; equal HP draws. No real-time timer.

### Core Heist

Bank two cores. A carrier moves/blinks only one ordinary hex per command. The core has two ordinary travel hexes per global turn, shared across walking, blink, passes and swaps. Pickup exhausts remaining travel. Forced pushes/pulls bypass travel. Carriers cannot use real tunnels/gates. Enemy primary hits deal +1 to a carrier.

End on an uncontested home pad, survive the reply, bank at next own-turn start. Adjacent enemies interrupt extraction. A new core arrives at the end of a banking turn unless the match ends. Construction is prohibited on pads, the core and its center spawn. Turn cap 48; banked score decides.

Original map boxes are static crates, not destructible new buildings. Older trap/spore fields in state.zones are also separate from buildings and their caps.

## Faction identities and structures

### Robots: powerful connected infrastructure

Up to four standing/constructing buildings. Adjacent robots and completed robot buildings form Circuits. A Circuit is powered when connected to the general, Volt, or an active Charge Generator. Moving/displacing/destroying a connector can disable it. Connection and power state are visible.

Shared Charge starts at 1, cap 5. The first actual spell/general-command shield gain each team turn grants one Charge. Link sharing, Pulse Mark chains, and Drive Momentum remain. Passive building shields do not recursively create Charge/Link shares.

- Charge Generator: durable power source; one Charge at turn start when connected crew exists.
- Relay Pylon: extends connection and, while powered, shields the least-shielded connected crew for 1 at turn start.
- Arc Turret: powered paid fire, 2 damage.
- Phase Gates: paired powered transport, shielding the arriving crew.
- Siege Cannon: Architect-only personal construction; powered paid fire, 3 damage.

A gun fires once per turn for 1 energy and 1 Charge, range 3 with clear sight, against enemy crew/buildings. It does not consume a crew Jab or a hand card. Architect discounts its own construction by one energy, minimum one. Workshop values are base costs; selected actions show actual cost.

### Aliens: infection, consumption and evolution

Spores persist on enemies, cap 3, until consumed, cleansed or cleared on KO. Positive primary hits on spored enemies can heal wounded Bloom crew within 3 for 1: once per command, twice per team turn. Consuming before damage removes infection before that hit's Symbiosis check.

Consume three Spores in one effect on a target to evolve the caster until KO. Do not pool small consumptions from different targets. Each alien has a fixed form; no choice menu. Forms use range/speed/attack changes, mitigation, regeneration, shields, infection or once-per-turn lifesteal. Read each character.evolution and FACTIONS.

Wisp's evolved form increases basic attack range. Carapace's increases attack damage. This avoids ineffective bonuses at Wisp's movement cap or Carapace's existing armor passive. A dedicated test checks every evolution grants a real benefit.

Maximum two living buildings. Spore Organ infects nearby enemies at turn start. Mycel Root heals wounded nearby crew. Grafter's personal Living Husk is an obstacle that withers after two active own turns. None heals a general.

### Squirrels: coordinated flanks and light conveniences

Shared Acorns start at 2, cap 6. The first two different crew making ordinary movement each turn gather one each. Repeated moves by one unit and forced movement do not farm it; generals do not Forage.

Two squirrel crew on opposite adjacent sides of an enemy create **Surround**. The first primary hit on that target each global turn gets +1. A different squirrel may deliver that hit at range. Buildings/generals do not supply flank positions. Orange outlines identify a surround. Printed adjacent-ally damage bonuses remain separate.

Maximum two buildings. Tunnel Entrances are cheap and fragile. Acorn Cache supplies nearby crew and improves basic movement by 1, capped at 3, never increasing general speed. Waykeeper's Decoy Drey deals 2 to the first enemy crew entering an adjacent hex, then destroys itself. It is a public trap, not hidden information/fog of war.

### Common building rules

- Build on an integer, visible free hex within 2 of a living friendly crew caster. No construction within 2 of the enemy general.
- Occupies its hex immediately; activates next own-turn start after the opponent's response.
- Pending construction counts toward faction cap. One of each named building, except paired gates/tunnels allow two.
- Construction card remains attached outside hand/draw/discard while standing. Destruction/dismantle returns it to discard.
- No building movement, crew-card casting, core carrying, shields, automatic respawn or displacement. Offensive spells can generally damage/infect/Mark them; ordinary crew heals exclude them.
- Any owner may dismantle for 1 energy. Robots may repair from adjacent crew for 1 energy, restoring 2 HP, once per building per turn.
- Travel requires completed matching entrances, crew beside entry and free hex beside exit. Costs 1 energy plus that crew's basic Move. Root, already-used Move, generals and core carrying block travel. Both phase gates need power. Phase arrival shields; Waykeeper gets a shield after tunnel use.

All eleven structures' exact HP, costs, ownership and effects are in BUILDINGS and FACTIONS.

## Engine architecture and extension pitfalls

configure(content) exports C, CH, CA, CONTENT_HASH. CH includes crew, generals and building definitions. State units hold crew/generals; **state.buildings is separate**. units()/alive() mean crew/generals. structures(), entity(), combatants() handle structures and combat targeting. Never accidentally include buildings in crew healing, respawn, Forage or Surround contributors.

apply(state, command, options) clones state and returns a new state. Invalid commands throw without mutating input, including RNG and card zones. legalActions enumerates candidates using the same validation. Add both application behavior and legal-action generation for new mechanics, or the UI and bot will not be able to use them.

Commands include play, basic, general, structure (fire/repair/dismantle), travel, cycle, end, concede. Cards are mostly data-driven, but several original handlers have bespoke logic. Update text, shortText, Assault variants, engine special cases and documentation together. A JSON number alone is not always sufficient.

Infrastructure uses circuit, powered, buildingActive, surrounded, turn-effect hooks, infrastructureActions and infrastructureCommand. Building IDs derive from command sequence. Events feed preview, effects, journal and replay; preserve them.

shortestDistance treats buildings as solid even when ignoring movable units; its cache includes building footprints. A regression verifies distances after construction/demolition. This differs deliberately from ranged sight, which only crates block.

Use jabRange, jabPower, speed and moveRange, including evolved stats and crew-only cache bonuses. Turn stamps separately track spent basics, bonus resets, passives/armor, Forage, Symbiosis and gun use. Do not collapse these into a single action-per-unit flag.

UI selection is separate from engine state. Personal cards bind the actor; valid ally targets still work, but clicking an unrelated ally must not transfer ownership. Basics and cards are separate controls.

A historical bug had invisible defeated crew SVG hit areas intercepting a legal empty-hex move. Inactive groups are now removed; board-input.cjs protects the fix. Destroyed buildings also must leave occupancy and hit areas immediately.

The UI includes preview/confirm, explicit used-action reasons, workshop validation, unit/building inspection, mobile board enlargement, undo, journal, replay and autosave. Preserve those flows in future UI work.

## Saves and compatibility

Browser local storage:

- relay.match.v7: current state, initial state and log.
- relay.decks.v3: named decks; old short decks completed to 14 on load. One invalid sibling must not discard valid decks.
- relay.crew.v1: legacy custom crew compatibility.
- relay.account.v1: signed-in session (username, display name, token, revision, unsynced flag). Never put the token in URLs or logs.
- relay.settings.v1 also keeps `activeDeck` ({assault, heist} deck ids) for the home screen's Battle button.
- relay.settings.v1: settings.
- Previous match keys are retained separately. v0.7 requires a fresh match.

Hosted and standalone/file-origin saves are separate. Moving the standalone path/browser may create separate file-origin storage. No cross-device sync.

Resume checks CONTENT_HASH and invariants. The hash covers rules, characters, cards, maps, generals, Assault board and buildings; included text changes can alter it too. Deliberately handle save/version compatibility. Do not silently interpret old saves with changed rules or overwrite old-version data. Stable character/card IDs also preserve named decks and replays.

## Testing

~~~sh
npm test
# or:
node --test --test-reporter=spec tests/*.test.mjs
~~~

Current suite: **223 passing cases**, including 28 frost mechanic/content/bot cases and 12 additional AI cases. All 143 cards have reachable plays in both modes. Coverage includes actor locks, variable card counts, attached-card return, construction response, power disruption, paid fire/repair, caps/placement, travel/root/carrier restrictions, range/LOS, Surround, useful evolved forms, passives, cold timing/immunity/counterplay, extraction interruption, bot Thaw/Shatter, path cache, general speed, hidden-information independence, worker-plan invalidation, invariants and exact replay.

Browser testing needs optional Playwright, not a game runtime dependency:

~~~sh
npm install --no-save playwright
npx playwright install chromium
# Keep npm start running in another terminal:
node tests/infrastructure-browser.cjs
node tests/assault-browser.cjs
node tests/board-input.cjs
node tests/pacing-browser.cjs
node tests/offline-browser.cjs # Included release; no preview server required
~~~

browser-runtime.cjs first tries installed Playwright, with a Codex bundled fallback on this machine. Defaults to Edge on Windows and bundled Chromium elsewhere. Set RELAY_TEST_BROWSER=chromium for bundled Chromium, or msedge/chrome. Most scripts accept RELAY_TEST_URL. Captures stay in project-local artifacts/, ignored by Git; deliberate handoff references are in docs/screenshots/.

Browser checks use real buttons at 1365px and 390px: workshop/save/load, ownership, construction/payment/undo/resume/activation, fire, dismantle, ranged attacks, tunnels, evolution, inspection and layout, plus prior general/KO/pacing regressions. The infrastructure script is the main expansion check. Older faction/balance scripts can contain historical content expectations that need adaptation when expanding the roster.

~~~sh
node tests/infrastructure-selfplay.mjs
~~~

This runs six mirrored Standard matches on three maps using the new starter teams. Every command is invariant-checked, and replay must exactly reproduce each final state. Read current result JSON and TESTING for actual statistics; six selected games do not prove parity or initiative balance. Results fingerprint content, engine and bot; keep those files unchanged during a final simulation batch.

The bot has five profiles: Very Easy, Easy, Normal (`standard` in existing saves), Hard and Nightmare. Normal and above search enemy replies; Hard and Nightmare sample multiple legal enemy hands; Nightmare also searches its next turn. `createSearchState` excludes real enemy private definitions and RNG and randomizes the bot's unknown draw order. Root plans cannot spend undrawn cards. The worker reuses validated plans and replans after draws or changed visible state. Runtime remains offline; no external AI services. See AI.md and tests/bot.test.mjs, bot-browser.cjs and bot-selfplay.mjs. Nightmare can think longer and is not a perfect-play solver. Complex long-term infrastructure/transport planning remains limited. Preserve hidden-information independence tests when changing it.

Always rebuild/check the offline release with networking disabled, actual interactions and a real bot reply when relevant. Preserve local art/fonts and licenses.

## Hosting and publication

**GitHub + Cloudflare (current owner workflow):** commit and push changes to GitHub (Danielpolonsky/relay-core-tactics, branch main). Cloudflare Workers Builds runs `npm test`, then `npx wrangler deploy`, using Node 22. The Worker serves `dist/` and handles private rooms/accounts backed by D1. See `wrangler.jsonc`, `server/cloudflare-worker.mjs`, `server/cloudflare-store.mjs` and `CLOUDFLARE.md`. Both online services and real two-browser play were verified on the public Cloudflare URL. Netlify publishing is paused for exhausted deployment credits; its site remains as a fallback. `release/phone-upload/index.html` is the offline standalone and does not contain the server services.

Existing opaque project ID, also in .openai/hosting.json:

**appgprj_6ae04443089c8191ab053dfe59bece9f**

Production serves dist/ as static assets. This folder is a Git checkout bound to that Site. Inspect status/log/remotes before editing and preserve existing changes/history. Release/docs are included for transfer, but the production archive serves dist/.

The previous agent used OpenAI Sites tooling. Its installed skill/helper is external and may have another path/version on a different machine. If available, read its actual instructions:

1. Get this existing Site and preserve its owner-private audience.
2. Obtain a short-lived credential for the same Site; keep only in session memory/stdin.
3. Open/prepare the checkout with the Sites source helper before editing.
4. Complete source, meaningful checks and release updates.
5. Helper commits/pushes exact source and packages static output; archive belongs outside the checkout.
6. Save/deploy the exact pushed SHA with its matching archive using the existing audience; poll only nonterminal deployment.
7. Only a successful deployment result confirms publication.

Never persist credentials in this README, shell history, Git remotes or archives. This static app needs no runtime secrets. A Git push alone is not proof the site changed. Without a Sites connector/credentials, Claude can still edit, test, preview and build the offline release; report that publication limitation instead of inventing a new site or audience.

## Known limits and unimplemented ideas

- Playable prototype with automated validation, not certified competitive balance. Human feedback is still needed for rush versus infrastructure tempo and faction parity.
- Original crew mostly share faction/family passives plus their two personal cards. They are not 45 entirely different bespoke passive systems. The nine new specialists have distinct hooks; alien forms add differentiation.
- The v0.9 action animations and interactive spotlight tutorial are implemented. Keep them during future art/layout changes. The first lesson introduces one action at a time; the optional buildings lesson covers Pylon power and general support. It does not teach every faction mechanic.
- The general-purpose bot is heuristic, especially for long-term building placement, network connections and transport. Tests establish selected interactions/legality, not every strategy.
- Accounts sync decks only. No rankings, progression, monetization, matchmaking, email/password reset or marketing automation. Private friend rooms are available from the Battle tab and Custom match; they require the full Netlify deployment.
- Earlier brainstorming included larvae/summoning nests, siege/deploy toggles, collisions, general variants and further per-unit reworks. Not all shipped. Bastion has its actual current signatures, not an unimplemented siege toggle. Brood Pool is a spore field, not a summoning building.
- The six original Heist puzzles cover older fundamentals. The spotlight tutorial separately teaches General Assault with real engine orders. Replay it through How to play; its v2 save cannot overwrite the regular v7 match save.
- No external social accounts/posts were created.

## Recommended next-change workflow

Read the relevant current data/rules and Git status. Follow the owner's next request, preserving simple untimed controls, original identity, named ownership and fixed unlocked stats. Keep engine application, legal actions, bot state/evaluation, UI previews, wording and docs aligned.

Add meaningful interaction/regression tests for changed mechanics. Handle save compatibility deliberately. Verify both modes and offline worker where affected. Update release, current docs and intentional screenshots. Keep runtime tooling and test captures in ignored folders.

Publish only through the requested available workflow and report what actually shipped and how it was verified. Resolve prose/behavior mismatches by checking the owner's latest instruction and the deterministic implementation, then correct them deliberately.

## Restored hold input and installable app

`installHoldInspection()` in app.js delegates pointer events for a 500 ms hold on units, generals and buildings, including through the tutorial veil. Drag/scroll/cancel abort it and the release click is consumed. Descriptions preserve selection/save state and use global keyword help. Run `node tests/hold-inspect-browser.cjs` or `--offline`. Keep this shortcut during future UI rewrites.

The installable app uses dist/sw.js, the manifest, icons and iPhone splash images. The service-worker cache must include tutorial.js, spotlight.js and keywords.js as well as the engine/art/bot files. The standalone builder embeds those modules and removes web-install metadata; it must not register a service worker. Both release copies must be rebuilt after changing runtime files. Server MIME types include PNG and TTF.

Phase Gate is a 3-energy two-hex placement. One card owns both gates and returns to discard after the last gate is removed. Keep the complete-pair target handling alongside the tutorial and frost controls.

### Installed phone fullscreen (0.10.2)

The installed app pins `#app` to the window edges and sizes everything to the window iOS actually gives it (`--app-h` = the pinned `#app` height). Never size to `screen.height`: current iOS (WebKit bug 301994) can give a home-screen app a window shorter than the screen by the status-bar height and paints its own band below it, so anything taller is cut off. `apple-mobile-web-app-status-bar-style` is `black` (solid status bar, game starts below the clock) because with `black-translucent` iOS 26 blurs everything under the clock and leaves the bottom band; iOS may only apply a changed status-bar style after the app is removed and re-added to the Home Screen. The bottom gap is a slim `--sab` (home-indicator inset − 18px, at least 8px). On phones `placeDock()` (app.js) floats the energy chip and End turn level with your general's plaque, one on each side (compact `.tight` End turn when space is short, above the plaque as a last resort), so they never cover the board. The board container spans the full width so the board is centred, and card icons scale with the card's art window (container query units) so names never cover them. The installed phone layout also trims the board's side margin (`padX` 16 instead of 46). A `@media(hover:none)` rule stops tapped cards staying raised on touch screens. **Bump `VERSION` in `dist/sw.js` for every published change**: the installed app serves its cached copy until that name changes. `?standalone=1` previews this layout. Keep these small sizing changes alongside the current tutorial, global keyword help, long-press descriptions, Rimebound controls, and paired Phase Gates. Restore current code before merging old copies; rebuilding `release/` must always use the current `dist/` modules.

### Arena 1 — Moonlit Garden (0.11.0)

See [ARENA.md](ARENA.md) before editing the home page or match flow. The arena adds three real solo Assault encounters, independent saves, idempotent results, replay/retry/deck choice and a local Garden Champion badge. All cards stay available. Use `<button data-open-arena>Play Arena 1</button>` on the new home page; `window.RELAY_ARENA.summary()` supplies progress and `relay:arena-progress` publishes updates. Keep the `arena.attachMatch`, `arena.saveMatch` and `arena.showResult` calls in app.js and all three arena modules in the service-worker/standalone build. The arena styles are scoped in arena-style.js so home styling can change independently.
