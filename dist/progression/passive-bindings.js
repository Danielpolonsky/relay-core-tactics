// Each printed budget has an explicit event, beneficiary, guard and replacement.
export const PASSIVE_SPEC={
 "coil.1.b": {
  "sourcePassive": "shieldShare",
  "target": "passivePatient",
  "when": "hasMark",
  "operation": "removeMark",
  "amount": 1
 },
 "relay.2.b": {
  "sourcePassive": "shieldShare",
  "target": "passivePatient",
  "when": "hasMark",
  "operation": "removeMark",
  "amount": 1
 },
 "volt.1.b": {
  "sourcePassive": "shieldStart",
  "target": "self",
  "when": "hasSpore",
  "operation": "removeSpore",
  "amount": 1
 },
 "zip.1.b": {
  "sourcePassive": "runnerShield",
  "target": "self",
  "when": "hasMark",
  "operation": "removeMark",
  "amount": 1
 },
 "fuse.1.b": {
  "sourcePassive": "counterfire",
  "target": "self",
  "when": "enemyHitDidHealthDamageAndHaveShieldCapacity",
  "operation": "grantShield",
  "amount": 1
 },
 "glint.1.b": {
  "sourcePassive": "counterfire",
  "target": "leastShieldedAdjacentAlly",
  "when": "attackerVisibleAndRecipientHasShieldCapacity",
  "operation": "grantShield",
  "amount": 1
 },
 "spark.2.a": {
  "sourcePassive": "counterfire",
  "target": "self",
  "when": "healthDamageZeroAndShieldLossPositiveAndMarked",
  "operation": "removeMark",
  "amount": 1
 },
 "spark.1.b": {
  "sourcePassive": "counterfire",
  "target": "attacker",
  "when": "hasShieldAndUnmarkedAndSurvived",
  "operation": "peelShieldAndMark",
  "amount": 1
 },
 "icicle.1.b": {
  "sourcePassive": "icebreaker",
  "target": "basicVictim",
  "when": "coldEnemyHasShield",
  "operation": "removeShield",
  "amount": 1
 },
 "hoarfang.1.b": {
  "sourcePassive": "icebreaker",
  "target": "basicVictim",
  "when": "coldSurvivesWithoutBonusAndUnmarked",
  "operation": "grantMark",
  "amount": 1
 },
 "snowcap.1.b": {
  "sourcePassive": "frostMender",
  "target": "actualThawedCrew",
  "when": "friendlyRecipientHasMark",
  "operation": "removeMark",
  "amount": 1
 },
 "meltwick.1.b": {
  "sourcePassive": "frostMender",
  "target": "actualThawedCrew",
  "when": "recipientHasMark",
  "operation": "removeMark",
  "amount": 1
 },
 "glaze.1.b": {
  "sourcePassive": "thawShield",
  "target": "adjacentChosenFriendlyCrew",
  "when": "hasShieldCapacity",
  "operation": "grantShield",
  "amount": "printedPassiveAmount"
 },
 "whiteout.1.b": {
  "sourcePassive": "thawShield",
  "target": "adjacentChosenEnemyCrew",
  "when": "visibleUnmarked",
  "operation": "grantMark",
  "amount": 1
 },
 "flurry.1.b": {
  "sourcePassive": "frostTouch",
  "target": "self",
  "when": "enemyWasWarmAndShieldCapacity",
  "operation": "grantShield",
  "amount": 1
 },
 "hail.2.b": {
  "sourcePassive": "frostTouch",
  "target": "adjacentChosenFriendlyCrew",
  "when": "victimWarmAndRecipientShieldCapacity",
  "operation": "grantShield",
  "amount": 1
 },
 "permafrost.2.b": {
  "sourcePassive": "armor",
  "target": "self",
  "when": "mitigationActuallyPreventedDamageAndHasChill",
  "operation": "removeChill",
  "amount": 1
 },
 "coil.1.a": {
  "sourcePassive": "shieldShare",
  "target": "neighborOfActualPatient",
  "when": "actualPatientGrantedPositiveShieldAndNewRecipientHasCapacity",
  "operation": "transferGrantedShield",
  "amount": 1
 }
};
