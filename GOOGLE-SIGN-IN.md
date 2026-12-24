# Relay Google sign-in (web)
This implementation is a normal server-side Google OAuth 2.0 authorization-code
flow with OpenID Connect, S256 PKCE, state, nonce, and server verification of
Google's RS256-signed ID token. It creates or resumes the same Relay account
record/session protocol used by username/password sign-in. It does not mint
progression, alter rewards, or automatically link a pre-existing username.

## Google developer configuration (owner action; not bundled)
In Google Auth Platform, create or choose the owner's project, configure the
Relay app's Branding and Audience, then create a **Web application** OAuth
client. Add the authorized domain/branding appropriate to the actual public
site. Set the exact web origin and redirect URI:

- Authorized JavaScript origin (if listed): https://relay-core-tactics.daniel-polonsky22.workers.dev
- Authorized redirect URI: https://relay-core-tactics.daniel-polonsky22.workers.dev/api/auth/google/callback

Both must match the actual production browser host exactly. If Google cannot
verify the shared Cloudflare workers.dev domain, use an owner-controlled custom
domain and register that origin and callback instead. No cross-origin redirects
or wildcard callback URIs. The authorization request asks for only
`openid email` (the minimum pair in Google's documented web flow, no profile,
Drive, Gmail, refresh tokens or other API access). Email is discarded;
the immutable Google subject is the sole identity key.

Cloudflare Worker runtime bindings, set securely in the owner's dashboard or
Wrangler secret/config tools, not in Git and never pasted into user messages:
- `GOOGLE_OAUTH_CLIENT_ID`: the actual Web application client ID.
- `GOOGLE_OAUTH_CLIENT_SECRET`: the actual secret, treated as a secret binding.
- `GOOGLE_OAUTH_ORIGIN`: exact browser origin (no slash/path).

The Worker reports `/api/auth/google/status` with `available:false` until all
three valid bindings exist for that origin. This check does **not** prove a
client is registered correctly; only a real end-to-end Google authorization by
the owner/test user verifies the provider. Do not publish a claim that the live
provider works without this test. Keep existing password login enabled.

Google's public production guidance requires an identifiable app homepage,
privacy policy, authorized domain/branding and owner support contact. The owner
must approve the real app's privacy policy and configure the required branding
and audience. Basic OpenID/email scopes are not broad Google API permissions;
Google may still require brand/domain verification, depending on actual
configuration. Do not represent the live OAuth app as production-verified
until the owner has completed the relevant Console steps. See official sources
below.

Google OAuth forbids developer-controlled embedded user-agents. The hosted web
flow operates in the user's real browser; a future Tauri/native app must use
the external system browser and an approved native handoff, not circumvent an
embedded-browser restriction.

## Security and account identity
- HTTPS authorization redirect, exact pinned Google token and JWKS URLs.
- Auth request state, random nonce, and independent cookie binding. Server
  persists a one-use transaction with short expiry, S256 challenge and
  verifier, consumes it atomically before code exchange. HTTP-only Secure
  SameSite=Lax cookies under the __Host- prefix on HTTPS; localhost HTTP dev
  only uses dev cookie names. Callback never emits codes/tokens to the next URL.
- Verifies RS256 signature with Google's pinned JWKS (honors max-age and
  refreshes on unknown key), issuer, intended audience/authorized presenter,
  expiry/issuance, nonce, and token/code hashes when present. Rejects arbitrary
  JWT header key URL and unsafe algorithms. All requests with Google client
  secret go only to the pinned HTTPS Google token endpoint.
- Provider access tokens/refresh tokens/ID tokens/emails are neither persisted
  nor used to look up account names. Subject hash is a provider-scoped
  immutable identifier. Mapping and account reservation use CAS records; a
  username collision with any existing account is rejected, including a
  password account with a coincidentally equal email/username.
