# RELAY match UI audit, round two

> Evidence links point to screenshots kept outside git (about 180 MB) in `artifacts/ui-audit-evidence/` on the audit machine. The findings data is in `docs/audit-findings/`.

Baseline: storybook-v4 c984bc6. November 4, 2026. Report-only review; no runtime, test or release edits, commits or pushes.

## Findings

No distinct new findings confirmed. Remaining observations below retain their original IDs to avoid duplicates. New findings: P1 0, P2 0, P3 0.

## Method and coverage

Edge via Node Playwright; new contexts per viewport, service workers blocked, coach 99 and motion false. Existing local server used without restart. Match captures cover all seven requested viewports. Fixture states are UI fixtures, not naturally played matches. Two isolated online contexts at 390 x 844 verified joining, readiness, starting, private hands, active/waiting card holds, offline and restoration. Pass-and-play handover captured at 320 x 568, 390 x 844 and 844 x 390.

Coverage limits: online was exercised at 390 px and lobby/pause at 320 px, not every viewport. The second 320 px online script stopped on a null card bounding box after pause, so its card holds/offline sequence is not counted. Zero-energy remediation and Heist opening-banner timing remain incompletely verified. Desktop zoom controls are hidden at 768/1365 px; the harness timed out clicking them, which is a coverage limitation rather than a finding. UI-085–087 are account-only and UI-008 concerns home radios. No conclusion is inferred from previously failing test suites.

## Re-check status

{'Fixed': 37, 'Out of scope': 4, 'Partly fixed': 6, 'Not fixed': 2}

