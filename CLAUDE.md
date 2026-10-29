# Claude project entry point

Read [README-CLAUDE.md](README-CLAUDE.md) before making changes. It contains the product context, accepted rules, architecture, tests, deployment, save compatibility, limitations and unimplemented ideas.

Current code: RELAY v0.9.0 (v0.7 rules on a 51-hex Assault board; v0.8 clarity redesign + v0.9 "Backyard After Dark" art direction — see README-CLAUDE). Runtime source is directly in dist/. Run npm test, then npm start. The ready offline game is release/RELAY.html.

Current references: FACTIONS.md, BUILDINGS.md, GENERALS.md, TESTING.md. Historical design ideas are context rather than authorization to implement an entire roadmap.

Preserve the interactive spotlight tutorial when changing the UI. It starts at **Learn to play** and **How to play → Guided first match**; `dist/tutorial.js` authors real engine orders and `dist/spotlight.js` fades the screen around each required tap. Keep the board at its normal size, short prompts on the faded area, and `relay.tutorial.v2` separate from match saves. Verify `node tests/spotlight-browser.cjs` and rebuild both offline release copies after app/module changes.

Preserve personal-card ownership, fixed 14-card decks, distinct faction strategies, untimed controls, fixed unlocked stats, and the existing Site identity/audience. The owner's next request defines the next task.
