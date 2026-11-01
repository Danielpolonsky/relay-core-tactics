# Three safe RELAY versions

Created November 1, 2026. **The redesign is not production.** GitHub `main` was not reset, merged, or pushed by this work. Its automatic Cloudflare publishing remains separate.

## Where everything is

All preserved copies are under:

`C:\Users\danie\.codex\visualizations\2026\11\01\01a198c9-d429-7fa1-a805-45d18565fdba\RELAY-versions`

Keep this whole directory together: Version 1 and Version 3 are independent Git worktrees whose shared history is stored in Version 2's `.git` directory. There is also a portable `RELAY-three-versions.bundle` beside these directories after publication. GitHub branches provide recovery if this computer is lost.

| Version | Directory under that location | Git recovery reference | Exact preserved commit |
| --- | --- | --- | --- |
| 1: Claude / production at the start | `RELAY-claude-v1` | `backup/claude-before-visual-v3` | `df70bc68d9f15335bbb3b837b0af49d87c561347` |
| 2: Codex local redesign | `RELAY-codex-local-v2` | `backup/codex-local-before-visual-v3` | `dd8d8f2e71c5e86738a466bf4dbfc78eacf3a4dc` |
| 3: new Moonlit Garden design | `RELAY-visual-v3` | `redesign/visual-v3` | `2e3d1c8e7175d1935f3e9ce46ccdba54c123ebed` (tested implementation) |

The Version 3 commit above contains the tested runtime and screenshots. The branch can also contain a later documentation-only commit recording these recovery details. Use `git rev-parse HEAD` for that checkout's latest commit.

The **original local project** remains at `C:\Users\danie\OneDrive\Documents\RELAY-Core-Tactics`. Its original HEAD is `6d1d439cf42c37543fb6e670b1a3bf05f9d46870`; its uncommitted and untracked work was preserved, not discarded or checked out. Git status there is intentionally still dirty. The complete Version 2 directory includes ignored files, dependencies, generated assets, and local runtime data. These private ignored files were **not** included in the GitHub snapshot. A SHA-256 manifest of 7,033 original project files is saved beside the versions as `codex-local-file-manifest.json`.

Both backup branches were pushed and read back from GitHub before any redesign source edits. Do not reuse these backup names for future work or move them to newer commits.

## Run a version

Node.js 22.12 or later is required. Open PowerShell in the desired version directory and run:

```powershell
$env:PORT='4175'
node server.mjs
```

Use port **4176 for Version 1**, **4177 for the preserved Version 2**, and **4175 for Version 3**. Then open the corresponding `http://127.0.0.1:PORT` address. The three `Start-Version-*.cmd` files beside the directories perform these steps automatically; leave their terminal running while playing.

Separate ports keep browser saves, accounts, preferences and service-worker caches separate. Existing production saves remain at the production address; existing original-local saves remain at its old address. The copies retain saved-game compatibility, but browser storage does not automatically travel with source files.

Each directory also has `release/RELAY.html` and `release/phone-upload/index.html`: double-click the HTML for offline solo/pass-and-play. Friend rooms and accounts require the local server or full hosting. Local servers do not connect to production's account/room database. No Cloudflare deployment is needed for testing these versions.

## Switch safely

Open the other directory or its local URL. You do **not** need to switch Git branches in the original project. Keep the Version 1 directory as a reference and the Version 2 directory as a backup. For development on an original version, clone its backup branch into a fresh folder so the preserved copy stays safe.

## Recover an original into a fresh directory

These commands create new directories; they do not overwrite your existing projects:

```powershell
git clone --branch backup/claude-before-visual-v3 https://github.com/Danielpolonsky/relay-core-tactics.git RELAY-restored-claude
git clone --branch backup/codex-local-before-visual-v3 https://github.com/Danielpolonsky/relay-core-tactics.git RELAY-restored-codex
```

Run `node server.mjs` from the restored folder with a free port as above. All game art and offline releases are in these Git snapshots. For ignored local-only data or dependencies from Version 2, use its complete local directory; never publish `.env`, `.relay-online`, `.wrangler`, or credentials. `npm install` is only needed for optional hosting/development tools; local game/server execution uses Node built-ins.

If GitHub is unavailable, clone from the local bundle instead, for example:

```powershell
git clone --branch backup/codex-local-before-visual-v3 .\RELAY-three-versions.bundle RELAY-restored-codex
```

Deleting or abandoning Version 3 does not require changing `main` or the original local project. Keep the shared versions directory or the bundle for local recovery.

## Promote Version 3 only after your later explicit approval

1. Test Version 3 and approve the design.
2. Fetch the latest GitHub `main` and compare all newer Claude changes. Merge those changes into the redesign branch, resolve conflicts carefully, and rerun the rules, browser, online, and offline checks. Keep the original backup branches fixed.
3. Open and review a pull request from `redesign/visual-v3` to `main`.
4. Only after your explicit approval, merge the reviewed change normally. Never force-push or reset `main`. Its normal Cloudflare workflow can then publish the approved version.

The owner has **not** approved step 4 in this task. Pushing the redesign branch is safekeeping, not production promotion.
