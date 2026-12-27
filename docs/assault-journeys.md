# General Assault progression journeys

## Results at 60 ranked games

The 12 matched pairs played 1,440 synthetic ranked matches. The 12 separate campaigns took 48 attempts. See [raw journeys](assault-journeys.jsonl).

| Measure across 12 paths (medians unless counts shown) | Never pin | Pin first crew |
| --- | ---: | ---: |
| First chest / first upgrade | 1 / 1 | 1 / 1 |
| First crew evolution | 7 | 2 |
| First evolution of the target | 17.5 | 2 |
| First General evolution | 10 | 10 |
| Target collection level at 60 | 6 | 15 |
| Research payouts by 60 | 0 | 29 |
| Full starter at level 4 or higher by 60 | 7 of 12 | 7 of 12 |

**Teach pinning before the first battle.** The first research payout took 2–3 games. All 12 pinned targets hit level 15 by game 60, while none of the unpinned targets exceeded 9. The slowest start for Circuit at 35% (seed 51288) delivered its first chest on game 5. Research let Patch evolve on game 3 instead of 25. Test prompting a switch once the target reaches the arena cap. Permanent levels above that cap have limited immediate ranked value.

**Separate collection growth from playable power.** Paths added 20–36 items and opened 20–45 chests. Median longest match-chest drought was five games. Mushroom Grotto opened for 0/4, 3/4 and 4/4 distinct paths at 35%, 50% and 65% respectively. None reached Tool Shed. Thus ranked caps stayed at 4 or 6 throughout. Even among the seven paths completing a level-4 deck, it took 44–57 matches. Test rotating research or spending wildcards before increasing general drop quantities.

**Make the retry worthwhile.** The next faction took a median 3.5 games (range 2–8). Every Campaign granted two chests and one research payout. Half took at least four games. Players who lose repeatedly see no reward progress until a clear.

## What was simulated

Run `node tools/assault-journeys.mjs 60 1` from the repository root. Arguments select the ranked match count (also the Campaign safety cap) and seeds per starter. Each output line describes one disposable in-memory profile. No account service or persistent saves are involved.

Each of the four actual Campaign starters gets a seeded sequence of rolls reused across 35%, 50% and 65% win probabilities and all three policies. The same outcome and loot seeds pair a player who pins the first crew member with one who never pins. Profiles use the release catalog, live reward policy and real settlement, opening, milestone, upgrade and evolution commands. Human-ranked opponents are distinct, ten matches per day. All results meet participation thresholds. Players immediately claim and open everything, enter earned arenas, spend natural starter copies and choose the first available crew and General evolutions. They bank wildcards. A separate Campaign profile pins and retries the two recommended encounters until it wins both. Match outcomes are synthetic. These small correlated scenarios measure policy effects, not player retention or population rates.

The **first** fields count games from 1. Omission means unreached. **deck4** covers crew and unique spells, including signatures. **newItems** includes automatic signature grants. **drought** is the longest streak without a match chest, including initial and trailing losses. **research** counts payouts, not copies. **chests** includes milestone chests.

## Decisions for Daniel

1. **Choose at payout.** Let qualifying play fill one research meter before a pin exists. At the threshold, pause accrual and offer a choice among eligible crew. A pin automates that choice. Preserve the same copy quantities, eligibility and caps. Test whether unpinned players reach their first desired evolution sooner without increasing rewards for regular pinners. A full meter could become another forgotten claim, so surface the choice immediately after the match.
2. **Campaign apprenticeship.** Offer a temporary loan of a rival crew member after a contested defeat, usable only in the retry. Show its first evolution in a guided tactical challenge. Keep both wins necessary for permanent faction ownership and keep ranked inventory untouched. Test retry completion and time to the second faction, with a check that players understand when the loan expires. This targets repeated losses through practice and deck variety rather than extra drops.

These proposals have no implementation or simulated uplift. The current policy awards no research for unpinned play or an unavailable target. Switching pins carries existing points. Campaign losses do not grant chest, XP or research progress. New epic and legendary drops open at 500 and 1,200 trophies respectively, with exceptions for already owned items. Human-ranked wins pay 30 and losses cost up to 12 subject to arena floors. The ranked AI fallback uses a different curve and is outside this sample.
