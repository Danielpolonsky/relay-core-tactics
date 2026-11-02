# First arena integration

The arena is being implemented independently of Claude's welcome/home redesign. Preserve its small hooks in `dist/app.js` and its `arena*.js` modules.

Home-page entry: use `<button data-open-arena>Play Arena 1</button>`. The arena module delegates clicks, so no handler is required. Alternatively call `window.RELAY_ARENA.open()` or dispatch `window.dispatchEvent(new Event('relay:open-arena'))`. `window.RELAY_ARENA.summary()` returns `{arenaId,name,cleared,total,complete,nextOpponent,hasSavedMatch}`. Listen for `relay:arena-progress` on `window` for updates; the event's `detail` contains that summary. A fallback button is inserted beside `#quick-play` only when the welcome screen has no arena entry.

Arena 1 is Moonlit Garden: Fence Runners (squirrels, Very Easy), Bloomkeeper (aliens, Easy), Wintermere (frost, Normal). These use real General Assault matches, fixed stats, legal 14-card decks and the normal bot. All crew/cards remain unlocked. First clears award path markers and completing all three earns the local Garden Champion badge. There is no currency, card upgrading, purchase or timer.

Progress lives in `relay.arena.progress.v1`; its resumable battle lives in `relay.arena.match.v1`. The regular `relay.match.v7` and tutorial save remain separate. Wins unlock the next opponent; losses/draws allow retries without erasing cleared stages. Match results settle once per unique run, including after reload. Cleared opponents can be replayed; replacing an unfinished arena battle requires an explicit button in the arena UI.

The app integrates through `attachMatch`, `saveMatch` and `showResult`. Arena state carries an `arenaRun` marker that survives real commands/replay. Do not remove these hooks when editing `start`, `save` or `result`. Keep the arena modules in `dist/sw.js` and `build-standalone.mjs`.
