# Complete strictly verified combat receipts

Actual official verifier was executed against the integrated private candidate on every authored scenario module. The exact current count and all remaining branch IDs are in strict-gap-report.json. Every recorded branch has exact definition, positive discrimination, negative control, JSON round-trip replay and engine invariants. Existing engine regression tests cover many of those mechanics, but are not a substitute for the original receipt format or for its individual positive and negative assertions. Every one of the 1,224 choices has a genuine receipt, and the unchanged compileRelease gate passes. The exact aggregate is copied to server/progression-evidence.json; the Worker still requires a separate explicit enable flag.

Rerun from repository root:

```sh
for group in passives operations reactions generals formation bloom-crew bloom-crew-extra bloom-crew-los bloom-crew-final bloom-crew-further bloom-completion bramble-crew bramble-crew-lifecycle bramble-crew-travel bramble-crew-los bramble-crew-dart rime-crew rime-crew-lifecycle rime-crew-los rime-crew-follow circuit-crew circuit-crew-lifecycle circuit-crew-los circuit-crew-follow circuit-crew-trades circuit-crew-last circuit-crew-completion circuit-crew-final generals-delayed generals-guard generals-los frost-fields frost-delayed-fields frost-extra-fields frost-reachable-fields frost-special-fields frost-strip-fields frost-signatures frost-signatures-delayed frost-signatures-timing frost-shield-strip frost-shatter-order patch-crew; do
  node tools/verify-progression-cases.mjs tests/strict-${group}-cases.mjs > private-progression/strict-${group}-receipts.json || exit 1
done
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/area-support-cases.mjs > private-progression/strict-circuit-area-support-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/signature-cases.mjs > private-progression/strict-circuit-signature-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/neutral-cases.mjs > private-progression/strict-neutral-direct-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/dash-cases.mjs > private-progression/strict-neutral-dash-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/structure-cases.mjs > private-progression/strict-circuit-structure-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/deferred-cases.mjs > private-progression/strict-circuit-deferred-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/history-repaired-cases.mjs > private-progression/strict-history-repaired-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/patch-up-cases.mjs > private-progression/strict-circuit-patch-up-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/geometry-cases.mjs > private-progression/strict-circuit-geometry-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/snatch-cases.mjs > private-progression/strict-circuit-snatch-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/neutral-follow-cases.mjs > private-progression/strict-neutral-follow-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/signature-late-cases.mjs > private-progression/strict-circuit-signature-late-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/strip-defenses-cases.mjs > private-progression/strict-neutral-strip-defenses-receipts.json
for group in immediate-extra common-immediate builds builds-more common-bank common-delayed signatures-delayed; do
  node tools/verify-progression-cases.mjs tests/strict-bloom-spells/strict-bloom-${group}.mjs > private-progression/strict-bloom-${group}-receipts.json || exit 1
done
node tools/verify-progression-cases.mjs tests/strict-bloom-spells/strict-bloom-root-last.mjs > private-progression/strict-bloom-structure-root-last-receipts.json
node tools/verify-progression-cases.mjs tests/strict-bloom-spells/local-delayed-cases.mjs > private-progression/strict-bloom-local-delayed-receipts.json
for group in root root-follow root-last; do
  node tools/verify-progression-cases.mjs tests/strict-bloom-root/strict-bloom-${group}-cases.mjs > private-progression/strict-bloom-${group}-receipts.json || exit 1
done
for group in structure-late final-reactions; do
  node tools/verify-progression-cases.mjs tests/strict-circuit-spells/${group}-cases.mjs > private-progression/strict-circuit-${group}-receipts.json || exit 1
done
node tools/verify-progression-cases.mjs tests/strict-drift-mirror-blink-cases.mjs > private-progression/strict-drift-mirror-blink-receipts.json
for f in tests/strict-bramble-spells/strict-bramble-*-case*.mjs; do
  group=$(basename "$f" .mjs)
  node tools/verify-progression-cases.mjs "$f" > "private-progression/${group}-receipts.json" || exit 1
done
node tools/verify-progression-cases.mjs tests/strict-bramble-spells/repro-oak-building-ward.mjs > private-progression/strict-bramble-oak-building-ward-receipts.json
node tools/verify-progression-cases.mjs tests/strict-bloom-shared/strict-bloom-spells-cases.mjs > private-progression/strict-bloom-shared-spells-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/redundant-redesign-cases.mjs > private-progression/strict-circuit-redundant-redesign-receipts.json
node tools/verify-progression-cases.mjs tests/strict-bramble-root/strict-bramble-root-cases.mjs > private-progression/strict-bramble-root-receipts.json
node tools/verify-progression-cases.mjs tests/strict-willow-guard/strict-willow-trailhead-guard-case.mjs > private-progression/strict-willow-trailhead-guard-receipts.json
node tools/verify-progression-cases.mjs tests/strict-frost-approved/strict-frost-approved-guard-cases.mjs > private-progression/strict-frost-approved-guard-receipts.json
node tools/verify-progression-cases.mjs tests/strict-circuit-spells/final-faction-cases.mjs > private-progression/strict-circuit-final-faction-receipts.json
node tools/verify-progression-cases.mjs tests/strict-bloom-thorn/safe-thorns-cases.mjs > private-progression/strict-bloom-thorn-safe-receipts.json
for group in rime-crew-corrected burrow-return bramble-crew-six bramble-root-last rime-crew-last-follow bramble-crew-special rime-crew-last-reach rime-crew-hoarfang-ward; do
  node tools/verify-progression-cases.mjs tests/strict-${group}-cases.mjs > private-progression/strict-${group}-receipts.json || exit 1
done
node tools/verify-final-circuit-branches.mjs > private-progression/final-circuit-combat-receipts.json
node tests/merge-strict-evidence.mjs
```

The exact stage definitions are private-progression/strict-stage.json (SHA256 c76e7a831b5c7d87d2a19935e28009e2fe46d5ae6d84bc28b98f873b429865ac). The proof merger independently validates definitions and rejects collisions. The verified aggregate and zero-gap ledger provide release evidence; only the unchanged compiler sets releaseChecked. No private test policy is available in the Worker.

All scenarios were rerun on the exact combined engine, including the final six Rime crew receipts. All 1,224 exact choice-definition fingerprints and individual outcomes remained stable.
