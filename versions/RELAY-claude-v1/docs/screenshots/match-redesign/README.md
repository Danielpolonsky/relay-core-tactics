# In-match UI comparison

The screenshots use the same deterministic, invariant-checked mid-match fixture at 390×844 and 1365×950. They include the reserve tray, a placed Relay Pylon, the full hand, and a pending move. Animations are disabled so before/after framing stays comparable.

Run `node tests/match-design-captures.cjs before` on the original UI or `node tests/match-design-captures.cjs after` on the updated UI. `--offline` captures the rebuilt standalone. In an environment that blocks browser loopback connections, `RELAY_CAPTURE_LOCAL_ROUTE=1` fulfills the localhost requests from the exact `dist/` files without changing the app.

| Screen | Phone before | Phone after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Match | [Before](before-match-390x844.png) | [After](after-match-390x844.png) | [Before](before-match-1365x950.png) | [After](after-match-1365x950.png) |
| Confirm move | [Before](before-confirm-390x844.png) | [After](after-confirm-390x844.png) | [Before](before-confirm-1365x950.png) | [After](after-confirm-1365x950.png) |
| Pause menu | [Before](before-pause-390x844.png) | [After](after-pause-390x844.png) | [Before](before-pause-1365x950.png) | [After](after-pause-1365x950.png) |
| How to play | [Before](before-how-to-play-390x844.png) | [After](after-how-to-play-390x844.png) | [Before](before-how-to-play-1365x950.png) | [After](after-how-to-play-1365x950.png) |
| Board legend | [Before](before-how-to-play-board-390x844.png) | [After](after-how-to-play-board-390x844.png) | [Before](before-how-to-play-board-1365x950.png) | [After](after-how-to-play-board-1365x950.png) |
| Faction rules | [Before](before-how-to-play-factions-390x844.png) | [After](after-how-to-play-factions-390x844.png) | [Before](before-how-to-play-factions-1365x950.png) | [After](after-how-to-play-factions-1365x950.png) |
| Keyword glossary | [Before](before-how-to-play-keywords-390x844.png) | [After](after-how-to-play-keywords-390x844.png) | [Before](before-how-to-play-keywords-1365x950.png) | [After](after-how-to-play-keywords-1365x950.png) |
| Unit info | [Before](before-unit-info-390x844.png) | [After](after-unit-info-390x844.png) | [Before](before-unit-info-1365x950.png) | [After](after-unit-info-1365x950.png) |
| General info | [Before](before-general-info-390x844.png) | [After](after-general-info-390x844.png) | [Before](before-general-info-1365x950.png) | [After](after-general-info-1365x950.png) |
| Building info | [Before](before-building-info-390x844.png) | [After](after-building-info-390x844.png) | [Before](before-building-info-1365x950.png) | [After](after-building-info-1365x950.png) |
| Reserves | [Before](before-reserves-390x844.png) | [After](after-reserves-390x844.png) | [Before](before-reserves-1365x950.png) | [After](after-reserves-1365x950.png) |
| Held-card info | [Before](before-card-info-390x844.png) | [After](after-card-info-390x844.png) | [Before](before-card-info-1365x950.png) | [After](after-card-info-1365x950.png) |
| Tutorial spotlight | [Before](before-tutorial-390x844.png) | [After](after-tutorial-390x844.png) | [Before](before-tutorial-1365x950.png) | [After](after-tutorial-1365x950.png) |
| Tutorial pause | [Before](before-tutorial-pause-390x844.png) | [After](after-tutorial-pause-390x844.png) | [Before](before-tutorial-pause-1365x950.png) | [After](after-tutorial-pause-1365x950.png) |
| Match result | [Before](before-result-390x844.png) | [After](after-result-390x844.png) | [Before](before-result-1365x950.png) | [After](after-result-1365x950.png) |
| Core Heist match | [Before](before-heist-match-390x844.png) | [After](after-heist-match-390x844.png) | [Before](before-heist-match-1365x950.png) | [After](after-heist-match-1365x950.png) |
| Core Heist instructions | [Before](before-heist-how-to-play-390x844.png) | [After](after-heist-how-to-play-390x844.png) | [Before](before-heist-how-to-play-1365x950.png) | [After](after-heist-how-to-play-1365x950.png) |
| Core Heist confirm | [Before](before-heist-confirm-390x844.png) | [After](after-heist-confirm-390x844.png) | [Before](before-heist-confirm-1365x950.png) | [After](after-heist-confirm-1365x950.png) |
| Core Heist result | [Before](before-heist-result-390x844.png) | [After](after-heist-result-390x844.png) | [Before](before-heist-result-1365x950.png) | [After](after-heist-result-1365x950.png) |