- New Google user chooses an unused valid Relay username (3–20 chars).
  The internal legacy-compatible displayName equals that username, not
  Google's name. No password or recovery-code secret is created for a
  Google-only account; password and password-recovery endpoints must guard
  Google-only records. Existing username/password accounts remain unchanged.
- One-use, HttpOnly completion cookie. The account session token is returned
  only in same-origin no-store JSON, adopted by Relay's existing account session
  store. Existing session/progression APIs work unchanged. No OAuth provider
  token is ever returned to browser JS or stored client-side.
- Existing D1 namespace accounts holds standard Relay user/schema records with
  googleSubjectHash marker. Separate google-auth namespace stores
  subject reservation/final mapping, temporary transactions and completions,
  rate-limit rows. No schema migration required. Pending/expired rows are
  unusable after TTL; when consumed, verifier/nonce/browser hashes/subject
  are removed from transient records. Operators can periodically prune expired
  temporary rows (do not delete subject maps; no change to account records).
  Suggested maintenance SQL after reviewing actual data:
  DELETE FROM relay_records WHERE namespace='google-auth'
    AND (key LIKE 'transactions/%' OR key LIKE 'completions/%' OR key LIKE 'rates/%')
    AND json_extract(value,'$.expiresAt') < ?;
  Bind the current Unix time in milliseconds. Do not run this query against
  production before operator review.

## Integration
Worker routes /api/auth/google/* to independent Google handler, same account
store and separate CAS D1 namespace. It serves /google-auth/ completion page
from the network with no-store and restrictive headers; service worker must
**bypass** these static navigation URLs because the legacy navigation handler
otherwise maps every non-campaign navigation to cached root. App account UI
wires Continue with Google, and existing Account.adopt must preserve the
boolean googleOnly profile flag. Password login and recovery guard the
googleSubjectHash marker before any password hashing; no hash/subject fields
are exposed from the standard account API. The integrated build includes
these narrow app/account hooks (owned by account-integration lane).

## Tests
`node --test tests/google-auth.test.mjs` uses an isolated memory CAS store and
RSA-signed controlled local OIDC fixture. It checks PKCE, state/cookie binding,
one-use completion, wrong issuer/audience/authorized party/nonce/expiry,
signature/header/key rejection, concurrency and account collisions, actual
Relay bearer/get/save/logout, and no provider secret/session leakage.
`CHROMIUM=/path/to/chromium node tests/google-auth-browser.cjs` is a fully local
browser transaction. The provider page is explicitly labelled a controlled
test provider. It performs the real account UI and callback/username selection,
uses actual account/progression handlers, then selects a Campaign starter; a
returning session reuses the same account. It is NOT a live Google login.

## Official references
- https://developers.google.com/identity/openid-connect/openid-connect
- https://developers.google.com/identity/openid-connect/reference
- https://developers.google.com/identity/protocols/oauth2/web-server
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
- https://developers.google.com/identity/verification/authentication-verification
- https://support.google.com/cloud/answer/15549049
- https://developers.google.com/identity/protocols/oauth2/policies

## Cloudflare-runtime regression

Cloudflare deployments without the `fetch_redirect_error` compatibility flag reject
`redirect: 'error'` before sending an outbound HTTP request. Google token and
JWKS fetches use manual redirects and reject any non-success or redirected
response, preserving the pinned provider boundary without requiring that flag.
The Worker logs only the fixed callback phase label (never URLs, OAuth
codes, cookies, identity claims, token responses, provider errors, or credentials).

Run `node tests/google-auth-workerd.cjs` after installing the pinned Wrangler
dependencies (or set `CF_MODULES` to an existing compatible
`node_modules` containing miniflare and esbuild). This tests the actual production
Worker under workerd, with ephemeral D1 storage and a controlled signed
provider. It covers manual no-follow redirects at both endpoints, PKCE, native
form exchange, JWT verification, new and returning player account sessions, and
callback replay. It never contacts Google or creates a production account.
