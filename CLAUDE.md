# Claude project entry point

Read [README-CLAUDE.md](README-CLAUDE.md) before making changes. It contains the product context, accepted rules, architecture, tests, deployment, save compatibility, limitations and unimplemented ideas.

Current code: RELAY v0.9.1 (v0.7 rules, v0.8 UI redesign — see README-CLAUDE "v0.8 visual and clarity redesign"). Runtime source is directly in dist/. Run npm test, then npm start. The ready offline game is release/RELAY.html.

Current references: FACTIONS.md, BUILDINGS.md, GENERALS.md, TESTING.md. Historical design ideas are context rather than authorization to implement an entire roadmap.

Preserve personal-card ownership, fixed 14-card decks, distinct faction strategies, untimed controls, fixed unlocked stats, and the existing Site identity/audience. The owner's next request defines the next task.

Online friend matches: read MULTIPLAYER.md. Deploy the repository with Netlify Functions and Blobs; uploading the offline HTML alone cannot enable multiplayer.
