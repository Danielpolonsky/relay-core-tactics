# Relay: 40-finding audit correction and independent recheck
Base public commit 97f73a0b8e5f1e09950a7ade38df8818ffa46de9, tree ac24de93207aa4820109d3fd3fb96bc79920eb25. Scope is an isolated candidate; no production account, reward, or match used. These findings are assigned and tracked; the final report must include exact final candidate proof, not just lane-local screenshots.

|Finding|Fix|Evidence lane|
|---|---|---|
|R01|Reach individual General XP/evolution from General detail|Crew/general|
|R02|Remove unwanted display-name field; immutable stored username is public identity|Account/ranked actual browser|
|R03|No misleading zero-to-zero numeric growth|Crew/general|
|R04|Readable crew evolution description, proper unwarped art|Crew/general|
|R05|Actual arena crew illustrations|Arena|
|R06|Research delivery card has legible empty and tracked states, CTA to Factions|Account/ranked actual browser|
|R07|Compact starter CTA fits first view|Home/campaign actual browser|
|R08|Compact trail includes final row + preview CTA|Home/campaign actual browser|
|R09|Distinct environment per arena across Home, battle and other relevant surfaces|Arena|
|R10|Readable ranked wait panel, dynamic authoritative human-first window countdown, cancellable|Account/ranked actual browser|
|R11|Real account stats, not local fixed-stat practice; explicit separate record|Account/ranked actual browser|
|R12|Arena milestones distinguish reward kinds/availability|Arena|
|R13|Correct actual unlock available to earn, not granted before server confirmation|Arena|
|R14|Spell detail seam and CTA/owner refined|Crew/general|
|R15|Unique evolution visuals rather than duplicate fallback|Crew/general|
|R16|Chest empty and history captions, title spacing|Chest actual browser|
|R17|Victory and General XP spacing, real reward quantities|Chest actual browser|
|R18|Decorative victory rival context from actual ended canonical world, not fabricated match state|Chest + integrated actual route|
|R19|Faction reward shows recognizable faction hero + actual crew in earned/preview states|Home/campaign actual browser|
|R20|Bigger real protagonist/rival portraits, engraved trail counters|Home/campaign actual browser|
|R21|Secure explicit one-time key recovery; hash only stored, rate-limited, old sessions revoked; Google-only recovery through Google|Account unit + actual browser|
|R22|Consistent selected badge and actual green check|Home/campaign actual browser|
|R23|Readable account form type, labels and controls|Account actual browser|
|R24|Readable AI label and name, human name preserved|Account/ranked actual browser|
|R25|Actual compact hand cost, rarity and title cues|Account/ranked actual browser|
|R26|Chest history actual source/date, saved reveal and recap with no repeat grant|Chest actual browser|
|R27|Compact signup fits within 320×568 without obscuring fields or primary action|Account actual browser|
|R28|Tool Shed illustrated environment|Arena|
|R29|Genuine research + faction unlock on same canonical result both shown sequentially|Account/campaign actual browser|
|R30|Completion/receipt navigates directly to awarded crew’s Research and then pending faction unlock|Account/campaign actual browser|
|R31|Compact crew details legible without crushed art|Crew/general|
|R32|Old Oak meaningful unlock view, no oval clipping|Arena|
|R33|Final arena without technical placeholder|Arena|
|R34|Compact My Decks first row complete|Home/campaign actual browser|
|R35|Home bottom row real touch targets ≥44px|Home/campaign actual browser|
|R36|Grotto continuous illustrated menu art|Arena|
|R37|Settings labels separate; legacy practice clearly marked|Home/campaign actual browser|
|R38|Readable catalog cards and level/copy indicators, 143 real cards|Home/campaign actual browser|
|R39|Quantity badge clear of face title, remove wood shelf seams|Home/campaign actual browser|
|R40|Back arrow exists in first paint consistently|Crew/general|

Additional requested work: signup 409 now returns readable duplicate/conflict error instead of accessing an absent profile. Username-only public identity is stored case-preserving and case-insensitive for lookup, compatible with legacy profile/decks. Seedling stats centered at 390×844 and 320×568. Optional Google OAuth callback only after runtime secure provider configuration; no secret or account token shipped.
