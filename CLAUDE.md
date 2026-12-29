# Claude project entry point

## Live Relay version

For every authorized live update, including hotfixes and server-only changes, the release owner must fetch current main and run `node tools/stamp-release.mjs` from the repository root after preparing the changes. This assigns the next patch number from origin/main and updates Settings, package metadata, the offline cache and its test. Check the refreshed asset list and include the generated changes in the same release. Rerun after any edits or upstream changes. Test the new build, including Settings on a phone-sized display and the offline upgrade, before publishing.

After deployment, verify the exact **vX.Y.Z** shown under Settings on the live site. Include it in every live release announcement to Daniel and in the release handoff. If verification is pending, say so. Never reuse a version for a different release. This rule does not authorize a release.

Read [README-CLAUDE.md](README-CLAUDE.md) before making changes. It contains the product context, accepted rules, architecture, tests, deployment, save compatibility, limitations and unimplemented ideas.

Current production is Cloudflare: https://relay-core-tactics.daniel-polonsky22.workers.dev/. Read [CLOUDFLARE.md](CLOUDFLARE.md) for the Worker, D1 database and automatic publishing from GitHub main. Preserve the new Cloudflare adapter as well as the existing local server.

Historical context: RELAY v0.13.0 (paid crew deployment, one paid redeployment then permanent KO; see DEPLOYMENT.md and the top of README-CLAUDE.md). Earlier feature context: v0.12.0 (home screen with Battle/Decks/Factions/Learn tabs and username accounts that sync decks — see README-CLAUDE v0.12; Moonlit Garden arena — see ARENA.md; five AI difficulties; 57 crew, four factions/generals, 143 cards; Rimebound frost mechanics on the 51-hex Assault board; Backyard After Dark art — see README-CLAUDE, AI.md and RIMEBOUND.md). Runtime source is directly in dist/. Run npm test, then npm start. The ready offline game is release/RELAY.html.

Current references: FACTIONS.md, BUILDINGS.md, GENERALS.md, TESTING.md. Historical design ideas are context rather than authorization to implement an entire roadmap.

Training starts on the welcome invitation, ?entry=tutorial or Settings > Help & Tutorials. The four chapters in dist/training.js use the battle engine. dist/training-view.js highlights the real controls, and dist/training-save.js keeps relay.school.1: records separate from match saves. Keep the tutorial.js starter deck for compatibility. Run node tests/spotlight-browser.cjs, training-resume.cjs and training-independent.cjs after changing the flow. Rebuild both offline copies with node build-standalone.mjs release/RELAY.html and copy that file to release/phone-upload/index.html.

Preserve global keyword explanations via `dist/keywords.js`, including full personal-spell descriptions and Bastion’s Root. Terms must remain readable on dark surfaces and must not fragment the instruction sentence beside its portrait. Cold rules live in engine.js: three Chill freezes crew, health damage/cleanse/one-energy Thaw free it, Warm blocks repeat freezes. Generals/buildings are immune. Never implement these as UI-only flags. Verify `node tests/rimebound-browser.cjs` and `node tests/keywords-browser.cjs` after UI changes.

Preserve personal-card ownership, fixed 14-card decks, distinct faction strategies, untimed controls, fixed unlocked stats, and the existing Site identity/audience. The owner's next request defines the next task.

Preserve `installHoldInspection()` in app.js: half-second mouse/touch hold opens unit/general/building descriptions, cancels on drag/scroll and suppresses the release tap. It works through the tutorial veil. Verify tests/hold-inspect-browser.cjs, including --offline. Keep the PWA service-worker cache and standalone builder aware of the training, guides, hand-motion and keywords modules; do not replace the current app with an older copy when adding installation features.

Arena 1 is now implemented independently of the home page. Read ARENA.md. Add a `data-open-arena` button wherever appropriate on the new home screen; window.RELAY_ARENA.open()/summary() and relay:arena-progress are available. Preserve the arena hooks in start/save/result, separate arena saves, and arena modules in offline builds. All cards remain available; progress is three opponent clears and a local champion badge.

Before every edit, check the current GitHub main and compare it with the last source you reviewed. Inspect and preserve newer Claude changes, including UI, art, rules, tests and build assets; an old local HEAD is not the current remote source. Recheck main before publishing and merge any further changes into the final result. Publish on the latest parent with an expected-head, non-forced update; never replace newer work with a stale checkout.
