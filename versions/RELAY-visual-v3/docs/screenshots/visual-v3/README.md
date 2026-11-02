# Visual Version 3 comparison

These are unmodified screenshots of the actual game, captured at the same seeded midgame with five cards. The two original source directories were read only. See [verification notes](../../visual-v3-QA.md) for source commits, reproduction commands and checks.

| Screen | Preserved GitHub main | Original local Codex | Version 3 |
| --- | --- | --- | --- |
| Match · 320×568 | [main](before-main-match-320x568.png) | [local](before-local-match-320x568.png) | [after](after-match-320x568.png) |
| Match · 390×844 | [main](before-main-match-390x844.png) | [local](before-local-match-390x844.png) | [after](after-match-390x844.png) |
| Match · 768×1024 | [main](before-main-match-768x1024.png) | [local](before-local-match-768x1024.png) | [after](after-match-768x1024.png) |
| Match · 1365×950 | [main](before-main-match-1365x950.png) | [local](before-local-match-1365x950.png) | [after](after-match-1365x950.png) |
| Home · 320×568 | [main](before-main-home-320x568.png) | [local](before-local-home-320x568.png) | [after](after-home-320x568.png) |
| Home · 390×844 | [main](before-main-home-390x844.png) | [local](before-local-home-390x844.png) | [after](after-home-390x844.png) |
| Home · 768×1024 | [main](before-main-home-768x1024.png) | [local](before-local-home-768x1024.png) | [after](after-home-768x1024.png) |
| Home · 1365×950 | [main](before-main-home-1365x950.png) | [local](before-local-home-1365x950.png) | [after](after-home-1365x950.png) |

The `before-main-report.json` and `before-local-report.json` files record the source paths, content fingerprint, hand composition and screen geometry.

## Complete mobile screen review

Version 3 has **96 final screen captures**, 24 screens at each size. Representative 390×844 views:

| Screens | Captures |
| --- | --- |
| Match controls | [selected card](after-selected-card-390x844.png), [confirmation](after-confirm-390x844.png), [reserves](after-reserves-390x844.png) |
| Inspection | [crew](after-crew-info-390x844.png), [stats](after-crew-stats-390x844.png), [about](after-crew-about-390x844.png), [general](after-general-info-390x844.png), [building](after-building-info-390x844.png), [card](after-card-info-390x844.png) |
| Menus and rules | [pause](after-pause-390x844.png), [help](after-help-390x844.png), [board guide](after-help-board-390x844.png), [faction guide](after-help-factions-390x844.png), [glossary](after-help-keywords-390x844.png), [keyword pop-up](after-keyword-390x844.png), [results](after-result-390x844.png) |
| Collection | [factions](after-factions-390x844.png), [faction crew](after-faction-crew-390x844.png), [faction inspection](after-faction-info-390x844.png), [decks](after-decks-390x844.png), [deck workshop](after-deck-builder-390x844.png), [custom match](after-custom-match-390x844.png) |
| Art and motion | [art material sheet](art-material-sheet.png), [real midstep](after-motion-motion-midstep-390x844.png), [landing](after-motion-motion-landing-390x844.png), [motion disabled](after-motion-motion-disabled-390x844.png) |

`after-report.json` records all four-size geometry checks; `after-motion-report.json` records the movement/preference checks. Offline screenshots and per-suite logs stay in ignored `artifacts/` to avoid duplicating the gallery.
