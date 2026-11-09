# RELAY v0.14 — Simpler rules, clearer choices

Crew have one defining passive and at most one personal card. Every former second personal card remains available as a shared card for its faction; all 57 crew and 143 cards remain unlocked. Patch's personal card is the straightforward Patch Up heal. Recommended First Steps decks in both modes use simple shared cards, and the robot team is the default for new players. Existing selected decks remain selected.

## Rules removed

- Shared Charge and Acorn supplies, gathering allowances and secondary resource prices. Cards, general commands and powered guns now pay their displayed energy alone.
- Automatic Link/Pulse/Drive family bonuses and Momentum discounts. Individual abilities are printed on the units that actually have them.
- Universal alien Symbiosis healing and evolution. Aliens retain Spores/Consume; healing and infection interactions belong to explicit cards or unit passives.
- Universal squirrel Surround damage. Team strike is an individual printed ability, needing another ally beside the target.

Cards have at most two effect operations. A removed resource mechanic is replaced by a useful printed effect, rather than leaving a hidden resource requirement. Robot networks, buildings, transport and frost counterplay remain available without entering the introductory deck-building path.

## Individual board interactions

- Counterfire: a surviving defender returns 1 damage to an attacker within 2, with clear sight. Retaliation cannot trigger another retaliation.
- Drain: basic attacks heal the caster by actual health damage, never shield damage or overkill. Explicit drain cards likewise heal their caster.
- Contagion: basic attacks on an infected enemy spread 1 Spore to adjacent enemies, capped at 3; the spread still happens when the original target is knocked out.
- Advance: after a basic knockout against adjacent crew, advance onto its hex if able. Root, traps and core travel limits still apply.
- Share shield: once per turn, a card or general command granting shield shares 1 with the least-shielded adjacent ally; shared shield cannot share again.
- Quick cover: a basic Move grants 1 shield, without adding a damage bonus or another resource.
- Switcheroo: Maple's personal card swaps with adjacent enemy crew. Generals remain immune.

These use the existing turn, energy and targeting controls. No new action-preview system is added; the existing confirmation preference and authored tutorial confirmations are preserved.

## Information hierarchy

Claude Opus 5.5 at high effort implemented the visual changes in `dist/app.js` and `dist/storybook.css`.

- Cards show cost, a compact target/range tag and their short effect. Holds and card sheets retain full rules.
- Selected crew show their stats and defining ability. Phones reuse the turn plaque for a compact readout; tapping it opens full details. Health stays visible, with shield/status badges only when present.
- Inspection shows the personal card once. Family taxonomy is removed; exact faction rules are folded in About.
- Faction sheets lead with identity and actual units, with exact rules and relevant terms folded underneath. Help's Basics show two essential rows per step, with the rest under More.
- New players see the existing guided first match first. Each faction has an Easy start deck; full customization remains available.
- The previously fixed board frame, stationary action buttons, Crew/Cards switch and reserve holds are preserved.

## Compatibility

Start a new match or friend room after this rules change; old match/replay fingerprints no longer match. Saved named decks retain their crew, name and legal shared choices, and are filled to the new personal/shared slot counts with simple neutral cards first. Current runtime references are [FACTIONS.md](FACTIONS.md), [BUILDINGS.md](BUILDINGS.md), [GENERALS.md](GENERALS.md) and [RIMEBOUND.md](RIMEBOUND.md).

The cache is `relay-v4-storybook-20`; both standalone release files are rebuilt. [TESTING.md](TESTING.md) records verification and the limits of the small self-play sample.
