# RELAY v0.2 — tactics update

v0.2.1 fixes invisible click targets left by knocked-out robots. Basic Move and Jab now visibly show when the selected robot has used them, with specific explanations for blocked repeat attempts. These are interface fixes; existing v0.2 saves remain compatible.

## Energy and basics

Move, Jab, and Pass have their own buttons. Each spends one energy and consumes **no card**. Each robot can make one basic Move and one basic Jab per turn. Movement and attack cards grant additional actions. Clicking one of your robots selects its basic Move. Cards only play their printed effects; they no longer turn into fallback commands.

The actual opening player gets **one energy**. Every subsequent turn gets three. Setup lets you choose either starting seat.

## Counterplay to the core rush

- Picking up or snatching a ground core uses its travel allowance for the current turn. You cannot immediately run away or pass it after picking it up.
- On later turns, the core can travel **two total hexes**, shared across ordinary movement, Pass, and swaps. A carrier still moves at most one hex per command. Changing carriers does not reset that allowance.
- Pushes and pulls bypass the ordinary travel allowance, making Hook and Loom useful for interception and rescue.
- Enemy primary hits deal **one extra damage** to a carrier. Secondary echoes and friendly fire do not get that bonus.
- A carrier must end on a home pad with **no adjacent enemies** to arm extraction. An enemy approaching during the reply interrupts it. Surviving the reply still banks the core at the start of the next turn.
- The objective strip shows Exposed status and the remaining shared travel allowance. Both scores are explicitly labeled **Cores banked**.

## More tactical cards

Nineteen card definitions were revised, including their rules text and player-facing summaries. Highlights:

| Card | New interaction |
| --- | --- |
| Crossfire | Deal 2 damage, or 3 when a second ally is adjacent to the target. |
| Formation | Gain 1 shield, or 2 beside an ally; Link sharing can trigger. |
| Scramble | Strip 1 shield, then Mark an enemy within 3. |
| Overload | Hit within 3 for 2 damage, or 3 against a Marked target. |
| EMP Field | Strip up to 2 shield and Mark enemies in a seven-hex area. |
| Field Repair | Heal 2 within range 2 and add 1 shield. |
| Purge | Remove Mark and give 1 shield; removing a Mark increases the shield grant to 2. |
| Siphon | Steal up to 2 shield; if none was available, heal the recipient for 1 instead. |
| Patch Up | Reaching full health also grants 1 shield. |
| Bulwark | Coil gains 2 shield and pushes adjacent enemies away, for 2 energy. |
| Link Line | Already armored recipients also heal 1. |
| Tag | Marking two different enemies draws a card. |
| Ricochet | A Marked primary extends the bounce radius from 1 to 2. |
| Slipstream | Zip can move up to 3 through allies and earn Momentum. |
| Snatch | Picking up the core with the card also grants Zip 1 shield. |
| Grapple | A full two-hex pull also deals 1 damage. |
| Lunge | Costs only 1 energy when Rook already has Momentum. |
| Backstep | Retreating after the hit also grants Rook 1 shield. |

Dash retains its two-hex movement but explicitly works in addition to the basic Move; this is the nineteenth revised definition. No characters were locked or given paid stat upgrades.

## Opponent and controls

Standard searches up to three actions with a wider, deduplicated beam of twelve and considers visible threats to the carrier, escorts, and extraction interruption. It uses public positions and its own known cards. Future Tag draws cannot be used by its search before the real draw happens. Easy still plans one action at a time.

Robot hit areas now support direct taps reliably. Phone cards use consistent heights and clamp the short summaries; selecting a card shows the complete text. Confirmation stays accessible at the bottom of the phone screen when an action is ready. The six practice puzzles were updated for the new rules.

## Compatibility

Start a new match for v0.2. The previous version's browser save remains under its previous storage key. New matches use a separate v0.2 key and a content fingerprint. Custom crews remain compatible because card IDs are stable. There is no migration that silently changes an ongoing v0.1 match.
