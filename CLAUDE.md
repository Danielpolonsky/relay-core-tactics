# Claude project entry point

Read [README-CLAUDE.md](README-CLAUDE.md) before making changes. It contains the product context, accepted rules, architecture, tests, deployment, save compatibility, limitations and unimplemented ideas.

Current code: RELAY v0.9.1 (installable home-screen app) (v0.7 rules on a 51-hex Assault board; v0.8 clarity redesign + v0.9 "Backyard After Dark" art direction — see README-CLAUDE). Runtime source is directly in dist/. Run npm test, then npm start. The ready offline game is release/RELAY.html.

Current references: FACTIONS.md, BUILDINGS.md, GENERALS.md, TESTING.md. Historical design ideas are context rather than authorization to implement an entire roadmap.

Preserve personal-card ownership, fixed 14-card decks, distinct faction strategies, untimed controls, fixed unlocked stats, and the existing Site identity/audience. The owner's next request defines the next task.


**Phase Gate:** one 3-energy card builds two 4-HP gates. Choose two distinct visible free hexes within 2 of the casting crew member, then confirm once. Both gates use building slots, activate next own turn, and need power. Travel costs 1 energy and the traveler’s basic Move, granting 1 shield. The card returns to discard only when both gates are removed. Architect’s construction discount still applies. The build command uses `hexes: [first, second]`; keep the operation atomic and discard the attached card only after its last structure is removed.
