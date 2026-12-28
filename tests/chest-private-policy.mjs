// TEST FIXTURE ONLY. The illustrated +25 XP and +3/+1/+1 copies are not
// approvals. These are intentionally explicit provisional test parameters.
export const PRIVATE_CHEST_POLICY=Object.freeze({
 id:'chest-test-policy-v1',status:'private-test',rewardModes:['ranked','solo','arena','campaign'],
 minimumTurns:4,minimumActions:2,minimumOpponentActions:2,minimumElapsedMs:0,
 requireHostileContact:true,requireOpponentHostileContact:false,
 maxRewardedMatchesPerDay:12,maxRankedPairPerDay:2,maxSoloStagePerDay:3,maxChestsPerDay:5,maxUnopened:6,
 campaignFirstClearOnly:true,
 drops:{slots:3,independent:true,includeNeutral:true,factionSource:'unlocked-factions',weights:{common:6,uncommon:4,rare:2,epic:1,legendary:1},copies:{common:[3,3],uncommon:[2,2],rare:[1,1],epic:[1,1],legendary:[1,1]}},
 research:{accrueWhenUnpinned:false,pinSwitchPolicy:'carry'}
});
