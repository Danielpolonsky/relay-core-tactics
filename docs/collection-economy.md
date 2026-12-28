# Collection, Gold and Achievements

This document covers the 100-crew collection rules.
Every tunable number is in `dist/progression/economy.js` (`collection-draft-2`).

## Economy defaults

| Rule | Value |
| --- | --- |
| Starter kit | 6 crew, their linked actions, 2 faction orders, the legal basics. Same for each unlocked faction |
| Chest | 3 independent rolls. Gift, challenge and first clear: 1 roll |
| Odds, common to legendary | 50 / 28 / 14 / 6 / 2 %. Absent tiers share their weight proportionally |
| Copies per roll | 6-9 / 4-6 / 2-4 / 1-3 / 1-2 |
| Copies to unlock | 12 / 8 / 5 / 4 / 3. Extra copies become upgrade copies |
| Starting Gold | 100 |
| Gold per upgrade, level 2 to 15 | 10 20 30 40 50 60 80 90 100 120 130 140 160 170, all rarities. Copy costs unchanged |
| Eligible battle | Win 40 Gold and 2 points, loss 20 Gold and 1 point |
| Daily gift | 1 roll and 30 Gold |
| Daily and card challenge | 1 roll and 40 Gold each |
| Weekly points | 4: 100 Gold, 8: 150 Gold, 12: 3 rolls |
| Season points | 8, 28: 120 Gold. 48, 68: 160 Gold. 88: 240 Gold. 18, 38, 58, 78: 1 roll. 100: 3 rolls |
| Faction reputation | 10 steps from 6 to 150 points, 1 roll each, 3 rolls at 50 and 150 |
| Gold pack | 400 Gold, 3 rolls |
| Surplus | 8 wildcards buy 1 Research Point, only for a pinned card you own |
| Achievements | 12 families, 61 tiers, mostly Gold (`achievements.js`) |

## Assumptions

- Days, weeks (Monday) and quarterly seasons use the server's UTC clock. Finished
  but unclaimed rewards are delivered when a period ends.
- The existing Arena rarity gate still applies to cards you do not own: up to rare
  in Lily Pool, epic from Mushroom Grotto, legendary from Tool Shed. Displayed odds
  include that gate.
- Linked actions arrive with their crew and only then enter the roll pool.
- Research and wildcards only work on owned cards. A saved pin on an unowned card
  is cleared.
- Old saves keep every card, level, deck and pending reward. Gold is granted once:
  the larger of 100 and the cost of every upgrade the held copies already allow.
- Achievements read existing saved totals, so past progress counts at once. Only
  claimed IDs are stored. Retired IDs remain valid.
- Guests have fixed-stat practice only, as before. The device rules share the same
  code and tests, but signed-out players have no Rewards or Achievements page.

## Screens

More > Chests opens three tabs: Chests, Rewards, Achievements. Direct selectors are
`home-rewards` and `home-achievements` (`openPlace` in `app.js`). The More menu and
the account entry are unchanged.

## Checks for new crew

The catalog supplies faction pools and linked actions. Keep the roster, rarity and signature definitions together. Run the strict combat verifier before enabling new upgrade branches.

Run `node tests/campaign-gold-browser.cjs` to check that a completed Campaign match grants Gold once across reloads. The fixture waits for the actual eligibility period. Run `node tests/collection-rewards-browser.cjs 320x568` for claims, discovery and upgrades.

Recheck both standalone builds against the 25 MiB limit. Signed-in modules excluded by `accountOnly` in `build-standalone.mjs` must remain unnecessary in guest play.
