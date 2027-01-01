# Cloudflare hosting

Live URL: **https://relay-core-tactics.daniel-polonsky22.workers.dev/**. Workers Free and D1 Free; no paid plan was enabled.

The Cloudflare version includes the latest game files in `dist/`, private friend rooms, and username accounts with deck sync. The UI layout fixes from commit `72f215b` are preserved.

`wrangler.jsonc` defines the `relay-core-tactics` Worker, static assets, and the `RELAY_DB` D1 binding. The database table is defined in `migrations/0001_relay_records.sql`. It uses atomic conditional SQL writes so stale room or account updates cannot replace accepted changes. Reads start on the primary database. The existing Netlify handlers and local `npm start` server remain available.

The Worker accepts `/api/rooms` and `/api/accounts`, plus the existing `/.netlify/functions/relay-rooms` and `relay-accounts` paths used by the browser. Static game assets bypass the Worker; only API requests use dynamic compute. No server source, account records, or deployment credentials belong in `dist/`. The service worker uses its cached root response for navigation: Cloudflare redirects `index.html`, and serving that redirected cached response causes browser reloads to fail.

## Publish updates

The Cloudflare Workers Git connection uses `Danielpolonsky/relay-core-tactics`, branch `main`. Deploy command: `npx wrangler deploy`. Database migrations need applying before a release that changes the schema. The first table was created through the Cloudflare D1 dashboard using the checked-in migration SQL.

For local Cloudflare checks:

```powershell
npm ci
npx wrangler d1 migrations apply RELAY_DB --local
npm run cloudflare:dev
```

Open http://127.0.0.1:4174/. The ordinary `npm start` development server stays at port 4173. Cloudflare's local database is separate from `.relay-online/`.

For an authorized manual production deployment, sign in using Cloudflare's official Wrangler login flow, then run `npm run cloudflare:migrate` and `npm run cloudflare:deploy`. Keep credentials out of source, command arguments, logs and artifacts.

## Phone installation and existing data

Cloudflare gives the game a new origin. Existing Netlify home-screen shortcuts continue opening Netlify; open the Cloudflare URL in Safari/Chrome and add that address to the home screen. Browser-only matches, arena progress, saved decks and room-seat tokens remain in the browser storage of the original address. Changing hosts cannot copy that storage automatically. Do not clear or remove the old site's data.

The old Netlify room records use an older content fingerprint and cannot be resumed by the current rules engine. Preserve their original records rather than changing fingerprints to force compatibility. Password hashes remain scrypt with the original parameters; this migration does not weaken password storage or expose an unauthenticated database API.

Migration verification found no account files in Netlify's `relay-accounts-v1` store. All three existing Netlify room records were copied unchanged into the Cloudflare database, with local backups in ignored `artifacts/netlify-room-*.json`. Their older fingerprints remain intact. The old Netlify deployment and stores were not removed.

## Free plan

Use Workers Free and D1 Free. There is no paid subscription requirement in this configuration, but free request, CPU, database and build limits still apply. Room polling uses dynamic requests; do not describe this as unlimited hosting. Verify real account creation/sign-in and a two-browser friend match on the deployed URL before declaring publication complete.

## Review playtest reports

In Cloudflare, open **D1 → relay-core-tactics → Console** and run [review-bugs.sql](tools/review-bugs.sql).
The results show the time received in UTC, version, screen, exact comment and report ID, newest first.
For one playtest round, add a date or version filter before ORDER BY. Keep report contents private.
Only mark a report fixed after reproducing the issue and checking the fix against the reported screen.
Submitting a report never starts work or publishes a build.

Guests and signed-in players use the same write-only POST endpoint at `/api/bug-reports`.
The existing D1 table uses the `bug-reports` namespace. No database migration is needed.
For local QA, `node server.mjs` writes to the bug-reports subdirectory of RELAY_LOCAL_DATA_DIR.

## Private report inbox

Run `node tools/studio-inbox.mjs` as the Studio owner on relay-dev to refresh
the private Bugs tab. The optional first argument points to a different Studio
template. Open `~/.local/share/relay-studio/Relay-Studio.html#bugs` there.
The HTML and adjacent JSON contain report text. Keep both out of hosted assets,
source control and shared artifacts. Triage labels live in that browser.

The owner-only signing key stays in `~/.config/relay-studio/inbox.pem`.
The Worker knows the public key and verifies short-lived signatures for the
exact read URL and page. This endpoint reads only bug report records. It has
no write operations. Revoke access by removing the route or replacing the
public key in the Worker and releasing the change. No Cloudflare token or
player login is used. Player submissions still use POST /api/bug-reports.
