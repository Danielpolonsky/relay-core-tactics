# Optional action confirmation

Built on Claude's all-faction-art commit `8c87d29d921911c910c5968bb90664561d31943c`. Before captures use that exact app with its current styles and art. After captures show the new pause-menu preference and an action applied directly on its target tap.

| Screen | 390×844 before | 390×844 after | 1365×950 before | 1365×950 after |
| --- | --- | --- | --- | --- |
| Match | [Before](before-match-390x844.png) | [After](after-match-390x844.png) | [Before](before-match-1365x950.png) | [After](after-match-1365x950.png) |
| Pause / Preferences | [Before](before-pause-390x844.png) | [After](after-pause-390x844.png) | [Before](before-pause-1365x950.png) | [After](after-pause-1365x950.png) |

Offline after captures are also included for both screens and sizes (the `-offline.png` files). Both standalone builds are identical. `node tests/action-confirmation-browser.cjs` and `--offline` reproduce after captures and verify the first-tap default, persistence of both preference choices, pending-order safety, immediate movement and restored confirmation. `--before` expects the baseline app at `artifacts/app-before.js`.
