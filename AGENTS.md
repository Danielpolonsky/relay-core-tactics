# Project workflow

- The owner wants completed work pushed to GitHub. After implementing and checking requested changes, commit and push them without asking for another confirmation.
- Compare against the latest GitHub `main` before editing and publishing. Preserve newer work and unrelated local edits; never force-push over concurrent changes.

## Relay studio

For the separate design/relay-studio checkout, read design/studio/STUDIO.md before visual work. Preserve the existing characters, use the engine's 51-hex geometry and a 50-degree elevation, and orient the opposing sides toward each other. Keep the live game on main unchanged. Run studio QA locally. The eight studies are pending owner selection. Never deploy a design study.

Mockups first for every screen. Selecting a direction, starring a study, QA feedback and silence never authorize building. Show Daniel the exact proposed PNG and wait for explicit approval of that revision. Before any game implementation or repair run `node design/studio/control.mjs build-gate <screen>`. Stop if it fails. A changed mockup requires fresh approval. The rendered battle lock never approves another screen.
