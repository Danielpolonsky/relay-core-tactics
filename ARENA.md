# Arenas

The arena is being implemented independently of Claude's welcome/home redesign. Preserve its small hooks in `dist/app.js` and its `arena*.js` modules.

Home-page entry: use `<button data-open-arena>Play Arena</button>`. The arena module delegates clicks, so no handler is required. Alternatively call `window.RELAY_ARENA.open()` or dispatch `window.dispatchEvent(new Event('relay:open-arena'))`. `window.RELAY_ARENA.summary()` returns `{arenaId,name,cleared,total,complete,nextOpponent,hasSavedMatch,arenaIndex,arenaCount,totalCleared,totalRivals,badges}`. `name`, `cleared` and `total` describe the arena the player is working on (the first unfinished one, or the last once everything is cleared); `complete` means every arena is cleared. Listen for `relay:arena-progress` on `window` for updates; the event's `detail` contains that summary. A fallback button is inserted beside `#quick-play` only when the welcome screen has no arena entry.

There are five arenas of three rivals each (15 rivals, 5 badges), played in one fixed order (`ARENAS` and `ALL_OPPONENTS` in `dist/arena.js`):

1. **Moonlit Garden** (Garden Champion): Fence Runners (squirrels, Very Easy), Bloomkeeper (aliens, Easy), Wintermere (frost, Normal).
2. **The Tool Shed** (Shed Champion): Night Shift (robots, Normal, Depot), Burrow Gang (squirrels, Normal, Crosscut), Rift Garden (aliens, Hard, Depot).
3. **The Old Oak** (Backyard Legend): Stash Guard (squirrels, Hard, Crosscut), Shatter Hunt (frost, Hard, Depot), Grand Circuit (robots, Nightmare, Atrium).
4. **Beacon Sound** (Keeper of the Light): Shore Raiders (squirrels, Hard, Causeway), Signal Watch (robots, Hard, Causeway), Black Tide (aliens, Nightmare, Causeway).
5. **Winter Pass** (Warden of the Pass): Breach Line (robots, Nightmare, Narrows), Snow Patrol (frost, Nightmare, Narrows), Bellroot (aliens, Nightmare, Narrows).

Each rival uses an existing General Assault preset deck, fixed stats and the normal bot at the listed difficulty; each one teaches one faction idea in its brief. All crew/cards remain unlocked. First clears award path markers and clearing an arena earns its local badge. There is no currency, card upgrading, purchase or timer. An arena opens once the previous arena is fully cleared. On the arena page, finished arenas other than the current one fold their rivals behind "Show rivals"; they stay replayable.

Progress lives in `relay.arena.progress.v1`; its resumable battle lives in `relay.arena.match.v1`. `ARENA_ID` stays `moonlit-garden` so saves from the one-arena and three-arena versions load unchanged; their clears carry over and the next arena opens if every earlier rival was cleared. The regular `relay.match.v7` and tutorial save remain separate. Wins unlock the next opponent; losses/draws allow retries without erasing cleared stages. Match results settle once per unique run, including after reload. The shared local record (`relay.record.v1`) is a separate write that may finish after the result is drawn. Its failure shows its own warning, which clears once a retry is stored, and never masks or clears a progress or checkpoint warning. Reopening a finished result shows the stored totals without repeating title or streak highlights. Cleared opponents can be replayed; replacing an unfinished arena battle requires an explicit button in the arena UI.

The app integrates through `attachMatch`, `saveMatch` and `showResult`, plus `resultExtra`, which adds the match summary (what each side did, standout crew, local record) to the arena result. Arena state carries an `arenaRun` marker that survives real commands/replay. Do not remove these hooks when editing `start`, `save` or `result`. Keep the arena modules in `dist/sw.js` and `build-standalone.mjs`.
