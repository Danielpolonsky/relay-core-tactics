# Private friend matches — v0.9

**Current production:** https://relay-core-tactics.daniel-polonsky22.workers.dev/. Cloudflare Workers and D1 now provide the room and account services; GitHub main publishes after tests pass. See [CLOUDFLARE.md](CLOUDFLARE.md) for the current deployment workflow. The Netlify section below documents the retained legacy deployment.

Choose **Play with a friend**, enter a name, pick a mode, deck and arena, then **Create room**. Share the invite link. Your friend opens it, joins, picks their own deck and presses **Use this deck**. The host starts when both players are ready. The first turn is random. Both General Assault and Core Heist work.

The friend button is available on the home screen and in match setup. The lobby displays a room code in four groups; friends can paste that code (with or without hyphens) into **Invite link or room code** instead of opening a link. **Back to menu** keeps the saved seat for reconnecting, and online matches preserve the separate solo save. The current room service also accepts the Rimebound one-energy Thaw action.

Each browser controls one seat and sees its own hand. Both players see their own army and general/crew panel at the bottom. The guest's board is rotated 180 degrees, with artwork and text kept upright; server coordinates, team identities and colors remain shared (host South/teal, guest North/coral). This view persists after turn changes and reconnecting in both General Assault and Core Heist. Unit inspection and the normal action previews work while waiting. Online orders are final when sent; undo and local replay export are disabled for online rooms.

Rooms and moves persist across page refreshes. Choose **Reconnect to my room** in the friend screen. Browser site data contains a random secret seat token; the invite contains only the room code. Keep using the same browser profile and site address to resume that seat. Clearing site data loses the seat. An offline move remains pending and retries with the same request ID; don't repeatedly issue it. Closing the page does not concede. Concede explicitly in the menu. Back to menu preserves the reconnect credential. Creating a new room replaces the saved seat in that browser.

Rooms expire after seven days without a room-changing action. There is no timer, matchmaking, spectator mode, chat, account recovery or online rematch yet. Create another room for another match. This is a private-friend prototype rather than a ranked service.

## Deploy to the existing Netlify project

Existing site: https://luxury-khapse-e7b03b.netlify.app/

Existing Netlify Project/Site ID: `090720e2-a53a-49a3-98a3-c87ebf74f42d`.

Production follows GitHub `main`, which includes both the guided tutorial and multiplayer. The earlier feature/friend-rooms branch was merged into main in v0.9.1. Preserve the checked-in tutorial.js and online.js modules and embed both when rebuilding the offline game.

The old single-file Netlify Drop upload cannot supply the backend. Deploy the **whole repository** with Netlify's Git integration or CLI, using the checked-in `netlify.toml`:

- Node 22.12+; install dependencies with npm ci.
- Publish directory: `dist`.
- Functions directory: `netlify/functions`.
- Build command: `npm test` validates the rules/server suite before publishing the buildless frontend.
- Function: `relay-rooms`, endpoint `/.netlify/functions/relay-rooms`.
- `@netlify/blobs` is pinned in package.json/package-lock.json.

Blobs credentials are provided by Netlify inside the deployed function; no API key belongs in browser code. The site-wide store is `relay-friend-rooms-v1`, with strong reads and ETag conditional writes. It survives new deploys. The game page must be accessible to your friend under your chosen Netlify visibility settings. Do not change project visibility or repository access silently.

The original OpenAI Sites static manifest is preserved for the older static hosting workflow; it does not deploy Netlify Functions. The self-contained release/RELAY.html still works offline for solo/pass-and-play. Online rooms require the actual hosted function. Uploading that HTML alone is not a multiplayer deployment.

## Architecture

- `server/rooms.mjs`: Request/Response room API, strict deck validation, random server seed/first player, authentication, revision checks, idempotent moves, redacted player snapshots. Uses the same deterministic engine as local games.
- `netlify/functions/relay-rooms.mjs`: production strongly consistent Netlify Blobs adapter.
- `server/local-store.mjs`: development-only file store with conditional writes within one Node process; `.relay-online/` is ignored. Do not use this adapter across multiple server processes.
- `server.mjs`: local frontend + room API. PORT defaults to 4173.
- `dist/online.js`: room client, short polling (1.5s visible / 8s hidden), pending move persistence and retry.
- `dist/app.js`: friend lobby, invite, deck choice, authenticated own-side control, incoming board updates and outcome UI.

Server records contain full state and hashed seat credentials. Player snapshots remove actual RNG state, history, opponent deck/hand and both future draw orders. Own hand, public discards and attached construction cards remain visible. Placeholder card IDs preserve counts and allow local board previews, but previews are never accepted as authoritative state. Only commands are sent; the server applies them and checks invariants. A client cannot choose its team, change energy or replace the game state.

POST operations are create, join, deck, start and command. GET reads the authenticated room; GET `?health=1` publicly returns protocol/content version. Bearer seat tokens are 256 random bits. Room codes are 64 bits derived from the host token hash. Names are at most 24 characters and escaped in UI. Writes reject other origins, overlarge requests, stale revisions and unauthorized actions. Successful commands are deduplicated by seat/request ID (last 200), and ETag compare-and-set prevents concurrent overwrites. Concession may be requested out of turn and always concedes the requesting seat.

The server retains expired records until an operator cleans the store; expiry denies access but is not a scheduled deletion job. Polling uses Netlify function and Blobs requests. This implementation does not impose a global creation-rate quota, account-level abuse protection or paid-service budget controls. Keep that in mind before broad public marketing.

Rules content changes invalidate existing rooms via CONTENT_HASH. Future behavior changes that keep the same content hash need an explicit room protocol/version migration. Do not disclose seat tokens in URLs, screenshots, logs, Git or error reports. Tests/screenshots never need real credentials.

## Verify

```
npm ci
npm test
npm start
# another terminal:
node tests/online-browser.cjs
node tests/friend-entry-browser.cjs
```

Optional browser tests use the existing Playwright helper (see README-CLAUDE). `tests/online.test.mjs` covers 19 server interactions, including concurrent writes, retries, private information, illegal moves, both objectives, concession and expiry. The two-browser desktop/phone test covers invite, deck selection, actual move sync, own North controls, private hands, end turn, refresh/reconnect, offline pending retries and concession. The combined suite has 236 passing cases, including the current board and guided tutorial. The standalone bot/hand-refill test still passes after rebuilding.

Production verification must check the deployed health endpoint and create/join a test room using separate browsers. A successful Git push alone does not prove the Netlify function was deployed.