| ID | Priority | Status | Reason and evidence |
|---|---|---|---|
| UI-005 | P2 | Fixed | Pause dialog is labelled by modal-title-3 (measured DOM); 366 x 709.6 px at 390 x 844. [PNG](screenshots/ui-audit-round2-match/pause-390x844.png) |
| UI-006 | P2 | Fixed | With OS reduced motion emulated and stored motion true, computed turn-who animation-name is none. [PNG](screenshots/ui-audit-round2-match/reduced-390x844.png) |
| UI-008 | P2 | Out of scope | Home/account-only finding; no applicable in-match control was identified.  |
| UI-052 | P1 | Partly fixed | At 320 x 568 the board fits, but measured hex bounds remain 25.17 x 31.91 px. Zoom helps but ordinary play still requires small targets. [PNG](screenshots/ui-audit-round2-match/match-320x568.png) |
| UI-053 | P1 | Fixed | Heist outer rows fit inside the 390 px viewport. [PNG](screenshots/ui-audit-round2-match/heist-390x844.png) |
| UI-054 | P1 | Fixed | Heist resource and End turn row fits on the phone. [PNG](screenshots/ui-audit-round2-match/heist-390x844.png) |
| UI-055 | P1 | Fixed | Cancel is fully readable in deployment, card selection and pending confirmation. [PNG](screenshots/ui-audit-round2-match/confirm-320x568.png) |
| UI-056 | P1 | Fixed | Pending Thaw dims End turn while Confirm remains gold. [PNG](screenshots/ui-audit-round2-match/thaw-320x568.png) |
| UI-057 | P2 | Partly fixed | Cycle is visible beside Cancel in selected-card states. A zero-energy selection was not reproduced, so the original trigger remains unverified. [PNG](screenshots/ui-audit-round2-match/cardsel-320x568.png) |
| UI-058 | P2 | Fixed | Tray portraits have visible crew names. [PNG](screenshots/ui-audit-round2-match/match-390x844.png) |
| UI-059 | P2 | Fixed | Tray is a compact portrait row with a rival summary. [PNG](screenshots/ui-audit-round2-match/match-320x568.png) |
| UI-060 | P3 | Fixed | Life markers are hearts, and Reserves explains two lives. [PNG](screenshots/ui-audit-round2-match/reserves2-390x844.png) |
| UI-061 | P2 | Fixed | Deploy labels fit within their buttons at 320 and 390 px. [PNG](screenshots/ui-audit-round2-match/reserves2-320x568.png) |
| UI-062 | P2 | Fixed | Rival entries show reserve status rather than disabled Deploy controls. [PNG](screenshots/ui-audit-round2-match/reserves2-390x844.png) |
| UI-063 | P2 | Fixed | Clicking Deploy in Reserves closes the sheet and highlights home hexes; it does not auto-place the crew. [PNG](screenshots/ui-audit-round2-match/reservepick-390x844.png) |
| UI-064 | P3 | Partly fixed | Resting tile outlines still dominate the small board. This is the previous design judgement, not a new art-direction objection. [PNG](screenshots/ui-audit-round2-match/match-320x568.png) |
| UI-065 | P2 | Not fixed | General health and identity remain miniature on the 320 px board; the 25.17 px-wide hex is also shared with the portrait and label. [PNG](screenshots/ui-audit-round2-match/frozen-320x568.png) |
| UI-066 | P2 | Partly fixed | Cards remain readable through hold inspection, but five narrow phone cards still compress names and effect chips. Personal reserve Deploy tags are accepted owner intent. [PNG](screenshots/ui-audit-round2-match/match-320x568.png) |
| UI-067 | P2 | Fixed | Desktop command instruction wraps across lines instead of truncating the deployment verb. [PNG](screenshots/ui-audit-round2-match/deploy-768x1024.png) |
| UI-068 | P2 | Partly fixed | Move/Jab/general controls fit better, but the Frozen general-command cost badge sits at the far right edge, detached from its label on 320 px. [PNG](screenshots/ui-audit-round2-match/frozen-320x568.png) |
| UI-069 | P2 | Fixed | North active-turn indicator follows the coral ownership color in the guest match. [PNG](screenshots/ui-audit-round2-match/online-match-1.png) |
| UI-070 | P2 | Fixed | Zoom explicitly says to drag and tap minus to fit again. [PNG](screenshots/ui-audit-round2-match/zoom-320x568.png) |
| UI-071 | P3 | Partly fixed | Assault ribbon is above the central objective region; Heist opening animation was not separately captured, so its original trigger remains unverified. [PNG](screenshots/ui-audit-round2-match/banner-320x568.png) |
| UI-072 | P1 | Fixed | Frozen instruction wraps above its action controls without the former energy-strip overlap. [PNG](screenshots/ui-audit-round2-match/frozen-320x568.png) |
| UI-073 | P2 | Fixed | Frozen selection omits Move/Jab and exposes Thaw. [PNG](screenshots/ui-audit-round2-match/frozen-390x844.png) |
| UI-074 | P2 | Fixed | Selected turret ability and costs fit in the lower panel. [PNG](screenshots/ui-audit-round2-match/building-390x844.png) |
| UI-075 | P3 | Fixed | Turret inspection is content-sized at 390 x 844. [PNG](screenshots/ui-audit-round2-match/buildinginfo-390x844.png) |
| UI-076 | P1 | Fixed | Concede opens a separate Keep playing / Concede confirmation. [PNG](screenshots/ui-audit-round2-match/concede-320x568.png) |
| UI-077 | P2 | Fixed | Concede is a full-width red pause action with a confirmation step. [PNG](screenshots/ui-audit-round2-match/pause-390x844.png) |
| UI-078 | P3 | Fixed | All four preferences have supporting descriptions. [PNG](screenshots/ui-audit-round2-match/pause-390x844.png) |
| UI-079 | P3 | Not fixed | Checked preference still displays a single diagonal stroke inside its approximately 28 px box rather than a recognizable tick. [PNG](screenshots/ui-audit-round2-match/checked-390x844.png) |
| UI-080 | P2 | Fixed | Results include Main menu. [PNG](screenshots/ui-audit-round2-match/result-390x844.png) |
| UI-081 | P2 | Fixed | Briar winner quote is now The Oak stands after concession. [PNG](screenshots/ui-audit-round2-match/result-390x844.png) |
| UI-082 | P3 | Fixed | Match conceded appears directly beneath Defeat above the tied health plaques. [PNG](screenshots/ui-audit-round2-match/result-320x568.png) |
| UI-083 | P2 | Fixed | Replay controls form a bottom toolbar over an unobscured board. [PNG](screenshots/ui-audit-round2-match/replay-390x844.png) |
| UI-084 | P3 | Fixed | Obsolete instruction about closing a panel is absent. [PNG](screenshots/ui-audit-round2-match/replay-390x844.png) |
| UI-085 | P2 | Out of scope | Home/account-only finding; no applicable in-match control was identified.  |
| UI-086 | P2 | Out of scope | Home/account-only finding; no applicable in-match control was identified.  |
| UI-087 | P2 | Out of scope | Home/account-only finding; no applicable in-match control was identified.  |
| UI-088 | P2 | Fixed | Locked deck is reflected in the action label. [PNG](screenshots/ui-audit-round2-match/online-lobby-390.png) |
| UI-089 | P2 | Fixed | Waiting for your friend to join appears next to disabled Start. [PNG](screenshots/ui-audit-round2-match/online-lobby-390.png) |
| UI-090 | P2 | Fixed | 320 x 568 lobby keeps Menu at the top while room content scrolls. [PNG](screenshots/ui-audit-round2-match/online-lobby-320.png) |
| UI-091 | P3 | Fixed | Prominent grouped room code has a dedicated Copy code control. [PNG](screenshots/ui-audit-round2-match/online-lobby-390.png) |
| UI-092 | P2 | Fixed | 650 ms holds opened card detail sheets for both active and waiting players. [PNG](screenshots/ui-audit-round2-match/online-hold-0.png) |
| UI-093 | P2 | Fixed | Waiting hand is unobscured by a central turn badge. [PNG](screenshots/ui-audit-round2-match/online-match-0.png) |
| UI-094 | P2 | Fixed | Runtime online prompt now uses the same deploy-and-hearts wording as solo (app.js line 74); the compact mobile HUD does not expose it as a persistent full sentence. [PNG](screenshots/ui-audit-round2-match/online-match-1.png) |
| UI-095 | P3 | Fixed | Offline guest gets a prominent red reconnect banner; reconnect restores Connected. [PNG](screenshots/ui-audit-round2-match/online-offline.png) |
| UI-096 | P2 | Fixed | Online pause now includes Smooth animations as well as Confirm; shared prefsHTML supplies all four preferences, with scrolling on 320 px. [PNG](screenshots/ui-audit-round2-match/online-pause-320.png) |
| UI-097 | P3 | Fixed | Status bar retains Audit Host/Audit Guest identity. [PNG](screenshots/ui-audit-round2-match/online-match-1.png) |

## Remaining changes suggested

- UI-052 / UI-065: budget more space for the normal short-phone board and retain legible identity/health; measured hexes at 320 x 568 are 25.17 x 31.91 px.
- UI-064: reduce resting tile emphasis only if the owner agrees with the original design judgement.
- UI-066: improve phone name/effect hierarchy while retaining the approved reserve deployment tags.
- UI-068: keep the general-command cost badge attached to its own button on narrow screens.

Raw scripts and measurements: [artifacts](../artifacts/ui-audit-round2-match/). Evidence: [findings.json](screenshots/ui-audit-round2-match/findings.json). Unverified items must not be counted as fixed.
Concurrency limitation: the initial checkout reported c984bc6 and no tracked modifications. At the final check, dist/app.js and dist/storybook.css were modified by another actor during this read-only audit. This audit did not write either file. Captures may span concurrent runtime edits and do not certify one immutable build. Re-run affected checks after those edits stabilize.

UI-079 suggested change: use a recognizable tick for checked preferences.
