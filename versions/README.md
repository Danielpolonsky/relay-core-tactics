# RELAY versions

All three complete game snapshots are stored here on `main`.

| Version | Folder | Snapshot commit | Local URL |
| --- | --- | --- | --- |
| v1: Claude / original production | [RELAY-claude-v1](RELAY-claude-v1) | `df70bc68d9f15335bbb3b837b0af49d87c561347` | http://127.0.0.1:4176/ |
| v2: preserved Codex local redesign | [RELAY-codex-local-v2](RELAY-codex-local-v2) | `dd8d8f2e71c5e86738a466bf4dbfc78eacf3a4dc` | http://127.0.0.1:4177/ |
| v3: Moonlit Garden | [RELAY-visual-v3](RELAY-visual-v3) | `ed3cec3f606afbf95364d46855d1d2ac91b459b2` | http://127.0.0.1:4175/ |

Download the repository or clone it, then open this `versions` folder. On Windows, double-click `Start-Version-1.cmd`, `Start-Version-2.cmd`, or `Start-Version-3.cmd`. Node.js 22.12 or later is required. Keep the server window open while playing. If the port is already in use, open the matching local URL for the server already running.

For offline solo or pass-and-play, open `release/RELAY.html` inside the chosen version folder. Online friend rooms and accounts require a running local server or full deployment.

These are source and offline-release snapshots. Dependencies, credentials, local account/room data, and Git administration files are excluded. Each version's source tree matches the snapshot commit listed above. The existing backup and redesign branches remain available for their full Git history.

The game at the repository root remains the production game; adding this archive does not replace its runtime files.
