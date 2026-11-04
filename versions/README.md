# RELAY versions

All four complete game snapshots are stored here on `main`.

| Version | Folder | Snapshot commit | Local URL |
| --- | --- | --- | --- |
| v1: Claude / original production | [RELAY-claude-v1](RELAY-claude-v1) | `df70bc68d9f15335bbb3b837b0af49d87c561347` | http://127.0.0.1:4176/ |
| v2: preserved Codex local redesign | [RELAY-codex-local-v2](RELAY-codex-local-v2) | `dd8d8f2e71c5e86738a466bf4dbfc78eacf3a4dc` | http://127.0.0.1:4177/ |
| v3: Moonlit Garden | [RELAY-visual-v3](RELAY-visual-v3) | `ed3cec3f606afbf95364d46855d1d2ac91b459b2` | http://127.0.0.1:4175/ |
| v4: Storybook backyard | [RELAY-storybook-v4](RELAY-storybook-v4) | built on production `e37bdd2` | http://127.0.0.1:4178/ |

Download the repository or clone it, then open this `versions` folder. On Windows, double-click `Start-Version-1.cmd`, `Start-Version-2.cmd`, `Start-Version-3.cmd` or `Start-Version-4.cmd`. Node.js 22.12 or later is required. Keep the server window open while playing. If the port is already in use, open the matching local URL for the server already running.

For offline solo or pass-and-play, open `release/RELAY.html` inside the chosen version folder. Online friend rooms and accounts require a running local server or full deployment.

These are source and offline-release snapshots. Dependencies, credentials, local account/room data, and Git administration files are excluded. Versions 1–3 match the snapshot commits listed above. The existing backup and redesign branches remain available for their full Git history.

Version 4 is the production game from `e37bdd2` with the owner-approved storybook art direction applied: the home screen, match, cards, sheets, deck workshop, factions, learn and results share one painted kit (ink outlines, cel shading, wood, brass, enamel, paper ribbons and Grandstander lettering). Gameplay, saves, accounts, friend rooms, the tutorial spotlight, keyword help, hold inspection and arena hooks are unchanged. See its [README-CLAUDE.md](RELAY-storybook-v4/README-CLAUDE.md) and [TESTING.md](RELAY-storybook-v4/TESTING.md).

The game at the repository root remains the production game; adding this archive does not replace its runtime files.
